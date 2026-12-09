export const COLUMN_TYPES = [
    {
        type: 'status',
        title: 'Status',
        icon: { name: 'status', section: 'columnPicker', isMondayImg: false },
        section: 'essentials',
        isAvailable: true,
        isKanban: true
    },
    {
        type: 'number',
        title: 'Numbers',
        icon: { name: 'numbers', section: 'columnPicker', isMondayImg: false },
        section: 'essentials',
        isAvailable: true,
        summary: 'sum'
    },
    {
        type: 'people',
        title: 'People',
        icon: { name: 'people', section: 'columnPicker', isMondayImg: false },
        section: 'essentials',
        isAvailable: false
    },
    {
        type: 'timeline',
        title: 'Timeline',
        icon: { name: 'timeline', section: 'columnPicker', isMondayImg: false },
        section: 'useful',
        isAvailable: false
    },
    {
        type: 'text',
        title: 'Text',
        icon: { name: 'text', section: 'columnPicker', isMondayImg: false },
        section: 'essentials',
        isAvailable: true
    },
    {
        type: 'dropdown',
        title: 'Dropdown',
        icon: { name: 'dropdown', section: 'columnPicker', isMondayImg: false },
        section: 'essentials',
        isAvailable: false
    },
    {
        type: 'date',
        title: 'Date',
        icon: { name: 'date', section: 'columnPicker', isMondayImg: false },
        section: 'essentials',
        isAvailable: true
    },
    {
        type: 'mondayDoc',
        title: 'Monday docs',
        icon: { name: 'files', section: 'columnPicker', isMondayImg: false },
        section: 'useful', isAvailable: false
    },
    {
        type: 'connectBoards',
        title: 'Connect boards',
        icon: { name: 'connectBoards', section: 'columnPicker', isMondayImg: false },
        section: 'useful',
        isAvailable: false
    },
    {
        type: 'checkbox',
        title: 'Checkbox',
        icon: { name: 'checkbox', section: 'columnPicker', isMondayImg: false },
        section: 'useful',
        isAvailable: false
    },
    {
        type: 'formula',
        title: 'Formula',
        icon: { name: 'formula', section: 'columnPicker', isMondayImg: false },
        section: 'useful',
        isAvailable: false
    },
    {
        type: 'extractInfo',
        title: 'Extract info',
        icon: { name: 'extractInfo', section: 'columnPicker', isMondayImg: true },
        section: 'useful',
        isAvailable: false
    },
    {
        type: 'priority',
        title: 'Priority',
        icon: { name: 'priority', section: 'columnPicker', isMondayImg: true },
        section: 'useful',
        isAvailable: true
    },
    {
        type: 'files',
        title: 'Files',
        icon: { name: 'files', section: 'columnPicker', isMondayImg: false },
        section: 'useful',
        isAvailable: true
    },
]