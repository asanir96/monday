import { Icon } from "./Icon"
import { MondayImg } from "./MondayImg"
import { Tooltip } from "@mui/material"
import { boardService } from "../services/board"
import { useState, useEffect } from "react"
export function ColumnPicker({ columnTypeOptions, onAddColumn, onShowComingSoon }) {
    const [types, setTypes] = useState([])

    useEffect(() => {
        const COLUMN_TYPES = boardService.getColumnTypes()
        setTypes(COLUMN_TYPES)
    }, [])

    const essentials = types.filter(type => type.section === 'essentials')
    const useful = types.filter(type => type.section === 'useful')
    
    return <section className="column-picker">
        <fieldset className="column-search">
            <Icon name="search" className="search-icon" />
            <input type="search"
                placeholder="Search or describe your column" />
        </fieldset>
        <section className="col-type-group">
            <div className="menu-section-title">Essentials</div>
            <ul className="column-list">

                {essentials.map((col, idx) => {
                    const icon = col.icon

                    return <Tooltip title={col.isAvailable ? '' : `Coming soon!`}>
                        <li className={`menu-item${col.isAvailable ? '' : ` coming-soon`}`}>
                            <button key={essentials[idx]} onClick={col.isAvailable && (() => onAddColumn(col.type))}>
                                {col.icon.isMondayImg ?
                                    <MondayImg name={icon.name} section={icon.section} /> :
                                    <Icon name={icon.name} section={icon.section} />
                                }
                                {col.title}
                            </button>
                        </li>
                    </Tooltip>
                })}

            </ul>

        </section>
        <section className="col-type-group">
            <div className="menu-section-title">Super useful</div>
            <ul className="column-list">

                {useful.map((col, idx) => {
                    const icon = col.icon

                    return <Tooltip title={col.isAvailable ? '' : `Coming soon!`}>
                        <li className={`menu-item${col.isAvailable ? '' : ` coming-soon`}`}>
                            <button key={essentials[idx]} onClick={col.isAvailable && (() => onAddColumn(col.type))}>
                                {col.icon.isMondayImg ?
                                    <MondayImg name={icon.name} section={icon.section} /> :
                                    <Icon name={icon.name} section={icon.section} />
                                }
                                {col.title}
                            </button>
                        </li>
                    </Tooltip>
                })}
            </ul>
        </section>
        <button key={'more-columns'} className="more-columns-btn">
            More columns
        </button>

    </section>


}