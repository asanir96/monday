import mondayIcons from '../assets/icons/monday-icons.json'

// monday's icons (assets/icons/monday-icons.json), colored by currentColor and sized by CSS
export function Icon({ name, section = 'mainHeader', className = '' }) {
    const svg = mondayIcons[section]?.[name]
    if (typeof svg !== 'string') return null

    // Our own static SVG markup (not user content), so injecting it is safe
    return <span className={`icon ${className}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
}
