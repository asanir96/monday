import { storageService } from '../async-storage.service'
import { jwtDecode } from 'jwt-decode'

const STORAGE_KEY_LOGGEDIN_USER = 'loggedinUser'

export const userService = {
    login,
    logout,
    signup,
    getUsers,
    getById,
    remove,
    update,
    getLoggedinUser,
    saveLoggedinUser,
    googleLogin
}

async function getUsers(filterBy = { name: '' }) {
    let users = await storageService.query('user')

    if (filterBy.name) {
        const regExp = new RegExp(filterBy.name, 'i')
        users = users.filter(user => regExp.test(user.username))
    }

    return users.map(user => {
        delete user.password
        return user
    })
}

async function getById(userId) {
    return await storageService.get('user', userId)
}

function remove(userId) {
    return storageService.remove('user', userId)
}

async function update({ _id, score }) {
    const user = await storageService.get('user', _id)
    user.score = score
    await storageService.put('user', user)

    // When admin updates other user's details, do not update loggedinUser
    const loggedinUser = getLoggedinUser()
    if (loggedinUser._id === user._id) saveLoggedinUser(user)

    return user
}

async function login(userCred) {
    const users = await storageService.query('user')
    console.log('userCred', userCred)
    if (userCred.googleId) {
        console.log('hi')
        return saveLoggedinUser(userCred)
    }

    const user = users.find(user =>
        user.username === userCred.username &&
        user.password === userCred.password
    )

    if (!user) throw new Error('Invalid username or password')

    return saveLoggedinUser(user)
}

async function signup(userCred) {
    if (!userCred.imgUrl) userCred.imgUrl = 'https://res.cloudinary.com/cvkpdprz/image/upload/monday/avatars/pixabay-default.png'

    const users = await getUsers()
    const matchedUser = users.find(user => user.username === userCred.username)

    if (matchedUser) throw new Error('Username already taken')

    const user = await storageService.post('user', userCred)
    return saveLoggedinUser(user)
}

async function logout() {
    sessionStorage.removeItem(STORAGE_KEY_LOGGEDIN_USER)
}

function getLoggedinUser() {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY_LOGGEDIN_USER))
}

async function googleLogin(credentials) {
    try {
        const decodedCreds = jwtDecode(credentials)

        const userCredentials = {
            googleId: decodedCreds.sub,
            email: decodedCreds.email,
            username: decodedCreds.name,
            fullname: decodedCreds.given_name + decodedCreds.family_name ? ' ' + decodedCreds.family_name : '',
            imgUrl: decodedCreds.picture,
        }

        const users = await getUsers()
        const matchedUser = users.find(user => user.googleId === decodedCreds.sub)

        if (matchedUser) {
            const user = await login(matchedUser)
            return user
        } else {
            const user = await signup(userCredentials)
            return user
        }

    } catch (err) {
        throw err
    }


}

function saveLoggedinUser(user) {

    user = {
        _id: user._id,
        username: user.username,
        imgUrl: user.imgUrl,
        score: user.score,
        isAdmin: user.isAdmin,
        isGuest: user.isGuest
    }
    sessionStorage.setItem(STORAGE_KEY_LOGGEDIN_USER, JSON.stringify(user))
    return user
}

// To quickly create an admin user, uncomment the next line
_createAdmin()
_createGuest()

async function _createAdmin() {
    const users = await storageService.query('user')
    const admin = users.find(user => user.username === 'admin')
    if (admin) return

    const user = {
        username: 'admin',
        password: 'admin',
        fullname: 'Mustafa Adminsky',
        imgUrl: 'https://res.cloudinary.com/cvkpdprz/image/upload/monday/avatars/pixabay-default.png',
        isAdmin: true,
    }

    const newUser = await storageService.post('user', user)
    console.log('newUser: ', newUser)
}
async function _createGuest() {
    const users = await storageService.query('user')
    const guest = users.find(user => user.username === 'guest')
    if (guest) return

    const user = {
        username: 'guest',
        password: 'guest',
        fullname: 'Guest',
        isGuest: true,
        imgUrl: 'https://res.cloudinary.com/cvkpdprz/image/upload/monday/avatars/pixabay-default.png',
    }

    const newUser = await storageService.post('user', user)
    console.log('newUser: ', newUser)
}