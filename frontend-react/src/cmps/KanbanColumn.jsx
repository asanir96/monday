import { Draggable, Droppable } from '@hello-pangea/dnd'

import { KanbanCard } from './KanbanCard'

// One Kanban column: a label and its cards. The header takes the label's color
// (the default label - Not started / empty - keeps its dark grey, like monday) and is the column's drag handle
export function KanbanColumn({ listId, idx, label, cards, board, settings }) {
    const isDefaultLabel = label.id === 'notStarted' || label.id === ''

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
                        <span className="column-count">{cards.length}</span>
                    </header>

                    <Droppable droppableId={listId} type="CARD">
                        {provided => (
                            <ul className="column-cards" ref={provided.innerRef} {...provided.droppableProps}>
                                {cards.map(({ task }, cardIdx) => (
                                    <Draggable key={task.id} draggableId={task.id} index={cardIdx}>
                                        {(provided, snapshot) => (
                                            <li ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}>
                                                <KanbanCard
                                                    task={task}
                                                    board={board}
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
                </section>
            )}
        </Draggable>
    )
}
