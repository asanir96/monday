import { Outlet, useNavigate } from 'react-router'
import { NavLink, useMatch } from 'react-router-dom'
import CircularProgress from '@mui/material/CircularProgress';
import { GoogleLogin } from '@react-oauth/google';
import { useState, useEffect, useRef } from 'react'
import { TextField } from '@mui/material'
import { userService } from '../services/user'
import { login, signup, loginWithGoogle } from '../store/actions/user.actions'
import { showErrorMsg, showSuccessMsg } from '../services/event-bus.service'
import { MondayImg } from '../cmps/MondayImg'
import { Formik, useFormik } from 'formik';
import { clearBoards } from '../store/actions/board.actions';
import { Icon } from '../cmps/Icon';
import { Logo } from '../cmps/Logo';

export function LoginSignup({ clientId }) {
    const [isLoading, setIsLoading] = useState(true)
    const isSignup = !!useMatch('/auth/signup')
    const imgRef = useRef(null)

    useEffect(() => {
        if (imgRef.current?.complete) setIsLoading(false)   // already loaded, onLoad may have been missed
    }, [isSignup])

    return (
        <div className={`${isSignup ? 'signup' : 'login'}-page login-signup-layout`}>
            {isLoading && <div className='loader-container'><MondayImg section="main-loader" name="loader" className='monday-loader' /></div>}
            <section className={`left-pane${isLoading ? ' hidden' : ''}`}>
                {isSignup ?
                    <Signup setIsLoading={() => setIsLoading(false)} /> : <Login setIsLoading={setIsLoading} clientId={clientId} />}
            </section>
            <section className={`right-pane${isLoading ? ' hidden' : ''}`}>
                <MondayImg
                    className={`${isSignup ? 'signup' : 'login'}-img`}
                    name={isSignup ? 'signupImg' : 'loginImg'}
                    section="loginSignup"
                    onLoad={() => setIsLoading(false)}
                    onError={() => setIsLoading(false)}
                    imgRef={imgRef} />
            </section>
        </div>
    )
}

export function Login({ clientId }) {
    const [users, setUsers] = useState([])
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

    return (

        <div className='login-page-content'>
            <h1>Log in to your account</h1>

            <Formik
                initialValues={{ username: '', password: '' }}
                validate={values => {
                    const errors = {};
                    if (!values.username) {
                        errors.username = 'Enter your username';
                    }

                    if (!values.password) {
                        errors.password = 'Enter your password';
                    }
                    return errors;
                }}

                onSubmit={async (values, { setSubmitting, setErrors }) => {
                    try {
                        const cleanedValues = {
                            ...values,
                            username: values.username.trim()
                        }
                        await onLogin(cleanedValues)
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
                    setSubmitting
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
                            placeholder="Enter your username"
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
                            placeholder="Enter your password"
                            value={values.password}
                            helperText={errors.password && touched.password && errors.password}

                        />

                        <button className={`login-form-cta-btn${isSubmitting ? ' submitting' : ''}`} type="submit" disabled={isSubmitting}>
                            {isSubmitting && <CircularProgress size="30px" aria-label="Loading…" color="white" />}
                            Login
                            <Icon name="arrow" section='signup' className='cta-btn-icon' />
                        </button>

                        <GoogleLogin
                            onSuccess={async response => {
                                setSubmitting(true)
                                try {
                                    await loginWithGoogle(response.credential)
                                    navigate('/board')
                                } catch (err) {
                                    showErrorMsg('Login failed')
                                    console.log('Login Failed', err)
                                }
                                finally{
                                    setSubmitting(false)
                                }
                            }}
                            onError={(err) => {
                                showErrorMsg('Login failed')
                                console.log('Login Failed', err)
                                setSubmitting(false)
                            }}
                            shape="rectangular"
                            locale="en"
                            text="continue_with"
                            theme="outline"
                            size="large"
                            width="360"
                        />
                    </form>
                )}
            </Formik>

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
                <Logo className="logo-icon" />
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