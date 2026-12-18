import { useSelector } from 'react-redux'

import { getStatusOption, priorityOptions } from '../services/board'
import { timeAgo } from '../services/util.service'
import { MemberAvatar } from './MemberAvatar'
import { Icon } from './Icon'

// The Activity Log tab of TaskDetails: everything that was done to the task, newest first.
// A row like monday's: when, who, the task, what changed, and its old and new value.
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
            {activities.map(activity => {
                const { icon, title } = _getSubject(activity)
                return (
                    <li key={activity.id} className="activity">
                        <time className="activity-time" title={new Date(activity.createdAt).toLocaleString()}>
                            <ClockIcon />{timeAgo(activity.createdAt)}
                        </time>
                        <MemberAvatar member={activity.byMember || { fullname: 'Guest' }} />
                        <span className="activity-task" title={activity.task.title} dir="auto">{activity.task.title}</span>
                        <span className={`activity-subject${icon ? '' : ' is-wide'}`} title={title}>
                            {icon}<span>{title}</span>
                        </span>
                        {_hasChange(activity) && (
                            <div className="activity-change">
                                <ActivityValue activity={activity} value={activity.from} board={board} />
                                <Icon name="chevronDown" section="boardHeader" className="activity-arrow" />
                                <ActivityValue activity={activity} value={activity.to} board={board} />
                            </div>
                        )}
                        {activity.type === 'created' && (
                            <div className="activity-change"><span className="activity-value">In {activity.group.title}</span></div>
                        )}
                    </li>
                )
            })}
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

// What an activity was done to, as monday shows it: an icon and the column's name ("Status", "Owner")
function _getSubject({ type, column, title }) {
    switch (type) {
        case 'created':
            return { icon: <Icon name="add" section="menu" />, title: 'Created' }
        case 'title':
            return { icon: <Icon name="text" section="emptyCell" />, title: 'Name' }
        case 'moved':
            return { icon: <Icon name="table" section="menu" />, title: 'Group' }
        case 'value':
            return { icon: _getColumnIcon(column.type), title: column.title }
        default:
            // An activity from before the log was built (the demo data): only a title
            return { icon: null, title }
    }
}

function _getColumnIcon(columnType) {
    switch (columnType) {
        case 'members':
            return <Icon name="people" section="kanbanSettings" />
        case 'date':
        case 'timeline':
            return <Icon name="date" section="kanbanSettings" />
        case 'text':
            return <Icon name="text" section="emptyCell" />
        case 'number':
            return <Icon name="numbers" section="emptyCell" />
        case 'files':
            return <Icon name="file" section="emptyCell" />
        default:
            return <LabelIcon />
    }
}

function ClockIcon() {
    return (
        <svg className="activity-clock" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" aria-hidden="true">
            <circle cx="7" cy="7" r="5.9" />
            <path d="M7 3.8V7h2.6" />
        </svg>
    )
}

// Status, priority and labels: a list of labels
function LabelIcon() {
    return (
        <span className="icon" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="3.5" width="14" height="5" rx="1.5" />
                <rect x="3" y="11.5" width="14" height="5" rx="1.5" />
            </svg>
        </span>
    )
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
