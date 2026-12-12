import { getKanbanColumns, getKanbanSettings, getShownColumns } from '../services/board'
import { updateView } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'

// The Kanban view's settings panel (monday's "Widget settings", from the toolbar's settings button).
// Every change is saved on the view at once, and the cards update live
export function KanbanSettings({ board, view, onClose }) {
    const settings = getKanbanSettings(view, board)
    const shownColumns = getShownColumns(board.columns)
    const cardColumns = settings.cardColumnIds.map(columnId => shownColumns.find(column => column.id === columnId)).filter(Boolean)
    const trayColumns = shownColumns.filter(column => !settings.cardColumnIds.includes(column.id))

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

    return (
        <aside className="kanban-settings">
            <header className="settings-header">
                <h3>Kanban settings</h3>
                <button className="btn-close" title="Close" aria-label="Close" onClick={onClose}>✕</button>
            </header>

            <section className="settings-section">
                <h4>Kanban</h4>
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
            </section>

            <section className="settings-section">
                <h4>Customize your Kanban card</h4>
                <p className="hint">Click the columns you want to show on your cards:</p>

                <div className="column-chips">
                    {trayColumns.map(column => (
                        <button key={column.id} className="column-chip" onClick={() => onToggleCardColumn(column.id)}>
                            {column.title}
                        </button>
                    ))}
                </div>

                {/* monday shows the card on a grey, dashed drop area */}
                <div className="preview-area">
                    <div className="preview-card">
                        <p className="preview-title">Your task name...</p>
                        <div className="column-chips">
                            {cardColumns.map(column => (
                                <button key={column.id} className="column-chip on-card" onClick={() => onToggleCardColumn(column.id)}>
                                    {column.title}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <label className="checkbox">
                    <input type="checkbox" name="isColumnNameShown" checked={settings.isColumnNameShown} onChange={handleChange} />
                    Show column name
                </label>
            </section>
        </aside>
    )
}
