// The app's logo (public/img/logo.svg, also used as the browser tab icon).
// Size comes from CSS (.icon is 20x20 by default).
// Decorative by default - pass alt when there's no text or title next to it.
export function Logo({ className = '', alt = '' }) {
    return <img className={`icon ${className}`} src="/img/logo.svg" alt={alt} />
}
