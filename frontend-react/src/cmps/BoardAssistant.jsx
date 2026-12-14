import { useEffect, useRef, useState } from 'react'
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined'
import MicNoneOutlinedIcon from '@mui/icons-material/MicNoneOutlined'
import SendRoundedIcon from '@mui/icons-material/SendRounded'
import StopRoundedIcon from '@mui/icons-material/StopRounded'

import { aiService } from '../services/ai.service'
import { makeId } from '../services/util.service'
import { applyAiActions } from '../store/actions/board.actions'
import { useVoiceRecorder } from '../customHooks/useVoiceRecorder'
import { Popover } from './Popover'

// The board assistant, next to New task: say (mic) or write (chat box) what to do -
// "Move Login bug to Done and add a review task for tomorrow", "מה תקוע?".
// The backend answers in words and with board actions; the actions are carried out here like clicks
// (applyAiActions), and the answer shows in the chat box. English and Hebrew. Escape while recording cancels.
// The chat starts empty on each board (the parent keys it by the board).
// <BoardAssistant boardId={board._id} />
export function BoardAssistant({ boardId }) {
    const { isRecording, startRecording, stopRecording, cancelRecording } = useVoiceRecorder()
    const [isOpen, setIsOpen] = useState(false)
    const [isBusy, setIsBusy] = useState(false)
    const [msgs, setMsgs] = useState([])
    const [txt, setTxt] = useState('')
    const msgListRef = useRef(null)

    useEffect(() => {
        if (!isRecording) return
        function onKeyDown(ev) {
            if (ev.key === 'Escape') cancelRecording()
        }
        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
    }, [isRecording, cancelRecording])

    // The newest message (or the Listening / Working line) stays in view
    useEffect(() => {
        const msgList = msgListRef.current
        if (msgList) msgList.scrollTop = msgList.scrollHeight
    }, [msgs, isBusy, isOpen, isRecording])

    function addMsg(from, msgTxt) {
        setMsgs(prevMsgs => [...prevMsgs, { id: makeId(), from, txt: msgTxt }])
    }

    async function onToggleRecording() {
        if (isBusy) return
        if (!isRecording) return onStartRecording()

        const recording = await stopRecording()
        if (!recording?.blob.size) return addMsg('error', 'Nothing was recorded')
        // What was heard comes back with the answer
        onSendCommand(() => aiService.getVoiceCommand(boardId, recording.blob, recording.mimeType), true)
    }

    async function onStartRecording() {
        setIsOpen(true)
        try {
            await startRecording()
        } catch (err) {
            const isBlocked = err.name === 'NotAllowedError'
            addMsg('error', isBlocked ? 'Allow the microphone to talk to the assistant' : 'Cannot record audio here')
        }
    }

    function onSubmitTxt(ev) {
        ev.preventDefault()
        const txtToSend = txt.trim()
        if (!txtToSend || isBusy) return
        setTxt('')
        addMsg('user', txtToSend)
        onSendCommand(() => aiService.getTextCommand(boardId, txtToSend), false)
    }

    // getAnswer: the request to the backend -> { txt, reply, actions }.
    // isVoice: the user's words aren't shown yet - they come back as txt
    async function onSendCommand(getAnswer, isVoice) {
        setIsOpen(true)
        setIsBusy(true)
        try {
            const answer = await getAnswer()
            if (isVoice) addMsg('user', answer.txt)
            const doneCount = await applyAiActions(answer.actions)
            addMsg('assistant', answer.reply || (doneCount ? 'Done' : 'I did not change anything'))
            if (doneCount < answer.actions.length) addMsg('error', 'Some of the changes were not made - a task may have changed meanwhile')
        } catch (err) {
            addMsg('error', err.response?.data?.err || 'The assistant could not do that')
        } finally {
            setIsBusy(false)
        }
    }

    const micTitle = isRecording ? 'Stop and send' : 'Talk to the board assistant'

    return (
        <Popover
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            className="board-assistant-panel"
            animation="slide"
            trigger={
                <div className="board-assistant">
                    <button
                        type="button"
                        className={`btn-assistant-mic${isRecording ? ' recording' : ''}`}
                        onClick={onToggleRecording}
                        disabled={isBusy}
                        title={micTitle}
                        aria-label={micTitle}
                        aria-pressed={isRecording}
                    >
                        {isRecording ? <StopRoundedIcon /> : <MicNoneOutlinedIcon />}
                    </button>
                    <button
                        type="button"
                        className={`btn-assistant-chat${isOpen ? ' active' : ''}`}
                        onClick={() => setIsOpen(prevIsOpen => !prevIsOpen)}
                        title="Board assistant"
                        aria-expanded={isOpen}
                    >
                        <AutoAwesomeOutlinedIcon />
                    </button>
                </div>
            }
        >
            <header className="assistant-header">
                <AutoAwesomeOutlinedIcon />
                <h3>Board assistant</h3>
            </header>

            <ul className="assistant-msgs" ref={msgListRef} aria-live="polite">
                {!msgs.length && !isRecording && (
                    <li className="assistant-hint">
                        Ask me to add, change, move or delete tasks, or ask about the board.
                        Speak with the mic or write here, in English or Hebrew.
                    </li>
                )}
                {/* dir="auto": a Hebrew message reads right to left */}
                {msgs.map(msg => <li key={msg.id} className={`assistant-msg ${msg.from}`} dir="auto">{msg.txt}</li>)}
                {isRecording && <li className="assistant-status">Listening... click the mic to send, Escape to cancel</li>}
                {isBusy && <li className="assistant-status"><span className="spinner" aria-hidden="true" /> Working on it...</li>}
            </ul>

            <form className="assistant-form" onSubmit={onSubmitTxt}>
                <input
                    type="text"
                    name="txt"
                    value={txt}
                    onChange={ev => setTxt(ev.target.value)}
                    placeholder="Tell the assistant what to do"
                    aria-label="Tell the assistant what to do"
                    maxLength={1000}
                    dir="auto"
                    autoFocus
                />
                <button type="submit" className="btn-assistant-send" disabled={!txt.trim() || isBusy} title="Send" aria-label="Send">
                    <SendRoundedIcon />
                </button>
            </form>
        </Popover>
    )
}
