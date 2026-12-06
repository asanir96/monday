import { useState } from 'react'
import { DragDropContext, Droppable } from '@hello-pangea/dnd'
import { useSelector } from 'react-redux'

import { getKanbanLists, getKanbanSettings } from '../services/board'
import { moveItem } from '../services/util.service'
import { moveKanbanTask, updateView } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { KanbanColumn } from './KanbanColumn'

// A Kanban view: one column per label of the view's status column (monday's "Kanban Column").
// It shares the table's search (taskFilterBy)
export function KanbanBoard({ board, view }) {
    const taskFilterBy = useSelector(storeState => storeState.boardModule.taskFilterBy)
    const settings = getKanbanSettings(view, board)
    // The card being dragged: { fromListId, toListId } - the counts follow it before the drop, like monday
    const [cardDrag, setCardDrag] = useState(null)

    if (!settings.columnId) {
        return (
            <section className="kanban-board">
                <p className="no-kanban-msg">Add a Status column to see this board as a Kanban</p>
            </section>
        )
    }

    const lists = getKanbanLists(board, settings, taskFilterBy)

    function onDragUpdate({ type, source, destination }) {
        if (type === 'CARD') setCardDrag({ fromListId: source.droppableId, toListId: destination?.droppableId })
    }

    function getCountChange(listId) {
        if (!cardDrag || cardDrag.fromListId === cardDrag.toListId) return 0
        if (listId === cardDrag.fromListId) return -1
        if (listId === cardDrag.toListId) return 1
        return 0
    }

    async function onDragEnd({ type, draggableId, source, destination }) {
        setCardDrag(null)
        if (!destination) return
        if (source.droppableId === destination.droppableId && source.index === destination.index) return

        try {
            if (type === 'COLUMN') {
                const labelOrder = moveItem(lists.map(({ label }) => label.id), source.index, destination.index)
                await updateView({ ...view, kanban: { ...view.kanban, labelOrder } })
                return
            }
            // A card: placed between the shown cards around the drop spot (hidden ones keep their place)
            const { label, cards } = lists.find(list => _getListId(list.label) === destination.droppableId)
            const otherCards = cards.filter(({ task }) => task.id !== draggableId)
            await moveKanbanTask(draggableId, {
                columnId: settings.columnId,
                labelId: label.id,
                prevPos: otherCards[destination.index - 1]?.task.pos,
                nextPos: otherCards[destination.index]?.task.pos,
            })
        } catch (err) {
            showErrorMsg('Cannot move it there')
        }
    }

    return (
        <section className="kanban-board">
            <DragDropContext onDragUpdate={onDragUpdate} onDragEnd={onDragEnd}>
                <Droppable droppableId="kanban-lists" type="COLUMN" direction="horizontal">
                    {provided => (
                        <div className="kanban-lists" ref={provided.innerRef} {...provided.droppableProps}>
                            {lists.map(({ label, cards }, idx) => (
                                <KanbanColumn
                                    key={label.id}
                                    listId={_getListId(label)}
                                    idx={idx}
                                    label={label}
                                    cards={cards}
                                    count={cards.length + getCountChange(_getListId(label))}
                                    board={board}
                                    viewId={view.id}
                                    settings={settings} />
                            ))}
                            {provided.placeholder}
                        </div>
                    )}
                </Droppable>
            </DragDropContext>
        </section>
    )
}

// The empty label's id is '' - the drag and drop needs a non-empty one
function _getListId(label) {
    return 'label-' + label.id
}
