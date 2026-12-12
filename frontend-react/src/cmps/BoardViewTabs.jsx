import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { getBoardViews, getEmptyView, viewTypeOptions } from '../services/board'
import { addView, updateView, removeView } from '../store/actions/board.actions'
import { showErrorMsg, showSuccessMsg } from '../services/event-bus.service'
import { Popover } from './Popover'
import { Icon } from './Icon'

// The board's view tabs (Main table, Kanban...) and the "+" that adds a view, like monday.
// The first view is the board's own url, the others are /board/:boardId/views/:viewId
export function BoardViewTabs({ board, activeView }) {
    const navigate = useNavigate()
    const views = getBoardViews(board)
    const [menuViewId, setMenuViewId] = useState(null)
    const [renamingViewId, setRenamingViewId] = useState(null)
    const [isAddMenuOpen, setIsAddMenuOpen] = useState(false)

    function getViewUrl(view, idx) {
        return idx === 0 ? `/board/${board._id}` : `/board/${board._id}/views/${view.id}`
    }

    async function onAddView(type) {
        setIsAddMenuOpen(false)
        const view = getEmptyView(type)
        try {
            await addView(view)
            navigate(getViewUrl(view, views.length))
        } catch (err) {
            showErrorMsg('Cannot add view')
        }
    }

    async function onRenameView(view, ev) {
        setRenamingViewId(null)
        const title = ev.target.value.trim()
        if (!title || title === view.title) return
        try {
            await updateView({ ...view, title })
        } catch (err) {
            showErrorMsg('Cannot rename view')
        }
    }

    // Like monday: no confirm, the board goes back to its first view
    async function onRemoveView(viewId) {
        setMenuViewId(null)
        const viewsLeft = views.filter(view => view.id !== viewId)
        try {
            if (viewId === activeView.id) navigate(getViewUrl(viewsLeft[0], 0))
            await removeView(viewId)
            showSuccessMsg('View deleted successfully')
        } catch (err) {
            showErrorMsg('Cannot delete view')
        }
    }

    function onStartRename(viewId) {
        setMenuViewId(null)
        setRenamingViewId(viewId)
    }

    function onRenameKeyDown(ev) {
        if (ev.key === 'Enter') ev.target.blur()
        if (ev.key === 'Escape') setRenamingViewId(null)
    }

    return (
        <nav className="board-view-tabs">
            <ul className="tab-list">
                {views.map((view, idx) => (
                    <li key={view.id} className={`view-tab${view.id === activeView.id ? ' selected' : ''}`}>
                        {view.id === renamingViewId
                            ? <input
                                className="tab-name-input"
                                defaultValue={view.title}
                                autoFocus
                                onFocus={ev => ev.target.setSelectionRange(ev.target.value.length, ev.target.value.length)}
                                onBlur={ev => onRenameView(view, ev)}
                                onKeyDown={onRenameKeyDown} />
                            : <Link className="tab-name" to={getViewUrl(view, idx)}>{view.title}</Link>}

                        <Popover
                            isOpen={menuViewId === view.id}
                            onClose={() => setMenuViewId(null)}
                            className="view-tab-menu"
                            animation="expand"
                            trigger={
                                <button className="btn-tab-menu" title="View options" onClick={() => setMenuViewId(view.id)}>
                                    <span className="glyph glyph-ellipsis" aria-hidden="true" />
                                </button>
                            }
                        >
                            <div className="menu-section">
                                <button className="menu-item" onClick={() => onStartRename(view.id)}>
                                    <Icon name="edit" section="menu" />
                                    Rename view
                                </button>
                            </div>
                            {views.length > 1 && (
                                <div className="menu-section">
                                    <button className="menu-item" onClick={() => onRemoveView(view.id)}>
                                        <Icon name="delete" section="menu" />
                                        Delete view
                                    </button>
                                </div>
                            )}
                        </Popover>
                    </li>
                ))}

                <li>
                    <Popover
                        isOpen={isAddMenuOpen}
                        onClose={() => setIsAddMenuOpen(false)}
                        className="add-view-menu"
                        animation="expand"
                        trigger={
                            <button className="btn-add-view" title="Add view" onClick={() => setIsAddMenuOpen(isOpen => !isOpen)}>
                                <span className="glyph glyph-plus" aria-hidden="true" />
                            </button>
                        }
                    >
                        <div className="menu-section">
                            <h4 className="menu-title">Board views</h4>
                            {viewTypeOptions.map(option => (
                                <button key={option.type} className="menu-item" onClick={() => onAddView(option.type)}>
                                    <Icon name={option.type} section="menu" />
                                    {option.title}
                                </button>
                            ))}
                        </div>
                    </Popover>
                </li>
            </ul>
        </nav>
    )
}
