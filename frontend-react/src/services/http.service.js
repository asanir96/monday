import Axios from 'axios'
import { socketService } from './socket.service'

const BASE_URL = process.env.NODE_ENV === 'production'
    ? '/api/'
    : '//localhost:3030/api/'


const axios = Axios.create({ withCredentials: true })

export const httpService = {
    get(endpoint, data) {
        return ajax(endpoint, 'GET', data)
    },
    post(endpoint, data) {
        return ajax(endpoint, 'POST', data)
    },
    put(endpoint, data) {
        return ajax(endpoint, 'PUT', data)
    },
    delete(endpoint, data) {
        return ajax(endpoint, 'DELETE', data)
    }
}

async function ajax(endpoint, method = 'GET', data = null) {
    const url = `${BASE_URL}${endpoint}`
    const params = (method === 'GET') ? data : null

    // Which tab this is: the server sends the change's socket event to everyone else, not back to us
    const socketId = socketService.getId()
    const headers = socketId ? { 'X-Socket-Id': socketId } : {}

    const options = { url, method, data, params, headers }

    try {
        const res = await axios(options)
        return res.data
    } catch (err) {
        console.log(`Had Issues ${method}ing to the backend, endpoint: ${endpoint}, with data: `, data)
        console.dir(err)
        if (err.response && err.response.status === 401 && !endpoint.startsWith('auth/')) {
            sessionStorage.clear()
            window.location.assign('/')
        }
        throw err
    }
}