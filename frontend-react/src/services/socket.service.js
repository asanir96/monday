import io from 'socket.io-client'
import { userService } from './user'
const { VITE_LOCAL, DEV } = import.meta.env

export const SOCKET_EMIT_SEND_MSG = 'chat-send-msg'
export const SOCKET_EMIT_SET_TOPIC = 'chat-set-topic'
export const SOCKET_EMIT_USER_WATCH = 'user-watch'
export const SOCKET_EVENT_ADD_MSG = 'chat-add-msg'
export const SOCKET_EVENT_USER_UPDATED = 'user-updated'
export const SOCKET_EVENT_REVIEW_ADDED = 'review-added'
export const SOCKET_EVENT_REVIEW_REMOVED = 'review-removed'
export const SOCKET_EVENT_REVIEW_ABOUT_YOU = 'review-about-you'

// Boards - sent by the server after a change was saved (board.controller), to everyone but whoever made it
export const SOCKET_EVENT_BOARD_UPDATED = 'board-updated' // the whole board
export const SOCKET_EVENT_BOARD_ADDED = 'board-added' // the whole board - new, or you were invited to it
export const SOCKET_EVENT_BOARD_REMOVED = 'board-removed' // its id - deleted, or you were removed from it
export const SOCKET_EVENT_TASK_COMMENT_ADDED = 'task-comment-added' // { boardId, taskId, comment, rev }
export const SOCKET_EVENT_TASK_COMMENT_REMOVED = 'task-comment-removed' // { boardId, taskId, commentId, rev }
 


export const SOCKET_EVENT_ONLINE_USERS = 'online-users'
export const SOCKET_EVENT_USER_ONLINE = 'user-online'
export const SOCKET_EVENT_USER_OFFLINE = 'user-offline'

const SOCKET_EMIT_BOARD_WATCH = 'board-watch'
const SOCKET_EMIT_BOARD_UNWATCH = 'board-unwatch'

const baseUrl = (process.env.NODE_ENV === 'production') ? '' : '//localhost:3030'

export const socketService = (VITE_LOCAL === 'true') ? createDummySocketService() : createSocketService()

// for debugging from console
if (DEV) window.socketService = socketService

socketService.setup()


function createSocketService() {
  var socket = null
  // The board this tab shows - watched again after every reconnect (a new connection starts in no room)
  var watchedBoardId = null

  const socketService = {
    setup() {
      // withCredentials: the dev frontend (port 5173) is another origin than the server (3030) - without it the
      // browser wouldn't send the loginToken cookie, and the server wouldn't know who this socket is
      socket = io(baseUrl, { withCredentials: true })
      socket.on('connect', () => {
        if (watchedBoardId) socket.emit(SOCKET_EMIT_BOARD_WATCH, watchedBoardId)
      })
    },
    on(eventName, cb) {
      socket.on(eventName, cb)
    },
    off(eventName, cb = null) {
      if (!socket) return
      if (!cb) socket.removeAllListeners(eventName)
      else socket.off(eventName, cb)
    },
    emit(eventName, data) {
      socket.emit(eventName, data)
    },
    // This tab's socket id - sent with every request (http.service), so the server doesn't send our own change back
    getId() {
      return socket?.connected ? socket.id : null
    },
    watchBoard(boardId) {
      watchedBoardId = boardId
      if (socket.connected) socket.emit(SOCKET_EMIT_BOARD_WATCH, boardId)
    },
    unwatchBoard() {
      watchedBoardId = null
      if (socket.connected) socket.emit(SOCKET_EMIT_BOARD_UNWATCH)
    },
    // cb runs after the connection came back by itself (the server restarted, the network dropped) -
    // events sent meanwhile were missed. Returns a function that stops it
    onReconnect(cb) {
      socket.io.on('reconnect', cb)
      return () => socket.io.off('reconnect', cb)
    },
    // The server knows who a socket is from the login cookie it connected with - after login / logout the cookie
    // changed, so connect again
    login() {
      _reconnect()
    },
    logout() {
      _reconnect()
    },
    terminate() {
      socket = null
    },
  }

  function _reconnect() {
    socket.disconnect()
    socket.connect()
  }

  return socketService
}

function createDummySocketService() {
  var listenersMap = {}
  const socketService = {
    listenersMap,
    setup() {
      listenersMap = {}
    },
    terminate() {
      this.setup()
    },
    login() {
      console.log('Dummy socket service here, login - got it')
    },
    logout() {
      console.log('Dummy socket service here, logout - got it')
    },
    // Local mode has no server - nothing to watch, no other tabs to hear from
    getId() {
      return null
    },
    watchBoard() { },
    unwatchBoard() { },
    onReconnect() {
      return () => { }
    },
    on(eventName, cb) {
      listenersMap[eventName] = [...(listenersMap[eventName]) || [], cb]
    },
    off(eventName, cb) {
      if (!listenersMap[eventName]) return
      if (!cb) delete listenersMap[eventName]
      else listenersMap[eventName] = listenersMap[eventName].filter(l => l !== cb)
    },
    emit(eventName, data) {
      var listeners = listenersMap[eventName]
      if (eventName === SOCKET_EMIT_SEND_MSG) {
        listeners = listenersMap[SOCKET_EVENT_ADD_MSG]
      }

      if (!listeners) return

      listeners.forEach(listener => {
        listener(data)
      })
    },
    // Functions for easy testing of pushed data
    testChatMsg() {
      this.emit(SOCKET_EVENT_ADD_MSG, { from: 'Someone', txt: 'Aha it worked!' })
    },
    testUserUpdate() {
      this.emit(SOCKET_EVENT_USER_UPDATED, { ...userService.getLoggedinUser(), score: 555 })
    }
  }
  window.listenersMap = listenersMap
  return socketService
}
