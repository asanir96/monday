import { useSelector } from 'react-redux';
import { BoardListItem } from './BoardListItem';

import Skeleton from '@mui/material/Skeleton';

export function BoardList({ boards }) {
    const isAddingBoard = useSelector(storedState => storedState.boardModule.isAddingBoard)
    const isSidebarBoardsLoading = useSelector(storeState => storeState.boardModule.isSidebarBoardsLoading)

    console.log('isAddingBoard',isAddingBoard)

    return <ul className="board-list">
        {boards && boards.map(board => <BoardListItem key={board._id} board={board} />)}
        {(isAddingBoard || isSidebarBoardsLoading) &&
            <li className='add-board-loader'>
                <Skeleton variant="circular" width={14} height={14} />
                <Skeleton variant="text" width={145} sx={{ fontSize: '1rem' }} />
            </li>
        }

    </ul>
}