import { useNavigate } from 'react-router'

import { getLabelOptions } from '../services/board'
import { formatDate } from '../services/util.service'
import { updateTask } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { InlineEdit } from './InlineEdit'
import { TaskMembers } from './TaskMembers'

// isNew: a task just added from its column - its title opens for editing (onTitleEditEnd when it closes)
export function KanbanCard({ task, group, board, viewId, settings, isOverlay = false, isNew = false, onTitleEditEnd }) {
    const navigate = useNavigate()

    async function onRenameTask(title) {
        try {
            await updateTask(group.id, { ...task, title })
        } catch (err) {
            showErrorMsg('Cannot rename item')
        }
    }

    const cardColumns = settings.cardColumnIds
        .map(columnId => board.columns.find(column => column.id === columnId))
        .filter(Boolean)

    const coverFile = settings.isCoverImageShown && board.columns
        .filter(column => column.type === 'files')
        .flatMap(column => task.values[column.id] || [])
        .find(file => file.type?.startsWith('image/') && file.url)

    return (
        <article
            className={`kanban-card${isOverlay ? ' is-overlay' : ''}`}
            onClick={() => navigate(`/board/${board._id}/views/${viewId}/task/${task.id}`)}
        >
            {coverFile && <img className="card-cover" src={coverFile.url} alt={coverFile.name} loading="lazy" />}

            {/* Typing in the rename input doesn't drag the card */}
            <h4
                className="card-title"
                onClick={ev => ev.stopPropagation()}
                onPointerDown={ev => ev.target.closest('input') && ev.stopPropagation()}
                onKeyDown={ev => ev.target.closest('input') && ev.stopPropagation()}
            >
                <InlineEdit
                    value={task.title}
                    onSave={onRenameTask}
                    isMultiline
                    isEscSaving
                    isSelectingAll={false}
                    isEditingOnMount={isNew}
                    onEditEnd={onTitleEditEnd} />
            </h4>

            <div className="card-chips">
                {cardColumns.map(column => (
                    <CardChip
                        key={column.id}
                        column={column}
                        value={task.values[column.id]}
                        board={board}
                        isColumnNameShown={settings.isColumnNameShown} />
                ))}
            </div>
        </article>
    )
}

function CardChip({ column, value, board, isColumnNameShown }) {
    // Like monday, a status with no value shows its default label
    if (column.type === 'status' && !value) value = 'notStarted'
    if (value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length)) return null
    const columnName = isColumnNameShown && <span className="chip-column-name">({column.title})</span>

    switch (column.type) {
        case 'status':
        case 'priority':
        case 'labels': {
            const label = getLabelOptions(column, board).find(option => option.id === value)
            if (!label) return null
            return (
                <span className="card-chip label-chip" style={{ '--label-color': label.color }}>
                    <span className="chip-txt">{label.title}</span>
                    {columnName}
                </span>
            )
        }
        case 'members':
            return <span className="card-members"><TaskMembers value={value} members={board.members} /></span>
        // A People cell keeps the people themselves ({ _id, fullname, imgUrl }), not ids into board.members
        case 'people':
            return <span className="card-members"><TaskMembers value={value.map(member => member._id)} members={value} /></span>
        case 'date':
            return <span className="card-chip">{formatDate(value)}{columnName}</span>
        // { startDate, endDate } ('YYYY-MM-DD' or null) -> "Dec 3 - Dec 9", or the one date that's set
        case 'timeline': {
            const dates = [value.startDate, value.endDate].filter(Boolean).map(formatDate)
            if (!dates.length) return null
            return <span className="card-chip">{dates.join(' - ')}{columnName}</span>
        }
        case 'files':
            return <span className="card-chip">{value.map(file => file.name).join(', ')}{columnName}</span>
        default: // text, number
            return <span className="card-chip">{String(value)}{columnName}</span>
    }
}
