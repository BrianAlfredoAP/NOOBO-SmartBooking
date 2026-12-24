import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { prefersReducedMotion } from './motion-origin.js'

const CLOSE_DURATION_MS = 180
const MAX_STAGGER_INDEX = 6

export default function FilterDropdown({ label, options, value, onChange, disabled = false }) {
  const [phase, setPhase] = useState('closed')
  const rootRef = useRef(null)
  const isOpen = phase === 'open'
  const isMounted = phase !== 'closed'

  const closeMenu = useCallback(() => {
    setPhase((current) => (current === 'open' ? 'closing' : current))
  }, [])

  useEffect(() => {
    if (phase !== 'closing') return undefined
    const delay = prefersReducedMotion() ? 0 : CLOSE_DURATION_MS
    const timer = window.setTimeout(() => setPhase('closed'), delay)
    return () => window.clearTimeout(timer)
  }, [phase])

  useEffect(() => {
    if (!isOpen) return undefined
    const closeOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) closeMenu()
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') closeMenu()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isOpen, closeMenu])

  return (
    <div className="logistik-filter-dropdown" ref={rootRef}>
      <span className="logistik-filter-dropdown__label">{label}</span>
      <button
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`logistik-filter-dropdown__trigger${isOpen ? ' is-open' : ''}`}
        disabled={disabled}
        onClick={() => setPhase((current) => (current === 'open' ? 'closing' : 'open'))}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setPhase('open')
          }
        }}
        type="button"
      >
        <span>{value}</span>
        <ChevronDown aria-hidden="true" className={isOpen ? 'is-open' : ''} size={17} />
      </button>
      {isMounted && (
        <div
          aria-label={label}
          className="logistik-filter-dropdown__menu"
          data-state={phase}
          role="menu"
        >
          {options.map((option, index) => (
            <button
              aria-checked={value === option}
              className={`logistik-filter-dropdown__option${value === option ? ' is-selected' : ''}`}
              key={option}
              onClick={() => {
                onChange(option)
                closeMenu()
              }}
              role="menuitemradio"
              style={{ '--stagger-i': Math.min(index, MAX_STAGGER_INDEX) }}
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
