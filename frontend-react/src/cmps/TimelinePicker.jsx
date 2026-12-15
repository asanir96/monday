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
        startDate: value?.startDate ? dayjs(value.startDate) : null,
        endDate: value?.endDate ? dayjs(value.endDate) : null
    })

    const [isEditing, setIsEditing] = useState(false)

    const popoverRef = useRef(null)
    const startDateFieldRef = useRef(null)
    const endDateFieldRef = useRef(null)

    const lastValidRef = useRef(draftTimeline)

    // The saved timeline can change from outside (another user, through the socket) - show it, unless the picker is open
    useEffect(() => {
        if (isEditing) return
        const savedTimeline = {
            startDate: value?.startDate ? dayjs(value.startDate) : null,
            endDate: value?.endDate ? dayjs(value.endDate) : null
        }
        setDraftTimeline(savedTimeline)
        lastValidRef.current = savedTimeline
    }, [value?.startDate, value?.endDate, isEditing])

    const isError = draftTimeline.startDate &&
        draftTimeline.endDate &&
        draftTimeline.endDate < draftTimeline.startDate

    const daysDiff = draftTimeline.startDate && draftTimeline.endDate
        ? dayjs(draftTimeline.endDate).diff(dayjs(draftTimeline.startDate), 'day')
        : null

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


        const isCompleteRange = newTimline.startDate?.isValid() &&
            newTimline.endDate?.isValid() &&
            !newTimline.endDate.isSame(newTimline.startDate) &&
            !newTimline.endDate.isBefore(newTimline.startDate, 'day')

        if (isCompleteRange) lastValidRef.current = newTimline

        setDraftTimeline(newTimline)
    }


    function handleFieldDateChange(fieldName,ev) {
        let newTimline = { ...draftTimeline }
        newTimline[fieldName] = ev

        const isCompleteRange = newTimline.startDate?.isValid() &&
            newTimline.endDate?.isValid() &&
            !newTimline.endDate.isSame(newTimline.startDate) &&
            !newTimline.endDate.isBefore(newTimline.startDate, 'day')

        if (isCompleteRange) lastValidRef.current = newTimline
        setDraftTimeline(newTimline)
    }

    function onStartEdit() {
        setIsEditing(true)
    }

    function onClosePicker(reason) {
        setIsEditing(false)
        if (reason === 'escape') return

        let timeline = draftTimeline

        const isCompleteRange = timeline.startDate?.isValid() &&
            timeline.endDate?.isValid() &&
            !timeline.endDate.isSame(timeline.startDate) &&
            !timeline.endDate.isBefore(timeline.startDate, 'day')

        if (isError || !isCompleteRange) {
            timeline = lastValidRef.current
            setDraftTimeline(timeline)
        }

        onChange({
            startDate: timeline.startDate ? timeline.startDate.format('YYYY-MM-DD') : null,
            endDate: timeline.endDate ? timeline.endDate.format('YYYY-MM-DD') : null
        })
    }

    function handleBlurOnClick(ev) {
        if (startDateFieldRef.current.contains(ev.target) ||
            endDateFieldRef.current.contains(ev.target)) return

        requestAnimationFrame(() => {
            if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
            }
        });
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
        <div ref={popoverRef} onClick={handleBlurOnClick}>
            <LocalizationProvider dateAdapter={AdapterDayjs} >
                <div className="timeline-picker-header">
                    <h4>Set dates</h4>
                    <div className="day-counter">{daysDiff ? `${daysDiff} days selected` : ''}</div>

                </div>
                <div className='column-picker-date-fields'>

                    <DateField
                        ref={startDateFieldRef}
                        name="startDate"
                        label="Start date"
                        error={isError}
                        value={draftTimeline.startDate ?? null}
                        onChange={(ev)=>handleFieldDateChange('startDate',ev)}
                    // onBlur={() => handleDateFieldBlur('startDate')} 
                    />

                    <DateField
                        ref={endDateFieldRef}
                        name="endDate"
                        label="End date"
                        error={isError}
                        value={draftTimeline.endDate ?? null}
                        onChange={(ev)=>handleFieldDateChange('endDate',ev)}
                    // onBlur={() => handleDateFieldBlur('endDate')}
                    />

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
