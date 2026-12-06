import { DragDropContext, Droppable } from '@hello-pangea/dnd'
import { useSelector } from 'react-redux'

import { getKanbanLists, getKanbanSettings, getLabelOptions } from '../services/board'
import { moveItem } from '../services/util.service'
import { moveKanbanTask, updateView } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { KanbanColumn } from './KanbanColumn'
import { LabelSummary } from './LabelSummary'

// A Kanban view: one column per label of the view's status column (monday's "Kanban Column").
// It shares the table's search (taskFilterBy)
export function KanbanBoard({ board, view }) {
    const taskFilterBy = useSelector(storeState => storeState.boardModule.taskFilterBy)
    const settings = getKanbanSettings(view, board)

    if (!settings.columnId) {
        return (
            <section className="kanban-board">
                <p className="no-kanban-msg">Add a Status column to see this board as a Kanban</p>
            </section>
        )
    }

    const lists = getKanbanLists(board, settings, taskFilterBy)
    const kanbanColumn = board.columns.find(column => column.id === settings.columnId)
    const shownTasks = lists.flatMap(({ cards }) => cards.map(({ task }) => task))

    async function onDragEnd({ type, draggableId, source, destination }) {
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
            {/* monday's battery: hidden when no card is shown */}
            {settings.isBatteryShown && !!shownTasks.length && (
                <div className="kanban-battery">
                    <LabelSummary tasks={shownTasks} columnId={settings.columnId} options={getLabelOptions(kanbanColumn, board)} />
                </div>
            )}

            <DragDropContext onDragEnd={onDragEnd}>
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
