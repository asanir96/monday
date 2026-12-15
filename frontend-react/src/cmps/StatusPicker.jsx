import { statusOptions } from '../services/board'
import { LabelPicker } from './LabelPicker'

// emptyTitle: what a task with no status shows
export function StatusPicker({ value, onChange, emptyTitle }) {
    return <LabelPicker options={statusOptions} value={value} onChange={onChange} emptyTitle={emptyTitle} />
}
