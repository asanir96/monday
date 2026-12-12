
import dayjs from "dayjs"
export function TimelineBar({ onStartEdit, timeline, groupStyle }) {
    const { startDate, endDate } = timeline
    
    let startDayJS =  dayjs(startDate)
    let endDayJS =  dayjs(endDate)

    let formattedStartDate = startDayJS
    let formattedEndDate = endDayJS
    let percPassed = 0


    if (startDayJS.isValid()) formattedStartDate = startDayJS.format('MMM D')
    if (endDayJS.isValid()) formattedEndDate = endDayJS.format('D')

    if (formattedEndDate && formattedStartDate) {
        const diff = endDayJS.diff(startDayJS, 'day')
        const currDate = dayjs(new Date())
        const timePassed = currDate.diff(startDayJS, 'day')
        percPassed = (timePassed / diff) * 100

        if (diff >= 365) {
            formattedStartDate = startDayJS.format('MMM D, YY')
            formattedEndDate = endDayJS.format('MMM D, YY')
        }
    }

    const style = formattedEndDate && formattedStartDate ?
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
            {timeline.startDate && timeline.endDate ?
                `${formattedStartDate} - ${formattedEndDate}` : '-'}
        </span>
        <span className="days">
            {timeline.startDate && timeline.endDate ?
                `${endDayJS.diff(startDayJS, 'day')}d` : '-'}
        </span>

    </button>
}

function isCurrentYear(date) {
    date.getFullYear() === new Date().getFullYear();
} 