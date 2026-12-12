import { useState } from 'react'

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
                <label className="field">
                    <span>Kanban Column</span>
                    <select name="columnId" value={settings.columnId} onChange={handleChange}>
                        {getKanbanColumns(board).map(column => (
                            <option key={column.id} value={column.id}>{column.title}</option>
                        ))}
                    </select>
                </label>
                <label className="checkbox">
                    <input type="checkbox" name="isBatteryShown" checked={settings.isBatteryShown} onChange={handleChange} />
                    Show battery
                </label>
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

                <label className="checkbox">
                    <input type="checkbox" name="isColumnNameShown" checked={settings.isColumnNameShown} onChange={handleChange} />
                    Show column name
                </label>
                <label className="checkbox">
                    <input type="checkbox" name="isCoverImageShown" checked={settings.isCoverImageShown} onChange={handleChange} />
                    Display cover image
                </label>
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
