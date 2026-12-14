import { useState, useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { loadUsers } from '../store/actions/user.actions'

import { Popover } from './Popover'
import { Icon } from './Icon'
import { updateBoardOptimistic } from '../store/actions/board.actions'
import { showErrorMsg, showSuccessMsg } from '../services/event-bus.service'
import { makeId } from '../services/util.service'
import { MemberAvatar } from './MemberAvatar'
import { Tooltip } from '@mui/material'
import Dialog from '@mui/material/Dialog';
import { InviteMembers } from './InviteMembers'
import { debounce } from '../services/util.service'
import { useEffectUpdate } from '../customHooks/useEffectUpdate'
const MAX_SHOWN = 3

// Members avatars + Invite / copy link buttons of the board header
export function BoardMembers({ board }) {
    const [openPopover, setOpenPopover] = useState(null) // null | 'members' | 'invite'
    const [name, setName] = useState('')
    const setNameDebounced = useRef(debounce(setName, 300)).current

    useEffect(() => {
        searchUsers()
    }, [name])

    useEffectUpdate(() => {
        setNameDebounced(name)
    }, [name])

    const members = board.members || []
    const shownMembers = members.slice(0, MAX_SHOWN)
    const hiddenCount = members.length - shownMembers.length

    function togglePopover(popoverName) {
        setOpenPopover(prev => (prev === popoverName ? null : popoverName))
    }

    function closePopover(ev) {
        ev.preventDefault()
        setName('')
        setOpenPopover(null)
    }

    async function searchUsers() {
        try {
            await loadUsers({ name })
        } catch (err) {
            console.log(err)
        }
    }

    // async function onInvite(ev) {
    //     ev.preventDefault()
    //     const fullname = name.trim()
    //     if (!fullname) return
    //     if (members.some(member => member.fullname.toLowerCase() === fullname.toLowerCase())) {
    //         showErrorMsg(`${fullname} is already a member`)
    //         return
    //     }

    //     // No users service yet - a new member is just a mini-user {_id, fullname, imgUrl}
    //     const member = { _id: makeId(), fullname, imgUrl: '' }
    //     setName('')
    //     try {
    //         await updateBoardOptimistic({ ...board, members: [...members, member] })
    //     } catch (err) {
    //         showErrorMsg('Cannot invite member')
    //     }
    // }
    async function onRemoveUser(user) {
        const { _id: userId } = user
        if (!userId || !members.some(member => member._id === userId)) {
            showErrorMsg(`Something went wrong`)
            return
        }

        try {
            await updateBoardOptimistic({ ...board, members: members.filter(member => member._id !== user._id) })
            showSuccessMsg('Successfully removed 1 user from board')
        } catch (err) {
            showErrorMsg('Cannot remove member')
        }
    }

    async function onAddBoardOwner(user) {
        const { _id: userId } = user

        if (!userId || !members.some(member => member._id === userId)) {
            showErrorMsg(`Something went wrong`)
            return
        }

        try {
            await updateBoardOptimistic({ ...board, owners: board.owners ? [...board.owners, user] : [user] })
            showSuccessMsg('A board owner was successfully added')

        } catch (err) {
            showErrorMsg('Cannot invite member')
        }
    }
    async function onInvite(user) {
        const { fullname, _id: userId } = user
        if (userId && members.find(member => member._id === userId)) {
            showErrorMsg(`${fullname} is already a member`)
            return
        }

        try {
            await updateBoardOptimistic({ ...board, members: [...members, user] })
            showSuccessMsg('Successfully invited 1 user')

        } catch (err) {
            showErrorMsg('Cannot invite member')
        }
    }

    async function onCopyLink() {
        try {
            await navigator.clipboard.writeText(window.location.href)
            showSuccessMsg('Board link copied')
        } catch (err) {
            showErrorMsg('Cannot copy the link')
        }
    }

    return (
        <div className="board-members">
            <Popover
                isOpen={openPopover === 'members'}
                onClose={closePopover}
                className="members-popover"
                trigger={
                    <button
                        className="btn-members"
                        onClick={() => togglePopover('members')}
                        aria-label="Board members"
                        aria-expanded={openPopover === 'members'}
                    >
                        {shownMembers.map(member => (
                            <MemberAvatar key={member._id} member={member} initialsClassName="initials" />
                        ))}
                        {hiddenCount > 0 && <span className="members-more">+{hiddenCount}</span>}
                    </button>
                }
            >
                <MemberList members={members} />
            </Popover>

            <div className="invite-group">
                <button
                    className="btn-invite"
                    onClick={() => togglePopover('invite')}
                    aria-expanded={openPopover === 'invite'}
                >
                    Invite / {members.length}
                </button>

                <Dialog
                    fullWidth={605}
                    // maxWidth={605}
                    onClose={closePopover}
                    open={openPopover === 'invite'}
                    className="invite-popover"
                >
                    <InviteMembers
                        board={board}
                        name={name}
                        setName={setName}
                        onInvite={onInvite}
                        onRemoveUser={onRemoveUser}
                        onAddBoardOwner={onAddBoardOwner}
                        onCloseModal={closePopover} />
                </Dialog>

                <button className="btn-copy-link" title="Copy board link" onClick={onCopyLink}>
                    <Icon name="copyLink" section="boardHeader" />
                </button>
            </div>
        </div >
    )
}

function MemberList({ members }) {
    return (
        <ul className="member-list">
            {members.map(member => (
                <li key={member._id}>
                    <MemberAvatar member={member} initialsClassName="initials" />
                    <span>{member.fullname}</span>
                </li>
            ))}
        </ul>
    )
}


