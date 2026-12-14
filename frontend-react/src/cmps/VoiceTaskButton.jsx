import { useEffect, useState } from 'react'
import MicNoneOutlinedIcon from '@mui/icons-material/MicNoneOutlined'
import StopRoundedIcon from '@mui/icons-material/StopRounded'

import { aiService } from '../services/ai.service'
import { showErrorMsg } from '../services/event-bus.service'
import { useVoiceRecorder } from '../customHooks/useVoiceRecorder'

// The mic next to New task: click, say the task ("Call the client tomorrow, high priority, for Dana"),
// click again. The backend turns the words into the task's fields and the parent adds the task.
// English and Hebrew. Escape while recording cancels.
// <VoiceTaskButton boardId={board._id} onAddVoiceTask={fields => ...} />
export function VoiceTaskButton({ boardId, onAddVoiceTask }) {
    const { isRecording, startRecording, stopRecording, cancelRecording } = useVoiceRecorder()
    const [isProcessing, setIsProcessing] = useState(false)

    useEffect(() => {
        if (!isRecording) return
        function onKeyDown(ev) {
            if (ev.key === 'Escape') cancelRecording()
        }
        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
    }, [isRecording, cancelRecording])

    async function onToggleRecording() {
        if (isProcessing) return
        if (!isRecording) return onStartRecording()

        const recording = await stopRecording()
        if (!recording?.blob.size) return showErrorMsg('Nothing was recorded')

        setIsProcessing(true)
        try {
            const fields = await aiService.getVoiceTask(boardId, recording.blob, recording.mimeType)
            await onAddVoiceTask(fields)
        } catch (err) {
            showErrorMsg(err.response?.data?.err || 'Cannot add a task by voice')
        } finally {
            setIsProcessing(false)
        }
    }

    async function onStartRecording() {
        try {
            await startRecording()
        } catch (err) {
            const isBlocked = err.name === 'NotAllowedError'
            showErrorMsg(isBlocked ? 'Allow the microphone to add a task by voice' : 'Cannot record audio here')
        }
    }

    const state = isProcessing ? 'processing' : isRecording ? 'recording' : ''
    const title = isProcessing ? 'Adding the task...' : isRecording ? 'Stop and add the task' : 'Add a task by voice'

    return (
        <button
            type="button"
            className={`voice-task-button ${state}`}
            onClick={onToggleRecording}
            disabled={isProcessing}
            title={title}
            aria-label={title}
            aria-pressed={isRecording}
        >
            {isProcessing
                ? <span className="spinner" aria-hidden="true" />
                : isRecording ? <StopRoundedIcon /> : <MicNoneOutlinedIcon />}
        </button>
    )
}
