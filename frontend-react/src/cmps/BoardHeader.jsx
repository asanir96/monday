import { useEffect, useState } from 'react'

import { useBoardCrud } from '../customHooks/useBoardCrud'
import { updateBoardOptimistic } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { BoardActions } from './BoardActions'

import { BoardInfo } from './BoardInfo'
import { BoardMembers } from './BoardMembers'
import { BoardToolbar } from './BoardToolbar'
import { BoardViewTabs } from './BoardViewTabs'
import { Icon } from './Icon'
import { Popover } from './Popover'

// Board header - title + actions row, view tabs, toolbar
export function BoardHeader({ board, activeView, onToggleViewSettings }) {
    // The title opens the board-info popup (name editing and the favorite star live there, as in monday)
    const [isInfoOpen, setIsInfoOpen] = useState(false)
    // "Rename board" in the options menu opens that popup with the name already being edited
    const [isRenaming, setIsRenaming] = useState(false)
    const [isOptionsOpen, setIsOptionsOpen] = useState(false)
    const { onRemoveBoard } = useBoardCrud()
    // The arrow at the toolbar's end folds the view tabs away, like monday's. Remembered per board in this browser
    const [isCollapsed, setIsCollapsed] = useState(() => loadIsCollapsed(board._id))

    // Another board opened in the same header: show it the way it was left
    useEffect(() => {
        setIsCollapsed(loadIsCollapsed(board._id))
    }, [board._id])

    function onToggleCollapsed() {
        const isNowCollapsed = !isCollapsed
        setIsCollapsed(isNowCollapsed)
        saveIsCollapsed(board._id, isNowCollapsed)
    }

    function onStartRename() {
        setIsOptionsOpen(false)
        setIsRenaming(true)
        setIsInfoOpen(true)
    }

    // Quietly, like the star in the title popup (BoardInfo): a "Board updated" message would cover these buttons
    async function onStarToggle() {
        setIsOptionsOpen(false)
        try {
            await updateBoardOptimistic({ ...board, isStarred: !board.isStarred })
        } catch (err) {
            showErrorMsg('Cannot update board')
        }
    }

    async function onDeleteBoard(boardId) {
        setIsOptionsOpen(false)
        if (!confirm(`Delete board "${board.title}"?`)) return
        try {
            await onRemoveBoard(boardId)
        } catch (err) {
            // onRemoveBoard already showed the error
        }
    }

    return (
        <header className={`board-header full${isCollapsed ? ' collapsed' : ''}`}>
            <div className="info-row">
                <div className="board-info">
                    <Popover
                        isOpen={isInfoOpen}
                        onClose={() => {
                            setIsInfoOpen(false)
                            setIsRenaming(false)
                        }}
                        className="board-info-popover"
                        animation="expand"
                        trigger={
                            <h1 className="board-title-heading">
                                <button
                                    className={`board-title-container${isInfoOpen ? ' is-open' : ''}`}
                                    onClick={() => setIsInfoOpen(isOpen => !isOpen)}
                                    aria-haspopup="dialog"
                                    aria-expanded={isInfoOpen}
                                >
                                    <span className="board-title">{board.title}</span>
                                    <Icon name="chevronDown" section="boardHeader" className="title-arrow" />
                                </button>
                            </h1>
                        }
                    >
                        <BoardInfo board={board} isRenaming={isRenaming} onRenameEnd={() => setIsRenaming(false)} />
                    </Popover>
                </div>

                <div className="header-actions">
                    {/* Not working yet - visual only for now */}
                    <button className="btn-board-text" title="Integrate">
                        <Icon name="integrate" section="boardHeader" />
                        <span className="btn-label">Integrate</span>
                    </button>
                    <button className="btn-board-text" title="Automate">
                        <Icon name="automate" section="boardHeader" />
                        <span className="btn-label">Automate</span>
                    </button>
                    <button className="btn-board-icon btn-discussion" title="Updates">
                        <Icon name="discussionBubble" section="boardHeader" />
                    </button>

                    <BoardMembers board={board} />

                    <Popover
                        isOpen={isOptionsOpen}
                        onClose={() => setIsOptionsOpen(false)}
                        className="board-options-menu"
                        trigger={
                            <button
                                className={`btn-board-icon btn-more${isOptionsOpen ? ' is-open' : ''}`}
                                title="Options"
                                onClick={() => setIsOptionsOpen(isOpen => !isOpen)}
                                aria-haspopup="menu"
                                aria-expanded={isOptionsOpen}
                            >
                                <Icon name="more" section="boardHeader" />
                            </button>
                        }
                    >
                        <BoardActions
                            board={board}
                            title="Board options"
                            onStartEdit={onStartRename}
                            onStarToggle={onStarToggle}
                            onRemoveBoard={onDeleteBoard} />
                    </Popover>
                </div>
            </div>

            {/* Collapsed, the tabs make way: the toolbar row shows the open view's name instead (BoardViewSwitcher) */}
            {!isCollapsed && <BoardViewTabs board={board} activeView={activeView} />}

            <BoardToolbar
                board={board}
                activeView={activeView}
                onToggleViewSettings={onToggleViewSettings}
                isHeaderCollapsed={isCollapsed}
                onToggleHeaderCollapsed={onToggleCollapsed} />
        </header>
    )
}

// localStorage, so it survives a reload (monday keeps it the same way, per board)
const COLLAPSED_KEY_PREFIX = 'boardHeaderCollapsed_'

function loadIsCollapsed(boardId) {
    return localStorage.getItem(COLLAPSED_KEY_PREFIX + boardId) === 'true'
}

function saveIsCollapsed(boardId, isCollapsed) {
    if (isCollapsed) localStorage.setItem(COLLAPSED_KEY_PREFIX + boardId, 'true')
    else localStorage.removeItem(COLLAPSED_KEY_PREFIX + boardId)
}
