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

// New task, Search and Sort work; the rest is visual only for now
const FILTER_ITEMS = [
    { icon: 'person', title: 'Person' },
    { icon: 'filter', title: 'Filter' },
]
const VIEW_ITEMS = [
    { icon: 'hide', title: 'Hide' },
    { icon: 'groupBy', title: 'Group by' },
]

export function BoardToolbar({ board, activeView, onToggleViewSettings, isHeaderCollapsed = false, onToggleHeaderCollapsed }) {
    // Like monday, a Kanban has no New task or Group by
    const isKanban = activeView.type === 'kanban'
    const [isSearchFocused, setIsSearchFocused] = useState(false)
    // Sent to the store a moment after the last letter. A new text drops the "brought back" tasks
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

    // Adds to the first group, like its "+ Add item"; a board without groups gets one
    async function onAddNewTask() {
        const task = boardService.getEmptyTask('New task',board)
        const firstGroup = board.groups?.[0]
        try {
            if (firstGroup) await addTask(firstGroup.id, task)
            else await addGroup({ ...boardService.getEmptyGroup(), tasks: [task] })
            showNewTaskMsg(task)
        } catch (err) {
            showErrorMsg('Cannot add task')
        }
    }

    return (
        <section className="board-toolbar">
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
                    <Icon name="gear" section="kanbanSettings" />
                </button>
            )}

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
