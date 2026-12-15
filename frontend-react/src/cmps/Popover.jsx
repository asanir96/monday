import { useEffect, useRef } from 'react'

// Controlled by the parent; onClose gets the reason: 'outside' or 'escape'
// animation: 'expand', 'slide', 'fade' or none - nothing animates on close
export function Popover({ isOpen, onClose, trigger, children, className = '', animation = '' }) {
    const wrapperRef = useRef(null)
    useEffect(() => {
        if (!isOpen) return

        // The wrapper contains the trigger too, so clicking the trigger is not an "outside" click
        function onDocMouseDown(ev) {
            if (!wrapperRef.current || wrapperRef.current.contains(ev.target)) return
            // A field still being edited inside gets its blur (= save) before the content unmounts
            if (wrapperRef.current.contains(document.activeElement)) document.activeElement.blur()
            onClose('outside')
        }
        function onDocKeyDown(ev) {
            if (ev.key === 'Escape') onClose('escape')
        }

        document.addEventListener('mousedown', onDocMouseDown)
        document.addEventListener('keydown', onDocKeyDown)
        return () => {
            document.removeEventListener('mousedown', onDocMouseDown)
            document.removeEventListener('keydown', onDocKeyDown)
        }
    }, [isOpen, onClose])

    return (
        <div className="popover-wrapper" ref={wrapperRef}>
            {trigger}
            {isOpen && (
                <div className={`popover ${className}${animation ? ` appear-${animation}` : ''}`} role="dialog">
                    {children}
                </div>
            )}
        </div>
    )
}
