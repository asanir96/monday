import { Icon } from './Icon'

// The board's "…" menu, in the sidebar and the board header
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
