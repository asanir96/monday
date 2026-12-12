import React from 'react'
import ReactDOM from 'react-dom/client'

import { BrowserRouter as Router } from 'react-router-dom'
import { Provider } from 'react-redux'

import * as serviceWorkerRegistration from './serviceWorkerRegistration'

import { store } from './store/store'
import { RootCmp } from './RootCmp'

import './assets/styles/main.css'
import { GoogleOAuthProvider } from '@react-oauth/google'
const root = ReactDOM.createRoot(document.getElementById('root'))
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

if (!CLIENT_ID) console.error('Missing VITE_GOOGLE_CLIENT_ID in .env.local')

root.render(
	<GoogleOAuthProvider clientId={CLIENT_ID}>
		<Provider store={store}>
			<Router>
				<RootCmp />
			</Router>
		</Provider>
	</GoogleOAuthProvider>
)

// If you want your app to work offline and load faster, you can change
// unregister() to register() below. Note this comes with some pitfalls.
// Learn more about service workers: https://cra.link/PWA
serviceWorkerRegistration.register()
