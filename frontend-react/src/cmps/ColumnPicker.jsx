import { Icon } from "./Icon"
import { MondayImg } from "./MondayImg"
import { Tooltip } from "@mui/material"
export function ColumnPicker({ columnTypeOptions, onAddColumn, onShowComingSoon }) {

    return <section className="column-picker">
        <fieldset className="column-search">
            <Icon name="search" className="search-icon" />
            <input type="search"
                placeholder="Search or describe your column" />
        </fieldset>
        <section className="col-type-group">
            <div className="menu-section-title">Essentials</div>
            <ul className="column-list">

                <li className="menu-item">
                    <button key={'status'} onClick={() => onAddColumn('status')}>
                        <Icon name="status" section="columnPicker" />
                        {`Status`}
                    </button>
                </li>

                <li className="menu-item">
                    <button key={'text'} onClick={() => onAddColumn('text')}>
                        <Icon name="text" section="columnPicker" />
                        {`Text`}
                    </button>
                </li>

                <Tooltip title="Coming soon!">
                    <li className="menu-item coming-soon">
                        <button key={'people'}>
                            <Icon name="people" section="columnPicker" onClick={onShowComingSoon} />
                            {`People`}
                        </button>
                    </li>
                </Tooltip>
                
                <Tooltip title="Coming soon!">
                    <li className="menu-item coming-soon">
                        <button key={'dropdown'}  >
                            <Icon name="dropdown" section="columnPicker" onClick={onShowComingSoon} />
                            {`Dropdown`}
                        </button>
                    </li>
                </Tooltip>


                <li className="menu-item">
                    <button key={'date'} onClick={() => onAddColumn('date')}>
                        <Icon name="date" section="columnPicker" />
                        {`Date`}
                    </button>
                </li>

                <li className="menu-item">
                    <button key={'numbers'} onClick={() => onAddColumn('numbers')}>
                        <Icon name="numbers" section="columnPicker" />
                        {`Numbers`}
                    </button>
                </li>
            </ul>
            {/* {columnTypeOptions.map(option => (
                <button key={option} className="menu-item" onClick={() => onAddColumn(option)}>{`Add ${option} column`}</button>
            ))} */}
        </section>
        <section className="col-type-group">
            <div className="menu-section-title">Super useful</div>
            <ul className="column-list">

                <li className="menu-item">
                    <button key={'files'} onClick={() => onAddColumn('files')}>
                        <Icon name="files" section="columnPicker" />
                        {`Files`}
                    </button>
                </li>
                <Tooltip title="Coming soon!">

                    <li className="menu-item coming-soon">
                        <button key={'monday-doc'} onClick={onShowComingSoon}>
                            <Icon name="files" section="columnPicker" />
                            {`monday Dox`}
                        </button>
                    </li>
                </Tooltip>

                <Tooltip title="Coming soon!">

                    <li className="menu-item coming-soon">
                        <button key={'connect-boards'} onClick={onShowComingSoon}>
                            <Icon name="connectBoards" section="columnPicker" />
                            {`Connect Boards`}
                        </button>
                    </li>
                </Tooltip>

                <Tooltip title="Coming soon!">

                    <li className="menu-item coming-soon">
                        <button key={'timeline'} onClick={onShowComingSoon}>
                            <Icon name="timeline" section="columnPicker" />
                            {`Timeline`}
                        </button>
                    </li>
                </Tooltip>

                <Tooltip title="Coming soon!">

                    <li className="menu-item coming-soon">
                        <button key={'checkbox'} onClick={onShowComingSoon}>
                            <Icon name="checkbox" section="columnPicker" />
                            {`Checkbox`}
                        </button>
                    </li>
                </Tooltip>

                <Tooltip title="Coming soon!">

                    <li className="menu-item coming-soon">
                        <button key={'formula'} onClick={onShowComingSoon}>
                            <Icon name="formula" section="columnPicker" />
                            {`Formula`}
                        </button>
                    </li>
                </Tooltip>

                <Tooltip title="Coming soon!">

                    <li className="menu-item coming-soon">
                        <button key={'extract-info'} onClick={onShowComingSoon}>
                            <MondayImg name="extractInfo" section="columnPicker" />
                            {`Extract info`}
                        </button>
                    </li>
                </Tooltip>

                <li className="menu-item">
                    <button key={'priority'} onClick={() => onAddColumn('priority')}>
                        <MondayImg name="priority" section="columnPicker" />
                        {`Priority`}
                    </button>
                </li>
            </ul>
        </section>
        <button key={'more-columns'} className="more-columns-btn">
            More columns
        </button>

    </section>


}