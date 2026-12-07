import { useState } from 'react'
import { SortableContext, defaultAnimateLayoutChanges, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

import { boardService, getEdgePos, getGroupsWithPos } from '../services/board'
import { useStableIds } from '../customHooks/useStableIds'
import { addGroup, addTask } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { useNewTaskMsg } from '../customHooks/useNewTaskMsg'
import { KanbanCard } from './KanbanCard'
import { Popover } from './Popover'
import { ColumnLimitModal } from './ColumnLimitModal'

// monday's slide: the other cards and columns make room in 0.2s
const TRANSITION = { duration: 200, easing: 'ease' }

// Cards slide while a drag moves them between columns, but a dropped card is in its place at once, like monday
function animateLayoutChanges(args) {
    return args.isSorting && defaultAnimateLayoutChanges({ ...args, wasDragging: true })
}

// One Kanban column, sortable by its header. The dragged column leaves an empty slot
export function KanbanColumn(props) {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
        id: props.listId,
        data: { type: 'COLUMN' },
        transition: TRANSITION,
    })

    return (
        <KanbanColumnContent
            {...props}
            columnRef={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            handleProps={{ ref: setActivatorNodeRef, ...attributes, ...listeners }}
            isPlaceholder={isDragging} />
    )
}

// A label and its cards. The header takes the label's color (the default label - Not started / empty -
// keeps its dark grey, like monday). In the drag overlay it's a picture of the column: no drag and drop inside
export function KanbanColumnContent({
    listId, label, cards, board, viewId, settings, onSetLimit, columnRef, style, handleProps,
    isPlaceholder = false, isOverlay = false,
}) {
    const isDefaultLabel = label.id === 'notStarted' || label.id === ''
    const [newTaskTitle, setNewTaskTitle] = useState('')
    // Like monday, a new task's title opens for editing, with its text selected
    const [newTaskId, setNewTaskId] = useState(null)
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [isLimitModalOpen, setIsLimitModalOpen] = useState(false)
    // Like monday, the limit isn't enforced: the header only shows it, and warns when it's passed
    const limit = settings.columnLimits[label.id]
    const isOverLimit = limit !== undefined && cards.length > limit
    const { showNewTaskMsg } = useNewTaskMsg()
    const cardIds = useStableIds(cards.map(({ task }) => task.id))

    // Like monday: the new task gets this column's label and goes into the board's first group
    async function onAddTask(title, isAtTop) {
        const pos = getEdgePos(getGroupsWithPos(board.groups), isAtTop)
        const emptyTask = boardService.getEmptyTask(title, board)
        const task = { ...emptyTask, pos, values: { ...emptyTask.values, [settings.columnId]: label.id } }
        const firstGroup = board.groups[0]
        try {
            const savePromise = firstGroup
                ? addTask(firstGroup.id, task)
                : addGroup({ ...boardService.getEmptyGroup(), tasks: [task] })
            setNewTaskId(task.id)
            await savePromise
            showNewTaskMsg(task)
        } catch (err) {
            showErrorMsg('Cannot add task')
        }
    }

    function onAddFromMenu() {
        setIsMenuOpen(false)
        onAddTask('New Task', true)
    }

    function onOpenLimitModal() {
        setIsMenuOpen(false)
        setIsLimitModalOpen(true)
    }

    async function onSaveLimit(newLimit) {
        setIsLimitModalOpen(false)
        try {
            await onSetLimit(label.id, newLimit)
        } catch (err) {
            showErrorMsg('Cannot set column limit')
        }
    }

    // Enter, or leaving the input
    function onSubmitNewTask(ev) {
        ev.preventDefault()
        const title = newTaskTitle.trim()
        if (!title) return
        setNewTaskTitle('')
        // Like monday, the new card's title then takes the focus (and the input closes when the mouse leaves)
        onAddTask(title, false)
    }

    const cardProps = { board, viewId, settings }
    const editProps = { newTaskId, onNewTaskEditEnd: () => setNewTaskId(null) }
    const className = `kanban-column${isDefaultLabel ? ' is-default' : ''}${isPlaceholder ? ' is-placeholder' : ''}${isOverlay ? ' is-overlay' : ''}`

    return (
        <section className={className} ref={columnRef} style={{ ...style, '--label-color': label.color }}>
            <header className="column-header" {...handleProps}>
                <span className="column-title">{label.title}</span>
                <span className="column-count">{cards.length}</span>
                {limit !== undefined && (
                    <span className="column-limit" title={isOverLimit ? 'The number of tasks exceeds the limit' : 'Task limit'}>
                        Max {limit}
                        {isOverLimit && <span className="limit-warning" aria-hidden="true">⚠</span>}
                    </span>
                )}

                {!isOverlay && (
                    // Clicks and keys here aren't a column drag
                    <div
                        className={`column-actions${isMenuOpen ? ' is-open' : ''}`}
                        onPointerDown={ev => ev.stopPropagation()}
                        onKeyDown={ev => ev.stopPropagation()}
                    >
                        <Popover
                            isOpen={isMenuOpen}
                            onClose={() => setIsMenuOpen(false)}
                            className="column-menu"
                            animation="expand"
                            trigger={
                                <button className="btn-column-action" title="Column actions" onClick={() => setIsMenuOpen(isOpen => !isOpen)}>
                                    <span className="glyph glyph-ellipsis" aria-hidden="true" />
                                </button>
                            }
                        >
                            <button className="menu-item" onClick={onAddFromMenu}>
                                <span className="glyph glyph-plus" aria-hidden="true" />
                                Add new task
                            </button>
                            <button className="menu-item" onClick={onOpenLimitModal}>
                                <span className="menu-item-icon" aria-hidden="true">¹₂₃</span>
                                Set column limit
                            </button>
                        </Popover>

                        <button className="btn-column-action" title="New Task" onClick={() => onAddTask('New Task', true)}>
                            <span className="glyph glyph-plus" aria-hidden="true" />
                        </button>
                    </div>
                )}
            </header>

            {isLimitModalOpen && (
                <ColumnLimitModal limit={limit} onSave={onSaveLimit} onClose={() => setIsLimitModalOpen(false)} />
            )}

            <div className="column-body">
                <ul className="column-cards">
                    {isOverlay
                        ? cards.map(card => <li key={card.task.id}><KanbanCard {...card} {...cardProps} /></li>)
                        : (
                            <SortableContext id={listId} items={cardIds} strategy={verticalListSortingStrategy}>
                                {cards.map(card => <SortableCard key={card.task.id} card={card} {...cardProps} {...editProps} />)}
                            </SortableContext>
                        )}
                </ul>

                {!isOverlay && (
                    <form className="add-card-form" onSubmit={onSubmitNewTask}>
                        <input
                            value={newTaskTitle}
                            placeholder="+ Add task"
                            onChange={ev => setNewTaskTitle(ev.target.value)}
                            onBlur={onSubmitNewTask} />
                    </form>
                )}
            </div>
        </section>
    )
}

// The dragged card leaves an empty slot; the overlay (KanbanBoard) follows the pointer
function SortableCard({ card, newTaskId, onNewTaskEditEnd, ...cardProps }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: card.task.id,
        data: { type: 'CARD' },
        transition: TRANSITION,
        animateLayoutChanges,
    })

    return (
        <li
            ref={setNodeRef}
            className={isDragging ? 'is-placeholder' : ''}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            {...attributes}
            {...listeners}
        >
            <KanbanCard
                {...card}
                {...cardProps}
                isNew={card.task.id === newTaskId}
                onTitleEditEnd={card.task.id === newTaskId ? onNewTaskEditEnd : undefined} />
        </li>
    )
}
