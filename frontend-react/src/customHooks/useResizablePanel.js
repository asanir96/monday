import { useEffect, useRef, useState } from 'react'

const MIN_WIDTH = 400
// What's always left of the board next to the panel
const MIN_REST_WIDTH = 320
const KEY_STEP = 20

// A right side panel whose left edge can be dragged. The chosen width is kept in localStorage.
// const { panelRef, width, handleProps } = useResizablePanel('taskDetailsWidth')
// width is null until the user chooses one - the panel then has its CSS width.
// handleProps go on the draggable edge. The panel's parent is the room it shares
export function useResizablePanel(storageKey) {
    const panelRef = useRef(null)
    // Where a drag started: { x, width }. null when not dragging
    const dragStartRef = useRef(null)
    const [chosenWidth, setChosenWidth] = useState(() => _loadWidth(storageKey))
    const [roomWidth, setRoomWidth] = useState(Infinity)

    // The room changes with the window and the sidebar
    useEffect(() => {
        const elRoom = panelRef.current?.parentElement
        if (!elRoom) return
        const observer = new ResizeObserver(() => setRoomWidth(elRoom.clientWidth))
        observer.observe(elRoom)
        return () => observer.disconnect()
    }, [])

    // In a small room the board's minimum would leave the panel nothing - it then gets up to 60%
    const maxWidth = Math.max(roomWidth - MIN_REST_WIDTH, roomWidth * 0.6)
    const minWidth = Math.min(MIN_WIDTH, maxWidth)
    // The chosen width itself isn't touched, so it comes back when there's room again
    const width = chosenWidth === null ? null : _clamp(chosenWidth)

    function _clamp(width) {
        return Math.round(Math.min(Math.max(width, minWidth), maxWidth))
    }

    function onPointerDown(ev) {
        if (ev.button !== 0) return
        // The moves keep coming here even when the pointer leaves the narrow edge
        ev.currentTarget.setPointerCapture(ev.pointerId)
        dragStartRef.current = { x: ev.clientX, width: panelRef.current.offsetWidth }
    }

    // The panel is on the right: dragging left makes it wider
    function onPointerMove(ev) {
        if (!dragStartRef.current) return
        const { x, width } = dragStartRef.current
        if (ev.clientX !== x || chosenWidth !== null) setChosenWidth(_clamp(width + x - ev.clientX))
    }

    // The drag's end, also when the browser cancels it
    function onLostPointerCapture() {
        dragStartRef.current = null
        _saveWidth(storageKey, chosenWidth)
    }

    function onKeyDown(ev) {
        if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return
        ev.preventDefault()
        const step = ev.key === 'ArrowLeft' ? KEY_STEP : -KEY_STEP
        const newWidth = _clamp(panelRef.current.offsetWidth + step)
        setChosenWidth(newWidth)
        _saveWidth(storageKey, newWidth)
    }

    return { panelRef, width, handleProps: { onPointerDown, onPointerMove, onLostPointerCapture, onKeyDown } }
}

function _loadWidth(storageKey) {
    return Number(localStorage.getItem(storageKey)) || null
}

function _saveWidth(storageKey, width) {
    if (width !== null) localStorage.setItem(storageKey, width)
}
