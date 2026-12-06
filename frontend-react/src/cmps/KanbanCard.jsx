import { useNavigate } from 'react-router'

import { getLabelOptions } from '../services/board'
import { formatDate } from '../services/util.service'
import { TaskMembers } from './TaskMembers'

// A Kanban card: the task's title and a chip per column the view shows on cards (empty values are hidden)
export function KanbanCard({ task, board, viewId, settings, isDragging = false }) {
    const navigate = useNavigate()

    const cardColumns = settings.cardColumnIds
        .map(columnId => board.columns.find(column => column.id === columnId))
        .filter(Boolean)

    return (
        <article
            className={`kanban-card${isDragging ? ' is-dragging' : ''}`}
            onClick={() => navigate(`/board/${board._id}/views/${viewId}/task/${task.id}`)}
        >
            <h4 className="card-title">{task.title}</h4>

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
        case 'date':
            return <span className="card-chip">{formatDate(value)}{columnName}</span>
        case 'files':
            return <span className="card-chip">{value.map(file => file.name).join(', ')}{columnName}</span>
        default: // text, number
            return <span className="card-chip">{String(value)}{columnName}</span>
    }
}
