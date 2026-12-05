import { useSelector } from 'react-redux'

import { isTaskShown } from '../services/board'
import { showUserMsg } from '../services/event-bus.service'
import { bringBackTask } from '../store/actions/board.actions'

// Like monday: a task added while searching that the search hides gets a "Bring it back" message.
// const { showNewTaskMsg } = useNewTaskMsg()  ->  after the task is added: showNewTaskMsg(task)
export function useNewTaskMsg() {
    const board = useSelector(storeState => storeState.boardModule.board)
    const taskFilterBy = useSelector(storeState => storeState.boardModule.taskFilterBy)

    function showNewTaskMsg(task) {
        if (isTaskShown(task, taskFilterBy, board)) return
        showUserMsg({
            txt: 'New item was filtered out',
            type: 'success',
            btn: { txt: 'Bring it back', onClick: () => bringBackTask(task.id) },
        })
    }

    return { showNewTaskMsg }
}
