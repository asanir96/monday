import { useRef, useState } from 'react'

import { debounce } from '../services/util.service'
import { useEffectUpdate } from '../customHooks/useEffectUpdate'
import { Icon } from './Icon'

// A board list's filter: a search box and a Starred toggle. Reusable - each list passes its own filter from the store
// (BoardIndex: indexFilterBy + setIndexFilterBy), so the same component can filter the sidebar too.
// It edits a copy (filterToEdit) and sends it up a moment after the last change,
// so typing a word sends one request instead of one per letter
export function BoardFilter({ filterBy, setFilterBy }) {
    const [filterToEdit, setFilterToEdit] = useState(structuredClone(filterBy))
    const setFilterByDebounced = useRef(debounce(setFilterBy, 300)).current

    // Skips the first render: filterToEdit starts as a copy of filterBy, so there's nothing new to send
    useEffectUpdate(() => {
        setFilterByDebounced(filterToEdit)
    }, [filterToEdit])

    function handleChange(ev) {
        const field = ev.target.name
        const value = ev.target.value
        setFilterToEdit(prevFilter => ({ ...prevFilter, [field]: value }))
    }

    function onToggleStarred() {
        setFilterToEdit(prevFilter => ({ ...prevFilter, isStarred: !prevFilter.isStarred }))
    }

    const { txt, isStarred } = filterToEdit
    return (
        <section className="board-filter">
            <label className="search">
                <Icon name="search" />
                <input
                    type="search"
                    name="txt"
                    placeholder="Search boards"
                    value={txt}
                    onChange={handleChange}
                />
            </label>

            <button
                className={`btn-starred${isStarred ? ' active' : ''}`}
                aria-pressed={isStarred}
                onClick={onToggleStarred}>
                <Icon name={isStarred ? 'starFull' : 'starOutline'} section="boardInfo" />
                Starred
            </button>
        </section>
    )
}
