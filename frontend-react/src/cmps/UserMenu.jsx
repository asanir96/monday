import { Icon } from "./Icon"
import { useSelector } from "react-redux"
import { NavLink } from "react-router-dom"
import LoginIcon from '@mui/icons-material/Login';
export function UserMenu({ onLogout }) {
    const user = useSelector(storedState => storedState.userModule.user)

    return <div className="user-menu">
        <header className="menu-header">
            <Icon name="logo_multicolor" section="mainHeader"></Icon>
            <div>
                {user ? user.username : 'Guest'}
            </div>

        </header>

        <section className="menu-content">

            <section >
                <h5>Account</h5>
                <ul>
                    <li>
                        {user ?
                            <button className="menu-action" onClick={onLogout}>
                                <Icon name="logout" section="userMenu"></Icon>
                                Logout
                            </button> :
                            <NavLink className="menu-action" to={`/auth/login`}>
                                <LoginIcon className="icon"/>
                                Login
                            </NavLink>
                        }

                    </li>
                </ul>
            </section>
        </section>

    </div>
}