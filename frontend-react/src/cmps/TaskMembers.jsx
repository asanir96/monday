import { MemberAvatar } from './MemberAvatar'

const MAX_AVATARS = 2

// Display-only: the Kanban card and the side panel's header (the table cell is OwnerPicker)
export function TaskMembers({ value = [], members = [] }) {
    const owners = members.filter(member => value.includes(member._id))

    return (
        <>
            {!owners.length && <img className="avatar avatar-empty" src="/img/person-column.svg" alt="" title="No owner" />}
            {owners.slice(0, MAX_AVATARS).map(member => (
                <MemberAvatar key={member._id} member={member} className="avatar" initialsClassName="avatar-placeholder" />
            ))}
            {owners.length > MAX_AVATARS && <span className="avatar avatar-more">+{owners.length - MAX_AVATARS}</span>}
        </>
    )
}
