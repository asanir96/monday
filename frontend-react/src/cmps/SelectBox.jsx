import { useState } from 'react'

import { Popover } from './Popover'

// monday's dropdown: a box with the chosen option (or a placeholder) and a chevron; the options open under it.
// onClear (optional) adds an X that empties it.
// <SelectBox value="asc" options={[{ value: 'asc', label: 'Ascending' }]} onChange={value => ...} />
export function SelectBox({ value, options, onChange, onClear, placeholder = '', className = '' }) {
    const [isOpen, setIsOpen] = useState(false)
    const selectedOption = options.find(option => option.value === value)

    function onSelect(optionValue) {
        setIsOpen(false)
        if (optionValue !== value) onChange(optionValue)
    }

    return (
        <Popover
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            className="select-box-options"
            trigger={
                <div className={`select-box ${className}${isOpen ? ' is-open' : ''}`}>
                    <button type="button" className="btn-select" onClick={() => setIsOpen(isOpen => !isOpen)}>
                        <span className={selectedOption ? 'selected-label' : 'placeholder'}>
                            {selectedOption ? selectedOption.label : placeholder}
                        </span>
                    </button>
                    {onClear && selectedOption && (
                        <button type="button" className="btn-clear" title="Clear" onClick={onClear}>✕</button>
                    )}
                    <span className="glyph glyph-angle-down" aria-hidden="true" />
                </div>
            }
        >
            <ul className="option-list" role="listbox">
                {options.map(option => (
                    <li key={option.value}>
                        <button
                            type="button"
                            role="option"
                            aria-selected={option.value === value}
                            className={`option${option.value === value ? ' selected' : ''}`}
                            onClick={() => onSelect(option.value)}
                        >
                            {option.label}
                        </button>
                    </li>
                ))}
            </ul>
        </Popover>
    )
}
