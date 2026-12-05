import { DragDropContext, Droppable } from '@hello-pangea/dnd'
import { useSelector } from 'react-redux'

import { addGroup } from '../store/actions/board.actions'
import { filterTasks } from '../services/board'
import { showErrorMsg } from '../services/event-bus.service'
import { useBoardDnd } from '../customHooks/useBoardDnd'
import { GroupPreview } from './GroupPreview'

export function GroupList({ board }) {
    const groups = board.groups || []
    const { onDragEnd } = useBoardDnd()

    // The toolbar's search. Filtering only changes what's shown: each group is passed as it is (renaming or
    // deleting it saves the real group), with the tasks to show next to it.
    // While searching, groups with no matching task are hidden and dragging is off - a drag sends places in
    // the shown lists, which aren't the places in the board when some tasks or groups are hidden
    const taskFilterBy = useSelector(storeState => storeState.boardModule.taskFilterBy)
    const isFiltering = !!taskFilterBy.txt.trim()
    const groupsToShow = groups
        .map(group => ({ group, tasksToShow: filterTasks(group.tasks, taskFilterBy) }))
        .filter(({ tasksToShow }) => !isFiltering || tasksToShow.length)

    async function onAddGroup() {
        try {
            await addGroup()
        } catch (err) {
            showErrorMsg('Cannot add group')
        }
    }

    return (
        <section className="group-list full">
            {/* One drag context for the whole board: groups move in the list, tasks move inside or between groups */}
            <DragDropContext onDragEnd={onDragEnd}>
                <Droppable droppableId="groups" type="GROUP">
                    {provided => (
                        <div className="group-list-groups full" ref={provided.innerRef} {...provided.droppableProps}>
                            {groupsToShow.map(({ group, tasksToShow }, idx) => (
                                <GroupPreview
                                    key={group.id}
                                    group={group}
                                    tasksToShow={tasksToShow}
                                    idx={idx}
                                    isDragDisabled={isFiltering} />
                            ))}
                            {provided.placeholder}
                        </div>
                    )}
                </Droppable>
            </DragDropContext>

            {!groups.length && <p className="no-groups-msg">This board has no groups yet.</p>}
            {!!groups.length && !groupsToShow.length && (
                <p className="no-groups-msg">No items match "{taskFilterBy.txt.trim()}"</p>
            )}

            <button className="btn-add-group" onClick={onAddGroup}>+ Add new group</button>
        </section>
    )
}
