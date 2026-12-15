import { httpService } from './http.service'

// The backend's board assistant (api/ai). It works on a board saved on the backend, so there is no local version.
// Voice is only speech to text: what was heard goes into the chat box, and the user sends it as a text command
export const aiService = {
    getSpeechTxt,
    getTextCommand,
}

// audioBlob: the raw recording (useVoiceRecorder). The type goes in the URL, the body is only the audio.
// -> { txt }: what was said
function getSpeechTxt(audioBlob, mimeType) {
    return httpService.post(`ai/speech-to-text?mimeType=${encodeURIComponent(mimeType)}`, audioBlob)
}

// -> { txt, reply, actions }: the command, the answer in words, and the board changes to make
// (applyAiActions in board.actions)
function getTextCommand(boardId, txt) {
    return httpService.post(`ai/board/${boardId}/text-command`, { txt })
}
