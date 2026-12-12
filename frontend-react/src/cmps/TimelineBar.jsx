
import dayjs from "dayjs"
export function TimelineBar({ onStartEdit, timeline, groupStyle }) {
    const { startDate, endDate } = timeline
    
    let startDayJS =  dayjs(startDate)
    let endDayJS =  dayjs(endDate)

    const hasDates = !!startDate && !!endDate && startDayJS.isValid() && endDayJS.isValid()

    let formattedStartDate = ''
    let formattedEndDate = ''
    let percPassed = 0

    if (hasDates) {
        formattedStartDate = startDayJS.format('MMM D')
        formattedEndDate = endDayJS.format('D')

        const diff = endDayJS.diff(startDayJS, 'day')
        const currDate = dayjs(new Date())
        const timePassed = currDate.diff(startDayJS, 'day')
        percPassed = (timePassed / diff) * 100

        if (diff >= 365) {
            formattedStartDate = startDayJS.format('MMM D, YY')
            formattedEndDate = endDayJS.format('MMM D, YY')
        }
    }

    const style = hasDates ?
        {
            background: `linear-gradient(
             90deg, 
             ${groupStyle?.color || 'green'} 0%, 
             ${groupStyle?.color || 'green'} ${percPassed}%, 
             black ${percPassed}%,
            black ${100 - percPassed}%)`
        } :
        {backgroundColor:'rgb(171, 171, 171)'}

    return <button
        style={style}
        className="timeline-bar"
        onClick={onStartEdit}>
        <span className="dates">
            {hasDates ?
                `${formattedStartDate} - ${formattedEndDate}` : '-'}
        </span>
        <span className="days">
            {hasDates ?
                `${endDayJS.diff(startDayJS, 'day')}d` : '-'}
        </span>

    </button>
}

function isCurrentYear(date) {
    date.getFullYear() === new Date().getFullYear();
} 