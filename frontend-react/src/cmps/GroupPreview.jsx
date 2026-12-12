import { useState } from 'react'
import { Draggable } from '@hello-pangea/dnd'
import { useSelector } from 'react-redux'
import { updateGroup, removeGroup } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { InlineEdit } from './InlineEdit'
import { Popover } from './Popover'
import { Icon } from './Icon'
import { TaskList } from './TaskList'

import { GroupHeader } from './GroupHeader'
import { LabelSummary } from './LabelSummary'
import { statusOptions, priorityOptions, getShownColumns, getGroupColor } from '../services/board'
import { NumbersSummary } from './NumbersSummary'

// idx: the group's place in the board - the drag and drop needs it
// tasksToShow: the tasks that match the board's search (all of them when there's none). Only for showing -
// everything that saves uses group, so the hidden tasks stay in it
// isForcedCollapsed: shown collapsed whatever its own state (while a group is dragged); its state is kept for after
export function GroupPreview({ group, idx, tasksToShow = group.tasks, isForcedCollapsed = false }) {
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [isOwnExpanded, setIsGroupExpanded] = useState(true)
    const isGroupExpanded = isOwnExpanded && !isForcedCollapsed
    const taskCount = group.tasks.length
    const columns = useSelector(storedState => storedState.boardModule.board.columns)
    const shownColumns = getShownColumns(columns)

    async function onRenameGroup(title) {
        try {
            await updateGroup({ ...group, title })
        } catch (err) {
            showErrorMsg('Cannot rename group')
        }
    }

    async function onRemoveGroup() {
        setIsMenuOpen(false)
        if (!confirm(`Delete group "${group.title}" and its ${taskCount} item(s)?`)) return
        try {
            await removeGroup(group.id)
        } catch (err) {
            showErrorMsg('Cannot delete group')
        }
    }

    return (
        <Draggable draggableId={group.id} index={idx}>
            {(provided, snapshot) => (
                <section
                    className={`group-preview${snapshot.isDragging ? ' is-dragging' : ''}`}
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    style={getDragStyle({ ...provided.draggableProps.style, '--group-color': getGroupColor(group) }, snapshot)}
                >
                    <Popover
                        isOpen={isMenuOpen}
                        onClose={() => setIsMenuOpen(false)}
                        className="group-menu"
                        animation="fade"
                        trigger={
                            <button className="btn-icon btn-group-menu" title="Group actions" onClick={() => setIsMenuOpen(isOpen => !isOpen)}>
                                ⋯
                            </button>
                        }
                    >
                        <div className="menu-section">
                            <button className="menu-item" onClick={onRemoveGroup}><Icon name="delete" section="menu" />Delete group</button>
                        </div>
                    </Popover>
                    {/* The header is the drag handle */}
                    {isGroupExpanded && <GroupHeader
                        group={group}
                        isMenuOpen={isMenuOpen}
                        setIsMenuOpen={setIsMenuOpen}
                        onRemoveGroup={onRemoveGroup}
                        provided={provided}
                        onRenameGroup={onRenameGroup}
                        taskCount={taskCount}
                        isGroupExpanded={isGroupExpanded}
                        setIsGroupExpanded={setIsGroupExpanded} />}

                    {isGroupExpanded ?
                        <TaskList group={group} tasks={tasksToShow} /> :

                        <table className="task-list collapsed">
                            {/* The same columns as an open group's table (TaskList), so they line up and the row runs on to the right edge */}
                            <colgroup>
                                <col className="cell-title" />
                                {shownColumns.map(column => <col key={column.id} className={`cell-${column.type}`} />)}
                                <col className="col-actions" />
                                <col className="cell-filler" />
                            </colgroup>
                            <thead>
                                <tr className="task-row task-list-header">
                                    <th className="cell cell-title">
                                        <GroupHeader
                                            group={group}
                                            isMenuOpen={isMenuOpen}
                                            setIsMenuOpen={setIsMenuOpen}
                                            onRemoveGroup={onRemoveGroup}
                                            provided={provided}
                                            onRenameGroup={onRenameGroup}
                                            isGroupExpanded={isGroupExpanded}
                                            taskCount={taskCount}
                                            setIsGroupExpanded={setIsGroupExpanded} />

                                    </th>

                                    {/* Like monday: the column's title, and its summary (the progress bar) under it.
                                        A column with no summary stays empty - monday shows no title there either */}
                                    {shownColumns.map(column => {
                                        const type = column.type
                                        return <th key={column.id} className={`cell cell-${type}`}>

                                            {SUMMARY_COLUMN_TYPES.includes(type) && <div className='column-title'>{column.title}</div>}
                                            <DynamicColumnSummary
                                                type={type}
                                                tasks={tasksToShow}
                                                columnId={column.id}
                                                priorityOptions={priorityOptions}
                                                statusOptions={statusOptions}

                                            />
                                        </th>
                                    })}
                                    <th className="cell cell-filler" colSpan={2} />
                                </tr>
                            </thead>
                        </table>
                    }
                </section>
            )}
        </Draggable>
    )
}


const TITLE_STICKY_LEFT = 44 // .cell-title's sticky `left` (GroupList.css)

// Like monday (and our Kanban), a drop lands at once: the library calls onDragEnd only after its drop
// animation, so with the animation the new order showed up to half a second late. A near-zero duration
// skips it (the library's documented way - 0 would never fire the transitionend it waits for)
function getDragStyle(style, { isDragging, isDropAnimating }) {
    if (isDropAnimating) return { ...style, transitionDuration: '0.001s' }
    if (!isDragging || style.left === undefined) return style
    // monday's dragged group: tilted 1deg (its opacity is in GroupList.css)
    if (style.transform) style = { ...style, transform: `${style.transform} rotate(1deg)` }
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


// The column types that have a summary under a group (DynamicColumnSummary)
const SUMMARY_COLUMN_TYPES = ['status', 'priority', 'number']

function DynamicColumnSummary(props) {
    const cmpMap = {
        'status': <LabelSummary {...props} options={props.statusOptions} />,
        'priority': <LabelSummary {...props} options={props.priorityOptions} />,
        'number': <NumbersSummary {...props} />
    }
    return cmpMap[props.type]
}

