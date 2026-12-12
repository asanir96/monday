import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useSelector } from 'react-redux'

import { getShownColumns, getGroupColor } from '../services/board'
import { updateTask } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { findTask } from './TaskDetails'
import { InlineEdit } from './InlineEdit'
import { DynamicColumn } from './DynamicColumn'
import { TaskTabs } from './TaskTabs'
import { Icon } from './Icon'

// A Kanban card's task, like monday: a centered popup with the task's values on the left and the
// same tabs as the table's side panel on the right. /board/:boardId/views/:viewId/task/:taskId
export function TaskModal() {
    const { boardId, viewId, taskId } = useParams()
    const navigate = useNavigate()
    const board = useSelector(storeState => storeState.boardModule.board)
    const { task, group } = findTask(board, taskId)

    function onClose() {
        navigate(`/board/${boardId}/views/${viewId}`)
    }

    useEffect(() => {
        function onKeyDown(ev) {
            if (ev.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [boardId, viewId])

    useEffect(() => {
        if (!task) navigate(`/board/${boardId}/views/${viewId}`, { replace: true })
    }, [task])

    if (!task) return null

    async function onRenameTask(title) {
        try {
            await updateTask(group.id, { ...task, title })
        } catch (err) {
            showErrorMsg('Cannot rename item')
        }
    }

    async function onUpdateTaskField(column, value) {
        try {
            await updateTask(group.id, { ...task, values: { ...task.values, [column.id]: value } })
        } catch (err) {
            showErrorMsg(`Cannot update ${column.title}`)
        }
    }

    // Only a click on the backdrop itself closes it
    function onOverlayMouseDown(ev) {
        if (ev.target === ev.currentTarget) onClose()
    }

    return (
        <div className="task-modal-overlay" onMouseDown={onOverlayMouseDown}>
            <article className="task-modal">
                <button className="btn-close" title="Close" aria-label="Close" onClick={onClose}><Icon name="close" section="menu" /></button>

                <section className="task-values">
                    <InlineEdit className="task-modal-title" value={task.title} placeholder="Item name" onSave={onRenameTask} />
                    <p className="task-board">in → {board.title}</p>

                    <dl className="value-rows">
                        <div className="value-row">
                            <dt>Group</dt>
                            <dd className="group-value" style={{ '--group-color': getGroupColor(group) }}>{group.title}</dd>
                        </div>
                        <div className="value-row">
                            <dt>Name</dt>
                            <dd className="name-value"><InlineEdit value={task.title} placeholder="Item name" onSave={onRenameTask} /></dd>
                        </div>
                        {getShownColumns(board.columns).map(column => (
                            <div key={column.id} className="value-row">
                                <dt>{column.title}</dt>
                                <dd className={`cell-${column.type}`}>
                                    <DynamicColumn
                                        cmpType={column.type}
                                        options={board.labels}
                                        members={board.members}
                                        value={task.values[column.id]}
                                        emptyTitle="Not Started"
                                        onChange={value => onUpdateTaskField(column, value)} 
                                        groupStyle={group.style}/>
                                </dd>
                            </div>
                        ))}
                    </dl>
                </section>

                <TaskTabs task={task} />
            </article>
        </div>
    )
}
