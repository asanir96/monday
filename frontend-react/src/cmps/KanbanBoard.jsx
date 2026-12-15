import { useState } from 'react'
import { useSelector } from 'react-redux'
import {
    DndContext, DragOverlay, KeyboardSensor, MeasuringStrategy, PointerSensor, closestCenter, useSensor, useSensors,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, horizontalListSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { getEventCoordinates } from '@dnd-kit/utilities'

import { getActiveSortRules, getKanbanLists, getKanbanSettings, getViewSortBy } from '../services/board'
import { useStableIds } from '../customHooks/useStableIds'
import { moveKanbanTask, setViewSortBy, updateView } from '../store/actions/board.actions'
import { showErrorMsg, showSuccessMsg } from '../services/event-bus.service'
import { KanbanColumn, KanbanColumnContent } from './KanbanColumn'
import { KanbanCard } from './KanbanCard'

// Cards move between columns during a drag, so the drop targets are measured on every change
const MEASURING = { droppable: { strategy: MeasuringStrategy.Always } }

// A Kanban view: one column per label of the view's status column (monday's "Kanban Column").
// It shares the table's search (taskFilterBy)
export function KanbanBoard({ board, view }) {
    const taskFilterBy = useSelector(storeState => storeState.boardModule.taskFilterBy)
    const taskSortBy = useSelector(storeState => storeState.boardModule.taskSortBy)
    const sortBy = getViewSortBy(view, taskSortBy)
    const settings = getKanbanSettings(view, board)
    const [activeDrag, setActiveDrag] = useState(null) // { type: 'CARD' | 'COLUMN', id }
    // While a card is dragged: each list's task ids, with the card in the list it's over
    const [dragCardIds, setDragCardIds] = useState(null)
    // Like monday (dnd-kit too): a drag starts after 3px, and the drop has no animation (DragOverlay)
    const sensors = useSensors(
        // dnd-kit starts after more than the distance: 2 is monday's 3px
        useSensor(PointerSensor, { activationConstraint: { distance: 2 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    )
    const lists = settings.columnId ? getKanbanLists(board, settings, taskFilterBy, sortBy) : []
    const listIds = useStableIds(lists.map(({ label }) => _getListId(label)))

    if (!settings.columnId) {
        return (
            <section className="kanban-board">
                <p className="no-kanban-msg">Add a Status column to see this board as a Kanban</p>
            </section>
        )
    }

    const cardById = Object.fromEntries(lists.flatMap(({ cards }) => cards.map(card => [card.task.id, card])))
    const cardIds = dragCardIds || _getCardIds(lists)

    // Like monday, only the pointer counts: the column is the one its x is in (the gap before a column
    // belongs to it), and the slot is the card whose center is nearest to its y
    function detectCollision(args) {
        const { active, pointerCoordinates, droppableContainers, droppableRects } = args
        // The keyboard has no pointer: a column only goes over columns
        if (!pointerCoordinates) {
            if (active.data.current.type === 'CARD') return closestCenter(args)
            return closestCenter({ ...args, droppableContainers: droppableContainers.filter(({ data }) => data.current?.type === 'COLUMN') })
        }
        const columnRects = droppableContainers
            .filter(container => container.data.current?.type === 'COLUMN' && droppableRects.get(container.id))
            .map(container => ({ id: container.id, rect: droppableRects.get(container.id) }))
            .sort((column1, column2) => column1.rect.left - column2.rect.left)
        const column = columnRects.find(({ rect }) => pointerCoordinates.x <= rect.right) || columnRects.at(-1)
        if (!column) return []
        if (active.data.current.type === 'COLUMN') return [{ id: column.id }]

        const cardRects = (cardIds[column.id] || [])
            .map(id => ({ id, rect: droppableRects.get(id) }))
            .filter(({ rect }) => rect)
        if (!cardRects.length) return [{ id: column.id }]
        const distances = cardRects.map(({ rect }) => Math.abs(rect.top + rect.height / 2 - pointerCoordinates.y))
        return [{ id: cardRects[distances.indexOf(Math.min(...distances))].id }]
    }

    // Like monday, a drag turns the sort off (until the board is left): the cards go back to their own order
    function onDragStart({ active }) {
        setActiveDrag({ type: active.data.current.type, id: active.id })
        if (getActiveSortRules(sortBy).length) {
            setViewSortBy(view.id, [])
            showSuccessMsg('Saving sort')
        }
        if (active.data.current.type === 'CARD') setDragCardIds(_getCardIds(getKanbanLists(board, settings, taskFilterBy)))
    }

    // A card over another column moves into it, above or below the card the pointer is over
    function onDragOver({ active, over, activatorEvent, delta }) {
        if (active.data.current.type !== 'CARD' || !over) return
        setDragCardIds(ids => {
            const fromListId = _findListId(ids, active.id)
            const toListId = ids[over.id] ? over.id : _findListId(ids, over.id)
            if (!toListId || fromListId === toListId) return ids
            const pointerY = getEventCoordinates(activatorEvent).y + delta.y
            const overIdx = ids[toListId].indexOf(over.id)
            const isBelow = overIdx !== -1 && pointerY > over.rect.top + over.rect.height / 2
            const idx = overIdx === -1 ? ids[toListId].length : overIdx + (isBelow ? 1 : 0)
            return {
                ...ids,
                [fromListId]: ids[fromListId].filter(id => id !== active.id),
                [toListId]: ids[toListId].toSpliced(idx, 0, active.id),
            }
        })
    }

    function onDragEnd({ active, over }) {
        const ids = dragCardIds
        setActiveDrag(null)
        setDragCardIds(null)
        if (!over) return
        if (active.data.current.type === 'COLUMN') onDropColumn(active.id, over.id)
        else onDropCard(ids, active.id, over.id)
    }

    function onDragCancel() {
        setActiveDrag(null)
        setDragCardIds(null)
    }

    async function onDropColumn(listId, overListId) {
        if (listId === overListId) return
        // Another user deleted one of the labels during the drag
        if (!listIds.includes(listId) || !listIds.includes(overListId)) return
        const labelOrder = arrayMove(listIds, listIds.indexOf(listId), listIds.indexOf(overListId))
            .map(id => lists.find(({ label }) => _getListId(label) === id).label.id)
        try {
            await updateView({ ...view, kanban: { ...view.kanban, labelOrder } })
        } catch (err) {
            showErrorMsg('Cannot move it there')
        }
    }

    // The card is placed between the shown cards around it (hidden ones keep their place)
    async function onDropCard(ids, taskId, overId) {
        const listId = _findListId(ids, taskId)
        // Another user deleted the card, or the label it was dropped on, during the drag
        const toList = lists.find(list => _getListId(list.label) === listId)
        if (!cardById[taskId] || !toList) return
        const listIds = ids[listId]
        const overIdx = listIds.indexOf(overId)
        const finalIds = overIdx === -1 ? listIds : arrayMove(listIds, listIds.indexOf(taskId), overIdx)
        const idx = finalIds.indexOf(taskId)
        const fromList = lists.find(({ cards }) => cards.some(({ task }) => task.id === taskId))
        if (_getListId(fromList.label) === listId && fromList.cards[idx]?.task.id === taskId) return

        const { label } = toList
        try {
            await moveKanbanTask(taskId, {
                columnId: settings.columnId,
                labelId: label.id,
                prevPos: cardById[finalIds[idx - 1]]?.task.pos,
                nextPos: cardById[finalIds[idx + 1]]?.task.pos,
            })
        } catch (err) {
            showErrorMsg('Cannot move it there')
        }
    }

    // Like monday, each view has its own limits. null removes the limit
    function onSetColumnLimit(labelId, limit) {
        const columnLimits = { ...settings.columnLimits }
        if (limit === null) delete columnLimits[labelId]
        else columnLimits[labelId] = limit
        return updateView({ ...view, kanban: { ...view.kanban, columnLimits } })
    }

    const columnProps = { board, viewId: view.id, settings, onSetLimit: onSetColumnLimit }
    const activeList = activeDrag?.type === 'COLUMN' && lists.find(({ label }) => _getListId(label) === activeDrag.id)
    const activeCard = activeDrag?.type === 'CARD' && cardById[activeDrag.id]

    return (
        <section className="kanban-board">
            <DndContext
                sensors={sensors}
                collisionDetection={detectCollision}
                measuring={MEASURING}
                onDragStart={onDragStart}
                onDragOver={onDragOver}
                onDragEnd={onDragEnd}
                onDragCancel={onDragCancel}
            >
                <SortableContext items={listIds} strategy={horizontalListSortingStrategy}>
                    <div className="kanban-lists">
                        {lists.map(({ label }) => {
                            const listId = _getListId(label)
                            return (
                                <KanbanColumn
                                    key={listId}
                                    listId={listId}
                                    label={label}
                                    cards={_getListCards(cardIds, listId, cardById, lists)}
                                    {...columnProps} />
                            )
                        })}
                    </div>
                </SortableContext>

                <DragOverlay dropAnimation={null}>
                    {activeList && (
                        <KanbanColumnContent
                            listId={_getListId(activeList.label)}
                            label={activeList.label}
                            cards={activeList.cards}
                            isOverlay
                            {...columnProps} />
                    )}
                    {activeCard && <KanbanCard {...activeCard} {...columnProps} isOverlay />}
                </DragOverlay>
            </DndContext>
        </section>
    )
}

// The empty label's id is '' - the drag and drop needs a non-empty one
function _getListId(label) {
    return 'label-' + label.id
}

function _getCardIds(lists) {
    return Object.fromEntries(lists.map(({ label, cards }) => [_getListId(label), cards.map(({ task }) => task.id)]))
}

// A list's cards. During a drag cardIds is a snapshot from the drag's start, and another user's change
// (through the socket) can arrive meanwhile: a deleted card is skipped, and a list added since (a new label)
// isn't in the snapshot - it shows its own cards
function _getListCards(cardIds, listId, cardById, lists) {
    if (!cardIds[listId]) return lists.find(({ label }) => _getListId(label) === listId).cards
    return cardIds[listId].map(id => cardById[id]).filter(Boolean)
}

function _findListId(cardIds, taskId) {
    return Object.keys(cardIds).find(listId => cardIds[listId].includes(taskId))
}
