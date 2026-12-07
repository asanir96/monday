import { useEffect, useLayoutEffect, useRef, useState } from 'react'

// Text that turns into an input on click.
// Enter / blur saves, Escape cancels. Empty text is not saved (reverts).
// Options (the Kanban card title uses them, like monday):
// isMultiline - a textarea that grows with the text (CSS max-height), Enter still saves
// isEscSaving - Escape saves too
// isSelectingAll - the text is selected when editing starts (otherwise the caret goes to the end)
// isEditingOnMount - starts in edit mode with the text selected (a new item). onEditEnd runs when editing ends
export function InlineEdit({
    value, onSave, className = '', placeholder = '', style,
    isMultiline = false, isEscSaving = false, isSelectingAll = true, isEditingOnMount = false, onEditEnd,
}) {
    const [isEditing, setIsEditing] = useState(isEditingOnMount)
    const [txt, setTxt] = useState(value)
    const isCanceledRef = useRef(false)
    const inputRef = useRef(null)

    useEffect(() => {
        if (!isEditing) setTxt(value)
    }, [value, isEditing])

    // The textarea is as tall as its text
    useLayoutEffect(() => {
        const elInput = inputRef.current
        if (!isMultiline || !elInput) return
        elInput.style.height = 'auto'
        elInput.style.height = elInput.scrollHeight + 'px'
    }, [isMultiline, isEditing, txt])

    function onStartEdit() {
        isCanceledRef.current = false
        setIsEditing(true)
    }

    function onFocus(ev) {
        if (isSelectingAll || isEditingOnMount) ev.target.select()
        else ev.target.setSelectionRange(ev.target.value.length, ev.target.value.length)
    }

    function onBlur() {
        setIsEditing(false)
        onEditEnd?.()
        const newTxt = txt.trim()
        if (isCanceledRef.current || !newTxt || newTxt === value) {
            setTxt(value)
            return
        }
        onSave(newTxt)
    }

    function onKeyDown(ev) {
        if (ev.key === 'Enter') {
            ev.preventDefault()
            ev.target.blur()
        }
        if (ev.key === 'Escape') {
            isCanceledRef.current = !isEscSaving
            ev.target.blur()
        }
    }

    if (isEditing) {
        const InputTag = isMultiline ? 'textarea' : 'input'
        return (
            <InputTag
                ref={inputRef}
                className={`inline-edit editing ${className}`}
                style={style}
                value={txt}
                placeholder={placeholder}
                rows={isMultiline ? 1 : undefined}
                autoFocus
                onFocus={onFocus}
                onChange={ev => setTxt(ev.target.value)}
                onBlur={onBlur}
                onKeyDown={onKeyDown}
            />
        )
    }

    return (
        <span className={`inline-edit ${className}`} style={style} onClick={onStartEdit} title="Click to edit">
            {value || <span className="placeholder">{placeholder}</span>}
        </span>
    )
}
