import { useState } from 'react'

import { updateBoardOptimistic } from '../store/actions/board.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { MemberAvatar } from './MemberAvatar'
import { Icon } from './Icon'
import { InlineEdit } from './InlineEdit'

// The board-info popup that opens from the board title (monday-design-values-3.json -> boardInfoPopup):
// editable name + favorite star, description, then the board's info rows.
// isRenaming: opens with the name being edited (the header menu's "Rename board"); onRenameEnd runs when that ends
export function BoardInfo({ board, isRenaming = false, onRenameEnd }) {
    const creator = board.createdBy
    // 'star' / 'unstar' while the star's click animation runs (BoardInfo.css), '' otherwise
    const [starAnimation, setStarAnimation] = useState('')

    async function onUpdateBoardField(field, value) {
        try {
            await updateBoardOptimistic({ ...board, [field]: value })
        } catch (err) {
            showErrorMsg('Cannot update board')
        }
    }

    function onToggleStar() {
        setStarAnimation(board.isStarred ? 'unstar' : 'star')
        onUpdateBoardField('isStarred', !board.isStarred)
    }

    return (
        <section className="board-info-dialog">
            <header className="info-header">
                <InlineEdit
                    className="info-title"
                    value={board.title}
                    placeholder="Board name"
                    onSave={title => onUpdateBoardField('title', title)}
                    isEditingOnMount={isRenaming}
                    onEditEnd={onRenameEnd}
                />

                <button
                    className={`btn-star${board.isStarred ? ' starred' : ''}${starAnimation ? ` animate-${starAnimation}` : ''}`}
                    onClick={onToggleStar}
                    onAnimationEnd={() => setStarAnimation('')}
                    aria-label={board.isStarred ? 'Remove from favorites' : 'Add to favorites'}
                    aria-pressed={!!board.isStarred}
                >
                    <Icon name={board.isStarred ? 'starFull' : 'starOutline'} section="boardInfo" />
                </button>
            </header>

            {board.description && <p className="info-description">{board.description}</p>}

            <hr className="info-divider" />

            <h4 className="info-heading">Board info</h4>

            {/* Not working yet - visual only for now */}
            <ul className="info-rows">
                <li className="info-item">
                    <span className="row-label">Board type</span>
                    <span className="row-value board-type">
                        <Icon name="boardTypeMain" section="boardInfo" className="row-icon" />
                        Main
                        <Icon name="chevronDown" section="boardInfo" className="row-icon row-chevron" />
                    </span>
                </li>

                {creator && (
                    <li className="info-item">
                        <span className="row-label">Owner</span>
                        <button className="row-value">
                            <CreatorAvatar member={creator} className="owner-avatar" />
                            {creator.fullname}
                        </button>
                    </li>
                )}

                {creator && (
                    <li className="info-item">
                        <span className="row-label">Created by</span>
                        <button className="row-value">
                            <CreatorAvatar member={creator} className="creator-avatar" />
                            {creator.fullname}
                        </button>
                    </li>
                )}

                <li className="info-item">
                    <span className="row-label">Notifications</span>
                    <button className="row-value">
                        <Icon name="notificationsBell" section="boardInfo" className="row-icon" />
                        Everything
                    </button>
                </li>
            </ul>
        </section>
    )
}

function CreatorAvatar({ member, className }) {
    return <MemberAvatar member={member} className={`info-avatar ${className}`} initialsClassName="" withTitle={false} />
}
