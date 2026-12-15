import { useState } from 'react'
import { getInitials } from '../services/util.service'

export const DEFAULT_AVATAR = '/img/default-avatar.png'

// A round picture, or the initials when it fails (Google rate-limits hotlinked photos)
// className goes on the picture and the initials alike, initialsClassName on the initials only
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
