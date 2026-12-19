import { useEffect, useState } from "react"
import { UserList } from "./UsersList"
import { useSelector } from "react-redux"
import { Popover } from "./Popover"
import Chip from '@mui/material/Chip';
import { MemberAvatar } from "./MemberAvatar";
import { Tooltip } from "@mui/material";
import Badge from '@mui/material/Badge';

export function PeoplePicker({ value, onChange }) {
    const onlineUserIds = useSelector(storeState => storeState.userModule.onlineUserIds)
    const board = useSelector(storeState => storeState.boardModule.board)
    const members = board.members || []
    const [isOpen, setIsOpen] = useState(false)
    const [isMorePopoverOpen, setIsMorePopoverOpen] = useState(false)

    const [textFilter, setTextFilter] = useState('')
    const MAX_AVATARS = 3
    const MAX_CHIPS = 1

    const txt = textFilter.trim().toLowerCase()
    const filteredMembers = members
        .filter(member => !value?.some(person => person._id === member._id))
        .filter(member => [member.username, member.fullname].some(name => name?.toLowerCase().includes(txt)))


    function onUserSelect(user) {
        let newValue
        if (value) {
            newValue = [...value, user]
        } else {
            newValue = [user]
        }



        onChange(newValue)
    }

    function handleUserDeselect(user) {
        const newValue = [...value].filter(member => member._id !== user._id)
        onChange(newValue)
    }
    return <Popover
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        className="people-picker-popover"
        animation="expand"
        trigger={
            <button
                type="button"
                className="label-picker-btn"
                onClick={() => setIsOpen(prevIsOpen => !prevIsOpen)}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
            >
                {value && value.length ?

                    <div className="board-members">
                        {value.slice(0, MAX_AVATARS).map(member => {
                            const isOnline = !!onlineUserIds.find(userId => userId === member._id)

                            return <Tooltip
                                key={member._id}
                                className="people-column-tooltip"
                                arrow={false}
                                classes={{
                                    tooltip: 'custom-tooltip',
                                }}
                                title={
                                    <div className="people-column-tooltip-preview">
                                        <Badge
                                            variant="dot"
                                            overlap="circular"
                                            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                                            sx={{
                                                '& .MuiBadge-badge': {
                                                    backgroundColor: isOnline ? '#00c875' : '#c4c4c4',
                                                    width: 20,
                                                    height: 20,
                                                    minWidth: 10,
                                                    borderRadius: '50%',
                                                    border: '2px solid #fff', // ring so it stands out on the avatar
                                                },
                                            }}
                                        >
                                            <MemberAvatar key={member._id} member={member} className="tooltip-avatar" initialsClassName="" />

                                        </Badge>
                                        <div className="tooltip-info">

                                            <div className="tooltip-fullname">{member.fullname}</div>


                                            <div className="online-status">{isOnline ? 'Online' : 'Offline'}</div>



                                            {(board.owners?.find(owner => owner._id === member._id)
                                                || board.createdBy?._id === member._id)
                                                ?
                                                <div className="tooltip-role admin">Owner</div>
                                                :
                                                <div className="tooltip-role member">Member</div>

                                            }
                                        </div>

                                    </div>
                                }>
                                <span className="avatar-wrapper">
                                    <MemberAvatar key={member._id} member={member} className="avatar" initialsClassName="avatar-placeholder" />
                                </span>
                            </Tooltip>
                        })}
                        {value.length > MAX_AVATARS && <span className="avatar board-members-more">+{value.length - MAX_AVATARS}</span>}
                    </div> :

                    <img className="avatar avatar-empty" src="/img/person-column.svg" alt="" title="No owner" />
                }
            </button>
        }
    >
        <fieldset className="member-search">
            <div className="member-selected">
                {value && value.slice(0, MAX_CHIPS).map(member => {
                    return <Chip
                        key={member._id}
                        label={member.fullname}
                        onDelete={() => handleUserDeselect(member)}
                    />
                })}
                {value?.length > MAX_CHIPS &&

                    <Popover
                        isOpen={isMorePopoverOpen}
                        onClose={() => setIsMorePopoverOpen(false)}
                        className="people-picker-popover-more"
                        animation="expand"
                        trigger={

                            <div className="member-selected member-selected-more"
                                onClick={() => setIsMorePopoverOpen(true)}
                            >
                                <Chip
                                    label={`+${(value.length - MAX_CHIPS)}`}
                                />
                            </div>
                        }>

                        {value.slice(MAX_CHIPS, value.length).map(member => {
                            return <Chip
                                key={member._id}
                                label={member.fullname}
                                onDelete={() => handleUserDeselect(member)}
                            />
                        })}

                    </Popover>


                }
            </div>

            <input
                placeholder="Enter member name"
                value={textFilter}
                onChange={ev => setTextFilter(ev.target.value)}
                type="search"
            />

        </fieldset>

        <h5>Suggested people</h5>
        <UserList
            users={filteredMembers}
            board={board}
            onUserClick={onUserSelect}
        />

    </Popover>
}