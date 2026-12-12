import dayjs from "dayjs"
export function makeId(length = 6) {
    var txt = ''
    var possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

    for (var i = 0; i < length; i++) {
        txt += possible.charAt(Math.floor(Math.random() * possible.length))
    }

    return txt
}

// 'Oe Roseman' -> 'OR' (first letters of the first two words)
export function getInitials(fullname = '') {
    return fullname.split(' ').filter(Boolean).map(word => word[0]).slice(0, 2).join('').toUpperCase()
}

// Returns a copy of the array with one item moved: moveItem(['a', 'b', 'c'], 0, 2) -> ['b', 'c', 'a']
// Used by the drag and drop (groups, tasks - and later columns)
// 'YYYY-MM-DD' -> 'Nov 10' (adds the year when it isn't this year)
export function formatDate(dateStr) {
    if (!dateStr) return ''
    const [year, month, day] = dateStr.split('-').map(Number)
    // Built from parts, so the date isn't shifted by the time zone
    const date = new Date(year, month - 1, day)
    const options = { month: 'short', day: 'numeric' }
    if (year !== new Date().getFullYear()) options.year = 'numeric'
    return date.toLocaleDateString('en-US', options)
}

export function moveItem(items, fromIdx, toIdx) {
    const movedItems = [...items]
    const [item] = movedItems.splice(fromIdx, 1)
    movedItems.splice(toIdx, 0, item)
    return movedItems
}

export function makeLorem(size = 100) {
    var words = ['The sky', 'above', 'the port', 'was', 'the color of television', 'tuned', 'to', 'a dead channel', '.', 'All', 'this happened', 'more or less', '.', 'I', 'had', 'the story', 'bit by bit', 'from various people', 'and', 'as generally', 'happens', 'in such cases', 'each time', 'it', 'was', 'a different story', '.', 'It', 'was', 'a pleasure', 'to', 'burn']
    var txt = ''
    while (size > 0) {
        size--
        txt += words[Math.floor(Math.random() * words.length)] + ' '
    }
    return txt
}

export function getRandomIntInclusive(min, max) {
    min = Math.ceil(min)
    max = Math.floor(max)
    return Math.floor(Math.random() * (max - min + 1)) + min //The maximum is inclusive and the minimum is inclusive 
}


export function randomPastTime() {
    const HOUR = 1000 * 60 * 60
    const DAY = 1000 * 60 * 60 * 24
    const WEEK = 1000 * 60 * 60 * 24 * 7

    const pastTime = getRandomIntInclusive(HOUR, WEEK)
    return Date.now() - pastTime
}

export function debounce(func, timeout = 300) {
    let timer
    return (...args) => {
        clearTimeout(timer)
        timer = setTimeout(() => { func.apply(this, args) }, timeout)
    }
}

export function saveToStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value))
}

export function loadFromStorage(key) {
    const data = localStorage.getItem(key)
    return (data) ? JSON.parse(data) : undefined
}
// How long ago, monday-style: 'Just now', '5m', '3h', '2d', then the date ('Nov 12', or 'Nov 12, 2025' in another year)
export function timeAgo(timestamp) {
    const diff = Date.now() - timestamp
    const MINUTE = 60 * 1000
    const HOUR = 60 * MINUTE
    const DAY = 24 * HOUR

    if (diff < MINUTE) return 'Just now'
    if (diff < HOUR) return Math.floor(diff / MINUTE) + 'm'
    if (diff < DAY) return Math.floor(diff / HOUR) + 'h'
    if (diff < 7 * DAY) return Math.floor(diff / DAY) + 'd'

    const date = new Date(timestamp)
    const options = { month: 'short', day: 'numeric' }
    if (date.getFullYear() !== new Date().getFullYear()) options.year = 'numeric'
    return date.toLocaleDateString('en-US', options)
}


export function getDatesBetween(startDate, endDate) {
    const dates = [];


    //   let currentDate = new Date(
    //     startDate.$y,
    //     startDate.$m,
    //     startDate.$d
    //   );
    let currentDate = new Date(startDate.$d+1);
    const end =new Date(endDate.$d)
    console.log('end', end)

    //   const end = new Date(
    //     endDate.$y,
    //     endDate.$m,
    //     endDate.$d
    //   );

    while (currentDate < end) {
        console.log('currentDate', currentDate )
        console.log('currentDate < end', currentDate < end)
        dates.push(dayjs(new Date(currentDate)));
        currentDate.setDate(currentDate.getDate() + 1);
    }

    return dates;
}