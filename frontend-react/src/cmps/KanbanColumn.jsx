import { KanbanCard } from './KanbanCard'

// One Kanban column: a label and its cards. The header takes the label's color
// (the default label - Not started / empty - keeps its dark grey, like monday)
export function KanbanColumn({ label, cards, board, settings }) {
    const isDefaultLabel = label.id === 'notStarted' || label.id === ''

    return (
        <section
            className={`kanban-column${isDefaultLabel ? ' is-default' : ''}`}
            style={{ '--label-color': label.color }}
        >
            <header className="column-header">
                <span className="column-title">{label.title}</span>
                <span className="column-count">{cards.length}</span>
            </header>

            <ul className="column-cards">
                {cards.map(({ task }) => (
                    <li key={task.id}>
                        <KanbanCard task={task} board={board} settings={settings} />
                    </li>
                ))}
            </ul>
        </section>
    )
}
