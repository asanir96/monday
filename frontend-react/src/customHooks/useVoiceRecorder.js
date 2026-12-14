import { useCallback, useEffect, useRef, useState } from 'react'

// The first type this browser can record: webm/opus in Chrome and Firefox, mp4 in Safari
const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']

// Records the microphone with MediaRecorder.
// const { isRecording, startRecording, stopRecording, cancelRecording } = useVoiceRecorder()
// await startRecording()  ->  later: const { blob, mimeType } = await stopRecording()
// startRecording throws when there is no microphone or the user blocks it
export function useVoiceRecorder() {
    const [isRecording, setIsRecording] = useState(false)
    const recorderRef = useRef(null)
    const chunksRef = useRef([])

    // Leaving the page mid-recording turns the microphone off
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

    // Resolves with the recording once the recorder has handed over its last piece
    function stopRecording() {
        const recorder = recorderRef.current
        if (!recorder) return Promise.resolve(null)

        return new Promise(resolve => {
            recorder.onstop = () => {
                // The recorder's own type - without codecs some browsers only fill it in once it started
                const mimeType = recorder.mimeType || chunksRef.current[0]?.type || 'audio/webm'
                resolve({ blob: new Blob(chunksRef.current, { type: mimeType }), mimeType })
            }
            _stopRecorder(recorder)
            recorderRef.current = null
            setIsRecording(false)
        })
    }

    // Stable, so an effect can list it as a dependency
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
