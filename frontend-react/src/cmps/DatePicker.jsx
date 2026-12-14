import { useState } from 'react'
import dayjs from 'dayjs'

import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar'

import { Popover } from './Popover'
import { EmptyCellTrigger } from './EmptyCellTrigger'
import { Icon } from './Icon'
import { formatDate } from '../services/util.service'

// The task due date cell: shows the date ("Nov 10") and opens a monday-style calendar under it.
// value is 'YYYY-MM-DD' or ''. Presentational - the parent decides what to do with the pick:
// <DatePicker value={task.dueDate} onChange={dueDate => ...} />
//
// In the calendar: clicking a day saves it, Today saves today, Clear removes the date.
// The text field on top takes a typed date: Enter saves it, Escape closes without saving.
export function DatePicker({ value, onChange }) {
    const [isOpen, setIsOpen] = useState(false)
    const [txt, setTxt] = useState(value || '')
    const [isTxtError, setIsTxtError] = useState(false)

    const typedDate = parseDate(txt)

    function onTogglePicker() {
        if (isOpen) return setIsOpen(false)
        setTxt(value || '')
        setIsTxtError(false)
        setIsOpen(true)
    }

    // Clicking outside closes, like the other pickers - a date only saves by an explicit pick
    function onClosePicker() {
        setIsOpen(false)
    }

    function saveDate(dateStr) {
        setIsOpen(false)
        if (dateStr !== (value || '')) onChange(dateStr)
    }

    function onTxtChange(ev) {
        setTxt(ev.target.value)
        setIsTxtError(false)
    }

    function onTxtKeyDown(ev) {
        if (ev.key !== 'Enter') return
        ev.preventDefault()
        if (!txt.trim()) return saveDate('')
        if (!typedDate) return setIsTxtError(true)
        saveDate(typedDate)
    }

    // MUI calls onChange also for picking a month or a year - only a day is a pick
    function onCalendarChange(date, selectionState, selectedView) {
        if (selectedView !== 'day' || selectionState !== 'finish' || !date) return
        saveDate(date.format('YYYY-MM-DD'))
    }

    const calendarDate = typedDate ? dayjs(typedDate) : null
    // 'YYYY-MM-DD' strings compare in date order; today itself hasn't passed
    const isPast = !!value && value < dayjs().format('YYYY-MM-DD')

    return (
        <div className="date-picker">
            <Popover
                isOpen={isOpen}
                onClose={onClosePicker}
                className="date-picker-popover"
                animation="slide"
                trigger={value || isOpen
                    ? <button
                        type="button"
                        className={`date-picker-btn${isPast ? ' is-past' : ''}`}
                        onClick={onTogglePicker}
                        aria-haspopup="dialog"
                        aria-expanded={isOpen}
                    >
                        {formatDate(value)}
                    </button>
                    // An empty cell shows monday's "+ calendar" hint on hover
                    : <EmptyCellTrigger type="date" onStartEdit={onTogglePicker} />
                }
            >
                <input
                    type="text"
                    className={`date-picker-txt${isTxtError ? ' error' : ''}`}
                    value={txt}
                    placeholder="YYYY-MM-DD"
                    aria-label="Due date"
                    aria-invalid={isTxtError}
                    autoFocus
                    onChange={onTxtChange}
                    onKeyDown={onTxtKeyDown}
                />

                <LocalizationProvider dateAdapter={AdapterDayjs}>
                    <DateCalendar
                        // key: a typed date in another month moves the calendar there
                        key={calendarDate ? calendarDate.format('YYYY-MM') : 'empty'}
                        value={calendarDate}
                        onChange={onCalendarChange}
                        showDaysOutsideCurrentMonth
                        fixedWeekNumber={6}
                    />
                </LocalizationProvider>

                <div className="date-picker-actions">
                    <button type="button" className="btn-today" onClick={() => saveDate(dayjs().format('YYYY-MM-DD'))}>
                        Today
                    </button>
                    <button type="button" className="btn-clear" onClick={() => saveDate('')}>
                        Clear
                    </button>
                </div>
            </Popover>

            {/* A filled cell's x, shown on hover: clears the date without opening the calendar */}
            {value && !isOpen && (
                <button type="button" className="btn-clear-date" onClick={() => onChange('')} aria-label="Clear date">
                    <Icon name="close" section="menu" />
                </button>
            )}
        </div>
    )
}

// A typed date -> 'YYYY-MM-DD', or null when it isn't a real date.
// Takes 2026-12-14, and day first like in Israel: 14/12/2026, 14.12.2026, 14-12-26
function parseDate(txt) {
    const str = txt.trim()
    let year, month, day

    const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
    const dayFirstMatch = str.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/)
    if (isoMatch) [, year, month, day] = isoMatch.map(Number)
    else if (dayFirstMatch) {
        [, day, month, year] = dayFirstMatch.map(Number)
        if (year < 100) year += 2000
    } else return null

    // new Date rolls 31/02 over to March - a date that changed isn't a real one
    const date = new Date(year, month - 1, day)
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
    return dayjs(date).format('YYYY-MM-DD')
}
