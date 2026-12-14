import { useEffect, useState } from 'react'
import { Outlet, useMatch, useNavigate, useParams } from 'react-router'
import { useSelector } from 'react-redux'

import { loadBoard, resetTaskSortBy, setTaskFilterBy } from '../store/actions/board.actions'
import { getBoardViews, getDefaultTaskFilter } from '../services/board'
import { showErrorMsg } from '../services/event-bus.service'
import { socketService, SOCKET_EVENT_BOARD_REMOVED } from '../services/socket.service'
import { BoardHeader } from '../cmps/BoardHeader'
import { BoardAssistant } from '../cmps/BoardAssistant'
import { GroupList } from '../cmps/GroupList'
import { KanbanBoard } from '../cmps/KanbanBoard'
import { KanbanSettings } from '../cmps/KanbanSettings'
import { MondayImg } from '../cmps/MondayImg'

export function BoardDetails() {
    const { boardId } = useParams()
    const navigate = useNavigate()
    const board = useSelector(storeState => storeState.boardModule.board)
    // A child route's param - BoardDetails' own useParams doesn't see it
    const viewId = useMatch('/board/:boardId/views/:viewId/*')?.params.viewId
    const [isViewSettingsOpen, setIsViewSettingsOpen] = useState(false)

    useEffect(() => {
        setIsViewSettingsOpen(false)
    }, [boardId, viewId])

    useEffect(() => {
        // Set when the user leaves this board before its load finished - a late failure is then ignored
        let isLeft = false

        // A search (and a sort not saved to its view) belongs to one board - opening another board starts without it
        setTaskFilterBy(getDefaultTaskFilter())
        resetTaskSortBy()
        onLoadBoard()

        async function onLoadBoard() {
            try {
                await loadBoard(boardId)
            } catch (err) {
                if (isLeft) return
                // The board doesn't exist (deleted, or an old link) - go back to the boards page
                showErrorMsg('Board not found')
                navigate('/board', { replace: true })
            }
        }

        return () => { isLeft = true }
    }, [boardId])

    // Live changes: while this board is open the server sends us its changes (see listenToBoardSocketEvents).
    // Deleted by someone, or we were removed from it - it can't stay on the screen
    useEffect(() => {
        socketService.watchBoard(boardId)

        function onBoardRemoved(removedBoardId) {
            if (removedBoardId !== boardId) return
            showErrorMsg('This board was deleted, or you were removed from it')
            navigate('/board', { replace: true })
        }
        socketService.on(SOCKET_EVENT_BOARD_REMOVED, onBoardRemoved)

        return () => {
            socketService.off(SOCKET_EVENT_BOARD_REMOVED, onBoardRemoved)
            socketService.unwatchBoard()
        }
    }, [boardId])

    // The store may still hold the previously open board - never show it under this board's url
    if (!board || board._id !== boardId) return <div className='loader-container'><MondayImg section="main-loader" name="loader" className='monday-loader' /></div>

    // An unknown view (deleted, or an old link) shows the first one
    const views = getBoardViews(board)
    const activeView = views.find(view => view.id === viewId) || views[0]
    const isKanban = activeView.type === 'kanban'

    return (
        <section className="board-details">
            <BoardHeader
                board={board}
                activeView={activeView}
                onToggleViewSettings={() => setIsViewSettingsOpen(isOpen => !isOpen)} />

            {isKanban
                ? <KanbanBoard board={board} view={activeView} />
                : <GroupList board={board} view={activeView} />}

            {/* monday's AI bar, over the bottom of the board. A new chat on each board */}
            <div className="board-assistant-dock">
                <BoardAssistant key={board._id} boardId={board._id} />
            </div>

            {isKanban && isViewSettingsOpen && (
                <KanbanSettings board={board} view={activeView} onClose={() => setIsViewSettingsOpen(false)} />
            )}

            {/* The open task's side panel (/board/:boardId/task/:taskId) - empty on the board's own url */}
            <Outlet />
        </section>
    )
}
