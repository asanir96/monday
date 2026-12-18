import { useEffect, useState, useRef } from 'react';
import { useEffectUpdate } from '../customHooks/useEffectUpdate'
import { debounce } from '../services/util.service';
import { useSelector } from 'react-redux';
import { MemberAvatar } from './MemberAvatar'

import { Tooltip } from '@mui/material'
import { Icon } from './Icon'
import Divider from '@mui/material/Divider';

import TextField from '@mui/material/TextField';
import Autocomplete from '@mui/material/Autocomplete';


export function InviteMembers({ board, name, setName, onInvite, onRemoveUser, onAddBoardOwner, onCloseModal }) {
    const users = useSelector(storedState => storedState.userModule.users)
    const [nameDraft, setNameDraft] = useState('')

    const setNameDebounced = useRef(debounce(setName, 300)).current


    useEffectUpdate(() => {
        setNameDebounced(nameDraft)
    }, [nameDraft])

    return <section className='members-dialog'>
        <form className="invite-form" onSubmit={ev => ev.preventDefault()}>
            <div className='dialog-header'>
                <h2>Invite to this board</h2>

                <button onClick={onCloseModal} type="button">
                    <Icon name="removeFromBoard" section="inviteDialog" />
                </button>
            </div>


            <Autocomplete
                noOptionsText="No matching users"
                inputValue={nameDraft}
                value={null}
                forcePopupIcon={false}
                onChange={(ev, user) => {
                    if (!user) return
                    setNameDraft('')
                    onInvite(user)
                }}

                groupBy={() => 'Users'}
                renderGroup={(params) => (
                    <li key={params.key}>
                        <div className="dropdown-header">
                            People
                        </div>
                        <ul className="invite-dropdown-list">
                            {params.children}
                        </ul>
                    </li>
                )}
                slotProps={{
                    popper: {
                        modifiers: [
                            {
                                name: 'offset',
                                options: {
                                    offset: [0, -4],
                                },
                            },
                        ],
                    },
                    paper: {
                        sx: {
                            border: '1px solid #c3c6d4;',

                            width: '100%',
                            marginTop: '0px',
                            top: -2,
                            borderRadius: '8px',
                            boxShadow: `
    0 4px 10px rgba(88, 88, 88, 0.12),
    4px 0 10px rgba(88, 88, 88, 0.08),
    -4px 0 10px rgba(88, 88, 88, 0.08)
`,
                            marginTop: '4px',
                            backgroundColor: '#fff',
                        },
                    },
                }}
                className='invite-members-dropdown'
                onInputChange={(ev, newValue, reason) => {
                    if (reason === 'selectOption') return
                    setNameDraft(newValue)
                }}
                options={users}
                filterOptions={(options) => options}

                getOptionLabel={(option) => option.fullname}
                // By _id, not by name: two people with the same name would share a key and leave stale rows
                getOptionKey={(option) => option._id}
                isOptionEqualToValue={(option, value) => option._id === value._id}
                renderOption={(props, option) => {
                    const isInBoard = board.members?.some(member => member._id === option._id)
                    return <li {...props}>
                        <div className='invite-dropdown-option' >
                            <MemberAvatar member={option} />
                            <div className='option-fullname'>{option.fullname}</div>
                            {isInBoard && <strong className='in-board-msg'>Already added</strong>}
                        </div>
                    </li>
                }}
                renderInput={(params) =>
                    <TextField
                        placeholder="Search by name"
                        {...params} />}
            />
        </form>
        <h5>Board members</h5>

        <Divider variant="middle" component="div" />
        <UserList
            users={board.members}
            onInvite={onInvite}
            board={board}
            onRemoveUser={onRemoveUser}
            onAddBoardOwner={onAddBoardOwner} />
    </section>
}

function UserList({ users, onInvite, board, onRemoveUser, onAddBoardOwner }) {

    return (
        <ul className="users-list">
            {users && users.length ? users.map(user => {
                const isOwner = board.owners?.some(owner => owner._id === user._id) || board.createdBy?._id === user._id

                return <li key={user._id}>
                    <div className='user-preview'>
                        <MemberAvatar member={user} initialsClassName="initials" />
                        <Tooltip title={user.fullname}><div className='user-fullname'>{user.fullname}</div></Tooltip>
                    </div>
                    <div className='user-actions'>
                        <button className={`btn-icon owner-btn${isOwner ? ' owner' : ''}`} onClick={() => onAddBoardOwner(user)}>
                            <Icon name="boardOwner" section="inviteDialog" />

                        </button>
                        <button className='btn-icon remove-btn' onClick={() => onRemoveUser(user)}>
                            <Icon name="removeFromBoard" section="inviteDialog" />

                        </button>
                    </div>

                </li>
            }) :
                <div className='empty-msg'>
                    No users in this board yet..
                </div>
            }
        </ul>
    )
}