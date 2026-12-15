// The Files tab's empty state picture: a video, a photo and a document on its way into an empty slot
export function NoFilesImg() {
    return (
        <svg className="no-files-img" viewBox="0 0 264 157" fill="none" aria-hidden="true">
            <rect x="34" y="7" width="68" height="66" rx="6" fill="#ffcb00" />
            <path d="M59 28.5v23a1.5 1.5 0 0 0 2.3 1.3l19-11.5a1.5 1.5 0 0 0 0-2.6l-19-11.5a1.5 1.5 0 0 0-2.3 1.3Z" fill="#fff" />
            <path d="M6 84h90a6 6 0 0 1 6 6v61a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V90a6 6 0 0 1 6-6Z" fill="#cce0ff" />
            <circle cx="33" cy="106" r="9" fill="#fff" />
            <path d="m0 147 22-20 23 14 33-40 24 34v16a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6Z" fill="#00c875" />
            <rect x="118" y="46" width="76" height="98" rx="7" stroke="#323338" strokeWidth="2" strokeDasharray="8 8" />
            <g transform="rotate(8 190 70)">
                <path d="M148 14h52l26 26v76a6 6 0 0 1-6 6h-72a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6Z" fill="#6161ff" />
                <path d="M200 14v20a6 6 0 0 0 6 6h20Z" fill="#cce0ff" />
                <path d="M184 94V60m-13 13 13-13 13 13" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <path d="m243 20 7-13M249 30l13-7" stroke="#323338" strokeWidth="2" strokeLinecap="round" />
        </svg>
    )
}
