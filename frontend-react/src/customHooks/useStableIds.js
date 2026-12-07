import { useMemo } from 'react'

// The same array while the ids are the same: dnd-kit's SortableContext compares its items by reference,
// and a new array each render turns its cards' slide off
export function useStableIds(ids) {
    const idsKey = ids.join(',')
    return useMemo(() => ids, [idsKey]) // eslint-disable-line react-hooks/exhaustive-deps
}
