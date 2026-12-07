import { statusOptions } from '../services/board'
import { LabelPicker } from './LabelPicker'

// The task status cell. <StatusPicker value={task.status} onChange={statusId => ...} />
// emptyTitle: what a task with no status shows (the Kanban popup: "Not Started", like monday)
export function StatusPicker({ value, onChange, emptyTitle }) {
    return <LabelPicker options={statusOptions} value={value} onChange={onChange} emptyTitle={emptyTitle} />
}
