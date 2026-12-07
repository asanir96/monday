
import { storageService } from '../async-storage.service'
import { getEmptyBoard } from '.'
// import demoBoards from '../../assets/data/board.json'
import demoBoards from '../../assets/data/demo-board.json'
import { userService } from '../user'

const STORAGE_KEY = 'board'
_createBoards()

export const boardService = {
    query,
    getById,
    save,
    remove,
}
window.bs = boardService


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