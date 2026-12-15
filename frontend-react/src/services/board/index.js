const { DEV, VITE_LOCAL } = import.meta.env

import { formatDate, getRandomIntInclusive, makeId } from '../util.service'
import { boardService as local } from './board.service.local'
import { boardService as remote } from './board.service.remote'
import { COLUMN_TYPES } from './column-types'
export function getEmptyBoard() {
    return {
        title: 'New Board',
        isStarred: false,
        archivedAt: null,
        style: {
            backgroundImage: '',
        },
        labels: [
            {
                id: 'l401',
                title: 'Done',
                color: '#00c875',
            },
            {
                id: 'l402',
                title: 'Working on it',
                color: '#fdab3d',
            },
            {
                id: 'l403',
                title: 'Stuck',
                color: '#e2445c',
            },
        ],
        // The board's people (the Owner cell looks the task's members up here)
        members: [],
        groups: [
            {
                id: 'g104',
                title: 'New group',
                archivedAt: null,
                tasks: [],
                style: { color: groupColors[0] },
            },
        ],
        activities: [],
        views: [{ ...MAIN_TABLE_VIEW }],
        columns: [
            // The task's people - shown in the Owner cell (TaskPreview needs every board to have one)
            { id: 'col' + makeId(), type: 'members', title: 'Owner', isVisible: true, width: 150 },
            { id: 'col' + makeId(), type: 'status', title: 'Status', isVisible: true, width: 150 },
            { id: 'col' + makeId(), type: 'date', title: 'Due Date', isVisible: true, width: 150 },],
    }
}

// ---- Views (the tabs under the board's title) ----

export const viewTypeOptions = [
    { type: 'table', title: 'Table' },
    { type: 'kanban', title: 'Kanban' },
]

const MAIN_TABLE_VIEW = { id: 'main-table', type: 'table', title: 'Main table' }

// Boards made before views existed have none - they get the main table
export function getBoardViews(board) {
    return board.views?.length ? board.views : [MAIN_TABLE_VIEW]
}

export function getEmptyView(type) {
    const { title } = viewTypeOptions.find(option => option.type === type)
    return { id: 'v' + makeId(), type, title }
}

// ---- Kanban ----

// The column types a Kanban can be built from (monday: status-type columns)
const KANBAN_COLUMN_TYPES = ['status', 'priority', 'labels']

// A label column's items with no value - monday's grey default label
const EMPTY_LABEL = { id: '', title: 'Empty', color: '#797e93' }

// The view's saved settings over the defaults (a new view saves none until something is changed)
export function getKanbanSettings(view, board) {
    const settings = {
        columnId: '',
        cardColumnIds: getShownColumns(board.columns).map(column => column.id),
        labelOrder: [],
        isColumnNameShown: false,
        isBatteryShown: true,
        isCoverImageShown: false,
        columnLimits: {}, // { labelId: maximum tasks } - set from a column's menu
        ...view.kanban,
    }
    const kanbanColumns = getKanbanColumns(board)
    if (!kanbanColumns.some(column => column.id === settings.columnId)) settings.columnId = kanbanColumns[0]?.id || ''
    return settings
}

export function getKanbanColumns(board) {
    return board.columns.filter(column => KANBAN_COLUMN_TYPES.includes(column.type))
}

export function getLabelOptions(column, board) {
    if (column.type === 'status') return statusOptions
    if (column.type === 'priority') return priorityOptions
    return board.labels || []
}

// Like monday, a task with no label sits under the default one: Not started for a status
export function getTaskLabelId(task, column, options) {
    const value = task.values[column.id]
    if (options.some(option => option.id === value)) return value
    return column.type === 'status' ? 'notStarted' : ''
}

// The Kanban's columns: [{ label, cards: [{ task, group }] }], labels in the view's order, cards by pos.
// Unlike the table, a column's cards aren't grouped - cards of all groups are in one list (like monday)
export function getKanbanLists(board, settings, taskFilterBy, sortBy = []) {
    const column = board.columns.find(column => column.id === settings.columnId)
    const options = getLabelOptions(column, board)
    const labels = column.type === 'status' ? options : [...options, EMPTY_LABEL]
    const orderedLabels = [...labels].sort((label1, label2) =>
        _getOrderIdx(settings.labelOrder, label1.id) - _getOrderIdx(settings.labelOrder, label2.id))

    const cards = getGroupsWithPos(board.groups)
        .flatMap(group => filterTasks(group.tasks, taskFilterBy, board).map(task => ({ task, group })))
        .sort((card1, card2) => card1.task.pos - card2.task.pos)
    const sortedCards = sortTasks(cards, sortBy, board, card => card.task)

    return orderedLabels.map(label => ({
        label,
        cards: sortedCards.filter(({ task }) => getTaskLabelId(task, column, options) === label.id),
    }))
}

// Labels missing from the saved order (new ones) go last, in their own order
function _getOrderIdx(order, id) {
    const idx = order.indexOf(id)
    return idx === -1 ? order.length : idx
}

// ---- Task order ----
// Like monday, each task has a board-wide pos: the table shows a group's tasks by pos, a Kanban column shows
// its tasks by pos whatever their group. group.tasks is kept in pos order

const POS_STEP = 1000

// Tasks with no pos (boards from before pos, demo data) get one from their place in the table.
// A board with the same pos twice is renumbered in its current order
export function getGroupsWithPos(groups) {
    const allPos = groups.flatMap(group => group.tasks.map(task => task.pos))
    if (allPos.includes(undefined)) return _renumberRepeatedPos(_fillMissingPos(groups))
    return new Set(allPos).size === allPos.length ? groups : _renumberRepeatedPos(groups)
}

function _fillMissingPos(groups) {
    let lastPos = 0
    return groups.map(group => {
        const tasks = [...group.tasks]
        tasks.forEach((task, idx) => {
            if (task.pos === undefined) {
                const prevPos = tasks[idx - 1]?.pos
                const nextPos = tasks.slice(idx + 1).find(nextTask => nextTask.pos !== undefined)?.pos
                const pos = (prevPos === undefined && nextPos === undefined) ? lastPos + POS_STEP : getPosBetween(prevPos, nextPos)
                tasks[idx] = { ...task, pos }
            }
            lastPos = Math.max(lastPos, tasks[idx].pos)
        })
        return { ...group, tasks }
    })
}

function _renumberRepeatedPos(groups) {
    const allPos = groups.flatMap(group => group.tasks.map(task => task.pos))
    if (new Set(allPos).size === allPos.length) return groups
    const posByTaskId = {}
    groups.flatMap(group => group.tasks)
        .sort((task1, task2) => task1.pos - task2.pos)
        .forEach((task, idx) => posByTaskId[task.id] = idx * POS_STEP)
    return groups.map(group => ({ ...group, tasks: group.tasks.map(task => ({ ...task, pos: posByTaskId[task.id] })) }))
}

// A pos between two tasks' that no other task on the board has: the Kanban mixes the groups, so a pos
// is only taken from the gap between the two nearest pos on the whole board
export function getFreePos(groups, prevPos, nextPos) {
    const allPos = groups.flatMap(group => group.tasks.map(task => task.pos))
    if (prevPos !== undefined) return getPosBetween(prevPos, _min(allPos.filter(pos => pos > prevPos)))
    if (nextPos !== undefined) return getPosBetween(_max(allPos.filter(pos => pos < nextPos)), nextPos)
    return getPosBetween(_max(allPos))
}

// A pos before or after every task on the board: a new task at the top or the bottom of a list
export function getEdgePos(groups, isAtTop = false) {
    const allPos = groups.flatMap(group => group.tasks.map(task => task.pos))
    return isAtTop ? getPosBetween(undefined, _min(allPos)) : getPosBetween(_max(allPos))
}

function _min(nums) {
    return nums.length ? Math.min(...nums) : undefined
}

function _max(nums) {
    return nums.length ? Math.max(...nums) : undefined
}

export function sortTasksByPos(tasks) {
    return [...tasks].sort((task1, task2) => task1.pos - task2.pos)
}

// A pos between two tasks' (either may be missing: the top or the bottom of a list)
export function getPosBetween(prevPos, nextPos) {
    if (prevPos === undefined && nextPos === undefined) return 0
    if (prevPos === undefined) return nextPos - POS_STEP
    if (nextPos === undefined) return prevPos + POS_STEP
    return (prevPos + nextPos) / 2
}

// ---- Groups & tasks ----

// Monday-like palette - a new group gets a random color from here
export const groupColors = [
    '#579bfc', '#00c875', '#fdab3d', '#e2445c', '#a25ddc', '#ffcb00',
    '#037f4c', '#bb3354', '#ff642e', '#66ccff', '#784bd1', '#9cd326',
]

// A group's color. Groups saved without one (older boards, the demo data) get one picked from their id,
// so it stays the same on every visit instead of showing gray
export function getGroupColor(group) {
    if (group?.style?.color) return group.style.color
    const id = group?.id || ''
    let hash = 0
    for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
    return groupColors[hash % groupColors.length]
}

// The status and priority labels: [{ id, title, color }]. The backend defines them (GET /api/board/options);
// loadBoardOptions() fills these arrays before the app renders (index.jsx), so they can be read anywhere
export const statusOptions = []
export const priorityOptions = []

// Fills the same arrays, so every module that imported them sees the labels
export async function loadBoardOptions() {
    try {
        const options = await service.getBoardOptions()
        statusOptions.splice(0, statusOptions.length, ...options.statusOptions)
        priorityOptions.splice(0, priorityOptions.length, ...options.priorityOptions)
    } catch (err) {
        console.error('Could not load the status and priority labels', err)
    }
}

const EMPTY_STATUS = { id: '', title: '', color: '#c4c4c4' }

export const columnTypeOptions = [
    'status',
    'date',
    'text',
    'files',
    'priority',
    'timeline',
    'number',
    // 'timeline'
]

// The column types the table has a cell for (same list as getDynamicClassName in TaskList / TaskPreview / GroupPreview).
// The others (timeline) aren't drawn yet
const SHOWN_COLUMN_TYPES = ['status', 'labels', 'priority', 'date', 'text', 'files', 'number', 'members','timeline','people']

export function getStatusOption(statusId) {
    return statusOptions.find(option => option.id === statusId) || EMPTY_STATUS
}

// How many of the tasks have each label - for the progress bar under a label column (LabelSummary).
// getLabelSummary(group.tasks, 'status', statusOptions) -> [{ id, title, color, count }]
// In the labels' order, only labels that are used, and the tasks with no label last (id '', grey) - like monday
export function getLabelSummary(tasks, columnId, options) {
    const countById = tasks.reduce((acc, task) => {
        const labelId = options.some(option => option.id === task.values[columnId]) ? task.values[columnId] : ''
        acc[labelId] = (acc[labelId] || 0) + 1
        return acc
    }, {})

    return [...options, EMPTY_STATUS]
        .filter(option => countById[option.id])
        .map(option => ({ ...option, count: countById[option.id] }))
}

export function getNumbersSum(tasks, columnId) {
    const numberSum = tasks.reduce((acc, task) => {
        const currNum = task.values[columnId]
        acc = currNum ? acc + +currNum : acc + 0
        return acc
    }, 0)

    return numberSum
}

// The board's columns that the table shows, in their order - the column drag and drop counts its places in this list
export function getShownColumns(columns) {
    return columns.filter(column => SHOWN_COLUMN_TYPES.includes(column.type))
}

// The open board's task filter (the toolbar's search) - filtered here in the frontend, the board is already loaded.
// shownTaskIds: tasks shown even when they don't match ("Bring it back" on a task added while searching)
export function getDefaultTaskFilter() {
    return { txt: '', shownTaskIds: [] }
}

// Only for showing - never save its result, the hidden tasks would be lost
export function filterTasks(tasks, taskFilterBy, board) {
    return tasks.filter(task => isTaskShown(task, taskFilterBy, board))
}

// Like monday: the search text is looked for in the title and in what every cell shows, not case sensitive
export function isTaskShown(task, taskFilterBy, board) {
    const txt = taskFilterBy.txt.trim().toLowerCase()
    if (!txt || taskFilterBy.shownTaskIds.includes(task.id)) return true
    return _getTaskTexts(task, board).some(taskTxt => taskTxt.toLowerCase().includes(txt))
}

function _getTaskTexts(task, board) {
    const cellTexts = getShownColumns(board.columns)
        .flatMap(column => _getCellTexts(column.type, task.values[column.id], board))
    return [task.title, ...cellTexts]
}

function _getCellTexts(type, value, board) {
    if (value === undefined || value === null || value === '') return []
    switch (type) {
        case 'status': return [getStatusOption(value).title]
        case 'priority': return [priorityOptions.find(option => option.id === value)?.title || '']
        case 'labels': return [board.labels.find(label => label.id === value)?.title || '']
        case 'date': return [formatDate(value)]
        case 'members': return board.members.filter(member => value.includes(member._id)).map(member => member.fullname)
        case 'files': return value.map(file => file.name)
        default: return [String(value)] // text, number
    }
}

// ---- Sort ----
// Like monday, each view has its own sort: rules [{ id, columnId, dir: 'asc' | 'desc' }], the first rule first.
// A rule with no column yet (just added in the Sort menu) sorts nothing.
// The view's saved sort is view.sortBy; a sort not saved yet lives in the store (taskSortBy, by view id)

export const SORT_TITLE_ID = 'title' // the Name column - the task's title isn't one of board.columns

export function getEmptySortRule() {
    return { id: makeId(), columnId: '', dir: 'asc' }
}

export function getViewSortBy(view, taskSortBy) {
    return taskSortBy[view.id] || view.sortBy || []
}

export function getActiveSortRules(sortBy) {
    return sortBy.filter(rule => rule.columnId)
}

// The columns a sort can use: Name, then the board's columns
export function getSortColumns(board) {
    return [{ id: SORT_TITLE_ID, type: 'title', title: 'Name' }, ...board.columns]
}

// Only for showing - the tasks' own order (pos) never changes. Empty values go last in both orders.
// getTask: for lists of something else that has a task ({ task, group } Kanban cards)
export function sortTasks(items, sortBy, board, getTask = item => item) {
    const rules = getActiveSortRules(sortBy)
        .map(rule => ({ ...rule, column: getSortColumns(board).find(column => column.id === rule.columnId) }))
        .filter(rule => rule.column)
    if (!rules.length) return items

    return items
        .map(item => ({ item, sortValues: rules.map(({ column }) => _getSortValue(getTask(item), column, board)) }))
        .sort((item1, item2) => {
            for (let idx = 0; idx < rules.length; idx++) {
                const diff = _compareSortValues(item1.sortValues[idx], item2.sortValues[idx], rules[idx].dir)
                if (diff) return diff
            }
            return 0
        })
        .map(({ item }) => item)
}

function _compareSortValues(value1, value2, dir) {
    const isEmpty1 = value1 === null
    const isEmpty2 = value2 === null
    if (isEmpty1 || isEmpty2) return isEmpty1 - isEmpty2
    const diff = typeof value1 === 'string' ? value1.localeCompare(value2, undefined, { numeric: true }) : value1 - value2
    return dir === 'desc' ? -diff : diff
}

// What a cell sorts by: labels by their place in the column's options, people by name, dates by time.
// null is an empty cell
function _getSortValue(task, column, board) {
    if (column.type === 'title') return task.title || null
    const value = task.values[column.id]
    if (value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length)) return null
    switch (column.type) {
        case 'status':
        case 'priority':
        case 'labels': {
            const idx = getLabelOptions(column, board).findIndex(option => option.id === value)
            return idx === -1 ? null : idx
        }
        case 'members': return _getCellTexts('members', value, board).sort()[0] || null
        case 'date': return new Date(value).getTime()
        case 'number': return +value
        case 'files': return value.length
        default: return String(value)
    }
}

export function getEmptyGroup() {
    return {
        id: 'g' + makeId(),
        title: 'New Group',
        archivedAt: null,
        style: { color: groupColors[getRandomIntInclusive(0, groupColors.length - 1)] },
        tasks: [],
    }
}

export function getEmptyTask(title = '', board) {
    return {
        id: 'c' + makeId(),
        title,
        values: _getEmptyColumnValues(board.columns),
        description: '',
        byMember: null,
        comments: [],
        checklists: [],
        style: {},
    }
}

function filterBoardsByView(boards, view) {
    if (!boards.length) return

    let filteredBoards = [...boards]

    switch (view) {
        case 'favorites':
            filteredBoards = boards.filter(board => board.isStarred)
            break
        case 'worskpace':
            break;
    }
    return filteredBoards
}
// The boards page filter (BoardIndex) - query() in both services takes it
function getDefaultFilter() {
    return { txt: '', isStarred: false }
}

function removeColumnFromBoard(board, colId) {
    const updatedBoard = JSON.parse(JSON.stringify(board))
    console.log('updatedBoard before', updatedBoard)

    updatedBoard.columns = updatedBoard.columns.filter(column => column.id !== colId)
    updatedBoard.groups = updatedBoard.groups.map(group => {
        return {
            ...group,
            tasks: group.tasks.map(task => {
                console.log('task.values', task.values)
                const newTask = { ...task }
                delete newTask.values[colId]
                console.log('newTask.values', newTask.values)
                return newTask
            })
        }
    })
    return updatedBoard
}




function addColumnToBoard(board, column) {
    const updatedBoard = JSON.parse(JSON.stringify(board))

    const colId = 'col' + makeId()
    updatedBoard.columns = [
        ...updatedBoard.columns,
        {
            "id": colId,
            "type": column.type,
            "title": column.title || _getDefaultColumnTitle(column.type),
            "isVisible": true,
            "width": 150
        },
    ]
    updatedBoard.groups = board.groups.map(group => {
        return {
            ...group,
            tasks: group.tasks.map(task => {
                const newTask = {
                    ...task,
                    values: {
                        ...task.values,
                        [colId]: _getDefaultColumnValues(column.type)
                    }
                }
                return newTask
            })
        }
    })

    return updatedBoard


}

function getColumnTypes(filterBy) {
    let filteredTypes = COLUMN_TYPES
    if (filterBy && filterBy!=='') {
        const regExp = new RegExp(filterBy, 'i')
        filteredTypes = COLUMN_TYPES.filter(col => regExp.test(col.title))
    }

    return filteredTypes
}

function _getDefaultColumnValues(columnType) {
    const defaultValByType = {
        status: '',
        date: '',
        text: '',
        members: [],
        files: [],
        priority: '',
        people:[],
        // One label id, like status (the board's labels)
        labels: '',
        timeline: { startDate: null, endDate: null }
    }
    return defaultValByType[columnType]
}

function _getDefaultColumnTitle(columnType) {
    const defaultTitleByType = {
        status: 'Status',
        date: 'Date',
        text: 'Text',
        members: 'Owner',
        files: 'Files',
        priority: 'Priority',
        timeline: 'Timeline',
        number: 'Numbers',
        people:'People'
    }
    return defaultTitleByType[columnType]
}

function _getEmptyColumnValues(columns) {
    const values = columns.reduce((acc, col) => {
        console.log('col', col)
        console.log('acc', acc)
        acc[col.id] = _getDefaultColumnValues(col.type)
        return acc
    }, {})

    return values
}

const service = (VITE_LOCAL === 'true') ? local : remote
export const boardService = {
    removeColumnFromBoard,
    getEmptyBoard,
    getEmptyGroup,
    getEmptyTask,
    filterBoardsByView,
    getDefaultFilter,
    addColumnToBoard,
    getColumnTypes,
    ...service
}

// Easy access to this service from the dev tools console
// when using script - dev / dev:local

if (DEV) window.boardService = boardService
