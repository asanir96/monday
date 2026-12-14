import { httpService } from './http.service'

// The backend's board assistant (api/ai). It works on a board saved on the backend, so there is no local version.
// Both resolve with { txt, reply, actions }: what was heard or typed, the answer in words, and the board changes
// to make (applyAiActions in board.actions)
export const aiService = {
    getVoiceCommand,
    getTextCommand,
}

// audioBlob: the raw recording (useVoiceRecorder). The type goes in the URL, the body is only the audio
function getVoiceCommand(boardId, audioBlob, mimeType) {
    return httpService.post(`ai/board/${boardId}/voice-command?mimeType=${encodeURIComponent(mimeType)}`, audioBlob)
}

function getTextCommand(boardId, txt) {
    return httpService.post(`ai/board/${boardId}/text-command`, { txt })
}
