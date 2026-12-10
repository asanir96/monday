import { flushSync } from 'react-dom'
import { DragDropContext, Droppable } from '@hello-pangea/dnd'
import { useSelector } from 'react-redux'

import { addGroup, setViewSortBy } from '../store/actions/board.actions'
import { filterTasks, getActiveSortRules, getViewSortBy, sortTasks } from '../services/board'
import { showErrorMsg, showSuccessMsg } from '../services/event-bus.service'
import { useBoardDnd } from '../customHooks/useBoardDnd'
import { GroupPreview } from './GroupPreview'
import { Icon } from './Icon'

export function GroupList({ board, view }) {
    const groups = board.groups || []

    // The toolbar's search. Filtering only changes what's shown: each group is passed as it is (renaming or
    // deleting it saves the real group), with the tasks to show next to it.
    // While searching, groups with no matching task are hidden. Dragging still works, like in monday:
    // useBoardDnd turns the places in the shown lists into the board's places
    const taskFilterBy = useSelector(storeState => storeState.boardModule.taskFilterBy)
    // The view's sort orders each group's tasks (the groups keep their order)
    const sortBy = getViewSortBy(view, useSelector(storeState => storeState.boardModule.taskSortBy))
    const isFiltering = !!taskFilterBy.txt.trim()
    const groupsToShow = groups
        .map(group => ({ group, tasksToShow: sortTasks(filterTasks(group.tasks, taskFilterBy, board), sortBy, board) }))
        .filter(({ tasksToShow }) => !isFiltering || tasksToShow.length)
    const { onDragEnd } = useBoardDnd(groupsToShow)

    // Like the Kanban, a drag turns the sort off - before the drag measures the rows, so it sees their own order
    function onBeforeCapture() {
        if (!getActiveSortRules(sortBy).length) return
        flushSync(() => setViewSortBy(view.id, []))
        showSuccessMsg('Saving sort')
    }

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
            <DragDropContext onBeforeCapture={onBeforeCapture} onDragEnd={onDragEnd}>
                <Droppable droppableId="groups" type="GROUP">
                    {provided => (
                        <div className="group-list-groups full" ref={provided.innerRef} {...provided.droppableProps}>
                            {groupsToShow.map(({ group, tasksToShow }, idx) => (
                                <GroupPreview
                                    key={group.id}
                                    group={group}
                                    tasksToShow={tasksToShow}
                                    idx={idx} />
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

            <button className="btn-add-group" onClick={onAddGroup}><Icon name="add" section="menu" />Add new group</button>
        </section>
    )
}
