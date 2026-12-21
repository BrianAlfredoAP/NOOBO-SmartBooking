import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export default function FilterDropdown({ label, options, value, onChange, disabled = false }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const closeOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <div className="logistik-filter-dropdown" ref={rootRef}>
      <span className="logistik-filter-dropdown__label">{label}</span>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        className={`logistik-filter-dropdown__trigger${open ? ' is-open' : ''}`}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setOpen(true)
          }
        }}
        type="button"
      >
        <span>{value}</span>
        <ChevronDown aria-hidden="true" className={open ? 'is-open' : ''} size={17} />
      </button>
      {open && (
        <div aria-label={label} className="logistik-filter-dropdown__menu" role="menu">
          {options.map((option) => (
            <button
              aria-checked={value === option}
              className={`logistik-filter-dropdown__option${value === option ? ' is-selected' : ''}`}
              key={option}
              onClick={() => {
                onChange(option)
                setOpen(false)
              }}
              role="menuitemradio"
              type="button"
            >
              <span>{option}</span>
              {value === option && <Check aria-hidden="true" size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
