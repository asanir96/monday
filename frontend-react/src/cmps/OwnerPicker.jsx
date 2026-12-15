import { PeoplePicker } from './PeoplePicker'

// The Owner column's picker. The column saves member ids (the Kanban, search, sort and activity log read them),
// and PeoplePicker works with whole members - so this only converts between the two
export function OwnerPicker({ value, members, onChange }) {
    const ownerIds = value || []
    // Someone who has left the board is skipped
    const owners = ownerIds.map(id => members?.find(member => member._id === id)).filter(Boolean)

    return <PeoplePicker value={owners} onChange={newOwners => onChange(newOwners.map(owner => owner._id))} />
}
