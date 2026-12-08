import { Outlet, useNavigate } from 'react-router'
import { NavLink, useMatch } from 'react-router-dom'
import CircularProgress from '@mui/material/CircularProgress';

import { useState, useEffect } from 'react'
import { TextField } from '@mui/material'
import { userService } from '../services/user'
import { login, signup } from '../store/actions/user.actions'
import { ImgUploader } from '../cmps/ImgUploader'
import { showErrorMsg, showSuccessMsg } from '../services/event-bus.service'
import { MondayImg } from '../cmps/MondayImg'
import { Formik, useFormik } from 'formik';
import { clearBoards } from '../store/actions/board.actions';
import { Icon } from '../cmps/Icon';

export function LoginSignup() {
    const isSignup = !!useMatch('/auth/signup')

    return (
        <div className={`${isSignup ? 'signup' : 'login'}-page login-signup-layout`}>
            <section className='left-pane'>
                {isSignup ?
                    <Signup /> : <Login />}
            </section>
            <section className='right-pane'>
                <MondayImg
                    className={`${isSignup ? 'signup' : 'login'}-img`}
                    name={isSignup ? 'signupImg' : 'loginImg'}
                    section="loginSignup" />
            </section>
        </div>
    )
}

export function Login() {
    const [users, setUsers] = useState([])
    const [credentials, setCredentials] = useState({ username: '', password: '', fullname: '' })

    const navigate = useNavigate()

    useEffect(() => {
        clearBoards()
        loadUsers()
    }, [])

    async function loadUsers() {
        const users = await userService.getUsers()
        setUsers(users)
    }

    async function onLogin(credentials, ev) {
        if (ev) ev.preventDefault()
        try {
            await login(credentials)
            navigate('/board')
            showSuccessMsg('Successfully logged in')
        } catch (err) {
            throw err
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

            <Formik
                initialValues={{ username: '', password: '' }}
                validate={values => {
                    const errors = {};
                    if (!values.username) {
                        errors.username = 'Required';
                    }

                    if (!values.password) {
                        errors.password = 'Required';
                    }
                    return errors;
                }}

                onSubmit={async (values, { setSubmitting, setErrors }) => {
                    try {
                        await onLogin(values)
                    } catch (err) {
                        setErrors({
                            username: 'Incorrect username or password',
                            password: 'Incorrect username or password'
                        })
                    } finally {
                        setSubmitting(false)

                    }
                }}
            >
                {({
                    values,
                    errors,
                    touched,
                    handleChange,
                    handleBlur,
                    handleSubmit,
                    isSubmitting,
                    /* and other goodies */
                }) => (
                    <form className='login-form' onSubmit={handleSubmit}>
                        <label htmlFor="username">Enter your username</label>
                        <TextField
                            name="username"
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.username && touched.username && errors.username}
                            id="username"
                            value={values.username}
                            helperText={errors.username && touched.username && errors.username}
                        />
                        <label htmlFor="username">Enter your password</label>

                        <TextField
                            type="password"
                            name="password"
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.password && touched.password && errors.password}
                            id="password"
                            value={values.password}
                            helperText={errors.password && touched.password && errors.password}

                        />

                        <button className={`login-form-cta-btn${isSubmitting ? ' submitting' : ''}`} type="submit" disabled={isSubmitting}>
                            {isSubmitting && <CircularProgress size="30px" aria-label="Loading…" color="white" />}
                            Login
                        </button>
                    </form>
                )}
            </Formik>
            {/* <form className="login-form" onSubmit={onLogin}>
                <label htmlFor="username">Enter your username</label>

                <TextField
                    error
                    id="username"
                    defaultValue=""
                />
                <label htmlFor="username">Enter your password</label>
                <input
                    type="password"
                    name="password"
                    value={credentials.password}
                    onChange={handleChange}
                />
                <button className='login-form-cta-btn'>Login</button>
            </form> */}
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

    async function onSignup(credentials, ev) {
        if (ev) ev.preventDefault()

        if (!credentials.username || !credentials.password || !credentials.fullname) return
        try {
            await signup(credentials)
            clearState()
            navigate('/board')
        } catch (err) {
            console.log('Hi', err)
            throw err
        }

    }


    return (

        <div className='signup-page-content'>
            <div className='signup-logo'>
                <Icon name="logo_multicolor" className="logo-icon" />
            </div>

            <h2>Create your account</h2>

            <Formik
                initialValues={{ username: '', password: '', fullname: '' }}
                validate={values => {
                    const errors = {};
                    if (!values.username) {
                        errors.username = 'Choose a username';
                    }

                    if (!values.fullname) {
                        errors.fullname = 'Enter your full name';
                    }

                    if (values.password.length < 8) {
                        errors.password = 'Password should be at least 8 characters';
                    }
                    if (!values.password) {
                        errors.password = 'Create a password';
                    }
                    return errors;
                }}

                onSubmit={async (values, { setSubmitting, setErrors }) => {
                    try {
                        const cleanedValues = {
                            ...values,
                            username: values.username.trim(),
                            fullname: values.fullname.trim()
                        }
                        await onSignup(cleanedValues)
                    } catch (err) {
                        const errorMsg = err.response ? err.response.data.msg : err.message

                        if (errorMsg === 'Username already taken') {
                            setErrors({
                                username: 'Username already taken',
                            })
                        }

                    } finally {
                        setSubmitting(false)

                    }
                }}
            >
                {({
                    values,
                    errors,
                    touched,
                    handleChange,
                    handleBlur,
                    handleSubmit,
                    isSubmitting,
                    isValid,
                    dirty
                    /* and other goodies */
                }) => (
                    <form className='signup-form' onSubmit={handleSubmit}>

                        <label htmlFor="username">Full name</label>
                        <TextField
                            name="fullname"
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.fullname && touched.fullname && errors.fullname}
                            id="username"
                            placeholder='Enter your full name'
                            value={values.fullname}
                            helperText={errors.fullname && touched.fullname && errors.fullname}
                        />

                        <label htmlFor="username">Password</label>
                        <TextField
                            type="password"
                            name="password"
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.password && touched.password && errors.password}
                            id="password"
                            placeholder='Enter at least 8 characters'

                            value={values.password}
                            helperText={errors.password && touched.password && errors.password} />

                        <label htmlFor="username">Username</label>
                        <TextField
                            name="username"
                            onChange={handleChange}
                            onBlur={handleBlur}
                            error={errors.username && touched.username && errors.username}
                            id="username"
                            placeholder='Choose a unique username'
                            value={values.username}
                            helperText={errors.username && touched.username && errors.username}
                        />



                        <nav>
                            Already have an account?
                            <NavLink to="/auth/login"> Login</NavLink>
                        </nav>
                        <button
                            className={`signup-form-cta-btn${isSubmitting ? ' submitting' : ''}`}
                            type="submit"
                            disabled={isSubmitting || !isValid || !dirty}>

                            {isSubmitting && <CircularProgress size="30px" aria-label="Loading…" color="white" />}
                            Signup
                            <Icon name="arrow" section='signup' className='cta-btn-icon' />

                        </button>
                    </form>
                )}
            </Formik>

            <Outlet />
        </div>
    )
}