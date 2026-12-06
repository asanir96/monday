import { useState } from 'react'

const TABS = [
    { id: 'updates', title: 'Updates' },
    { id: 'files', title: 'Files' },
    { id: 'activity', title: 'Activity Log' },
]

// A task's Updates / Files / Activity Log tabs - in the table's side panel (TaskDetails) and the Kanban's popup (TaskModal).
// For now the tabs are empty containers - their content (updates etc.) comes later, with sockets
export function TaskTabs() {
    const [activeTab, setActiveTab] = useState('updates')

    return (
        <div className="task-tabs">
            <nav className="tabs-nav">
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        className={`tab${activeTab === tab.id ? ' active' : ''}`}
                        onClick={() => setActiveTab(tab.id)}
                    >
                        {tab.title}
                    </button>
                ))}
            </nav>

            <section className={`tab-content ${activeTab}`}>
                <p className="tab-empty">
                    No {TABS.find(tab => tab.id === activeTab).title.toLowerCase()} yet for this item
                </p>
            </section>
        </div>
    )
}
