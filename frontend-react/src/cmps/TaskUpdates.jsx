import { useEffect, useRef, useState } from 'react'

import { addTaskComment, removeTaskComment } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { timeAgo } from '../services/util.service'
import { userService } from '../services/user'
import { MemberAvatar } from './MemberAvatar'
import { NoUpdatesImg } from './NoUpdatesImg'

// The Updates tab of TaskDetails: write an update (comment) on the task, and read the ones written so far (newest first).
// The server saves them and stamps who wrote them and when (board.actions: addTaskComment / removeTaskComment)
export function TaskUpdates({ task }) {
    const loggedinUser = userService.getLoggedinUser()
    const [txt, setTxt] = useState('')
    const [isSending, setIsSending] = useState(false)
    const inputRef = useRef(null)

    const comments = [...(task.comments || [])].reverse()
    // No login yet: everyone is the guest (id ''), so the guest may delete the guest's updates
    const myId = loggedinUser?._id || ''

    // A task with no updates opens ready to write the first one.
    // preventScroll: the panel is still sliding in, and the browser would scroll the page to it
    useEffect(() => {
        if (!comments.length) inputRef.current.focus({ preventScroll: true })
    }, [task.id])

    async function onSend(ev) {
        ev?.preventDefault()
        if (isSending) return
        const trimmedTxt = txt.trim()
        // Like monday, the button is always blue - with nothing written it only goes to the text
        if (!trimmedTxt) return inputRef.current.focus()
        setIsSending(true)
        try {
            await addTaskComment(task.id, trimmedTxt)
            setTxt('')
        } catch (err) {
            showErrorMsg('Cannot post update')
        } finally {
            setIsSending(false)
        }
    }

    // Ctrl/Cmd + Enter posts it (Enter alone is a new line, like monday)
    function onKeyDown(ev) {
        if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) onSend(ev)
    }

    async function onRemove(commentId) {
        try {
            await removeTaskComment(task.id, commentId)
        } catch (err) {
            showErrorMsg('Cannot delete update')
        }
    }

    return (
        <div className="task-updates">
            <form className="update-composer" onSubmit={onSend}>
                <textarea
                    ref={inputRef}
                    value={txt}
                    placeholder="Write an update..."
                    dir="auto"
                    aria-label="Write an update"
                    rows={4}
                    onChange={ev => setTxt(ev.target.value)}
                    onKeyDown={onKeyDown}
                />
                <button className="btn-update" disabled={isSending}>Update</button>
            </form>

            {!comments.length && (
                <div className="task-details-empty no-updates">
                    <NoUpdatesImg />
                    <h3>No updates yet</h3>
                    <p>Share progress, mention a teammate,<br />or upload a file to get things moving</p>
                </div>
            )}

            <ul className="update-list">
                {comments.map(comment => (
                    <li key={comment.id} className="update-card">
                        <header className="update-header">
                            <MemberAvatar member={comment.byMember} />
                            <span className="update-author">{comment.byMember?.fullname || 'Guest'}</span>
                            <time className="update-time" title={new Date(comment.createdAt).toLocaleString()}>
                                {timeAgo(comment.createdAt)}
                            </time>
                            {(comment.byMember?._id || '') === myId && (
                                <button className="btn-remove-update" title="Delete update" onClick={() => onRemove(comment.id)}>✕</button>
                            )}
                        </header>
                        <p className="update-txt" dir="auto">{comment.txt}</p>
                    </li>
                ))}
            </ul>
        </div>
    )
}
