
import { storageService } from '../async-storage.service'
import { getEmptyBoard } from '.'
import { makeId } from '../util.service'
import { userService } from '../user'
// import demoBoards from '../../assets/data/board.json'
import demoBoards from '../../assets/data/demo-board.json'
import { COLUMN_TYPES } from './column-types'
const STORAGE_KEY = 'board'
_createBoards()

export const boardService = {
    query,
    getById,
    save,
    remove,
    addTaskComment,
    removeTaskComment,
    getBoardOptions,
}
window.bs = boardService

// Local mode has no backend, so this stands in for the backend's api/board/board.options.js - keep it in step
async function getBoardOptions() {
    return {
        statusOptions: [
            { id: 'done', title: 'Done', color: '#00c875' },
            { id: 'workingOnIt', title: 'Working on it', color: '#fdab3d' },
            { id: 'inProgress', title: 'In progress', color: '#579bfc' },
            { id: 'stuck', title: 'Stuck', color: '#df2f4a' },
            { id: 'notStarted', title: 'Not started', color: '#797e93' },
        ],
        priorityOptions: [
            { id: 'critical', title: 'Critical', color: '#333333' },
            { id: 'high', title: 'High', color: '#401694' },
            { id: 'medium', title: 'Medium', color: '#5559df' },
            { id: 'low', title: 'Low', color: '#579bfc' },
        ],
    }
}


// Same filter as the backend: title text (not case sensitive) and starred only
async function query(filterBy = {}) {
    const loggedinUser = userService.getLoggedinUser()

    var boards = await storageService.query(STORAGE_KEY)
    const txt = (filterBy.txt || '').trim().toLowerCase()
    if (txt) boards = boards.filter(board => board.title.toLowerCase().includes(txt))
    if (filterBy.isStarred) boards = boards.filter(board => board.isStarred)
    if (loggedinUser && !loggedinUser.isAdmin) boards = boards.filter(board => board.members.find(member => member._id === loggedinUser._id))
    return boards
}

async function getById(boardId) {
    const loggedinUser = userService.getLoggedinUser()
    const board = await storageService.get(STORAGE_KEY, boardId)

    if (loggedinUser && !loggedinUser.isAdmin && !_isMemberOfBoard(board, loggedinUser)) throw new Error('Not authorized')

    return board
}

async function remove(boardId) {
    // throw new Error('Nope')
    await storageService.remove(STORAGE_KEY, boardId)
}

async function save(board) {
    var savedBoard
    if (board._id) {
        savedBoard = await storageService.put(STORAGE_KEY, board)
    } else {
        savedBoard = await storageService.post(STORAGE_KEY, board)
    }
    return savedBoard
}

// A task's updates (comments) - like the server does it (no activity log in local mode)
async function addTaskComment(boardId, taskId, txt) {
    const board = await getById(boardId)
    const task = _findTask(board, taskId)
    if (!task) throw new Error('No such task')
    const loggedinUser = userService.getLoggedinUser()
    const comment = {
        id: 'm' + makeId(),
        txt,
        createdAt: Date.now(),
        byMember: loggedinUser
            ? { _id: loggedinUser._id, fullname: loggedinUser.fullname, imgUrl: loggedinUser.imgUrl || '' }
            : { _id: '', fullname: 'Guest', imgUrl: '' },
    }
    task.comments = [...(task.comments || []), comment]
    await storageService.put(STORAGE_KEY, board)
    // The same shape as the server's answer (no rev - local mode has no other users to keep in sync)
    return { comment }
}

async function removeTaskComment(boardId, taskId, commentId) {
    const board = await getById(boardId)
    const task = _findTask(board, taskId)
    if (!task) throw new Error('No such task')
    task.comments = (task.comments || []).filter(comment => comment.id !== commentId)
    await storageService.put(STORAGE_KEY, board)
    return { commentId }
}

function _findTask(board, taskId) {
    return board.groups.flatMap(group => group.tasks).find(task => task.id === taskId)
}

function _createBoards() {
    const boards = JSON.parse(localStorage.getItem(STORAGE_KEY))
    console.log('boards', boards)
    if (!boards || !boards.length) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(demoBoards))
    }
}

function _isMemberOfBoard(board, user) {
    const member = board.members.find(member => member._id === user._id)
    return !!member
}

