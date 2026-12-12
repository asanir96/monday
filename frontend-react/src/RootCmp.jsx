import React, { useEffect, useState } from 'react'
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router'

import { HomePage } from './pages/HomePage'
// import { AboutUs, AboutTeam, AboutVision } from './pages/AboutUs'
// import { CarIndex } from './pages/CarIndex.jsx'
// import { ReviewIndex } from './pages/ReviewIndex.jsx'
// import { ChatApp } from './pages/Chat.jsx'
// import { AdminIndex } from './pages/AdminIndex.jsx'
import { BoardIndex } from './pages/BoardIndex'
import { BoardDetails } from './pages/BoardDetails'
import { TaskDetails } from './cmps/TaskDetails'
import { TaskModal } from './cmps/TaskModal'
import { BoardSidebar } from './cmps/BoardSidebar'
// import { CarDetails } from './pages/CarDetails'
// import { UserDetails } from './pages/UserDetails'
import { MainSidebar } from './cmps/MainSidebar.jsx'
import { AppHeader } from './cmps/AppHeader'
// import { SideBar } from './cmps/SideBar'
// import { AppFooter } from './cmps/AppFooter'
import { UserMsg } from './cmps/UserMsg.jsx'
import { UploadingDialog } from './cmps/UploadingDialog.jsx'
import { LoginSignup, Login, Signup } from './pages/LoginSignup.jsx'
import { listenToBoardSocketEvents } from './store/actions/board.actions'


export function RootCmp() {
    return (
        <>
            <UserMsg />
            <UploadingDialog />

            <Routes>
                {/* The home page (landing page) - full screen, outside the app's header and sidebars */}
                <Route path="/" element={<HomePage />} />
                <Route path="auth/login" element={<LoginSignup />}/>
                <Route path="auth/signup" element={<LoginSignup />}/>
                    {/* <Route path="login" element={<Login />} />
                    <Route path="signup" element={<Signup />} /> */}
                {/* </Route> */}
                {/* The app pages: they share the header + sidebars (AppLayout), and render in its <Outlet />.
                    A layout route has no path of its own - it only wraps its children */}
                <Route element={<AppLayout />}>
                    <Route path="board" element={<BoardIndex />} />
                    {/* A task opens as a side panel over its board: TaskDetails renders in BoardDetails' <Outlet /> */}
                    <Route path="board/:boardId" element={<BoardDetails />}>
                        <Route path="task/:taskId" element={<TaskDetails />} />
                        {/* A view other than the first (BoardDetails reads :viewId with useMatch).
                            A Kanban card's task opens as a popup (TaskModal) */}
                        <Route path="views/:viewId">
                            <Route path="task/:taskId" element={<TaskModal />} />
                        </Route>
                    </Route>
                    {/* <Route path="about" element={<AboutUs />}>
                        <Route path="team" element={<AboutTeam />} />
                        <Route path="vision" element={<AboutVision />} />
                        </Route> */}
                    {/* <Route path="car/:carId" element={<CarDetails />} /> */}
                    {/* <Route path="user/:id" element={<UserDetails />} /> */}
                    {/* <Route path="review" element={<ReviewIndex />} /> */}
                    {/* <Route path="chat" element={<ChatApp />} /> */}
                    {/* <Route path="admin" element={<AdminIndex />} /> */}
                    {/* <Route path="auth" element={<LoginSignup />}>
                        <Route path="login" element={<Login />} />
                        <Route path="signup" element={<Signup />} />
                    </Route> */}
                </Route>

                {/* Any other url -> the home page ("/") */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </>
    )
}

const SMALL_SCREEN = window.matchMedia('(max-width: 1023px)')

// The app's shell: header, sidebars and the main panel. The matched page renders in <Outlet />
function AppLayout() {
    // Small screens only: the left pane is a drawer (on desktop it's always shown and this is ignored)
    // Open on a wide screen, closed (a drawer) on a small one
    const [isSidebarOpen, setIsSidebarOpen] = useState(() => !SMALL_SCREEN.matches)
    const location = useLocation()

    // Other users' changes to our boards come in while the app is open (socket events -> the store)
    useEffect(() => listenToBoardSocketEvents(), [])

    // Shrinking to a small screen closes it
    useEffect(() => {
        function onScreenChange(ev) {
            if (ev.matches) setIsSidebarOpen(false)
        }
        SMALL_SCREEN.addEventListener('change', onScreenChange)
        return () => SMALL_SCREEN.removeEventListener('change', onScreenChange)
    }, [])

    // On a small screen, picking a board (or any navigation) closes the drawer.
    // On a wide screen navigation leaves it as the user set it - opening a task doesn't reopen a collapsed sidebar
    useEffect(() => {
        if (SMALL_SCREEN.matches) setIsSidebarOpen(false)
    }, [location.pathname])

    return (
        <div className={`app-layout ${isSidebarOpen ? 'sidebar-open' : ''}`}>
            <AppHeader onToggleSidebar={() => setIsSidebarOpen(isOpen => !isOpen)} />
            <aside className='left-pane left-pane-layout'>
                <MainSidebar isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
                <BoardSidebar isOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
            </aside>
            {/* <SideBar /> */}

            <main className="app-main">
                <Outlet />
            </main>
            {/* <AppFooter /> */}
        </div>
    )
}
