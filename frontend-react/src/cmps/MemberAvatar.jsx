import { getInitials } from '../services/util.service'

// A person's round picture, or their initials when there is none. member: { fullname, imgUrl }
export function MemberAvatar({ member }) {
    const fullname = member?.fullname || 'Guest'
    if (member?.imgUrl) return <img className="member-avatar" src={member.imgUrl} alt={fullname} title={fullname} />
    return <span className="member-avatar member-avatar-initials" title={fullname}>{getInitials(fullname)}</span>
}
