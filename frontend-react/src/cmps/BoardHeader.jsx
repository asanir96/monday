import { useEffect, useState } from 'react'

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

    return (
        <header className={`board-header full${isCollapsed ? ' collapsed' : ''}`}>
            <div className="info-row">
                <div className="board-info">
                    <Popover
                        isOpen={isInfoOpen}
                        onClose={() => setIsInfoOpen(false)}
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
                        <BoardInfo board={board} />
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

                    <button className="btn-board-icon btn-more" title="Options">
                        <Icon name="more" section="boardHeader" />
                    </button>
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
