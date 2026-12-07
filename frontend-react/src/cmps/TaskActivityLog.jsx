import { useSelector } from 'react-redux'

import { getStatusOption, priorityOptions } from '../services/board'
import { timeAgo } from '../services/util.service'
import { MemberAvatar } from './MemberAvatar'

// The Activity Log tab of TaskDetails: everything that was done to the task, newest first.
// The server writes the log (board.activities) whenever the board is saved - see the backend's board.activity.js
// for an activity's shape. Its old and new values are raw (a status id, member ids...), so they are drawn here
export function TaskActivityLog({ task }) {
    const board = useSelector(storeState => storeState.boardModule.board)

    const activities = (board.activities || [])
        .filter(activity => activity.task?.id === task.id)
        .sort((a, b) => b.createdAt - a.createdAt)

    if (!activities.length) return <p className="task-details-empty">No activity yet for this item</p>

    return (
        <ul className="activity-list">
            {activities.map(activity => (
                <li key={activity.id} className="activity">
                    <MemberAvatar member={activity.byMember} />
                    <div className="activity-body">
                        <p className="activity-summary">
                            <span className="activity-author">{activity.byMember?.fullname || 'Guest'}</span>
                            {' '}{_getSummary(activity)}
                        </p>
                        {_hasChange(activity) && (
                            <div className="activity-change">
                                <ActivityValue activity={activity} value={activity.from} board={board} />
                                <span className="activity-arrow" aria-label="to">→</span>
                                <ActivityValue activity={activity} value={activity.to} board={board} />
                            </div>
                        )}
                    </div>
                    <time className="activity-time" title={new Date(activity.createdAt).toLocaleString()}>
                        {timeAgo(activity.createdAt)}
                    </time>
                </li>
            ))}
        </ul>
    )
}

// One old/new value of an activity, drawn like its cell on the board (a colored label, avatars, a date...)
function ActivityValue({ activity, value, board }) {
    if (_isEmpty(value)) return <span className="activity-value empty">Empty</span>
    if (activity.type !== 'value') return <span className="activity-value">{value}</span>

    switch (activity.column.type) {
        case 'status':
            return <LabelValue option={getStatusOption(value)} />
        case 'priority':
            return <LabelValue option={priorityOptions.find(option => option.id === value)} />
        case 'labels':
            return <LabelValue option={board.labels?.find(label => label.id === value)} />
        case 'members':
            return (
                <span className="activity-value activity-members">
                    {value.map(memberId => {
                        const member = board.members?.find(member => member._id === memberId)
                        return <MemberAvatar key={memberId} member={member || { fullname: 'Unknown' }} />
                    })}
                </span>
            )
        case 'date':
            return <span className="activity-value">{_formatDate(value)}</span>
        case 'timeline':
            return <span className="activity-value">{_formatDate(value.startDate)} - {_formatDate(value.endDate)}</span>
        case 'files':
            return <span className="activity-value" title={value.join(', ')}>{value.length === 1 ? value[0] : `${value.length} files`}</span>
        default:
            return <span className="activity-value">{String(value)}</span>
    }
}

function LabelValue({ option }) {
    if (!option?.title) return <span className="activity-value empty">Empty</span>
    return <span className="activity-value activity-label" style={{ backgroundColor: option.color }}>{option.title}</span>
}

function _getSummary(activity) {
    switch (activity.type) {
        case 'created':
            return <>created this item in <strong>{activity.group.title}</strong></>
        case 'title':
            return 'renamed the item'
        case 'moved':
            return 'moved the item to another group'
        case 'removed':
            return 'deleted the item'
        case 'value':
            return <>changed <strong>{activity.column.title}</strong></>
        default:
            // An activity from before the log was built (the demo data): only a title
            return activity.title
    }
}

function _hasChange(activity) {
    return ['title', 'moved', 'value'].includes(activity.type)
}

function _isEmpty(value) {
    if (value === undefined || value === null || value === '') return true
    if (Array.isArray(value)) return value.length === 0
    if (typeof value === 'object') return Object.values(value).every(_isEmpty)
    return false
}

// '2026-11-10' -> 'Nov 10'
function _formatDate(dateStr) {
    if (!dateStr) return ''
    // 'YYYY-MM-DD' is read as a local date (new Date('2026-11-10') would be UTC midnight - the day before, west of UTC)
    const [year, month, day] = String(dateStr).split('-').map(Number)
    const date = new Date(year, month - 1, day)
    if (isNaN(date)) return dateStr
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
