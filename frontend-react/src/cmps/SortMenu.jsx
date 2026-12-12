import { useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

import { getActiveSortRules, getEmptySortRule, getSortColumns, getViewSortBy } from '../services/board'
import { saveViewSortBy, setViewSortBy } from '../store/actions/board.actions'
import { showErrorMsg, showSuccessMsg } from '../services/event-bus.service'
import { Icon } from './Icon'
import { Popover } from './Popover'
import { SelectBox } from './SelectBox'

const DIR_OPTIONS = [
    { value: 'asc', label: 'Ascending' },
    { value: 'desc', label: 'Descending' },
]

// The toolbar's Sort, like monday: rules of column + order, the first rule first. A sort is the view's own;
// it's kept until the board is left, and "Save to this view" keeps it for good
export function SortMenu({ board, view }) {
    const taskSortBy = useSelector(storeState => storeState.boardModule.taskSortBy)
    const [isOpen, setIsOpen] = useState(false)
    // The empty row shown when there's no rule yet - the same one, so its id stays
    const emptyRuleRef = useRef(getEmptySortRule())
    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 2 } }))

    const sortBy = getViewSortBy(view, taskSortBy)
    const rules = sortBy.length ? sortBy : [emptyRuleRef.current]
    const activeRules = getActiveSortRules(sortBy)
    const isChanged = !_isSameSort(activeRules, view.sortBy || [])
    const columnOptions = getSortColumns(board).map(column => ({ value: column.id, label: column.title }))

    function onUpdateRule(ruleToSave) {
        setViewSortBy(view.id, rules.map(rule => rule.id === ruleToSave.id ? ruleToSave : rule))
    }

    function onRemoveRule(ruleId) {
        setViewSortBy(view.id, rules.filter(rule => rule.id !== ruleId))
    }

    function onAddRule() {
        setViewSortBy(view.id, [...rules, getEmptySortRule()])
    }

    function onDragEnd({ active, over }) {
        if (!over || active.id === over.id) return
        const ruleIds = rules.map(rule => rule.id)
        setViewSortBy(view.id, arrayMove(rules, ruleIds.indexOf(active.id), ruleIds.indexOf(over.id)))
    }

    async function onSaveToView() {
        try {
            await saveViewSortBy(view, sortBy)
            showSuccessMsg(`"${view.title}" view updated successfully`)
        } catch (err) {
            showErrorMsg('Cannot save the sort')
        }
    }

    return (
        <Popover
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            className="sort-menu"
            animation="expand"
            trigger={
                <button
                    className={`btn-toolbar-item${activeRules.length ? ' is-active' : ''}`}
                    title="Sort board by any column"
                    onClick={() => setIsOpen(isOpen => !isOpen)}
                >
                    <span className="item-icon">
                        <Icon name="sort" section="boardToolbar" />
                    </span>
                    <span className="item-title">Sort{activeRules.length ? ` / ${activeRules.length}` : ''}</span>
                </button>
            }
        >
            <header className="sort-menu-header">
                <h4>
                    Sort by
                    <span className="sort-help" title="Sort the items by one or more columns"><Icon name="info" section="menu" /></span>
                </h4>
                <button
                    className="btn-save-sort"
                    disabled={!isChanged}
                    title={isChanged ? '' : 'No changes were made'}
                    onClick={onSaveToView}
                >
                    Save to this view
                </button>
            </header>

            <div className="sort-rule sort-rule-titles">
                <span>Column</span>
                <span>Order</span>
            </div>

            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={rules.map(rule => rule.id)} strategy={verticalListSortingStrategy}>
                    {rules.map(rule => (
                        <SortRule
                            key={rule.id}
                            rule={rule}
                            columnOptions={columnOptions}
                            isRemovable={rules.length > 1 || !!rule.columnId}
                            onUpdate={onUpdateRule}
                            onRemove={onRemoveRule} />
                    ))}
                </SortableContext>
            </DndContext>

            <button className="btn-add-sort" disabled={rules.some(rule => !rule.columnId)} onClick={onAddRule}>
                + New sort
            </button>
        </Popover>
    )
}

function SortRule({ rule, columnOptions, isRemovable, onUpdate, onRemove }) {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition } = useSortable({ id: rule.id })

    return (
        <div className="sort-rule" ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}>
            <button className="btn-drag-rule" title="Drag to reorder" ref={setActivatorNodeRef} {...attributes} {...listeners}>
                ⠿
            </button>
            <SelectBox
                value={rule.columnId}
                options={columnOptions}
                placeholder="Choose column"
                onChange={columnId => onUpdate({ ...rule, columnId })}
                onClear={() => onUpdate({ ...rule, columnId: '' })} />
            <SelectBox
                value={rule.dir}
                options={DIR_OPTIONS}
                onChange={dir => onUpdate({ ...rule, dir })} />
            {isRemovable
                ? <button className="btn-remove-rule" title="Remove sort" onClick={() => onRemove(rule.id)}>✕</button>
                : null}
        </div>
    )
}

function _isSameSort(rules1, rules2) {
    if (rules1.length !== rules2.length) return false
    return rules1.every((rule, idx) => rule.columnId === rules2[idx].columnId && rule.dir === rules2[idx].dir)
}
