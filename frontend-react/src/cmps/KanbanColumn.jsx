import { useState } from 'react'
import { Draggable, Droppable } from '@hello-pangea/dnd'

import { boardService, getFreePos, getGroupsWithPos } from '../services/board'
import { addGroup, addTask } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { useNewTaskMsg } from '../customHooks/useNewTaskMsg'
import { KanbanCard } from './KanbanCard'

// One Kanban column: a label and its cards. The header takes the label's color
// (the default label - Not started / empty - keeps its dark grey, like monday) and is the column's drag handle
export function KanbanColumn({ listId, idx, label, cards, count, board, viewId, settings }) {
    const isDefaultLabel = label.id === 'notStarted' || label.id === ''
    const [newTaskTitle, setNewTaskTitle] = useState('')
    const { showNewTaskMsg } = useNewTaskMsg()

    // Like monday: the new task gets this column's label and goes into the board's first group
    async function onAddTask(title, isAtTop) {
        const groups = getGroupsWithPos(board.groups)
        const pos = isAtTop ? getFreePos(groups, undefined, cards[0]?.task.pos) : getFreePos(groups, cards.at(-1)?.task.pos)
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

    return (
        <Draggable draggableId={listId} index={idx}>
            {(provided, snapshot) => (
                <section
                    className={`kanban-column${isDefaultLabel ? ' is-default' : ''}${snapshot.isDragging ? ' is-dragging' : ''}`}
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    style={{ ...provided.draggableProps.style, '--label-color': label.color }}
                >
                    <header className="column-header" {...provided.dragHandleProps}>
                        <span className="column-title">{label.title}</span>
                        <span className="column-count">{count}</span>
                        <button className="btn-add-card" title="New task" onClick={() => onAddTask('New Task', true)}>+</button>
                    </header>

                    <div className="column-body">
                        <Droppable droppableId={listId} type="CARD">
                            {provided => (
                                <ul className="column-cards" ref={provided.innerRef} {...provided.droppableProps}>
                                    {cards.map(({ task, group }, cardIdx) => (
                                        <Draggable key={task.id} draggableId={task.id} index={cardIdx}>
                                            {(provided, snapshot) => (
                                                <li ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}>
                                                    <KanbanCard
                                                        task={task}
                                                        group={group}
                                                        board={board}
                                                        viewId={viewId}
                                                        settings={settings}
                                                        isDragging={snapshot.isDragging} />
                                                </li>
                                            )}
                                        </Draggable>
                                    ))}
                                    {provided.placeholder}
                                </ul>
                            )}
                        </Droppable>

                        <form className="add-card-form" onSubmit={onSubmitNewTask}>
                            <input
                                value={newTaskTitle}
                                placeholder="+ Add task"
                                onChange={ev => setNewTaskTitle(ev.target.value)}
                                onBlur={onSubmitNewTask} />
                        </form>
                    </div>
                </section>
            )}
        </Draggable>
    )
}
