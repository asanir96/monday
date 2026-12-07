import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'

import { TaskUpdates } from './TaskUpdates'
import { TaskActivityLog } from './TaskActivityLog'
import { TaskFiles } from './TaskFiles'

const TABS = [
    { id: 'updates', title: 'Updates' },
    { id: 'files', title: 'Files' },
    { id: 'activity', title: 'Activity Log' },
]

// A task's tabs - in the table's side panel (TaskDetails) and the Kanban's popup (TaskModal).
// Updates: the task's comments. Files: the files in its files columns. Activity Log: what was done to it (written by the server)
export function TaskTabs({ task }) {
    const location = useLocation()
    // A link can ask for a tab: navigate(url, { state: { tab: 'files' } }) - the files cell does
    const [activeTab, setActiveTab] = useState(location.state?.tab || 'updates')

    // Asked again while the panel is already open (another task's files cell) - switch to that tab
    useEffect(() => {
        if (location.state?.tab) setActiveTab(location.state.tab)
    }, [location.key])

    return (
        <div className="task-tabs">
            <nav className="task-details-tabs">
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        className={`task-details-tab${activeTab === tab.id ? ' active' : ''}`}
                        onClick={() => setActiveTab(tab.id)}
                    >
                        {tab.title}
                    </button>
                ))}
            </nav>

            <section className={`task-details-content ${activeTab}`}>
                {activeTab === 'updates' && <TaskUpdates task={task} />}
                {activeTab === 'activity' && <TaskActivityLog task={task} />}
                {activeTab === 'files' && <TaskFiles task={task} />}
            </section>
        </div>
    )
}
