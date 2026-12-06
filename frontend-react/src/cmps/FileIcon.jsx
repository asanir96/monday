import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFileCsv, faFileWord, faFileImage } from '@fortawesome/free-solid-svg-icons'
import { faFile } from '@fortawesome/free-regular-svg-icons'
import { Icon } from './Icon'

const WORD_TYPES = ['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']

// The icon for a file, by its type (a pdf, an image, a csv, a Word document, any other file).
// <FileIcon type={file.type} />
export function FileIcon({ type = '' }) {
    if (type === 'application/pdf') return <Icon section="fileIcons" name="pdf" />
    if (type.startsWith('image/')) return <FontAwesomeIcon style={{ color: '#8E44AD' }} className="file-input-icon" icon={faFileImage} />
    if (type === 'text/csv') return <FontAwesomeIcon style={{ color: '#217346' }} className="file-input-icon" icon={faFileCsv} />
    if (WORD_TYPES.includes(type)) return <FontAwesomeIcon style={{ color: '#2B579A' }} className="file-input-icon" icon={faFileWord} />
    return <FontAwesomeIcon className="file-input-icon" icon={faFile} />
}
