import { useState } from 'react'
import { Draggable } from '@hello-pangea/dnd'
import { Link, useNavigate } from 'react-router-dom'

import { updateTask, removeTask, updateBoardOptimistic } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { InlineEdit } from './InlineEdit'
import { DynamicColumn } from './DynamicColumn'
import { Popover } from './Popover'
import { Icon } from './Icon'
import { useSelector } from 'react-redux'
import { boardService, columnTypeOptions } from '../services/board'
// One task row. Title is editable, status, priority + due date have pickers; owner is display-only for now (picker comes later)
// idx: the task's place in its group - the drag and drop needs it
export function TaskPreview({ task, idx, groupId,groupStyle }) {
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const columns = useSelector(storedState => storedState.boardModule.board.columns)
    const board = useSelector(storedState => storedState.boardModule.board)
    const navigate = useNavigate()

    // Opens this task's side panel on its Files tab (the files cell's icons do this - the files are managed there)
    function onOpenFiles() {
        navigate(`/board/${board._id}/task/${task.id}`, { state: { tab: 'files' } })
    }

    async function onRenameTask(title) {
        try {
            await updateTask(groupId, { ...task, title })
        } catch (err) {
            showErrorMsg('Cannot rename item')
        }
    }

    // Used by the cell pickers: onUpdateTaskField('status', 'done')
    async function onUpdateTaskField(columnId, value) {
        try {
            await updateTask(groupId, { ...task, values: { ...task.values, [columnId]: value } })
        } catch (err) {
            const columnTitle = columns.find(column => column.id === columnId).title
            showErrorMsg(`Cannot update ${columnTitle}`)
        }
    }

    async function onRemoveTask() {
        setIsMenuOpen(false)
        try {
            await removeTask(groupId, task.id)
        } catch (err) {
            showErrorMsg('Cannot delete item')
        }
    }

    return (
        <Draggable draggableId={task.id} index={idx}>
            {(provided, snapshot) => (

                <tr
                    className={`task-row task-preview${snapshot.isDragging ? ' is-dragging' : ''}${snapshot.isDropAnimating ? ' is-dropping' : ''}`}
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    style={getDragStyle(provided.draggableProps.style, snapshot)}

                    {...provided.dragHandleProps}>

                    <td className="cell cell-actions">
                        <Popover
                            isOpen={isMenuOpen}
                            onClose={() => setIsMenuOpen(false)}
                            className="task-menu"
                            animation="expand"
                            trigger={
                                <button className="btn-icon" title="Item actions" onClick={() => setIsMenuOpen(isOpen => !isOpen)}>⋯</button>
                            }
                        >

                            <button className="menu-item" onClick={onRemoveTask}><Icon name="delete" section="menu" />Delete item</button>
                        </Popover>
                    </td>

                    <td className="cell cell-title">
                        <div className="task-title-wrap">
                            <InlineEdit className="task-title" value={task.title} placeholder="Item name" onSave={onRenameTask} />
                            {/* Opens the task's side panel (TaskDetails, a nested route of the board) */}
                            <Link to={`/board/${board._id}/task/${task.id}`} className="btn-open-task" title="Open item">
                                ⤢ Open
                            </Link>
                        </div>
                    </td>

                    {/* Every column's cell - the people (Owner) too: a 'members' column like the rest */}
                    {columns.map(column => {
                        const { type, id: columnId } = column
                        const taskValues = task.values
                        return getDynamicClassName(type) && <td className={`cell cell-${type}`}>
                            <DynamicColumn
                                cmpType={type}
                                options={board.labels}
                                members={board.members}
                                value={taskValues[columnId]}
                                onChange={value => onUpdateTaskField(columnId, value)}
                                onOpenFiles={onOpenFiles} 
                                groupStyle={groupStyle}/>
                        </td>
                    })}

                    {/* The row's line runs on to the board's right edge (TaskList's last two columns) */}
                    <td className="cell cell-filler" colSpan={2} />
                </tr>
            )}
        </Draggable>
    )
}

const TITLE_STICKY_LEFT = 38 // .cell-title's sticky `left` (GroupList.css)

// (Same as GroupPreview's) Like monday (and our Kanban), a drop lands at once: the library calls onDragEnd only after its drop
// animation, so with the animation the new order showed up to half a second late. A near-zero duration
// skips it (the library's documented way - 0 would never fire the transitionend it waits for)
function getDragStyle(style, { isDragging, isDropAnimating }) {
    if (isDropAnimating) return { ...style, transitionDuration: '0.001s' }
    if (!isDragging || style.left === undefined) return style
    const scroller = document.querySelector('.group-list').getBoundingClientRect()
    const visibleLeft = scroller.left + TITLE_STICKY_LEFT // where the Task cell sits at rest
    const leftCut = Math.max(0, visibleLeft - style.left)
    const rightCut = Math.max(0, style.left + style.width - scroller.right)
    return {
        ...style,
        clipPath: `inset(0 ${rightCut}px 0 ${leftCut}px)`,
        '--title-shift': `${leftCut}px`,
    }
}
function getDynamicField(cmp) {
    const cmpFieldMap = {
        'StatusPicker': 'status',
        'PriorityPicker': 'priority',
        'DatePicker': 'dueDate',
        'TaskText': 'description',
        'TaskFile': 'files',
        'Timeline':'timeline'
    }

    return cmpFieldMap[cmp]

}

function getDynamicClassName(cmp) {
    const cmpFieldMap = {
        'status': 'status',
        'labels': 'status',
        'priority': 'priority',
        'date': 'date',
        'text': 'status',
        'files': 'status',
        'number': 'status',
        'members': 'owner',
        'timeline':'status',
        'people':'status'
    }

    return cmpFieldMap[cmp]

}
