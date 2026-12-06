
import { storageService } from '../async-storage.service'
import { getEmptyBoard } from '.'
import { makeId } from '../util.service'
import { userService } from '../user'
// import demoBoards from '../../assets/data/board.json'
import demoBoards from '../../assets/data/demo-board.json'

const STORAGE_KEY = 'board'
_createBoards()

export const boardService = {
    query,
    getById,
    save,
    remove,
    addTaskComment,
    removeTaskComment,
}
window.bs = boardService


// Same filter as the backend: title text (not case sensitive) and starred only
async function query(filterBy = {}) {
    var boards = await storageService.query(STORAGE_KEY)
    const txt = (filterBy.txt || '').trim().toLowerCase()
    if (txt) boards = boards.filter(board => board.title.toLowerCase().includes(txt))
    if (filterBy.isStarred) boards = boards.filter(board => board.isStarred)
    return boards
}

function getById(boardId) {
    return storageService.get(STORAGE_KEY, boardId)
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
    return comment
}

async function removeTaskComment(boardId, taskId, commentId) {
    const board = await getById(boardId)
    const task = _findTask(board, taskId)
    if (!task) throw new Error('No such task')
    task.comments = (task.comments || []).filter(comment => comment.id !== commentId)
    await storageService.put(STORAGE_KEY, board)
    return commentId
}

function _findTask(board, taskId) {
    return board.groups.flatMap(group => group.tasks).find(task => task.id === taskId)
}

function _createBoards() {
    const boards = JSON.parse(localStorage.getItem(STORAGE_KEY))
    console.log('boards',boards)
    if (!boards || !boards.length) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(demoBoards))
    }
}