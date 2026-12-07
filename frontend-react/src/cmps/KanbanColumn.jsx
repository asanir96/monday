import { useState } from 'react'
import { SortableContext, defaultAnimateLayoutChanges, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

import { boardService, getEdgePos, getGroupsWithPos } from '../services/board'
import { useStableIds } from '../customHooks/useStableIds'
import { addGroup, addTask } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { useNewTaskMsg } from '../customHooks/useNewTaskMsg'
import { KanbanCard } from './KanbanCard'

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
    listId, label, cards, board, viewId, settings, columnRef, style, handleProps, isPlaceholder = false, isOverlay = false,
}) {
    const isDefaultLabel = label.id === 'notStarted' || label.id === ''
    const [newTaskTitle, setNewTaskTitle] = useState('')
    const { showNewTaskMsg } = useNewTaskMsg()
    const cardIds = useStableIds(cards.map(({ task }) => task.id))

    // Like monday: the new task gets this column's label and goes into the board's first group
    async function onAddTask(title, isAtTop) {
        const pos = getEdgePos(getGroupsWithPos(board.groups), isAtTop)
        const emptyTask = boardService.getEmptyTask(title, board)
        const task = { ...emptyTask, pos, values: { ...emptyTask.values, [settings.columnId]: label.id } }
        const firstGroup = board.groups[0]
        try {
            if (firstGroup) await addTask(firstGroup.id, task)
            else await addGroup({ ...boardService.getEmptyGroup(), tasks: [task] })
            showNewTaskMsg(task)
        } catch (err) {
            showErrorMsg('Cannot add task')
        }
    }

    // Enter, or leaving the input
    function onSubmitNewTask(ev) {
        ev.preventDefault()
        const title = newTaskTitle.trim()
        if (!title) return
        setNewTaskTitle('')
        onAddTask(title, false)
    }

    const cardProps = { board, viewId, settings }
    const className = `kanban-column${isDefaultLabel ? ' is-default' : ''}${isPlaceholder ? ' is-placeholder' : ''}${isOverlay ? ' is-overlay' : ''}`

    return (
        <section className={className} ref={columnRef} style={{ ...style, '--label-color': label.color }}>
            <header className="column-header" {...handleProps}>
                <span className="column-title">{label.title}</span>
                <span className="column-count">{cards.length}</span>
                <button
                    className="btn-add-card"
                    title="New task"
                    onClick={() => onAddTask('New Task', true)}
                    onKeyDown={ev => ev.stopPropagation()}
                >
                    +
                </button>
            </header>

            <div className="column-body">
                <ul className="column-cards">
                    {isOverlay
                        ? cards.map(card => <li key={card.task.id}><KanbanCard {...card} {...cardProps} /></li>)
                        : (
                            <SortableContext id={listId} items={cardIds} strategy={verticalListSortingStrategy}>
                                {cards.map(card => <SortableCard key={card.task.id} card={card} {...cardProps} />)}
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
function SortableCard({ card, ...cardProps }) {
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
            <KanbanCard {...card} {...cardProps} />
        </li>
    )
}
