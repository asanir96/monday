import { useEffect, useState } from 'react'

// monday's "Column limit" window (a Kanban column's ⋯ menu). An empty value means no limit.
// <ColumnLimitModal limit={3} onSave={limit => ...} onClose={() => ...} />  -  onSave gets a number or null
export function ColumnLimitModal({ limit, onSave, onClose }) {
    const [limitToEdit, setLimitToEdit] = useState({ maxTasks: limit === undefined || limit === null ? '' : String(limit) })
    const isValid = /^\d*$/.test(limitToEdit.maxTasks)

    useEffect(() => {
        function onKeyDown(ev) {
            if (ev.key === 'Escape') onClose()
        }
        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
    }, [onClose])

    function handleChange(ev) {
        const field = ev.target.name
        const value = ev.target.value
        setLimitToEdit(prevLimit => ({ ...prevLimit, [field]: value }))
    }

    function onSubmit(ev) {
        ev.preventDefault()
        if (!isValid) return
        onSave(limitToEdit.maxTasks === '' ? null : +limitToEdit.maxTasks)
    }

    return (
        <div className="column-limit-modal-overlay" onMouseDown={ev => ev.target === ev.currentTarget && onClose()}>
            <form className="column-limit-modal" role="dialog" aria-label="Column limit" onSubmit={onSubmit}>
                <button type="button" className="btn-close" title="Close" onClick={onClose}>✕</button>
                <h2>Column limit</h2>

                <label className="limit-field">
                    <span className="field-label">Maximum tasks</span>
                    <span className={`input-wrapper${isValid ? '' : ' is-invalid'}`}>
                        <input
                            name="maxTasks"
                            value={limitToEdit.maxTasks}
                            placeholder="No limit set"
                            maxLength={3}
                            autoFocus
                            onChange={handleChange} />
                        {limitToEdit.maxTasks && (
                            <button
                                type="button"
                                className="btn-clear"
                                title="Clear"
                                onClick={() => setLimitToEdit({ maxTasks: '' })}
                            >
                                ✕
                            </button>
                        )}
                    </span>
                    {!isValid && <span className="field-error">Enter a number between 0 and 999</span>}
                </label>

                <div className="modal-actions">
                    <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
                    <button className="btn-save" disabled={!isValid}>Save</button>
                </div>
            </form>
        </div>
    )
}
