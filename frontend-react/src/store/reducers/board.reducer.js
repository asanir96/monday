import { boardService, getDefaultTaskFilter } from '../../services/board'

export const SET_BOARDS = 'SET_BOARDS'
export const SET_BOARD = 'SET_BOARD'
export const REMOVE_BOARD = 'REMOVE_BOARD'
export const ADD_BOARD = 'ADD_BOARD'
export const UPDATE_BOARD = 'UPDATE_BOARD'
export const ADD_BOARD_MSG = 'ADD_BOARD_MSG'
export const SET_IS_ADDING_BOARD = 'SET_IS_ADDING_BOARD'
export const SET_SIDEBAR_VIEW = ' SET_SIDEBAR_VIEW'
export const SET_FILE_UPLOAD_PROGRESS = 'SET_FILE_UPLOAD_PROGRESS'
export const SET_CURR_UPLOADING_FILES = 'SET_CURR_UPLOADING_FILES'
export const SET_INDEX_BOARDS = 'SET_INDEX_BOARDS'
export const SET_BOARDS_FILTER_BY = 'SET_BOARDS_FILTER_BY'
export const SET_INDEX_FILTER_BY = 'SET_INDEX_FILTER_BY'
export const SET_TASK_FILTER_BY = 'SET_TASK_FILTER_BY'
export const SET_TASK_SORT_BY = 'SET_TASK_SORT_BY'
export const CLEAR_BOARDS = 'CLEAR_BOARDS'
export const IS_INDEX_BOARDS_LOADING = 'IS_INDEX_BOARDS_LOADING'
export const IS_SIDEBAR_BOARDS_LOADING = 'IS_SIDEBAR_BOARDS_LOADING'
// Two board lists, each with its own filter. Both filters go to the same backend query (GET /api/board),
// so filtering one list never changes the other
const initialState = {
    // The sidebar's list, and its filter
    boards: [],
    boardsFilterBy: boardService.getDefaultFilter(),
    // The boards page's list (BoardIndex), and its filter
    indexBoards: [],
    indexFilterBy: boardService.getDefaultFilter(),
    // The open board, and the filter for its tasks (filtered in the frontend - see GroupList)
    board: null,
    taskFilterBy: getDefaultTaskFilter(),
    // The open board's sorts that aren't saved to their view yet: { viewId: sortBy } (see getViewSortBy)
    taskSortBy: {},
    isAddingBoard: false,
    sidebarView: 'workspace',
    fileUploadProgress: null,
    currUploadingFiles: [],
    isIndexBoardsLoading: false,
    isSidebarBoardsLoading: false,
}

export function boardReducer(state = initialState, action) {
    var newState = state
    var boards
    var indexBoards
    switch (action.type) {
        case IS_INDEX_BOARDS_LOADING:
            newState = { ...state, isIndexBoardsLoading: action.isIndexBoardsLoading }
            break
        case IS_SIDEBAR_BOARDS_LOADING:
            newState = { ...state, isSidebarBoardsLoading: action.isSidebarBoardsLoading }
            break
        case CLEAR_BOARDS:
            newState = { ...state, indexBoards: [], boards: [] }
            break
        case SET_CURR_UPLOADING_FILES:
            newState = { ...state, currUploadingFiles: action.currUploadingFiles }
            break
        case SET_IS_ADDING_BOARD:
            newState = { ...state, isAddingBoard: action.isAddingBoard }
            break
        case SET_SIDEBAR_VIEW:
            newState = { ...state, sidebarView: action.sidebarView }
            break
        case SET_INDEX_BOARDS:
            newState = { ...state, indexBoards: action.indexBoards }
            break
        // filterBy can be partial ({ txt } alone), it's merged into the current filter
        case SET_BOARDS_FILTER_BY:
            newState = { ...state, boardsFilterBy: { ...state.boardsFilterBy, ...action.filterBy } }
            break
        case SET_INDEX_FILTER_BY:
            newState = { ...state, indexFilterBy: { ...state.indexFilterBy, ...action.filterBy } }
            break
        case SET_TASK_FILTER_BY:
            newState = { ...state, taskFilterBy: { ...state.taskFilterBy, ...action.filterBy } }
            break
        case SET_TASK_SORT_BY:
            return { ...state, taskSortBy: action.taskSortBy }
        case SET_BOARDS:
            newState = { ...state, boards: action.boards }
            break
        case SET_BOARD:
            newState = { ...state, board: action.board }
            break
        case REMOVE_BOARD:
            const lastRemovedboard = state.boards.find(board => board._id === action.boardId)
            boards = state.boards.filter(board => board._id !== action.boardId)
            // Every board change goes to both lists, so the boards page stays in sync with the sidebar
            indexBoards = state.indexBoards.filter(board => board._id !== action.boardId)
            newState = { ...state, boards, indexBoards, lastRemovedboard }
            break
        case ADD_BOARD:
            newState = { ...state, boards: [...state.boards, action.board], indexBoards: [...state.indexBoards, action.board] }
            break
        case UPDATE_BOARD:
            boards = state.boards.map(board => (board._id === action.board._id) ? action.board : board)
            indexBoards = state.indexBoards.map(board => (board._id === action.board._id) ? action.board : board)
            // Also refresh the open board, otherwise BoardDetails keeps showing the old one
            const board = (state.board?._id === action.board._id) ? action.board : state.board
            newState = { ...state, boards, indexBoards, board }
            break
        case ADD_BOARD_MSG:
            if (action.msg && state.board) {
                newState = { ...state, board: { ...state.board, msgs: [...state.board.msgs || [], action.msg] } }
                break
            }
        case SET_FILE_UPLOAD_PROGRESS:
            newState = { ...state, fileUploadProgress: action.fileUploadProgress }
            break
        default:
    }
    return newState
}

// unitTestReducer()

function unitTestReducer() {
    var state = initialState
    const board1 = { _id: 'b101', vendor: 'board ' + parseInt('' + Math.random() * 10), speed: 12, owner: null, msgs: [] }
    const board2 = { _id: 'b102', vendor: 'board ' + parseInt('' + Math.random() * 10), speed: 13, owner: null, msgs: [] }

    state = boardReducer(state, { type: SET_BOARDS, boards: [board1] })
    console.log('After SET_boardS:', state)

    state = boardReducer(state, { type: ADD_board, board: board2 })
    console.log('After ADD_board:', state)

    state = boardReducer(state, { type: UPDATE_board, board: { ...board2, vendor: 'Good' } })
    console.log('After UPDATE_board:', state)

    state = boardReducer(state, { type: REMOVE_BOARD, boardId: board2._id })
    console.log('After REMOVE_board:', state)

    state = boardReducer(state, { type: SET_BOARD, board: board1 })
    console.log('After SET_board:', state)

    const msg = { id: 'm' + parseInt('' + Math.random() * 100), txt: 'Some msg', by: { _id: 'u123', fullname: 'test' } }
    state = boardReducer(state, { type: ADD_board_MSG, boardId: board1._id, msg })
    console.log('After ADD_board_MSG:', state)
}

