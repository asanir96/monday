import { Tooltip } from '@mui/material'
import { InlineEdit } from './InlineEdit'
import { Icon } from './Icon'

export function GroupHeader({ group, provided, isMenuOpen, setIsMenuOpen, onRemoveGroup, onRenameGroup, taskCount, isGroupExpanded, setIsGroupExpanded }) {
    console.log('taskCount', taskCount)
    return <header className="group-header" {...provided.dragHandleProps}>
        < Tooltip title={`${isGroupExpanded?'Collapse Group':'Expand Group'}`}>
            <button className={`btn-icon btn-collapse-group${isGroupExpanded ? ' open' : ''}`} onClick={() => setIsGroupExpanded(prev => !prev)}>
                <Icon name="groupChevron" section="table" />
            </button>
        </Tooltip>

        <InlineEdit className="group-title" value={group.title} placeholder="Group name" onSave={onRenameGroup} />
        <span className="task-count">{taskCount} {taskCount === 1 ? 'item' : 'items'}</span>
    </header>
}