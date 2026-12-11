import { Icon } from './Icon'

// An empty cell's hover hint, like monday's: a small "+" and then the column's type icon.
// type is the emptyCell icon to show next to the "+": 'text', 'numbers', 'date' or 'file'
// <EmptyCellTrigger type="text" onStartEdit={onStartEdit} />
export function EmptyCellTrigger({ type, onStartEdit }) {
    return <div
        className="empty-cell-trigger"
        onClick={onStartEdit}>
        <Icon name="add" section="emptyCell" className="icon-add" />
        <Icon name={type} section="emptyCell" />
    </div>
}
