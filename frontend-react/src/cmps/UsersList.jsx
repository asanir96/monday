import { MemberAvatar } from "./MemberAvatar"
import { Tooltip } from "@mui/material"
export function UserList({ users, board, userActions, onUserClick }) {
    let onRemoveUser
    let onAddBoardOwner

    if (userActions) {
        onRemoveUser = userActions.onRemoveUser
        onAddBoardOwner = userActions.onAddBoardOwner
    }

    return (
        <ul className="users-list">
            {users && users.length ? users.map(user => {
                const isOwner = board.owners?.some(owner => owner._id === user._id) || board.createdBy?._id === user._id

                return <li key={user._id} onClick={ev => onUserClick(user, ev)}>
                    <div className='user-preview'>
                        <MemberAvatar member={user} initialsClassName="initials" />
                        <div className='user-fullname'>{user.fullname}</div>
                        {/* <Tooltip title={user.fullname}><div className='user-fullname'>{user.fullname}</div></Tooltip> */}
                    </div>
                    {userActions &&
                        <div className='user-actions'>
                            <button className={`btn-icon owner-btn${isOwner ? ' owner' : ''}`} onClick={() => onAddBoardOwner(user)}>
                                <Icon name="boardOwner" section="inviteDialog" />

                            </button>
                            <button className='btn-icon remove-btn' onClick={() => onRemoveUser(user)}>
                                <Icon name="removeFromBoard" section="inviteDialog" />

                            </button>
                        </div>
                    }

                </li>
            }) :
                <div className='empty-msg'>
                    No users in this board yet..
                </div>
            }
        </ul>
    )
}