import { Icon } from "./Icon"
import { useSelector } from "react-redux"
export function UserMenu({ onLogout }) {
    const user = useSelector(storedState => storedState.userModule.user)
    return <div className="user-menu">

        <header className="menu-header">
            <Icon name="logo" section="mainHeader"></Icon>
            <div>
                {user.username}
            </div>
        </header>

        <section className="menu-content">

            <section >
                <h5>Account</h5>
                <ul>
                    <li>
                        <button onClick={onLogout}>
                            <Icon name="logout" section="userMenu"></Icon>
                            logout
                        </button>
                    </li>
                </ul>
            </section>

            <section >
                <h5>Explore</h5>
            </section>

        </section>

    </div>
}