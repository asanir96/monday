import { Icon } from './Icon'

// An empty cell's hover hint: a "+" then the column type's icon
export function EmptyCellTrigger({ type, onStartEdit }) {
    return <div
        className="empty-cell-trigger"
        onClick={onStartEdit}>
        <Icon name="add" section="emptyCell" className="icon-add" />
        <Icon name={type} section="emptyCell" />
    </div>
}
