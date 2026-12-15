import { useEffect, useState } from "react"
import { UserList } from "./UsersList"
import { useSelector } from "react-redux"
import { Popover } from "./Popover"
import Chip from '@mui/material/Chip';
import { MemberAvatar } from "./MemberAvatar";
import { Tooltip } from "@mui/material";

export function PeoplePicker({ value, onChange }) {
    const board = useSelector(storeState => storeState.boardModule.board)
    const { members } = board

    const [isOpen, setIsOpen] = useState(false)
    const [filteredMembers, setfilteredMembers] = useState(members)
    const [textFilter, setTextFilter] = useState('')
    const MAX_AVATARS = 3

    useEffect(() => {
        const regExp = new RegExp(textFilter, 'i')
        const filtered = members.filter(member => regExp.test(member.username) || regExp.test(member.fullname))
        setfilteredMembers(filtered)
    }, [textFilter, members])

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
                        {value.slice(0, MAX_AVATARS).map(member => (
                            <Tooltip
                                title={
                                    <div>
                                        <MemberAvatar key={member._id} member={member} initialsClassName="" />
                                        <div>{member.fullname}</div>
                                        <div>{member.username}</div>
                                    </div>
                                }>
                                <span>
                                    <MemberAvatar key={member._id} member={member} className="avatar" initialsClassName="" />
                                </span>
                            </Tooltip>
                        ))}
                        {value.length > MAX_AVATARS && <span className="avatar board-members-more">+{value.length - MAX_AVATARS}</span>}
                    </div> :

                    <img className="avatar avatar-empty" src="/img/person-column.svg" alt="" title="No owner" />
                }
            </button>
        }
    >
        <fieldset>
            {value && value.map(member => {
                return <Chip
                    label={member.fullname}
                    onDelete={() => handleUserDeselect(member)}
                />
            })}
            <input
                value={textFilter}
                onChange={ev => setTextFilter(ev.target.value)}
                type="search"
            />

        </fieldset>

        <UserList
            users={filteredMembers}
            board={board}
            onUserClick={onUserSelect}
        />

    </Popover>
}