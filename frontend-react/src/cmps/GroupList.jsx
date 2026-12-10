import { useRef, useState } from 'react'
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
    // While a group is dragged, every group shows collapsed, like monday's (each its 60px card)
    const [isGroupDragging, setIsGroupDragging] = useState(false)
    // monday's dashed slot where the dragged group would land: { top, height } in the list
    const [dropSlot, setDropSlot] = useState(null)
    const listRef = useRef(null)
    // What a group drag changed, to undo on drop: the scroller and its old scrollTop, each slot's top
    const groupDragRef = useRef(null)

    // Runs before the drag measures anything, so it measures the board as it will look during the drag
    function onBeforeCapture({ draggableId }) {
        // Like the Kanban, a drag turns the sort off, so it sees the rows' own order
        if (getActiveSortRules(sortBy).length) {
            flushSync(() => setViewSortBy(view.id, []))
            showSuccessMsg('Saving sort')
        }
        if (groupsToShow.some(({ group }) => group.id === draggableId)) collapseForGroupDrag(draggableId)
    }

    // The groups above the grabbed one shrink too, which would pull it away from the mouse (the drag places it
    // where it sits after this). The list keeps its height so the scroll isn't clamped, scrolls up by what the
    // groups above took, and pads its top by what scrolling can't make up
    function collapseForGroupDrag(groupId) {
        const listEl = listRef.current
        const groupEl = listEl?.querySelector(`[data-rfd-draggable-id="${groupId}"]`)
        if (!groupEl) return flushSync(() => setIsGroupDragging(true))

        const scroller = getScrollParent(listEl)
        const scrollTop = scroller.scrollTop
        const topBefore = groupEl.getBoundingClientRect().top
        listEl.style.minHeight = `${listEl.offsetHeight}px`
        flushSync(() => setIsGroupDragging(true))

        const lost = topBefore - groupEl.getBoundingClientRect().top
        const scrollUp = Math.min(Math.max(lost, 0), scroller.scrollTop)
        scroller.scrollTop -= scrollUp
        if (lost - scrollUp > 0) listEl.style.paddingTop = `${lost - scrollUp}px`

        const groupEls = [...listEl.querySelectorAll(':scope > [data-rfd-draggable-id]')]
        groupDragRef.current = {
            scroller,
            scrollTop,
            slotTops: groupEls.map(el => el.offsetTop),
            slotHeight: groupEl.offsetHeight,
        }
    }

    function onGroupListDragStart({ type, source }) {
        if (type === 'GROUP') showDropSlot(source.index)
    }

    function onGroupListDragUpdate({ type, destination }) {
        if (type === 'GROUP') showDropSlot(destination?.index)
    }

    function showDropSlot(idx) {
        const groupDrag = groupDragRef.current
        if (!groupDrag || idx === undefined) return setDropSlot(null)
        setDropSlot({ top: groupDrag.slotTops[idx], height: groupDrag.slotHeight })
    }

    function onGroupListDragEnd(result) {
        const groupDrag = groupDragRef.current
        if (groupDrag) {
            groupDragRef.current = null
            const listEl = listRef.current
            listEl.style.minHeight = ''
            listEl.style.paddingTop = ''
            flushSync(() => {
                setIsGroupDragging(false)
                setDropSlot(null)
            })
            groupDrag.scroller.scrollTop = groupDrag.scrollTop
        }
        onDragEnd(result)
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
            <DragDropContext
                onBeforeCapture={onBeforeCapture}
                onDragStart={onGroupListDragStart}
                onDragUpdate={onGroupListDragUpdate}
                onDragEnd={onGroupListDragEnd}>
                <Droppable droppableId="groups" type="GROUP">
                    {provided => (
                        <div className={`group-list-groups full${isGroupDragging ? ' group-dragging' : ''}`} ref={el => { provided.innerRef(el); listRef.current = el }} {...provided.droppableProps}>
                            {groupsToShow.map(({ group, tasksToShow }, idx) => (
                                <GroupPreview
                                    key={group.id}
                                    group={group}
                                    tasksToShow={tasksToShow}
                                    isForcedCollapsed={isGroupDragging}
                                    idx={idx} />
                            ))}
                            {provided.placeholder}
                            {dropSlot && <div className="group-drop-slot" style={dropSlot} />}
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

function getScrollParent(el) {
    for (let node = el.parentElement; node; node = node.parentElement) {
        if (/(auto|scroll)/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return node
    }
    return document.scrollingElement
}
