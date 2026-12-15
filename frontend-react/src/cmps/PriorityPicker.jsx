import { priorityOptions } from '../services/board'
import { LabelPicker } from './LabelPicker'

export function PriorityPicker({ value, onChange }) {
    return <LabelPicker options={priorityOptions} value={value} onChange={onChange} />
}
