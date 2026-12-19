import { userService } from '../../services/user'
import { socketService } from '../../services/socket.service'
import { store } from '../store'

import { showErrorMsg } from '../../services/event-bus.service'
import { LOADING_DONE, LOADING_START } from '../reducers/system.reducer'
import { REMOVE_USER, SET_USER, SET_USERS, SET_WATCHED_USER } from '../reducers/user.reducer'
import { SET_BOARDS, SET_BOARDS_FILTER_BY, SET_INDEX_BOARDS } from '../reducers/board.reducer'
import { SOCKET_EVENT_ONLINE_USERS, SOCKET_EVENT_USER_ONLINE, SOCKET_EVENT_USER_OFFLINE } from '../../services/socket.service'
import { ADD_ONLINE_USER_ID, SET_ONLINE_USER_IDS, REMOVE_ONLINE_USER_ID } from '../reducers/user.reducer'
import { loadBoard, loadBoards } from './board.actions'

export function listenToUserSocketEvents() {
    function onAddOnlineUser(userId) {
        store.dispatch({ type: ADD_ONLINE_USER_ID, userId })
    }
    function onRemoveOnlineUser(userId) {
        store.dispatch({ type: REMOVE_ONLINE_USER_ID, userId })
    }
    function onSetOnlineUsers(onlineUserIds) {
        store.dispatch({ type: SET_ONLINE_USER_IDS, onlineUserIds })
    }

    // While the connection was down, changes were missed - load again what's on the screen
    function onReconnect() {
        const openBoard = store.getState().boardModule.board
        if (openBoard) loadBoard(openBoard._id).catch(() => { })
        loadBoards().catch(() => { })
    }

    socketService.on(SOCKET_EVENT_USER_ONLINE, onAddOnlineUser)
    socketService.on(SOCKET_EVENT_USER_OFFLINE, onRemoveOnlineUser)
    socketService.on(SOCKET_EVENT_ONLINE_USERS, onSetOnlineUsers)
    const stopOnReconnect = socketService.onReconnect(onReconnect)

    return () => {
        socketService.off(SOCKET_EVENT_USER_ONLINE, onAddOnlineUser)
        socketService.on(SOCKET_EVENT_USER_OFFLINE, onRemoveOnlineUser)
        socketService.on(SOCKET_EVENT_ONLINE_USERS, onSetOnlineUsers)

        stopOnReconnect()
    }
}
export async function loadUsers(filterBy = { name: '' }) {
    try {
        store.dispatch({ type: LOADING_START })
        const users = await userService.getUsers(filterBy)
        store.dispatch({ type: SET_USERS, users })
    } catch (err) {
        console.log('UserActions: err in loadUsers', err)
    } finally {
        store.dispatch({ type: LOADING_DONE })
    }
}

export async function removeUser(userId) {
    try {
        await userService.remove(userId)
        store.dispatch({ type: REMOVE_USER, userId })
    } catch (err) {
        console.log('UserActions: err in removeUser', err)
    }
}

export async function login(credentials) {
    try {
        const user = await userService.login(credentials)
        store.dispatch({
            type: SET_USER,
            user
        })
        // Reconnects with the new login cookie - the server then knows whose socket this is
        socketService.login(user._id)
        return user
    } catch (err) {
        console.log('Cannot login', err)
        throw err
    }
}
export async function loginWithGoogle(credentials) {
    try {
        const user = await userService.googleLogin(credentials)
        store.dispatch({
            type: SET_USER,
            user
        })
        // Reconnects with the new login cookie - without it the socket stays anonymous and gets no live updates
        socketService.login(user._id)
        return user
    } catch (err) {
        console.log('Cannot login', err)
        throw err
    }
}

export async function signup(credentials) {
    try {
        const user = await userService.signup(credentials)
        store.dispatch({
            type: SET_USER,
            user
        })
        socketService.login(user._id)
        return user
    } catch (err) {
        console.log('Cannot signup', err)
        throw err
    }
}

export async function logout() {
    try {
        await userService.logout()
        store.dispatch({
            type: SET_USER,
            user: null
        })
        store.dispatch({
            type: SET_INDEX_BOARDS,
            indexBoards: []
        })
        socketService.logout()
    } catch (err) {
        console.log('Cannot logout', err)
        throw err
    }
}

export async function loadUser(userId) {
    try {
        const user = await userService.getById(userId)
        store.dispatch({ type: SET_WATCHED_USER, user })
    } catch (err) {
        showErrorMsg('Cannot load user')
        console.log('Cannot load user', err)
    }
}