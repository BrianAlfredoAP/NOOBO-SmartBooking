const TRIGGER_SELECTOR = 'button, a, [role="button"], [role="menuitem"], [role="menuitemradio"], [role="tab"], label, input'
const TRIGGER_TTL_MS = 700

let lastTriggerPoint = null
let initialized = false

function rectCenter(element) {
  if (!(element instanceof Element)) return null
  const rect = element.getBoundingClientRect()
  if (rect.width === 0 && rect.height === 0) return null
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    timestamp: performance.now(),
  }
}

export function initMotionOriginTracker() {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  const recordFromTarget = (target) => {
    if (!(target instanceof Element)) return
    const trigger = target.closest(TRIGGER_SELECTOR)
    const point = rectCenter(trigger || target)
    if (point) lastTriggerPoint = point
  }

  window.addEventListener('pointerdown', (event) => {
    recordFromTarget(event.target)
  }, { capture: true, passive: true })

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      recordFromTarget(event.target)
    }
  }, { capture: true, passive: true })
}

export function getLastTriggerPoint() {
  if (typeof window === 'undefined') return null
  if (lastTriggerPoint && performance.now() - lastTriggerPoint.timestamp <= TRIGGER_TTL_MS) {
    return lastTriggerPoint
  }
  const active = document.activeElement
  if (active && active !== document.body && active !== document.documentElement) {
    return rectCenter(active)
  }
  return null
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

initMotionOriginTracker()
