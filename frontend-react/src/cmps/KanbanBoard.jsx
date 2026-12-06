import { useSelector } from 'react-redux'

import { getKanbanLists, getKanbanSettings } from '../services/board'
import { KanbanColumn } from './KanbanColumn'

// A Kanban view: one column per label of the view's status column (monday's "Kanban Column").
// It shares the table's search (taskFilterBy)
export function KanbanBoard({ board, view }) {
    const taskFilterBy = useSelector(storeState => storeState.boardModule.taskFilterBy)
    const settings = getKanbanSettings(view, board)

    if (!settings.columnId) {
        return (
            <section className="kanban-board">
                <p className="no-kanban-msg">Add a Status column to see this board as a Kanban</p>
            </section>
        )
    }

    const lists = getKanbanLists(board, settings, taskFilterBy)

    return (
        <section className="kanban-board">
            <div className="kanban-lists">
                {lists.map(({ label, cards }) => (
                    <KanbanColumn key={label.id} label={label} cards={cards} board={board} settings={settings} />
                ))}
            </div>
        </section>
    )
}
