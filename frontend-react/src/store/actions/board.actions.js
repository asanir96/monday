import {
    boardService, getActiveSortRules, getBoardViews, getEdgePos, getFreePos, getGroupsWithPos, sortTasksByPos,
} from '../../services/board'
import { useFileUpload } from '../../customHooks/useFileUpload'
import { moveItem } from '../../services/util.service'
import {
    socketService,
    SOCKET_EVENT_BOARD_ADDED,
    SOCKET_EVENT_BOARD_REMOVED,
    SOCKET_EVENT_BOARD_UPDATED,
    SOCKET_EVENT_TASK_COMMENT_ADDED,
    SOCKET_EVENT_TASK_COMMENT_REMOVED,
} from '../../services/socket.service'
import { store } from '../store'
import {
    CLEAR_BOARDS,
    ADD_BOARD,
    REMOVE_BOARD,
    SET_BOARDS,
    SET_BOARD,
    UPDATE_BOARD,
    SET_IS_ADDING_BOARD,
    SET_SIDEBAR_VIEW,
    SET_INDEX_BOARDS,
    SET_BOARDS_FILTER_BY,
    SET_INDEX_FILTER_BY,
    SET_TASK_FILTER_BY,
    SET_TASK_SORT_BY,
    SET_FILE_UPLOAD_PROGRESS,
    SET_CURR_UPLOADING_FILES,
    IS_INDEX_BOARDS_LOADING,
    IS_SIDEBAR_BOARDS_LOADING
} from '../reducers/board.reducer'

export async function loadBoards(filterBy = store.getState().boardModule.boardsFilterBy) {
    store.dispatch({ type: IS_SIDEBAR_BOARDS_LOADING, isSidebarBoardsLoading: true })
    try {
        const boards = await boardService.query(filterBy)
        store.dispatch(getCmdSetBoards(boards))
    } catch (err) {
        console.log('Cannot load boards', err)
        throw err
    } finally {
        store.dispatch({ type: IS_SIDEBAR_BOARDS_LOADING, isSidebarBoardsLoading: false })
    }
}

export async function loadIndexBoards(filterBy = store.getState().boardModule.indexFilterBy) {
    store.dispatch({ type: IS_INDEX_BOARDS_LOADING, isIndexBoardsLoading: true })

    try {
        const indexBoards = await boardService.query(filterBy)
        store.dispatch(getCmdSetIndexBoards(indexBoards))
    } catch (err) {
        console.log('Cannot load boards', err)
        throw err
    } finally {
        store.dispatch({ type: IS_INDEX_BOARDS_LOADING, isIndexBoardsLoading: false })

    }
}

// Only store the filter; the component that shows the list reloads it when its filter changes
export function setBoardsFilterBy(filterBy) {
    store.dispatch({ type: SET_BOARDS_FILTER_BY, filterBy })
}

export function setIndexFilterBy(filterBy) {
    store.dispatch({ type: SET_INDEX_FILTER_BY, filterBy })
}

// The open board's task filter - nothing to load, GroupList filters the board that's already in the store
export function setTaskFilterBy(filterBy) {
    store.dispatch({ type: SET_TASK_FILTER_BY, filterBy })
}

export function bringBackTask(taskId) {
    const { shownTaskIds } = store.getState().boardModule.taskFilterBy
    setTaskFilterBy({ shownTaskIds: [...shownTaskIds, taskId] })
}

export function setViewSortBy(viewId, sortBy) {
    const { taskSortBy } = store.getState().boardModule
    store.dispatch({ type: SET_TASK_SORT_BY, taskSortBy: { ...taskSortBy, [viewId]: sortBy } })
}

export function resetTaskSortBy() {
    store.dispatch({ type: SET_TASK_SORT_BY, taskSortBy: {} })
}

export async function saveViewSortBy(view, sortBy) {
    await updateView({ ...view, sortBy: getActiveSortRules(sortBy) })
    const taskSortBy = { ...store.getState().boardModule.taskSortBy }
    delete taskSortBy[view.id]
    store.dispatch({ type: SET_TASK_SORT_BY, taskSortBy })
}

export async function loadBoard(boardId) {
    try {
        const board = await boardService.getById(boardId)
        store.dispatch(getCmdSetBoard(board))
    } catch (err) {
        console.log('Cannot load board', err)
        throw err
    }
}

export async function setSidebarView(view) {
    try {
        store.dispatch(getCmdSetSidebarView(view))
    } catch (err) {
        console.log('Cannot load board', err)
        throw err
    }
}

export async function clearBoards() {
    try {
        store.dispatch({
            type: CLEAR_BOARDS,
        })
    } catch (err) {
        console.log('Cannot clear board', err)
        throw err
    }
}
export async function removeBoard(boardId) {
    try {
        await boardService.remove(boardId)
        store.dispatch(getCmdRemoveBoard(boardId))
    } catch (err) {
        console.log('Cannot remove board', err)
        throw err
    }
}

export async function addBoard(board) {
    try {
        store.dispatch(getCmdSetIsAddingBoard(true))
        const savedBoard = await boardService.save(board)
        store.dispatch(getCmdAddBoard(savedBoard))
        return savedBoard
    } catch (err) {
        console.log('Cannot add board', err)
        throw err
    } finally {
        store.dispatch(getCmdSetIsAddingBoard(false))

    }
}

export async function updateBoard(board) {
    try {
        const savedBoard = await boardService.save(board)
        store.dispatch(getCmdUpdateBoard(savedBoard))
        return savedBoard
    } catch (err) {
        console.log('Cannot save board', err)
        throw err
    }
}

// How many saves of each board this tab is still waiting for: { boardId: count }
const pendingSaves = {}

// Optimistic: the store changes at once and the save runs in the background; a failed save rolls back
export async function updateBoardOptimistic(board) {
    console.log('board',board)
    const { board: openBoard, boards } = store.getState().boardModule
    const prevBoard = (openBoard?._id === board._id)
        ? openBoard
        : boards.find(b => b._id === board._id)

    // Runs before the first await, so the screen updates in the same tick
    store.dispatch(getCmdUpdateBoard(board))
    pendingSaves[board._id] = (pendingSaves[board._id] || 0) + 1
    try {
        const savedBoard = await boardService.save(board)
        pendingSaves[board._id]--
        // The last save we were waiting for: the server's board is the truth - it may hold another user's change
        // that came in at the same moment. While newer saves are on the way, this answer is already old: only its
        // activities are taken (the server logs the changes, so it has the newest ones)
        const isLastSave = !pendingSaves[board._id]
        if (!isLastSave || !_applyServerBoard(savedBoard)) _mergeActivities(board._id, savedBoard?.activities)
        return savedBoard
    } catch (err) {
        pendingSaves[board._id]--
        console.log('Cannot save board, rolling back', err)
        if (prevBoard) store.dispatch(getCmdUpdateBoard(prevBoard))
        throw err
    }
}

// ---- Real-time (socket events from the server) ----
// Someone else changed a board this tab has (open, or in the sidebar / boards page) - the store takes the change.
// Called once by the app (RootCmp); returns a function that stops listening
export function listenToBoardSocketEvents() {
    function onBoardUpdated(board) {
        _applyServerBoard(board)
    }

    // A new board, or one we were just invited to
    function onBoardAdded(board) {
        const { boards, indexBoards } = store.getState().boardModule
        if (boards.some(b => b._id === board._id) || indexBoards.some(b => b._id === board._id)) return
        store.dispatch(getCmdAddBoard(board))
    }

    // Deleted, or we were removed from it. If it's open, BoardDetails takes us back to the boards page
    function onBoardRemoved(boardId) {
        store.dispatch(getCmdRemoveBoard(boardId))
    }

    function onCommentAdded({ boardId, taskId, comment, rev }) {
        _updateTaskComments(boardId, taskId, comments =>
            comments.some(c => c.id === comment.id) ? comments : [...comments, comment], rev)
    }

    function onCommentRemoved({ boardId, taskId, commentId, rev }) {
        _updateTaskComments(boardId, taskId, comments => comments.filter(c => c.id !== commentId), rev)
    }

    // While the connection was down, changes were missed - load again what's on the screen
    function onReconnect() {
        const openBoard = store.getState().boardModule.board
        if (openBoard) loadBoard(openBoard._id).catch(() => { })
        loadBoards().catch(() => { })
    }

    socketService.on(SOCKET_EVENT_BOARD_UPDATED, onBoardUpdated)
    socketService.on(SOCKET_EVENT_BOARD_ADDED, onBoardAdded)
    socketService.on(SOCKET_EVENT_BOARD_REMOVED, onBoardRemoved)
    socketService.on(SOCKET_EVENT_TASK_COMMENT_ADDED, onCommentAdded)
    socketService.on(SOCKET_EVENT_TASK_COMMENT_REMOVED, onCommentRemoved)
    const stopOnReconnect = socketService.onReconnect(onReconnect)

    return () => {
        socketService.off(SOCKET_EVENT_BOARD_UPDATED, onBoardUpdated)
        socketService.off(SOCKET_EVENT_BOARD_ADDED, onBoardAdded)
        socketService.off(SOCKET_EVENT_BOARD_REMOVED, onBoardRemoved)
        socketService.off(SOCKET_EVENT_TASK_COMMENT_ADDED, onCommentAdded)
        socketService.off(SOCKET_EVENT_TASK_COMMENT_REMOVED, onCommentRemoved)
        stopOnReconnect()
    }
}

// Uploads one file to Cloudinary, showing it in the "Uploading files" dialog (UploadingDialog) with its progress.
// Returns what a files column keeps of it: { name, type, size, url }
export async function uploadFile(file) {
    const uploadedFile = { name: file.name, type: file.type, size: file.size }
    const { currUploadingFiles } = store.getState().boardModule
    store.dispatch({ type: SET_FILE_UPLOAD_PROGRESS, fileUploadProgress: 0 })
    store.dispatch({ type: SET_CURR_UPLOADING_FILES, currUploadingFiles: [...currUploadingFiles, uploadedFile] })

    const result = await useFileUpload(file, progress => store.dispatch({ type: SET_FILE_UPLOAD_PROGRESS, fileUploadProgress: progress }))
    uploadedFile.url = result.secure_url
    return { ...uploadedFile }
}

// ---- Group & task CRUD ----
// All of these work on the open board (boardModule.board): build an updated copy
// of the board and hand it to updateBoardOptimistic (instant UI, save in background, rollback on error).

export function addGroup(group = boardService.getEmptyGroup()) {
    const board = _getOpenBoard()
    return updateBoardOptimistic({ ...board, groups: [...board.groups, group] })
}

export function updateGroup(groupToSave) {
    const board = _getOpenBoard()
    const groups = board.groups.map(group => group.id === groupToSave.id ? groupToSave : group)
    return updateBoardOptimistic({ ...board, groups })
}

export function removeGroup(groupId) {
    const board = _getOpenBoard()
    const groups = board.groups.filter(group => group.id !== groupId)
    return updateBoardOptimistic({ ...board, groups })
}

// A task with no pos goes to the bottom of its group; one with a pos (Kanban) goes to its place
export function addTask(groupId, task) {
    const board = _getOpenBoard()
    const groupsWithPos = getGroupsWithPos(board.groups)
    const groups = groupsWithPos.map(group => {
        if (group.id !== groupId) return group
        const taskToAdd = task.pos === undefined ? { ...task, pos: getEdgePos(groupsWithPos) } : task
        return { ...group, tasks: sortTasksByPos([...group.tasks, taskToAdd]) }
    })
    return updateBoardOptimistic({ ...board, groups })
}

export function updateTask(groupId, taskToSave) {
    return _updateGroupTasks(groupId, tasks => tasks.map(task => task.id === taskToSave.id ? taskToSave : task))
}

export function removeTask(groupId, taskId) {
    return _updateGroupTasks(groupId, tasks => tasks.filter(task => task.id !== taskId))
}

// ---- Views ----

export function addView(view) {
    const board = _getOpenBoard()
    return updateBoardOptimistic({ ...board, views: [...getBoardViews(board), view] })
}

export function updateView(viewToSave) {
    const board = _getOpenBoard()
    const views = getBoardViews(board).map(view => view.id === viewToSave.id ? viewToSave : view)
    return updateBoardOptimistic({ ...board, views })
}

export function removeView(viewId) {
    const board = _getOpenBoard()
    const views = getBoardViews(board).filter(view => view.id !== viewId)
    return updateBoardOptimistic({ ...board, views })
}

// Changes one cell of a task, using the task as it is in the store right now:
// updateTaskValue(taskId, columnId, files => [...files, newFile]).
// For changes that finish later (an upload) - the task may have changed meanwhile, and that change stays
export function updateTaskValue(taskId, columnId, updateValue) {
    const board = _getOpenBoard()
    const group = board.groups.find(group => group.tasks.some(task => task.id === taskId))
    if (!group) throw new Error('No such task')
    const task = group.tasks.find(task => task.id === taskId)
    return updateTask(group.id, { ...task, values: { ...task.values, [columnId]: updateValue(task.values[columnId]) } })
}

// ---- Task updates (comments) ----
// Saved by the server first (it stamps who wrote it and when), then put in the store - no board save

export async function addTaskComment(taskId, txt) {
    const board = _getOpenBoard()
    const { comment, rev } = await boardService.addTaskComment(board._id, taskId, txt)
    _updateTaskComments(board._id, taskId, comments => [...comments, comment], rev)
    return comment
}

export async function removeTaskComment(taskId, commentId) {
    const board = _getOpenBoard()
    const { rev } = await boardService.removeTaskComment(board._id, taskId, commentId)
    _updateTaskComments(board._id, taskId, comments => comments.filter(comment => comment.id !== commentId), rev)
}

// ---- Drag and drop ----

export function moveGroup(fromIdx, toIdx) {
    const board = _getOpenBoard()
    return updateBoardOptimistic({ ...board, groups: moveItem(board.groups, fromIdx, toIdx) })
}

// toColumnId: the column at the drop place; the moved column takes its place
export function moveColumn(columnId, toColumnId) {
    const board = _getOpenBoard()
    const fromIdx = board.columns.findIndex(column => column.id === columnId)
    const toIdx = board.columns.findIndex(column => column.id === toColumnId)
    return updateBoardOptimistic({ ...board, columns: moveItem(board.columns, fromIdx, toIdx) })
}

// to.idx counts the target list without the moved task
export function moveTask(from, to) {
    const board = _getOpenBoard()
    const groups = getGroupsWithPos(board.groups)
    const task = groups.find(group => group.id === from.groupId).tasks[from.idx]
    const groupsWithoutTask = groups.map(group =>
        group.id === from.groupId ? { ...group, tasks: group.tasks.filter((_, idx) => idx !== from.idx) } : group
    )
    const toTasks = groupsWithoutTask.find(group => group.id === to.groupId).tasks
    const movedTask = { ...task, pos: getFreePos(groupsWithoutTask, toTasks[to.idx - 1]?.pos, toTasks[to.idx]?.pos) }
    const groupsToSave = groupsWithoutTask.map(group =>
        group.id === to.groupId ? { ...group, tasks: group.tasks.toSpliced(to.idx, 0, movedTask) } : group
    )
    return updateBoardOptimistic({ ...board, groups: groupsToSave })
}

// A Kanban drop: the task gets the column's label; its group doesn't change
export function moveKanbanTask(taskId, { columnId, labelId, prevPos, nextPos }) {
    const board = _getOpenBoard()
    const groupsWithPos = getGroupsWithPos(board.groups)
    const otherGroups = groupsWithPos.map(group => ({ ...group, tasks: group.tasks.filter(task => task.id !== taskId) }))
    const pos = getFreePos(otherGroups, prevPos, nextPos)
    const groups = groupsWithPos.map(group => {
        if (!group.tasks.some(task => task.id === taskId)) return group
        const tasks = group.tasks.map(task => task.id === taskId
            ? { ...task, pos, values: { ...task.values, [columnId]: labelId } }
            : task)
        return { ...group, tasks: sortTasksByPos(tasks) }
    })
    return updateBoardOptimistic({ ...board, groups })
}

// ---- The board assistant (BoardAssistant) ----

// Applies the assistant's actions with the board's own functions, so each is saved and synced like a click
export async function applyAiActions(aiActions) {
    let doneCount = 0
    // newBoard: a board from add_board, filled by the add_group / add_task after it and saved once at the end
    const added = { groupId: null, boards: [], isOpenBoardRemoved: false, newBoard: null, newGroupId: null }
    try {
        for (const aiAction of aiActions) {
            if (await _applyAiAction(aiAction, added)) doneCount++
            if (added.isOpenBoardRemoved) break
        }
    } finally {
        await _saveNewBoard(added)
    }
    return { doneCount, addedBoards: added.boards, isOpenBoardRemoved: added.isOpenBoardRemoved }
}

async function _applyAiAction(aiAction, added) {
    const board = _getOpenBoard()
    if (aiAction.type === 'add_board') {
        await _saveNewBoard(added)    // a board added before it in the same command
        added.newBoard = { ...boardService.getEmptyBoard(), title: aiAction.title }
        return true
    }
    // After add_board, groups and tasks go into the new board
    if (added.newBoard && ['add_group', 'add_task'].includes(aiAction.type)) return _addToNewBoard(aiAction, added)

    if (aiAction.type === 'update_board' || aiAction.type === 'delete_board') {
        const { boards } = store.getState().boardModule
        const boardToChange = board._id === aiAction.boardId ? board : boards.find(b => b._id === aiAction.boardId)
        if (!boardToChange) return false
        if (aiAction.type === 'delete_board') {
            await removeBoard(boardToChange._id)
            added.isOpenBoardRemoved = boardToChange._id === board._id
        } else {
            await updateBoardOptimistic({
                ...boardToChange,
                title: aiAction.title || boardToChange.title,
                isStarred: aiAction.isStarred ?? boardToChange.isStarred,
            })
        }
        return true
    }

    if (aiAction.type === 'add_group') {
        const group = { ...boardService.getEmptyGroup(), title: aiAction.title }
        await addGroup(group)
        added.groupId = group.id
        return true
    }

    if (['update_group', 'move_group', 'delete_group'].includes(aiAction.type)) {
        const group = board.groups.find(group => group.id === aiAction.groupId)
        if (!group) return false
        if (aiAction.type === 'update_group') await updateGroup({ ...group, title: aiAction.title })
        else if (aiAction.type === 'delete_group') await removeGroup(group.id)
        else {
            const otherGroups = board.groups.filter(otherGroup => otherGroup.id !== group.id)
            const toIdx = aiAction.beforeGroupId
                ? otherGroups.findIndex(otherGroup => otherGroup.id === aiAction.beforeGroupId)
                : otherGroups.length
            if (toIdx === -1) return false
            const fromIdx = board.groups.indexOf(group)
            if (fromIdx !== toIdx) await moveGroup(fromIdx, toIdx)
        }
        return true
    }

    if (aiAction.type === 'add_task') {
        const emptyTask = boardService.getEmptyTask(aiAction.title, board)
        const task = { ...emptyTask, values: _getAiTaskValues(emptyTask.values, aiAction, board.columns) }
        const group = board.groups.find(group => group.id === (aiAction.groupId || added.groupId)) || board.groups[0]
        if (group) await addTask(group.id, task)
        else await addGroup({ ...boardService.getEmptyGroup(), tasks: [task] })
        return true
    }

    const group = board.groups.find(group => group.tasks.some(task => task.id === aiAction.taskId))
    if (!group) return false
    const task = group.tasks.find(task => task.id === aiAction.taskId)

    switch (aiAction.type) {
        case 'update_task':
            await updateTask(group.id, {
                ...task,
                title: aiAction.title || task.title,
                values: _getAiTaskValues(task.values, aiAction, board.columns),
            })
            return true
        case 'move_task': {
            const toGroup = board.groups.find(group => group.id === aiAction.groupId)
            if (!toGroup || toGroup.id === group.id) return false
            const from = { groupId: group.id, idx: group.tasks.indexOf(task) }
            await moveTask(from, { groupId: toGroup.id, idx: toGroup.tasks.length })
            return true
        }
        case 'delete_task':
            await removeTask(group.id, task.id)
            return true
        default:
            return false
    }
}

// The new board isn't saved yet: its groups and tasks go straight into it
function _addToNewBoard(aiAction, added) {
    const { newBoard } = added
    if (aiAction.type === 'add_group') {
        const group = { ...boardService.getEmptyGroup(), title: aiAction.title }
        // The empty board's default group makes way for the first group asked for
        const groups = added.newGroupId ? newBoard.groups : newBoard.groups.filter(group => group.tasks.length)
        added.newBoard = { ...newBoard, groups: [...groups, group] }
        added.newGroupId = group.id
        return true
    }
    const emptyTask = boardService.getEmptyTask(aiAction.title, newBoard)
    const task = { ...emptyTask, values: _getAiTaskValues(emptyTask.values, aiAction, newBoard.columns) }
    const groupId = added.newGroupId || newBoard.groups[0].id
    added.newBoard = {
        ...newBoard,
        groups: newBoard.groups.map(group => group.id === groupId ? { ...group, tasks: [...group.tasks, task] } : group),
    }
    return true
}

async function _saveNewBoard(added) {
    if (!added.newBoard) return
    const savedBoard = await addBoard(added.newBoard)
    added.boards.push({ _id: savedBoard._id, title: savedBoard.title })
    added.newBoard = null
    added.newGroupId = null
}

// Fills the first column of each type - the same columns the backend described to the model
function _getAiTaskValues(values, aiAction, columns) {
    const fieldByType = {
        status: { value: aiAction.statusId, clearName: 'status', emptyValue: '' },
        priority: { value: aiAction.priorityId, clearName: 'priority', emptyValue: '' },
        date: { value: aiAction.date, clearName: 'date', emptyValue: '' },
        members: { value: aiAction.memberIds, clearName: 'members', emptyValue: [] },
        labels: { value: aiAction.labelId, clearName: 'label', emptyValue: '' },
    }

    const valuesToSave = { ...values }
    for (const type in fieldByType) {
        const column = columns.find(column => column.type === type)
        if (!column) continue
        const { value, clearName, emptyValue } = fieldByType[type]
        if (aiAction.clearFields?.includes(clearName)) valuesToSave[column.id] = emptyValue
        else if (value) valuesToSave[column.id] = value
    }
    return valuesToSave
}

// Replaces one group's tasks array, using the given function to build the new array
function _updateGroupTasks(groupId, updateTasks) {
    const board = _getOpenBoard()
    const groups = board.groups.map(group =>
        group.id === groupId ? { ...group, tasks: updateTasks(group.tasks) } : group
    )
    return updateBoardOptimistic({ ...board, groups })
}

// Changes one task's comments in the store only (the server already has them).
// rev: the board's version after the change - a save's answer from before it is then known to be older
function _updateTaskComments(boardId, taskId, updateComments, rev) {
    const board = store.getState().boardModule.board
    if (board?._id !== boardId) return
    const groups = board.groups.map(group => ({
        ...group,
        tasks: group.tasks.map(task => task.id === taskId ? { ...task, comments: updateComments(task.comments || []) } : task),
    }))
    store.dispatch(getCmdUpdateBoard({ ...board, groups, rev: Math.max(board.rev || 0, rev || 0) }))
}

// Puts the server's copy of a board in the store - only if it's newer than the one we have (its rev is higher).
// Socket events and save answers can arrive in any order; an older copy would undo a newer change.
// Returns whether it was put in the store
function _applyServerBoard(serverBoard) {
    if (!serverBoard?._id || serverBoard.rev === undefined) return false
    const { board: openBoard, boards, indexBoards } = store.getState().boardModule
    const currBoard = (openBoard?._id === serverBoard._id)
        ? openBoard
        : boards.find(b => b._id === serverBoard._id) || indexBoards.find(b => b._id === serverBoard._id)
    // Not on this screen at all (filtered out of the lists) - nothing to update
    if (!currBoard) return false
    if (serverBoard.rev <= (currBoard.rev || 0)) return false

    store.dispatch(getCmdUpdateBoard(serverBoard))
    return true
}

// Adds the activities the store doesn't have yet (saves can come back in any order - nothing is lost or doubled)
function _mergeActivities(boardId, savedActivities) {
    if (!savedActivities?.length) return
    const { board: openBoard, boards } = store.getState().boardModule
    const board = (openBoard?._id === boardId) ? openBoard : boards.find(b => b._id === boardId)
    if (!board) return

    const knownIds = new Set((board.activities || []).map(activity => activity.id))
    const newActivities = savedActivities.filter(activity => !knownIds.has(activity.id))
    if (!newActivities.length) return
    store.dispatch(getCmdUpdateBoard({ ...board, activities: [...(board.activities || []), ...newActivities] }))
}

function _getOpenBoard() {
    const board = store.getState().boardModule.board
    if (!board) throw new Error('No board is open')
    return board
}

// Command Creators:
function getCmdSetBoards(boards) {
    return {
        type: SET_BOARDS,
        boards
    }
}
function getCmdSetIndexBoards(indexBoards) {
    return {
        type: SET_INDEX_BOARDS,
        indexBoards
    }
}
function getCmdSetBoard(board) {
    return {
        type: SET_BOARD,
        board
    }
}
function getCmdRemoveBoard(boardId) {
    return {
        type: REMOVE_BOARD,
        boardId
    }
}
function getCmdAddBoard(board) {
    return {
        type: ADD_BOARD,
        board
    }
}
function getCmdUpdateBoard(board) {
    return {
        type: UPDATE_BOARD,
        board
    }
}

function getCmdSetSidebarView(view) {
    return {
        type: SET_SIDEBAR_VIEW,
        sidebarView: view
    }
}
function getCmdSetIsAddingBoard(state) {
    return {
        type: SET_IS_ADDING_BOARD,
        isAddingBoard: state
    }
}

