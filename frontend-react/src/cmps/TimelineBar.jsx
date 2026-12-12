
import dayjs from "dayjs"
export function TimelineBar({ onStartEdit, timeline, groupStyle }) {
    const { startDate, endDate } = timeline
    let formattedStartDate = startDate
    let formattedEndDate = endDate
    let percPassed = 0

    if (formattedStartDate) formattedStartDate = startDate.format('MMM D')
    if (formattedEndDate) formattedEndDate = endDate.format('D')

    if (formattedEndDate && formattedStartDate) {
        const diff = endDate.diff(startDate, 'day')
        const currDate = dayjs(new Date())
        const timePassed = currDate.diff(startDate, 'day')
        percPassed = (timePassed / diff) * 100

        if (diff >= 365) {
            formattedStartDate = startDate.format('MMM D, YY')
            formattedEndDate = endDate.format('MMM D, YY')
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
                `${endDate.diff(startDate, 'day')}d` : '-'}
        </span>

    </button>
}

function isCurrentYear(date) {
    date.getFullYear() === new Date().getFullYear();
} 