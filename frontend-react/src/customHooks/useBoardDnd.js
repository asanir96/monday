import { useSelector } from 'react-redux'

import { moveGroup, moveTask } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'

// Each Droppable type has its own case. Columns have their own drag (useColumnDrag)
// While searching, drop places in the shown lists are mapped to board places by id (getBoardIdx)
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

// Right after the shown item it now follows. Both lists are taken without the dragged item
function getBoardIdx(ids, shownIds, draggedId, shownIdx) {
    const otherIds = ids.filter(id => id !== draggedId)
    const otherShownIds = shownIds.filter(id => id !== draggedId)
    if (shownIdx > 0) return otherIds.indexOf(otherShownIds[shownIdx - 1]) + 1
    if (otherShownIds.length) return otherIds.indexOf(otherShownIds[0])
    return 0
}
