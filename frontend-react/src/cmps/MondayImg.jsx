import mondayImgs from '../assets/icons/monday-imgs.json'

export function MondayImg({ name, section = 'mainHeader', className = '' }) {
    const src = mondayImgs[section]?.[name]
    console.log('className',className)
    if (typeof src !== 'string') return null

    // Our own static SVG markup (not user content), so injecting it is safe
    return <img className={`icon ${className}`} src={src} />
}
