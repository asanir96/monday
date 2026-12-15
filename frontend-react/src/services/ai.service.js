import { httpService } from './http.service'

// No local version: the assistant works on boards saved on the backend
export const aiService = {
    getSpeechTxt,
    getTextCommand,
}

// The type goes in the URL, the body is only the audio -> { txt }
function getSpeechTxt(audioBlob, mimeType) {
    return httpService.post(`ai/speech-to-text?mimeType=${encodeURIComponent(mimeType)}`, audioBlob)
}

// -> { txt, reply, actions }
function getTextCommand(boardId, txt) {
    return httpService.post(`ai/board/${boardId}/text-command`, { txt })
}
