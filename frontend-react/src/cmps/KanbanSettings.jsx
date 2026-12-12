import { useEffect, useRef, useState } from 'react'

import { getKanbanColumns, getKanbanSettings, getShownColumns } from '../services/board'
import { updateView } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { Icon } from './Icon'

// The Kanban view's settings panel (monday's "Widget settings", from the toolbar's settings button).
// Every change is saved on the view at once, and the cards update live
export function KanbanSettings({ board, view, onClose }) {
    // Like monday: one section is open at a time
    const [openSection, setOpenSection] = useState('kanban')
    const settings = getKanbanSettings(view, board)
    const shownColumns = getShownColumns(board.columns)
    const cardColumns = settings.cardColumnIds.map(columnId => shownColumns.find(column => column.id === columnId)).filter(Boolean)
    const trayColumns = shownColumns.filter(column => !settings.cardColumnIds.includes(column.id))

    // On monday's preview card, People sits in the card's footer and Text takes a full row
    const previewChipColumns = cardColumns.filter(column => !PEOPLE_TYPES.includes(column.type))
    const previewPeopleColumns = cardColumns.filter(column => PEOPLE_TYPES.includes(column.type))

    async function onUpdateSettings(changes) {
        try {
            await updateView({ ...view, kanban: { ...view.kanban, ...changes } })
        } catch (err) {
            showErrorMsg('Cannot save the settings')
        }
    }

    function handleChange(ev) {
        const { name, type, value, checked } = ev.target
        onUpdateSettings({ [name]: type === 'checkbox' ? checked : value })
    }

    // Like monday: a column put back on the cards goes last
    function onToggleCardColumn(columnId) {
        const cardColumnIds = settings.cardColumnIds.includes(columnId)
            ? settings.cardColumnIds.filter(id => id !== columnId)
            : [...settings.cardColumnIds, columnId]
        onUpdateSettings({ cardColumnIds })
    }

    function onToggleSection(section) {
        setOpenSection(prevSection => prevSection === section ? null : section)
    }

    return (
        <aside className="kanban-settings">
            <header className="settings-header">
                <h3>
                    <Icon name="gear" section="kanbanSettings" />
                    Widget settings
                </h3>
                <button className="btn-close" title="Close" aria-label="Close" onClick={onClose}>✕</button>
            </header>

            <SettingsSection title="Kanban" isOpen={openSection === 'kanban'} onToggle={() => onToggleSection('kanban')}>
                <div className="field">
                    <span className="field-label">Kanban Column</span>
                    <ColumnSelect
                        columns={getKanbanColumns(board)}
                        value={settings.columnId}
                        onSelect={columnId => onUpdateSettings({ columnId })} />
                </div>
                {/* Like monday: each option under the column sits below a divider */}
                <SettingsCheckbox className="settings-field" name="isBatteryShown" checked={settings.isBatteryShown} onChange={handleChange}>
                    Show battery
                </SettingsCheckbox>
            </SettingsSection>

            <SettingsSection title="Customize your Kanban card" isOpen={openSection === 'card'} onToggle={() => onToggleSection('card')}>
                <p className="hint">Click the columns you want to show on your cards:</p>

                <div className="column-chips">
                    {trayColumns.map(column => (
                        <ColumnChip key={column.id} column={column} onToggleCardColumn={onToggleCardColumn} />
                    ))}
                </div>

                {/* monday shows the card on a grey, dashed drop area */}
                <div className="preview-area">
                    <div className="preview-card">
                        <p className="preview-title">Your task name...</p>
                        <div className="column-chips">
                            {previewChipColumns.map(column => (
                                <ColumnChip key={column.id} column={column} onToggleCardColumn={onToggleCardColumn} />
                            ))}
                        </div>
                        <footer className="preview-footer">
                            {previewPeopleColumns.map(column => (
                                <button
                                    key={column.id}
                                    className="btn-preview-people"
                                    title={`${column.title} (click to hide)`}
                                    onClick={() => onToggleCardColumn(column.id)}
                                >
                                    <Icon name="people" section="kanbanSettings" />
                                </button>
                            ))}
                            <span className="preview-actions">
                                <Icon name="discussionBubble" section="boardHeader" />
                                <Icon name="subitems" section="kanbanSettings" />
                            </span>
                        </footer>
                    </div>
                </div>

                <SettingsCheckbox name="isColumnNameShown" checked={settings.isColumnNameShown} onChange={handleChange}>
                    Show column name
                </SettingsCheckbox>
                <SettingsCheckbox name="isCoverImageShown" checked={settings.isCoverImageShown} onChange={handleChange}>
                    Display cover image
                </SettingsCheckbox>
            </SettingsSection>
        </aside>
    )
}

// A section with a grey title bar that opens and closes (monday's settings "steps")
function SettingsSection({ title, isOpen, onToggle, children }) {
    return (
        <section className={`settings-section${isOpen ? ' open' : ''}`}>
            <button className="section-title" aria-expanded={isOpen} onClick={onToggle}>
                {title}
                <Icon name="chevronDown" section="boardHeader" className="section-chevron" />
            </button>
            {isOpen && <div className="section-content">{children}</div>}
        </section>
    )
}

const PEOPLE_TYPES = ['members', 'people']
const LABEL_TYPES = ['status', 'priority', 'labels']

// Like monday: a column chip starts with its column type's icon. Label columns get a grey bar instead,
// numbers a "- -" box, and Text takes a whole row on the card
function ColumnChip({ column, onToggleCardColumn }) {
    const type = column.type
    return (
        <button className={`column-chip ${type}`} title={column.title} onClick={() => onToggleCardColumn(column.id)}>
            {LABEL_TYPES.includes(type) && <span className="label-bar" />}
            {type === 'number' && <span className="number-box">- -</span>}
            {PEOPLE_TYPES.includes(type) && <Icon name="people" section="kanbanSettings" />}
            {['date', 'timeline'].includes(type) && <Icon name="date" section="kanbanSettings" />}
            {type === 'text' && <Icon name="text" section="emptyCell" />}
            {type === 'files' && <Icon name="file" section="emptyCell" />}
            <span className="chip-title">{column.title}</span>
        </button>
    )
}

// monday's dropdown: a 40px field with the column's type icon, and a menu of the columns under it
function ColumnSelect({ columns, value, onSelect }) {
    const [isOpen, setIsOpen] = useState(false)
    const selectRef = useRef()
    const selectedColumn = columns.find(column => column.id === value)

    // Close on a click outside or on Escape
    useEffect(() => {
        if (!isOpen) return
        function onDocMouseDown(ev) {
            if (!selectRef.current.contains(ev.target)) setIsOpen(false)
        }
        function onDocKeyDown(ev) {
            if (ev.key === 'Escape') setIsOpen(false)
        }
        document.addEventListener('mousedown', onDocMouseDown)
        document.addEventListener('keydown', onDocKeyDown)
        return () => {
            document.removeEventListener('mousedown', onDocMouseDown)
            document.removeEventListener('keydown', onDocKeyDown)
        }
    }, [isOpen])

    function onSelectColumn(columnId) {
        setIsOpen(false)
        if (columnId !== value) onSelect(columnId)
    }

    return (
        <div className={`column-select${isOpen ? ' open' : ''}`} ref={selectRef}>
            <button className="select-trigger" aria-haspopup="listbox" aria-expanded={isOpen} onClick={() => setIsOpen(prevIsOpen => !prevIsOpen)}>
                {selectedColumn && <ColumnTypeIcon column={selectedColumn} />}
                <span className="select-value">{selectedColumn?.title}</span>
                <Icon name="chevronDown" section="boardHeader" className="select-chevron" />
            </button>

            {isOpen && (
                <ul className="select-menu" role="listbox">
                    {columns.map(column => (
                        <li key={column.id} role="option" aria-selected={column.id === value}>
                            <button className={`select-option${column.id === value ? ' selected' : ''}`} onClick={() => onSelectColumn(column.id)}>
                                <ColumnTypeIcon column={column} />
                                <span className="select-value">{column.title}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

// The Kanban columns are all label columns, which monday marks with its green status icon
function ColumnTypeIcon({ column }) {
    const name = LABEL_TYPES.includes(column.type) ? 'status' : column.type
    return <Icon name={name} section="columnPicker" className="column-type-icon" />
}

// monday's checkbox: a 16px box that turns blue with a white check
function SettingsCheckbox({ name, checked, onChange, className = '', children }) {
    return (
        <label className={`checkbox ${className}`}>
            <span className="checkbox-box">
                <input type="checkbox" name={name} checked={checked} onChange={onChange} />
                <Icon name="check" section="kanbanSettings" className="checkbox-check" />
            </span>
            {children}
        </label>
    )
}
