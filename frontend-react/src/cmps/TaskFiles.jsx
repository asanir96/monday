import { useRef, useState } from 'react'
import { useSelector } from 'react-redux'

import { boardService } from '../services/board'
import { showErrorMsg } from '../services/event-bus.service'
import { updateBoardOptimistic, updateTaskValue, uploadFile } from '../store/actions/board.actions'
import { FileIcon } from './FileIcon'
import { Icon } from './Icon'
import { NoFilesImg } from './NoFilesImg'

// The Files tab of TaskDetails: every file in the task's files columns, and a button to upload one more.
// The files live in the task's cells (task.values[columnId]) - the same ones the table's files cell shows.
// A board without a files column offers to add one (files need a column to live in)
export function TaskFiles({ task }) {
    const board = useSelector(storeState => storeState.boardModule.board)
    const inputRef = useRef(null)
    const [isUploading, setIsUploading] = useState(false)

    const fileColumns = board.columns.filter(column => column.type === 'files')
    // New files go to the first files column
    const uploadColumn = fileColumns[0]

    async function onAddFilesColumn() {
        try {
            await updateBoardOptimistic(boardService.addColumnToBoard(board, { type: 'files' }))
        } catch (err) {
            showErrorMsg('Cannot add column')
        }
    }

    function onPickFile() {
        inputRef.current.click()
    }

    async function onUpload(ev) {
        const file = ev.target.files[0]
        // Cleared, so picking the same file again still fires onChange
        ev.target.value = ''
        if (!file) return

        setIsUploading(true)
        try {
            const uploadedFile = await uploadFile(file)
            await updateTaskValue(task.id, uploadColumn.id, (files = []) => [...files, uploadedFile])
        } catch (err) {
            console.log('Cannot upload file', err)
            showErrorMsg('Could not upload file')
        } finally {
            setIsUploading(false)
        }
    }

    async function onRemoveFile(columnId, fileIdx) {
        try {
            await updateTaskValue(task.id, columnId, (files = []) => files.filter((_, idx) => idx !== fileIdx))
        } catch (err) {
            showErrorMsg('Could not remove file')
        }
    }

    if (!uploadColumn) {
        return (
            <div className="task-files-empty">
                <NoFilesImg />
                <h3>Add a Files column</h3>
                <p>This board has no Files column yet - add one to upload files to its items</p>
                <button className="btn-panel-primary btn-add-file" onClick={onAddFilesColumn}><Icon name="add" section="menu" />Add Files column</button>
            </div>
        )
    }

    const fileCount = fileColumns.reduce((count, column) => count + (task.values[column.id]?.length || 0), 0)

    return (
        <div className="task-files">
            <div className="task-files-actions">
                <input ref={inputRef} className="hidden" type="file" onChange={onUpload} />
                <AddFileButton className="btn-panel-outline" isUploading={isUploading} onClick={onPickFile} />
            </div>

            {!fileCount && (
                <div className="task-files-empty">
                    <NoFilesImg />
                    <h3>Add files here</h3>
                    <p>Upload and review all the files of this item in one place</p>
                    <AddFileButton className="btn-panel-primary" isUploading={isUploading} onClick={onPickFile} />
                </div>
            )}

            {fileColumns.map(column => {
                const files = task.values[column.id] || []
                if (!files.length) return null
                return (
                    <section key={column.id} className="task-files-column">
                        {/* The column's name only helps when there is more than one */}
                        {fileColumns.length > 1 && <h4 className="task-files-column-title">{column.title}</h4>}
                        <ul className="file-grid">
                            {files.map((file, idx) => (
                                <li key={file.url || idx} className="file-card">
                                    <a className="file-thumb" href={file.url} target="_blank" rel="noreferrer" title={`Open ${file.name}`}>
                                        {file.type?.startsWith('image/') && file.url
                                            ? <img src={file.url} alt={file.name} loading="lazy" />
                                            : <FileIcon type={file.type} />}
                                    </a>
                                    <div className="file-card-info">
                                        <a className="file-card-name" href={file.url} target="_blank" rel="noreferrer" title={file.name}>{file.name}</a>
                                        <span className="file-card-size">{_formatSize(file.size)}</span>
                                    </div>
                                    <button className="btn-remove-file" title="Remove file" onClick={() => onRemoveFile(column.id, idx)}>✕</button>
                                </li>
                            ))}
                        </ul>
                    </section>
                )
            })}
        </div>
    )
}

function AddFileButton({ className, isUploading, onClick }) {
    return (
        <button className={`${className} btn-add-file`} disabled={isUploading} onClick={onClick}>
            <Icon name="add" section="menu" />{isUploading ? 'Uploading...' : 'Add file'}
        </button>
    )
}

// 2048 -> '2 KB', 3500000 -> '3.3 MB'
function _formatSize(bytes) {
    if (!bytes && bytes !== 0) return ''
    const units = ['B', 'KB', 'MB', 'GB']
    let size = bytes
    let unitIdx = 0
    while (size >= 1024 && unitIdx < units.length - 1) {
        size /= 1024
        unitIdx++
    }
    return `${unitIdx ? size.toFixed(size < 10 ? 1 : 0) : size} ${units[unitIdx]}`
}
