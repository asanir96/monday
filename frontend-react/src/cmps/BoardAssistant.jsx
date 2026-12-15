import { useEffect, useRef, useState } from 'react'
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined'
import MicNoneOutlinedIcon from '@mui/icons-material/MicNoneOutlined'
import SendRoundedIcon from '@mui/icons-material/SendRounded'
import StopRoundedIcon from '@mui/icons-material/StopRounded'

import { aiService } from '../services/ai.service'
import { makeId } from '../services/util.service'
import { applyAiActions } from '../store/actions/board.actions'
import { useVoiceRecorder } from '../customHooks/useVoiceRecorder'

// The board assistant, a pill at the bottom of the board like monday's AI bar: say (mic) or write what to do -
// "Move Login bug to Done and add a review task for tomorrow", "מה תקוע?".
// Clicking the pill widens it into a text field, the mic staying at its end. No popup: the latest exchange
// (the command and the answer) shows in a small bubble just above the bar.
// The mic only turns speech into text: what was heard goes into the field, to read, fix and send (or not).
// The backend answers in words and with board actions; the actions are carried out here like clicks
// (applyAiActions). English and Hebrew. Escape cancels a recording, or else folds the bar back.
// Clicking outside folds it back too, unless something is being recorded or done.
// The exchange starts empty on each board (the parent keys it by the board).
// <BoardAssistant boardId={board._id} />
export function BoardAssistant({ boardId }) {
    const { isRecording, startRecording, stopRecording, cancelRecording } = useVoiceRecorder()
    const [isOpen, setIsOpen] = useState(false)
    const [isBusy, setIsBusy] = useState(false)
    const [isTranscribing, setIsTranscribing] = useState(false)
    // The latest exchange only: the command, then the answer (or an error)
    const [msgs, setMsgs] = useState([])
    const [txt, setTxt] = useState('')
    const elRef = useRef(null)
    const txtInputRef = useRef(null)

    const isWorking = isRecording || isTranscribing || isBusy

    // Opening puts the cursor in the field
    useEffect(() => {
        if (isOpen) txtInputRef.current?.focus()
    }, [isOpen])

    useEffect(() => {
        if (!isOpen) return
        function onDocMouseDown(ev) {
            if (elRef.current?.contains(ev.target) || isWorking) return
            setIsOpen(false)
        }
        function onDocKeyDown(ev) {
            if (ev.key !== 'Escape') return
            if (isRecording) cancelRecording()
            else if (!isWorking) setIsOpen(false)
        }
        document.addEventListener('mousedown', onDocMouseDown)
        document.addEventListener('keydown', onDocKeyDown)
        return () => {
            document.removeEventListener('mousedown', onDocMouseDown)
            document.removeEventListener('keydown', onDocKeyDown)
        }
    }, [isOpen, isWorking, isRecording, cancelRecording])

    function addMsg(from, msgTxt) {
        setMsgs(prevMsgs => [...prevMsgs, { id: makeId(), from, txt: msgTxt }])
    }

    function showError(msgTxt) {
        setMsgs([{ id: makeId(), from: 'error', txt: msgTxt }])
    }

    // Stopping turns the recording into text in the field - nothing is sent until the user sends it
    async function onToggleRecording() {
        if (isBusy || isTranscribing) return
        if (!isRecording) return onStartRecording()

        const recording = await stopRecording()
        if (!recording?.blob.size) return showError('Nothing was recorded')
        setIsTranscribing(true)
        try {
            const { txt: heardTxt } = await aiService.getSpeechTxt(recording.blob, recording.mimeType)
            // Added after anything already written
            setTxt(prevTxt => (prevTxt.trim() ? `${prevTxt.trim()} ${heardTxt}` : heardTxt).slice(0, 1000))
        } catch (err) {
            showError(err.response?.data?.err || 'Could not turn the recording into text')
        } finally {
            setIsTranscribing(false)
            txtInputRef.current?.focus()
        }
    }

    async function onStartRecording() {
        setIsOpen(true)
        try {
            await startRecording()
        } catch (err) {
            const isBlocked = err.name === 'NotAllowedError'
            showError(isBlocked ? 'Allow the microphone to talk to the assistant' : 'Cannot record audio here')
        }
    }

    function onSubmitTxt(ev) {
        ev.preventDefault()
        const txtToSend = txt.trim()
        if (!txtToSend || isWorking) return
        setTxt('')
        // A new exchange replaces the last one
        setMsgs([{ id: makeId(), from: 'user', txt: txtToSend }])
        onSendCommand(txtToSend)
    }

    // The command to the backend -> { txt, reply, actions }: the actions are made, the reply shown
    async function onSendCommand(txtToSend) {
        setIsBusy(true)
        try {
            const answer = await aiService.getTextCommand(boardId, txtToSend)
            const doneCount = await applyAiActions(answer.actions)
            addMsg('assistant', answer.reply || (doneCount ? 'Done' : 'I did not change anything'))
            if (doneCount < answer.actions.length) addMsg('error', 'Some of the changes were not made - a task may have changed meanwhile')
        } catch (err) {
            addMsg('error', err.response?.data?.err || 'The assistant could not do that')
        } finally {
            setIsBusy(false)
            txtInputRef.current?.focus()
        }
    }

    const micTitle = isRecording ? 'Stop and turn into text' : 'Talk to the board assistant'
    const statusTxt = isRecording ? 'Listening... click the mic to stop, Escape to cancel'
        : isTranscribing ? 'Turning it into text...'
            : isBusy ? 'Working on it...'
                : ''
    const isBubbleShown = isOpen && (msgs.length > 0 || !!statusTxt)

    return (
        <div className={`board-assistant${isOpen ? ' is-open' : ''}`} ref={elRef}>
            {isBubbleShown && (
                <ul className="assistant-msgs" aria-live="polite">
                    {/* dir="auto": a Hebrew message reads right to left */}
                    {msgs.map(msg => <li key={msg.id} className={`assistant-msg ${msg.from}`} dir="auto">{msg.txt}</li>)}
                    {statusTxt && (
                        <li className="assistant-status">
                            {!isRecording && <span className="spinner" aria-hidden="true" />}
                            {statusTxt}
                        </li>
                    )}
                </ul>
            )}

            <form className="assistant-bar" onSubmit={onSubmitTxt}>
                {isOpen ? <>
                    <AutoAwesomeOutlinedIcon className="assistant-sparkle" />
                    <input
                        type="text"
                        name="txt"
                        ref={txtInputRef}
                        value={txt}
                        onChange={ev => setTxt(ev.target.value)}
                        placeholder="Add, change or move tasks and groups, or ask about the board"
                        aria-label="Tell the assistant what to do"
                        maxLength={1000}
                        dir="auto"
                    />
                </> : (
                    <button type="button" className="btn-assistant-open" onClick={() => setIsOpen(true)}>
                        <AutoAwesomeOutlinedIcon className="assistant-sparkle" />
                        <span>Ask the board assistant</span>
                    </button>
                )}

                <button
                    type="button"
                    className={`btn-assistant-mic${isRecording ? ' recording' : ''}`}
                    onClick={onToggleRecording}
                    disabled={isBusy || isTranscribing}
                    title={micTitle}
                    aria-label={micTitle}
                    aria-pressed={isRecording}
                >
                    {isRecording ? <StopRoundedIcon /> : <MicNoneOutlinedIcon />}
                </button>

                {isOpen && (
                    <button type="submit" className="btn-assistant-send" disabled={!txt.trim() || isWorking} title="Send" aria-label="Send">
                        <SendRoundedIcon />
                    </button>
                )}
            </form>
        </div>
    )
}
