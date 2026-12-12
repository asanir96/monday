import { useState } from 'react'
import { getInitials } from '../services/util.service'

export const DEFAULT_AVATAR = '/img/default-avatar.png'

// A person's round picture. When there's no picture, or it fails to load (Google's profile photos
// are rate-limited when other sites show them), it shows their initials instead, or monday's
// default photo when there's no name either.
// member: { fullname, imgUrl }. className goes on the picture and the initials alike,
// initialsClassName only on the initials. Pass withTitle={false} where the name is already shown.
// <MemberAvatar member={member} className="avatar" initialsClassName="avatar-placeholder" />
export function MemberAvatar({ member, className = 'member-avatar', initialsClassName = 'member-avatar-initials', withTitle = true }) {
    const [failedUrl, setFailedUrl] = useState(null)
    const fullname = member?.fullname || ''
    const imgUrl = member?.imgUrl
    const title = withTitle ? fullname || undefined : undefined

    if (imgUrl && imgUrl !== failedUrl) return <img
        className={className}
        src={imgUrl}
        alt={withTitle ? fullname : ''}
        title={title}
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(imgUrl)} />

    if (fullname) return <span className={`${className} ${initialsClassName}`} title={title}>{getInitials(fullname)}</span>

    return <img className={className} src={DEFAULT_AVATAR} alt="" title={title} />
}
