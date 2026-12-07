import { useRef } from "react"
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faPlus, faX } from '@fortawesome/free-solid-svg-icons'
import { faFile } from '@fortawesome/free-regular-svg-icons'
import { Tooltip } from "@mui/material"

import { EmptyCellTrigger } from "./EmptyCellTrigger"
import { FileIcon } from "./FileIcon"
import { uploadFile } from "../store/actions/board.actions"
import { showErrorMsg } from "../services/event-bus.service"

// The files cell. value: the task's files ([{ name, type, size, url }]) - always read from the task, so a file
// added somewhere else (the task's Files tab) shows here too. Changes go out through onChange.
// Shows the first file's icon (+N for the others); the + button adds one more. Clicking the icons opens the
// task's Files tab (onOpenFiles), where any one of them can be removed - here only a single file has a remove button
export function TaskFile({ value = [], onChange, onOpenFiles }) {
    const inputRef = useRef(null)
    const files = value || []

    async function handleChange(ev) {
        const file = ev.target.files[0]
        // Cleared, so picking the same file again still fires onChange
        ev.target.value = ''
        if (!file) return

        try {
            const uploadedFile = await uploadFile(file)
            onChange([...files, uploadedFile])
        } catch (err) {
            console.log('err', err)
            showErrorMsg('Could not upload file')
        }
    }

    function onStartEdit() {
        inputRef.current?.click()
    }

    function onRemoveFile() {
        onChange(files.slice(0, -1))
    }

    return <div className="task-file-input" >
        <input
            ref={inputRef}
            className=" hidden"
            name='description'
            type="file"
            onChange={handleChange}
        />
        {files.length > 0 ?
            <div className="task-file-preview position-relative">
                <Tooltip title={files.map(file => file.name).join(', ')}>
                    <button className="file-open-btn" onClick={onOpenFiles} aria-label="Open the item's files">
                        <FileIcon type={files[0].type} />
                        {files.length > 1 && <span className="file-count">+{files.length - 1}</span>}
                    </button>
                </Tooltip>
                <Tooltip title="Add file">
                    <button className="file-add-btn position-absolute" onClick={onStartEdit} aria-label="Add file">
                        <FontAwesomeIcon icon={faPlus} />
                    </button>
                </Tooltip>
                {files.length === 1 && <button
                    className="file-remove-btn position-absolute"
                    onClick={onRemoveFile}>
                    <FontAwesomeIcon className="file-remove-icon" icon={faX} />
                </button>}
            </div>
            :
            <EmptyCellTrigger
                onStartEdit={onStartEdit}>
                <FontAwesomeIcon icon={faFile} />
                <FontAwesomeIcon icon={faPlus} />
            </EmptyCellTrigger>}
    </div >

}
