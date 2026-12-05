import { Icon } from "./Icon"
import { useSelector } from "react-redux"
import { NavLink } from "react-router-dom"

export function UserMenu({ onLogout }) {
    const user = useSelector(storedState => storedState.userModule.user)

    return <div className="user-menu">
        <header className="menu-header">
            <Icon name="logo_multicolor" section="mainHeader"></Icon>
            <div>
                {user ? user.username : 'Guest'}
            </div>

            {!user && <NavLink to={`/auth/login`}>
                <Icon name="logout" section="userMenu"></Icon>
                Login
            </NavLink>}
        </header>

        {user && <section className="menu-content">

            <section >
                <h5>Account</h5>
                <ul>
                    <li>
                        <button onClick={onLogout}>
                            <Icon name="logout" section="userMenu"></Icon>
                            Logout
                        </button>
                    </li>
                </ul>
            </section>

            <section >
                <h5>Explore</h5>
            </section>

        </section>}

    </div>
}