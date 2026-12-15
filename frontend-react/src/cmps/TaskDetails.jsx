import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useSelector } from 'react-redux'

import { removeTask, updateTask } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { useResizablePanel } from '../customHooks/useResizablePanel'
import { InlineEdit } from './InlineEdit'
import { Popover } from './Popover'
import { TaskMembers } from './TaskMembers'
import { TaskTabs } from './TaskTabs'
import { Icon } from './Icon'

// The task's side panel (monday's "item card"). A nested route of BoardDetails: /board/:boardId/task/:taskId
// BoardDetails renders it in its <Outlet />, so the board stays on screen behind it.
export function TaskDetails() {
    const { boardId, taskId } = useParams()
    const navigate = useNavigate()
    const board = useSelector(storeState => storeState.boardModule.board)
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const { panelRef, width, handleProps } = useResizablePanel('taskDetailsWidth')

    // BoardDetails only renders us once this board is loaded, so the task is either here or doesn't exist
    const { task, group } = findTask(board, taskId)

    function onClose() {
        navigate(`/board/${boardId}`)
    }

    // Esc closes the panel - or only its menu, when that's open (the Popover does it).
    // Capture: runs before the Popover's own listener, while isMenuOpen still says what was open
    useEffect(() => {
        function onKeyDown(ev) {
            if (ev.key === 'Escape' && !isMenuOpen) onClose()
        }
        window.addEventListener('keydown', onKeyDown, true)
        return () => window.removeEventListener('keydown', onKeyDown, true)
    }, [boardId, isMenuOpen])

    // No such task (deleted, or a bad link) - close the panel
    useEffect(() => {
        if (!task) navigate(`/board/${boardId}`, { replace: true })
    }, [task])

    if (!task) return null

    // The people in the task's first people column (Owner)
    const ownerColumn = board.columns.find(column => column.type === 'members')
    const ownerIds = task.values?.[ownerColumn?.id] || []
    const hasOwners = board.members.some(member => ownerIds.includes(member._id))

    async function onRenameTask(title) {
        try {
            await updateTask(group.id, { ...task, title })
        } catch (err) {
            showErrorMsg('Cannot rename item')
        }
    }

    // The panel closes by itself once the task is gone (the effect above)
    async function onRemoveTask() {
        setIsMenuOpen(false)
        try {
            await removeTask(group.id, task.id)
        } catch (err) {
            showErrorMsg('Cannot delete item')
        }
    }

    return (
        <aside className="task-details" ref={panelRef} style={width ? { '--task-details-width': width + 'px' } : undefined}>
            {/* monday's draggable edge: shows on hover. The arrow keys move it too */}
            <div
                className="task-details-resizer"
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize item panel"
                tabIndex={0}
                {...handleProps}
            >
                <svg viewBox="0 0 8 18" fill="currentColor" aria-hidden="true">
                    {[2, 6.5, 11, 15.5].map(y => <g key={y}><circle cx="2" cy={y} r="1.2" /><circle cx="6" cy={y} r="1.2" /></g>)}
                </svg>
            </div>

            <header className="task-details-header">
                <button className="btn-close" title="Close" aria-label="Close" onClick={onClose}><Icon name="close" section="menu" /></button>

                <InlineEdit className="task-details-title" value={task.title} placeholder="Item name" onSave={onRenameTask} />

                <div className="task-details-actions">
                    {hasOwners && <div className="task-owners"><TaskMembers value={ownerIds} members={board.members} /></div>}
                    <Popover
                        isOpen={isMenuOpen}
                        onClose={() => setIsMenuOpen(false)}
                        className="task-details-menu"
                        animation="expand"
                        trigger={
                            <button
                                className={`btn-task-menu${isMenuOpen ? ' is-open' : ''}`}
                                title="Item actions"
                                aria-label="Item actions"
                                aria-haspopup="menu"
                                aria-expanded={isMenuOpen}
                                onClick={() => setIsMenuOpen(isOpen => !isOpen)}
                            >
                                <Icon name="more" section="boardHeader" />
                            </button>
                        }
                    >
                        <button className="menu-item" onClick={onRemoveTask}><Icon name="delete" section="menu" />Delete item</button>
                    </Popover>
                </div>
            </header>

            <TaskTabs task={task} />
        </aside>
    )
}

// Finds the task and the group it's in
export function findTask(board, taskId) {
    for (const group of board.groups) {
        const task = group.tasks.find(task => task.id === taskId)
        if (task) return { task, group }
    }
    return {}
}
