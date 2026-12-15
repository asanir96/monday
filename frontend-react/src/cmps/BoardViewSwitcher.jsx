import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { getBoardViews } from '../services/board'
import { Popover } from './Popover'
import { Icon } from './Icon'

// Replaces the view tabs while the header is collapsed: the open view's name, listing the views
export function BoardViewSwitcher({ board, activeView }) {
    const navigate = useNavigate()
    const views = getBoardViews(board)
    const [isOpen, setIsOpen] = useState(false)

    // Same urls as the tabs (BoardViewTabs): the first view is the board's own url
    function onSelectView(view, idx) {
        setIsOpen(false)
        navigate(idx === 0 ? `/board/${board._id}` : `/board/${board._id}/views/${view.id}`)
    }

    return (
        <Popover
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            className="view-switcher-menu"
            trigger={
                <button
                    className={`btn-view-switcher${isOpen ? ' is-open' : ''}`}
                    onClick={() => setIsOpen(isOpen => !isOpen)}
                    aria-haspopup="menu"
                    aria-expanded={isOpen}
                >
                    <Icon name={activeView.type} section="menu" />
                    <span className="view-name">{activeView.title}</span>
                    <Icon name="chevronDown" section="boardHeader" className="switcher-arrow" />
                </button>
            }
        >
            <div className="menu-section">
                {views.map((view, idx) => (
                    <button
                        key={view.id}
                        className={`menu-item${view.id === activeView.id ? ' is-selected' : ''}`}
                        onClick={() => onSelectView(view, idx)}
                    >
                        <Icon name={view.type} section="menu" />
                        {view.title}
                    </button>
                ))}
            </div>
        </Popover>
    )
}
