import { Outlet, useNavigate } from 'react-router'
import { NavLink } from 'react-router-dom'

import { useState, useEffect } from 'react'

import { userService } from '../services/user'
import { login, signup } from '../store/actions/user.actions'
import { ImgUploader } from '../cmps/ImgUploader'
import { showErrorMsg, showSuccessMsg } from '../services/event-bus.service'

export function LoginSignup() {
    return (
        <div className="login-page login-signup-layout">
            <section className='left-pane'>
                <div className='login-page-content'>
                    <h1>Login to your account</h1>
                    <Login />
                    <nav>
                        Don't have an account yet?
                        <NavLink to="signup"> Signup</NavLink>
                    </nav>
                    <Outlet />
                </div>

            </section>
            <img class="login-split-layout-right-image" src="https://dapulse-res.cloudinary.com/image/upload/uploads/growth-pla/login-page-50-50-ab-test-right-side-image-v2.png" alt="" data-testid="login-split-layout-right-image" />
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
        navigate('/')
    }

    function onUploaded(imgUrl) {
        setCredentials({ ...credentials, imgUrl })
    }

    return (
        <form className="signup-form" onSubmit={onSignup}>
            <input
                type="text"
                name="fullname"
                value={credentials.fullname}
                placeholder="Fullname"
                onChange={handleChange}
                required
            />
            <input
                type="text"
                name="username"
                value={credentials.username}
                placeholder="Username"
                onChange={handleChange}
                required
            />
            <input
                type="password"
                name="password"
                value={credentials.password}
                placeholder="Password"
                onChange={handleChange}
                required
            />
            <ImgUploader onUploaded={onUploaded} />
            <button>Signup</button>
        </form>
    )
}