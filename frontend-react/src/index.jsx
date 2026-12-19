import React from 'react'
import ReactDOM from 'react-dom/client'

import { BrowserRouter as Router } from 'react-router-dom'
import { Provider } from 'react-redux'

import { listenToUserSocketEvents } from './store/actions/user.actions'
import * as serviceWorkerRegistration from './serviceWorkerRegistration'

import { store } from './store/store'
import { RootCmp } from './RootCmp'
import { loadBoardOptions } from './services/board'

import './assets/styles/main.css'
import { GoogleOAuthProvider } from '@react-oauth/google'
const root = ReactDOM.createRoot(document.getElementById('root'))
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

listenToUserSocketEvents()

if (!CLIENT_ID) console.error('Missing VITE_GOOGLE_CLIENT_ID in .env.local')

// The status and priority labels come from the backend: render once they're here (or failed to come)
loadBoardOptions().then(() => root.render(
	<GoogleOAuthProvider clientId={CLIENT_ID}>
		<Provider store={store}>
			<Router>
				<RootCmp />
			</Router>
		</Provider>
	</GoogleOAuthProvider>
))

// If you want your app to work offline and load faster, you can change
// unregister() to register() below. Note this comes with some pitfalls.
// Learn more about service workers: https://cra.link/PWA
// The app has no service-worker.js (a Create React App leftover), and under Vite the starter's
// process.env.PUBLIC_URL is undefined - register() only logged an error for "/undefined/service-worker.js"
// serviceWorkerRegistration.register()
serviceWorkerRegistration.unregister()
