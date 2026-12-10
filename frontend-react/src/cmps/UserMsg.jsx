import { eventBus } from '../services/event-bus.service'
// import { eventBus, showSuccessMsg } from '../services/event-bus.service'
import { useState, useEffect, useRef } from 'react'
// Backend (socket) part - re-enable together with the backend
// import { socketService, SOCKET_EVENT_REVIEW_ABOUT_YOU } from '../services/socket.service'
import Snackbar from '@mui/material/Snackbar';
import Slide from '@mui/material/Slide';
import { Icon } from './Icon';
import Alert from '@mui/material/Alert';
	function SlideTransition(props) {
		return <Slide {...props} direction="down" />;
	}
export function UserMsg() {
	const [msg, setMsg] = useState(null)
	const timeoutIdRef = useRef()


	useEffect(() => {
		const unsubscribe = eventBus.on('show-msg', msg => {
			setMsg(msg)
			clearTimeout(timeoutIdRef.current)
			// A message with a button stays longer, so there's time to click it
			timeoutIdRef.current = setTimeout(closeMsg, msg.btn ? 8000 : 3000)
		})

		// socketService.on(SOCKET_EVENT_REVIEW_ABOUT_YOU, review => {
		// 	showSuccessMsg(`New review about me ${review.txt}`)
		// })

		return () => {
			unsubscribe()
			// socketService.off(SOCKET_EVENT_REVIEW_ABOUT_YOU)
		}
	}, [])

	function closeMsg() {
		setMsg(null)
	}

	// msg.btn (optional): { txt, onClick } - an action in the message, e.g. "Bring it back"
	function onMsgBtnClick() {
		msg.btn.onClick()
		closeMsg()
	}

	function msgClass() {
		return msg ? 'visible' : ''
	}

	return (
		<Snackbar
			anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
			open={!!msg}
			slots={{ transition: SlideTransition }}
			onClose={closeMsg}
			message={msg?.txt}
		>
			<div className={`user-msg ${msg?.type} ${msgClass()}`}>
				<Icon name={msg?.type} section="userMsg"/>
				<div className='msg-txt'>{msg?.txt}</div>
			</div>

		</Snackbar>

		// <section className={`user-msg ${msg?.type} ${msgClass()}`}>
		// 	<button onClick={closeMsg}>x</button>
		// 	{msg?.txt}
		// 	{msg?.btn && <button className="btn-msg-action" onClick={onMsgBtnClick}>{msg.btn.txt}</button>}
		// </section>
	)
}
