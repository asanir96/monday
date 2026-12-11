import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'

import { loadIndexBoards, setIndexFilterBy } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { useBoardCrud } from '../customHooks/useBoardCrud'
import { BoardTable } from '../cmps/BoardTable'
import { BoardFilter } from '../cmps/BoardFilter'
import { MondayImg } from '../cmps/MondayImg'
// "Manage your boards" page (/board): list, filter, create, rename, delete and open boards
export function BoardIndex() {
    // This page's own list (not the sidebar's boards): only the boards that match filterBy
    const boards = useSelector(storeState => storeState.boardModule.indexBoards)
    const isAddingBoard = useSelector(storeState => storeState.boardModule.isAddingBoard)
    // This page's filter lives in the store (indexFilterBy), so it's still there after leaving the page and coming back.
    // BoardFilter changes it, and every change reloads the list
    const filterBy = useSelector(storeState => storeState.boardModule.indexFilterBy)
    const [isLoading, setIsLoading] = useState(true)
    const { onAddEmptyBoard, onUpdateBoard, onRemoveBoard } = useBoardCrud()
    const isIndexBoardsLoading = useSelector(storeState => storeState.boardModule.isIndexBoardsLoading)
    useEffect(() => {
        onLoadBoards(filterBy)
    }, [filterBy])

    // The board service filters (the backend, in remote mode)
    async function onLoadBoards(filterBy) {
        try {
            await loadIndexBoards(filterBy)
        } catch (err) {
            showErrorMsg('Cannot load boards')
        } finally {
            setIsLoading(false)
        }
    }

    function onRenameBoard(board, title) {
        onUpdateBoard({ ...board, title })
    }

    function onToggleStar(board) {
        onUpdateBoard({ ...board, isStarred: !board.isStarred })
    }

    function onDeleteBoard(board) {
        if (!confirm(`Delete board "${board.title}"?`)) return
        onRemoveBoard(board._id)
    }

    const isFiltered = !!filterBy.txt || filterBy.isStarred

    function getEmptyMsg() {
        if (filterBy.isStarred && filterBy.txt) return `No starred boards match "${filterBy.txt}"`
        if (filterBy.isStarred) return 'No starred boards yet - click a board\'s star to add it.'
        if (filterBy.txt) return `No boards match "${filterBy.txt}"`
        return 'No boards yet - create your first one.'
    }

    if (isIndexBoardsLoading) return <div className='loader-container'><MondayImg section="main-loader" name="loader" className='monday-loader' /></div>


    return (
        <section className="board-index">
            <header className="board-index-header">
                <div>
                    <h1>Boards</h1>
                    <p>All the boards in your workspace</p>
                </div>
                <button className="btn-new-board" onClick={onAddEmptyBoard} disabled={isAddingBoard}>
                    {isAddingBoard ? 'Adding...' : '+ New board'}
                </button>
            </header>

            <BoardFilter filterBy={filterBy} setFilterBy={setIndexFilterBy} />

            {isLoading && !boards.length
                ? <p className="board-index-msg">Loading boards...</p>
                : <BoardTable
                    boards={boards}
                    emptyMsg={getEmptyMsg()}
                    onRenameBoard={onRenameBoard}
                    onDeleteBoard={onDeleteBoard}
                    onToggleStar={onToggleStar} />
            }

            {!!boards.length && (
                <p className="board-index-count">
                    {boards.length === 1 ? '1 board' : `${boards.length} boards`}
                    {isFiltered && (boards.length === 1 ? ' matches the filter' : ' match the filter')}
                </p>
            )}
        </section>
    )
}
