import { httpService } from '../http.service'

export const boardService = {
    query,
    getById,
    save,
    remove,
    addTaskComment,
    removeTaskComment,
    getBoardOptions,
}

// -> { statusOptions, priorityOptions }
function getBoardOptions() {
    return httpService.get('board/options')
}

// filterBy: { txt, isStarred } -> GET /api/board?txt=...&isStarred=true (the backend filters)
async function query(filterBy = {}) {
    const params = {}
    if (filterBy.txt) params.txt = filterBy.txt
    if (filterBy.isStarred) params.isStarred = true
    return httpService.get(`board`, params)
}

function getById(boardId) {
    return httpService.get(`board/${boardId}`)
}

async function remove(boardId) {
    return httpService.delete(`board/${boardId}`)
}

// Groups, tasks and columns are all saved by sending the whole board (PUT)
async function save(board) {
    var savedBoard
    if (board._id) {
        savedBoard = await httpService.put(`board/${board._id}`, board)
    } else {
        savedBoard = await httpService.post('board', board)
    }
    return savedBoard
}

// A task's updates (comments) - saved by the server.
// Add returns { comment, rev }, remove returns { commentId, rev } - rev: the board's version after the change
function addTaskComment(boardId, taskId, txt) {
    return httpService.post(`board/${boardId}/task/${taskId}/comment`, { txt })
}

function removeTaskComment(boardId, taskId, commentId) {
    return httpService.delete(`board/${boardId}/task/${taskId}/comment/${commentId}`)
}
