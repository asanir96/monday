import { Outlet, useNavigate } from 'react-router'
import { NavLink, useMatch } from 'react-router-dom'

import { useState, useEffect } from 'react'

import { userService } from '../services/user'
import { login, signup } from '../store/actions/user.actions'
import { ImgUploader } from '../cmps/ImgUploader'
import { showErrorMsg, showSuccessMsg } from '../services/event-bus.service'
import { MondayImg } from '../cmps/MondayImg'

export function LoginSignup() {
    const isSignup = !!useMatch('/auth/signup')

    return (
        <div className={`${isSignup ? 'signup' : 'login'}-page login-signup-layout`}>
            <section className='left-pane'>
                {isSignup ?
                    <Signup /> : <Login />}
            </section>
            <MondayImg name={isSignup ? 'signupImg' : 'loginImg'} section="loginSignup" className="login-split-layout-right-image" />
        </div>
    )
}

export function Login() {
    const [users, setUsers] = useState([])
    const [credentials, setCredentials] = useState({ username: '', password: '', fullname: '' })

    const navigate = useNavigate()

    useEffect(() => {
        loadUsers()
    }, [])

    async function loadUsers() {
        const users = await userService.getUsers()
        setUsers(users)
    }

    async function onLogin(ev = null) {
        if (ev) ev.preventDefault()

        if (!credentials.username) return
        try {
            await login(credentials)
            navigate('/board')
            showSuccessMsg('Successfully logged in')

        } catch (err) {
            console.log(err)
            showErrorMsg('Could not login')
        }
    }

    function handleChange(ev) {
        const field = ev.target.name
        const value = ev.target.value
        setCredentials({ ...credentials, [field]: value })
    }

    return (

        <div className='login-page-content'>
            <h1>Login to your account</h1>
            <form className="login-form" onSubmit={onLogin}>
                <label htmlFor="username">Enter your username</label>
                <input
                    type="text"
                    name="username"
                    value={credentials.username}
                    onChange={handleChange}
                />

                <label htmlFor="username">Enter your password</label>
                <input
                    type="password"
                    name="password"
                    value={credentials.password}
                    onChange={handleChange}
                />
                {/* <select
                name="username"
                value={credentials.username}
                onChange={handleChange}>
                <option value="">Select User</option>
                {users.map(user => <option key={user._id} value={user.username}>{user.fullname}</option>)}
            </select> */}
                <button className='login-form-cta-btn'>Login</button>
            </form>
            <nav>
                Don't have an account yet?
                <NavLink to="/auth/signup"> Signup</NavLink>
            </nav>
            <Outlet />
        </div>

    )
}

export function Signup() {
    const [credentials, setCredentials] = useState(userService.getEmptyUser())
    const navigate = useNavigate()

    function clearState() {
        setCredentials({ username: '', password: '', fullname: '', imgUrl: '' })
    }

    function handleChange(ev) {
        const type = ev.target.type

        const field = ev.target.name
        const value = ev.target.value
        setCredentials({ ...credentials, [field]: value })
    }

    async function onSignup(ev = null) {
        if (ev) ev.preventDefault()

        if (!credentials.username || !credentials.password || !credentials.fullname) return
        await signup(credentials)
        clearState()
        navigate('/board')
    }

    function onUploaded(imgUrl) {
        setCredentials({ ...credentials, imgUrl })
    }

    return (

        <div className='signup-page-content'>
            <form className="signup-form" onSubmit={onSignup}>
                <h2>Create your account</h2>
                <label htmlFor="fullname">Full name</label>
                <input
                    type="text"
                    name="fullname"
                    value={credentials.fullname}
                    onChange={handleChange}
                />

                <label htmlFor="password">Password</label>
                <input
                    type="password"
                    name="password"
                    value={credentials.password}
                    onChange={handleChange}
                />

                <label htmlFor="username">Username</label>
                <input
                    type="text"
                    name="username"
                    value={credentials.username}
                    onChange={handleChange}
                />

                <button className='signup-form-cta-btn'>Sign Up</button>
            </form>
            <nav>
                Already have an account?
                <NavLink to="/auth/login"> Login</NavLink>
            </nav>
            <Outlet />
        </div>
    )
}