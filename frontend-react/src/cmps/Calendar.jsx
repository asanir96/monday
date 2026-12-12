import { useState } from 'react';
import dayjs from 'dayjs';

import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { DateField } from '@mui/x-date-pickers/DateField';
import { getDatesBetween } from '../services/util.service';
import Badge from '@mui/material/Badge';
import { PickerDay } from '@mui/x-date-pickers/PickerDay';


export default function Calendar({ timeline }) {
    const [draftTimeline, setDraftTimeline] = useState({
        startDate: null,
        endDate: null
    })
    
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
            newTimline.endDate = dayjs(formattedDate)
        } else if (newTimline.startDate && newTimline.endDate) {
            newTimline.startDate = dayjs(formattedDate)
            newTimline.endDate = null
        }
        setDraftTimeline(newTimline)
    }


    function handleStartDateChange(ev) {
        console.log('ev', ev)
        let newTimline = { ...draftTimeline }
        newTimline.startDate = ev
        if (newTimline.endDate) {
            newTimline.endDate = null
        }
        setDraftTimeline(newTimline)

    }
    function handleEndDateChange(ev) {
        let newTimline = { ...draftTimeline }

        newTimline.endDate = ev
        setDraftTimeline(newTimline)

    }
    return (
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            <div className='column-picker-date-fields'>
                <DateField
                    value={draftTimeline.startDate || null}
                    onChange={handleStartDateChange} />
                <DateField
                    value={draftTimeline.endDate || null}
                    onChange={handleEndDateChange} />
            </div>
            <DateCalendar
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
    );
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
    if (outsideCurrentMonth) return null

    const isStart = (startDate && day.isSame(startDate, 'day'))
    if (isStart) return 'edge start'

    const isEnd = (endDate && day.isSame(endDate, 'day'))
    if (isEnd) return 'edge end'

    const isBetween = startDate && endDate &&
        day.isAfter(startDate, 'day') && day.isBefore(endDate, 'day')
    if (isBetween) return 'in-range'

    return null
}