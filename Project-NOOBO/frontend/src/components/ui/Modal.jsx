import { memo, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import Button from './Button.jsx'
import { getLastTriggerPoint, prefersReducedMotion } from './motion-origin.js'

const EXIT_DURATION_MS = 200

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

const FrozenModalBody = memo(
  function FrozenModalBody({ titleId, title, onClose, children }) {
    return (
      <>
        <header className="ui-modal__header">
          <h2 id={titleId} className="ui-modal__title">{title}</h2>
          <Button
            aria-label="Tutup dialog"
            className="ui-modal__close"
            onClick={onClose}
            type="button"
            variant="tertiary"
          >
            <X size={18} aria-hidden="true" />
          </Button>
        </header>
        <div className="ui-modal__content">{children}</div>
      </>
    )
  },
  (_prev, next) => next.frozen,
)

function Modal({ open, onClose, title, children, className = '', origin = null }) {
  const titleId = useId()
  const modalRef = useRef(null)
  const [prevOpen, setPrevOpen] = useState(open)
  const [mounted, setMounted] = useState(open)
  const [phase, setPhase] = useState(open ? 'open' : 'closed')

  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setMounted(true)
      setPhase('open')
    } else if (mounted) {
      setPhase('closing')
    }
  }

  useEffect(() => {
    if (phase !== 'closing') return undefined
    const delay = prefersReducedMotion() ? 0 : EXIT_DURATION_MS
    const timer = window.setTimeout(() => {
      setMounted(false)
      setPhase('closed')
    }, delay)
    return () => window.clearTimeout(timer)
  }, [phase])

  useEffect(() => {
    if (!mounted) return undefined

    // Keep the page geometry stable while a fixed dialog is open.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && phase === 'open') onClose?.()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [mounted, phase, onClose])

  useLayoutEffect(() => {
    if (!mounted || phase !== 'open' || !modalRef.current) return
    const el = modalRef.current
    const point = origin || getLastTriggerPoint()
    if (!point) {
      el.style.setProperty('--modal-origin-x', '50%')
      el.style.setProperty('--modal-origin-y', '50%')
      el.style.setProperty('--modal-from-x', '0px')
      el.style.setProperty('--modal-from-y', '14px')
      return
    }

    const rect = el.getBoundingClientRect()
    const originX = clamp(point.x - rect.left, -48, rect.width + 48)
    const originY = clamp(point.y - rect.top, -48, rect.height + 48)
    const dx = point.x - (rect.left + rect.width / 2)
    const dy = point.y - (rect.top + rect.height / 2)
    const fromX = clamp(dx * 0.18, -28, 28)
    const fromY = clamp(dy * 0.18, -36, 36)

    el.style.setProperty('--modal-origin-x', `${originX.toFixed(1)}px`)
    el.style.setProperty('--modal-origin-y', `${originY.toFixed(1)}px`)
    el.style.setProperty('--modal-from-x', `${fromX.toFixed(1)}px`)
    el.style.setProperty('--modal-from-y', `${fromY.toFixed(1)}px`)
  }, [mounted, phase, origin])

  if (!mounted) return null

  const state = phase === 'closing' ? 'closing' : 'open'

  const handleBackdropClick = (event) => {
    if (phase === 'open' && event.target === event.currentTarget) onClose?.()
  }

  return (
    <div className="modal-backdrop" data-state={state} onMouseDown={handleBackdropClick}>
      <section
        aria-modal="true"
        aria-labelledby={titleId}
        className={`ui-modal ${className}`.trim()}
        data-state={state}
        ref={modalRef}
        role="dialog"
      >
        <FrozenModalBody
          frozen={phase === 'closing'}
          onClose={onClose}
          title={title}
          titleId={titleId}
        >
          {children}
        </FrozenModalBody>
      </section>
    </div>
  )
}

export default Modal
