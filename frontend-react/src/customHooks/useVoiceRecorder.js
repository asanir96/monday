import { useCallback, useEffect, useRef, useState } from 'react'

// webm in Chrome and Firefox, mp4 in Safari
const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']

// startRecording throws when there is no microphone or it is blocked
export function useVoiceRecorder() {
    const [isRecording, setIsRecording] = useState(false)
    const recorderRef = useRef(null)
    const chunksRef = useRef([])

    useEffect(() => {
        return () => _stopRecorder(recorderRef.current)
    }, [])

    async function startRecording() {
        if (recorderRef.current) return
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
            throw new Error('This browser cannot record audio')
        }

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        const mimeType = MIME_TYPES.find(type => MediaRecorder.isTypeSupported(type))
        const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)

        chunksRef.current = []
        recorder.ondataavailable = ev => {
            if (ev.data.size) chunksRef.current.push(ev.data)
        }
        recorder.start()
        recorderRef.current = recorder
        setIsRecording(true)
    }

    function stopRecording() {
        const recorder = recorderRef.current
        if (!recorder) return Promise.resolve(null)

        return new Promise(resolve => {
            recorder.onstop = () => {
                const mimeType = recorder.mimeType || chunksRef.current[0]?.type || 'audio/webm'
                resolve({ blob: new Blob(chunksRef.current, { type: mimeType }), mimeType })
            }
            _stopRecorder(recorder)
            recorderRef.current = null
            setIsRecording(false)
        })
    }

    const cancelRecording = useCallback(() => {
        const recorder = recorderRef.current
        if (!recorder) return
        recorder.onstop = null
        _stopRecorder(recorder)
        recorderRef.current = null
        setIsRecording(false)
    }, [])

    return { isRecording, startRecording, stopRecording, cancelRecording }
}

function _stopRecorder(recorder) {
    if (!recorder) return
    if (recorder.state !== 'inactive') recorder.stop()
    recorder.stream.getTracks().forEach(track => track.stop())
}
