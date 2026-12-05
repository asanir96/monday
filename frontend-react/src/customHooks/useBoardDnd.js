import { useSelector } from 'react-redux'

import { moveGroup, moveTask } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'

// The board's drag and drop: returns the onDragEnd for the board's <DragDropContext>.
// Each <Droppable> has a type, and a drop is sent to the action for that type.
// Something new to drag: give its Droppable a new type and add a case here.
// (Columns aren't one element - their cells sit in every row - so they have their own drag: useColumnDrag)
//
// groupsToShow: what the board shows - [{ group, tasksToShow }] (GroupList). While searching, some tasks and
// groups are hidden, so a drop's places (in the shown lists) aren't the places in the board: they're turned
// into the board's places by id (getBoardIdx), and the hidden items stay where they are, like in monday
//
// const { onDragEnd } = useBoardDnd(groupsToShow)
// <DragDropContext onDragEnd={onDragEnd}> ... </DragDropContext>
export function useBoardDnd(groupsToShow) {
    const board = useSelector(storeState => storeState.boardModule.board)

    async function onDragEnd({ type, draggableId, source, destination }) {
        if (!destination) return // dropped outside a list
        if (source.droppableId === destination.droppableId && source.index === destination.index) return

        try {
            switch (type) {
                case 'GROUP': {
                    const groupIds = board.groups.map(group => group.id)
                    const shownGroupIds = groupsToShow.map(({ group }) => group.id)
                    await moveGroup(
                        groupIds.indexOf(draggableId),
                        getBoardIdx(groupIds, shownGroupIds, draggableId, destination.index)
                    )
                    break
                }
                case 'TASK': { // a task list's droppableId is its group's id
                    const fromGroup = board.groups.find(group => group.id === source.droppableId)
                    const toGroup = board.groups.find(group => group.id === destination.droppableId)
                    const { tasksToShow } = groupsToShow.find(({ group }) => group.id === toGroup.id)
                    await moveTask(
                        { groupId: fromGroup.id, idx: fromGroup.tasks.findIndex(task => task.id === draggableId) },
                        {
                            groupId: toGroup.id,
                            idx: getBoardIdx(
                                toGroup.tasks.map(task => task.id),
                                tasksToShow.map(task => task.id),
                                draggableId,
                                destination.index
                            )
                        }
                    )
                    break
                }
            }
        } catch (err) {
            showErrorMsg('Cannot move it there')
        }
    }

    return { onDragEnd }
}

// Where the dragged item goes in the board's list, from where it was dropped in the shown list:
// right after the shown item it now follows (or before the first shown item, when dropped at the top).
// Both lists are taken without the dragged item - that's how moveItem / moveTask count the new place.
// With nothing hidden the two lists are the same, and this is just shownIdx
function getBoardIdx(ids, shownIds, draggedId, shownIdx) {
    const otherIds = ids.filter(id => id !== draggedId)
    const otherShownIds = shownIds.filter(id => id !== draggedId)
    if (shownIdx > 0) return otherIds.indexOf(otherShownIds[shownIdx - 1]) + 1
    if (otherShownIds.length) return otherIds.indexOf(otherShownIds[0])
    return 0
}
