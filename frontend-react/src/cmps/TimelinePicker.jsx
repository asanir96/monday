import dayjs from 'dayjs';
import { useState, useRef, useEffect } from "react"

import { DateField } from '@mui/x-date-pickers/DateField';
import { PickerDay } from '@mui/x-date-pickers/PickerDay';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';

import { Popover } from "./Popover"
import { TimelineBar } from "./TimelineBar";

export function TimelinePicker({ value, onChange, groupStyle }) {
    const [draftTimeline, setDraftTimeline] = useState({
        startDate: dayjs(value?.startDate),
        endDate: dayjs(value?.endDate)
    } || {
        startDate: null,
        endDate: null
    })
    console.log()
    const start = dayjs(draftTimeline.startDate)
    const end = dayjs(draftTimeline.endDate)

    const daysDiff = start && end ? end.diff(start, 'day') : null
    const [isEditing, setIsEditing] = useState(false)

    const popoverRef = useRef(null)
    const onCloseRef = useRef(onClosePicker)
    onCloseRef.current = onClosePicker

    useEffect(() => {
        if (!isEditing) return

        function closeIfUnderFirstCol() {
            const popoverEl = popoverRef.current
            const firstColEl = popoverEl?.closest('tr')?.querySelector('.cell-title')

            if (!popoverEl || !firstColEl) return
            if (popoverEl.getBoundingClientRect().left < firstColEl.getBoundingClientRect().right) {
                onCloseRef.current()
            }
        }

        closeIfUnderFirstCol()
        window.addEventListener('scroll', closeIfUnderFirstCol, { passive: true, capture: true })
        window.addEventListener('resize', closeIfUnderFirstCol)
        return () => {
            window.removeEventListener('scroll', closeIfUnderFirstCol, { capture: true })
            window.removeEventListener('resize', closeIfUnderFirstCol)
        }
    }, [isEditing]);

    function handleChange(date, selectionState, selectedView) {
        if (selectedView !== 'day' || selectionState !== 'finish') return
        if (!date) return

        console.log('date', date)

        const formattedDate = [
            date.$d.getFullYear(),
            String(date.$d.getMonth() + 1).padStart(2, '0'),
            String(date.$d.getDate()).padStart(2, '0')
        ].join('-');

        let newTimline = { ...draftTimeline }

        if (!newTimline.startDate && !newTimline.endDate) {
            newTimline.startDate = dayjs(formattedDate)
        } else if (newTimline.startDate && !newTimline.endDate) {
            const isBefore = dayjs(formattedDate).diff(newTimline.startDate, 'day') < 0

            if (isBefore) {
                newTimline.endDate = newTimline.startDate
                newTimline.startDate = dayjs(formattedDate)
            } else {
                newTimline.endDate = dayjs(formattedDate)

            }
        } else if (newTimline.startDate && newTimline.endDate) {
            newTimline.startDate = dayjs(formattedDate)
            newTimline.endDate = null
        }
        console.log('newTimline', newTimline)

        setDraftTimeline(newTimline)
    }


    function handleStartDateChange(ev) {
        let newTimline = { ...draftTimeline }
        newTimline.startDate = ev
        if (newTimline.endDate) {
            newTimline.endDate = null
        }
        setDraftTimeline(newTimline)
    }

    function handleDateFieldBlur(name) {
        let newTimline = { ...draftTimeline }

        if (draftTimeline.endDate < draftTimeline.startDate) {
            newTimline[name] = null
            setDraftTimeline(newTimline)
        }
    }
    function handleEndDateBlur(ev) {
        let newTimline = { ...draftTimeline }

        if (draftTimeline.endDate < draftTimeline.startDate) {
            newTimline.endDate = null
            setDraftTimeline(newTimline)
        }
    }
    function handleEndDateChange(ev) {
        let newTimline = { ...draftTimeline }

        // if (ev<newTimline.startDate) return 
        newTimline.endDate = ev
        setDraftTimeline(newTimline)

    }

    function onStartEdit() {
        setIsEditing(true)
    }


    function onClosePicker(reason) {
        setIsEditing(false)
        if (reason === 'escape') return

        console.log('draftTimeline', draftTimeline)
        console.log('draftTimeline.startDate', draftTimeline.startDate)
        const newTimline = {
            startDate: draftTimeline.startDate,
            endDate: draftTimeline.endDate
        }


        newTimline.startDate = newTimline.startDate ? newTimline.startDate.format('YYYY-MM-DD') : null
        newTimline.endDate = newTimline.endDate ? newTimline.endDate.format('YYYY-MM-DD') : null

        console.log('newTimline', newTimline)
        onChange(newTimline)
    }

    return <Popover
        className="timeline-picker"
        isOpen={isEditing}
        onClose={onClosePicker}
        animation="expand"
        trigger={
            <TimelineBar
                onStartEdit={onStartEdit}
                timeline={draftTimeline}
                groupStyle={groupStyle} />
        }
    >
        <div ref={popoverRef}>
            <LocalizationProvider dateAdapter={AdapterDayjs} >
                <div className="timeline-picker-header">
                    <h4>Set dates</h4>
                    <div className="day-counter">{daysDiff ? `${daysDiff} days selected` : ''}</div>

                </div>
                <div className='column-picker-date-fields'>
                    <DateField
                        name="startDate"
                        label="Start date"
                        value={dayjs(draftTimeline.startDate) || null}
                        onChange={handleStartDateChange}
                        onBlur={() => handleDateFieldBlur('startDate')} />
                    <DateField
                        name="endDate"
                        label="End date"
                        value={dayjs(draftTimeline.endDate) || null}
                        onChange={handleEndDateChange}
                        onBlur={() => handleDateFieldBlur('endDate')} />
                </div>
                <DateCalendar
                    value={null}
                    showDaysOutsideCurrentMonth
                    fixedWeekNumber={6}
                    onChange={handleChange}
                    slots={{
                        day: TimelinePickerDay,
                    }}
                    slotProps={{
                        day: {
                            startDate: draftTimeline.startDate,
                            endDate: draftTimeline.endDate,
                        }
                    }} />
            </LocalizationProvider>
        </div>

    </Popover>
}

function TimelinePickerDay(props) {
    const { startDate, endDate, day, outsideCurrentMonth, ...other } = props

    return (
        <PickerDay
            className={getDayClass(day, startDate, endDate, outsideCurrentMonth)}
            {...other}
            outsideCurrentMonth={outsideCurrentMonth}
            day={day} />
    )
}

function getDayClass(day, startDate, endDate, outsideCurrentMonth) {
    // if (outsideCurrentMonth) return null

    const isStart = (startDate && day.isSame(startDate, 'day'))
    if (isStart) return 'edge start'

    const isEnd = (endDate && day.isSame(endDate, 'day'))
    if (isEnd) return 'edge end'

    const isBetween = startDate && endDate &&
        day.isAfter(startDate, 'day') && day.isBefore(endDate, 'day')
    if (isBetween) return 'in-range'

    return null
}
