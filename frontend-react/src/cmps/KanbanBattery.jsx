import { useSelector } from 'react-redux'

import { getKanbanLists, getKanbanSettings, getLabelOptions } from '../services/board'
import { LabelSummary } from './LabelSummary'

// A Kanban view's battery in the toolbar (monday's place for it): the shown cards' labels.
// Hidden when the view turns it off or no card is shown
export function KanbanBattery({ board, view }) {
    const taskFilterBy = useSelector(storeState => storeState.boardModule.taskFilterBy)
    const settings = getKanbanSettings(view, board)
    if (!settings.columnId || !settings.isBatteryShown) return null

    const shownTasks = getKanbanLists(board, settings, taskFilterBy).flatMap(({ cards }) => cards.map(({ task }) => task))
    if (!shownTasks.length) return null

    const kanbanColumn = board.columns.find(column => column.id === settings.columnId)
    return (
        <div className="kanban-battery">
            <LabelSummary tasks={shownTasks} columnId={settings.columnId} options={getLabelOptions(kanbanColumn, board)} />
        </div>
    )
}
