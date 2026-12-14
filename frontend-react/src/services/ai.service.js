import { httpService } from './http.service'

// The backend's AI routes (api/ai). They work on a board saved on the backend, so there is no local version.
// Both resolve with the new task's fields: { title, statusId, priorityId, date, memberIds, labelId }
export const aiService = {
    getVoiceTask,
    getTextTask,
}

// audioBlob: the raw recording (useVoiceRecorder). The type goes in the URL, the body is only the audio
function getVoiceTask(boardId, audioBlob, mimeType) {
    return httpService.post(`ai/board/${boardId}/voice-task?mimeType=${encodeURIComponent(mimeType)}`, audioBlob)
}

function getTextTask(boardId, txt) {
    return httpService.post(`ai/board/${boardId}/text-task`, { txt })
}
