import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'

import { boardService } from '../services/board'
import { addGroup, addTask, setTaskFilterBy } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { debounce } from '../services/util.service'
import { useEffectUpdate } from '../customHooks/useEffectUpdate'
import { useNewTaskMsg } from '../customHooks/useNewTaskMsg'
import { Tooltip } from '@mui/material'

import { Icon } from './Icon'
import { BoardViewSwitcher } from './BoardViewSwitcher'
import { KanbanBattery } from './KanbanBattery'
import { SortMenu } from './SortMenu'
import { VoiceTaskButton } from './VoiceTaskButton'

// The row under the view tabs: New task, Search, Person, Filter, Sort, Hide, Group by.
// New task, Search and Sort work; the rest is visual only for now - the functionality comes near the end of the project.
const FILTER_ITEMS = [
    { icon: 'person', title: 'Person' },
    { icon: 'filter', title: 'Filter' },
]
const VIEW_ITEMS = [
    { icon: 'hide', title: 'Hide' },
    { icon: 'groupBy', title: 'Group by' },
]

// isHeaderCollapsed / onToggleHeaderCollapsed: the header's fold state (BoardHeader) and the arrow that flips it
export function BoardToolbar({ board, activeView, onToggleViewSettings, isHeaderCollapsed = false, onToggleHeaderCollapsed }) {
    // Like monday, a Kanban has no New task or Group by
    const isKanban = activeView.type === 'kanban'
    // Focused search grows wider and shows its settings button (monday-design-values-4.json -> boardToolbarSearch)
    const [isSearchFocused, setIsSearchFocused] = useState(false)
    // Search: edits a copy of the board's task filter and sends it to the store a moment after the last letter.
    // A new search text starts with no "brought back" tasks
    const taskFilterBy = useSelector(storeState => storeState.boardModule.taskFilterBy)
    const [filterToEdit, setFilterToEdit] = useState({ txt: taskFilterBy.txt })
    const isUnmountedRef = useRef(false)
    const setTaskFilterByDebounced = useRef(debounce(filterBy => {
        // A search typed just before leaving the board mustn't land on the next one
        if (!isUnmountedRef.current) setTaskFilterBy(filterBy)
    }, 300)).current
    const { showNewTaskMsg } = useNewTaskMsg()

    useEffect(() => {
        isUnmountedRef.current = false
        return () => { isUnmountedRef.current = true }
    }, [])

    useEffectUpdate(() => {
        setTaskFilterByDebounced({ txt: filterToEdit.txt, shownTaskIds: [] })
    }, [filterToEdit])

    function handleChange(ev) {
        const field = ev.target.name
        const value = ev.target.value
        setFilterToEdit(prevFilter => ({ ...prevFilter, [field]: value }))
    }

    // Focus moving to the settings button stays "inside" the search, so it doesn't collapse
    function onSearchBlur(ev) {
        if (ev.currentTarget.contains(ev.relatedTarget)) return
        setIsSearchFocused(false)
    }

    // Adds a task to the board's first group, like the group's "+ Add item" does.
    // A board without groups gets a new group with the task in it.
    async function onAddNewTask() {
        try {
            await saveNewTask(boardService.getEmptyTask('New task', board))
        } catch (err) {
            showErrorMsg('Cannot add task')
        }
    }

    // The mic's task: the fields it heard go into the board's columns, then it's added just like New task.
    // Errors go back to VoiceTaskButton, which shows them
    async function onAddVoiceTask(fields) {
        await saveNewTask(getVoiceTask(fields, board))
    }

    async function saveNewTask(task) {
        const firstGroup = board.groups?.[0]
        if (firstGroup) await addTask(firstGroup.id, task)
        else await addGroup({ ...boardService.getEmptyGroup(), tasks: [task] })
        showNewTaskMsg(task)
    }

    return (
        <section className="board-toolbar">
            {/* With the header collapsed, the view tabs' place: the open view's name, then a line */}
            {isHeaderCollapsed && <>
                <BoardViewSwitcher board={board} activeView={activeView} />
                <span className="toolbar-divider" />
            </>}

            {!isKanban && <div className="new-task-group">
                <button className="btn-new-task" onClick={onAddNewTask}>New task</button>
                <button className="btn-new-task-menu" title="More options">
                    <span className="glyph glyph-angle-down" aria-hidden="true" />
                </button>
            </div>}

            {!isKanban && <VoiceTaskButton boardId={board._id} onAddVoiceTask={onAddVoiceTask} />}

            <label
                // Stays wide while it has text, so an active search is never hidden
                className={`toolbar-search${(isSearchFocused || filterToEdit.txt) ? ' is-focused' : ''}`}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={onSearchBlur}
            >
                <span className="glyph glyph-search" aria-hidden="true" />
                <input
                    type="search"
                    placeholder={isSearchFocused ? 'Search this board' : 'Search'}
                    aria-label="Search this board"
                    name="txt"
                    value={filterToEdit.txt}
                    onChange={handleChange}
                />
                {isSearchFocused && (
                    <span className="search-settings">
                        <button type="button" className="btn-search-settings" title="Search options">
                            <Icon name="searchSettings" section="boardToolbar" />
                        </button>
                    </span>
                )}
            </label>

            {FILTER_ITEMS.map(item => <ToolbarItem key={item.icon} item={item} />)}
            <SortMenu board={board} view={activeView} />
            {VIEW_ITEMS.filter(item => !isKanban || item.icon !== 'groupBy').map(item => <ToolbarItem key={item.icon} item={item} />)}

            <button className="btn-toolbar-more" title="More">
                <Icon name="moreHorizontal" section="boardToolbar" />
            </button>

            {isKanban && <KanbanBattery board={board} view={activeView} />}

            {isKanban && (
                <button className="btn-toolbar-more btn-view-settings" title="Kanban settings" onClick={onToggleViewSettings}>
                    {/* monday's gear, the same one as the panel's title */}
                    <Icon name="gear" section="kanbanSettings" />
                </button>
            )}

            {/* monday swaps the up chevron for a down one; turning it over looks the same */}
            <Tooltip
                title={isHeaderCollapsed ? 'Expand header tabs' : 'Collapse header tabs'}
                placement="top"
                slotProps={{ tooltip: { sx: MONDAY_TOOLTIP_SX } }}
            >
                <button
                    className={`btn-collapse-header${isHeaderCollapsed ? ' is-collapsed' : ''}`}
                    onClick={onToggleHeaderCollapsed}
                    aria-label="Header Tabs"
                    aria-expanded={!isHeaderCollapsed}
                >
                    <Icon name="collapseChevronUp" section="boardToolbar" />
                </button>
            </Tooltip>
        </section>
    )
}

// monday's dark tooltip (monday-board-header-collapsed-findings.json) in place of MUI's small grey one
const MONDAY_TOOLTIP_SX = {
    padding: '8px 16px',
    borderRadius: '4px',
    backgroundColor: 'rgb(50, 51, 56)',
    boxShadow: '0 6px 20px rgba(0, 0, 0, 0.2)',
    color: 'white',
    fontFamily: 'inherit',
    fontSize: '14px',
    fontWeight: 400,
    lineHeight: '20px',
}

// The voice task's fields ({ title, statusId, priorityId, date, memberIds, labelId }) -> a new task,
// each field in the board's first column of its type. A field that wasn't said keeps the column's empty value
function getVoiceTask(fields, board) {
    const task = boardService.getEmptyTask(fields.title || 'New task', board)
    const valueByType = {
        status: fields.statusId,
        priority: fields.priorityId,
        date: fields.date,
        members: fields.memberIds?.length ? fields.memberIds : null,
        labels: fields.labelId,
    }

    const values = { ...task.values }
    for (const type in valueByType) {
        const column = board.columns.find(column => column.type === type)
        if (column && valueByType[type]) values[column.id] = valueByType[type]
    }
    return { ...task, values }
}

function ToolbarItem({ item }) {
    return (
        <button className="btn-toolbar-item">
            <span className="item-icon">
                <Icon name={item.icon} section="boardToolbar" />
            </span>
            <span className="item-title">{item.title}</span>
        </button>
    )
}
