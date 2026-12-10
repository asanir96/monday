import { Icon } from './Icon'

// The board's "…" menu, in the sidebar and in the board header, built like monday's board options menu
// (monday-board-header-options-menu-open.json): sections split by a line, 16px grey icons, an optional title.
export function BoardActions({ board, title, onRemoveBoard, onStartEdit, onStarToggle }) {
    return (
        <div className="board-actions-menu">
            <div className="menu-section">
                {title && <h4 className="menu-title">{title}</h4>}
                <button className="menu-item" onClick={onStartEdit}>
                    <Icon name="edit" section="menu" />
                    Rename board
                </button>
                <button className="menu-item" onClick={onStarToggle}>
                    <Icon name="favorite" section="menu" />
                    {board.isStarred ? 'Remove from favorites' : 'Add to favorites'}
                </button>
            </div>

            <div className="menu-section">
                <button className="menu-item" onClick={() => onRemoveBoard(board._id)}>
                    <Icon name="delete" section="menu" />
                    Delete board
                </button>
            </div>
        </div>
    )
}
