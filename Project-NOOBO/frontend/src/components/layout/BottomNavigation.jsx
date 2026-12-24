import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { Link, NavLink, useLocation } from 'react-router'

function BottomNavigation({ label, items, className = '' }) {
  const { pathname } = useLocation()
  const navRef = useRef(null)
  const indicatorRef = useRef(null)
  const initializedRef = useRef(false)

  const syncIndicator = useCallback((instant = false) => {
    const navEl = navRef.current
    const indicatorEl = indicatorRef.current
    if (!navEl || !indicatorEl) return

    const activeEl = navEl.querySelector('.peminjam-bottom-nav__link.is-active')
    if (!activeEl) {
      indicatorEl.dataset.visible = 'false'
      return
    }

    if (instant || !initializedRef.current) {
      indicatorEl.dataset.ready = 'false'
    }

    indicatorEl.style.setProperty('--nav-pill-x', `${activeEl.offsetLeft}px`)
    indicatorEl.style.setProperty('--nav-pill-y', `${activeEl.offsetTop}px`)
    indicatorEl.style.setProperty('--nav-pill-w', `${activeEl.offsetWidth}px`)
    indicatorEl.style.setProperty('--nav-pill-h', `${activeEl.offsetHeight}px`)
    indicatorEl.dataset.visible = 'true'

    if (!initializedRef.current || instant) {
      initializedRef.current = true
      window.requestAnimationFrame(() => {
        if (indicatorRef.current) indicatorRef.current.dataset.ready = 'true'
      })
    }
  }, [])

  useLayoutEffect(() => {
    syncIndicator(false)
  }, [pathname, items, syncIndicator])

  useEffect(() => {
    const navEl = navRef.current
    if (!navEl || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(() => syncIndicator(true))
    observer.observe(navEl)
    return () => observer.disconnect()
  }, [syncIndicator])

  return (
    <nav aria-label={label} className={`peminjam-bottom-nav ${className}`.trim()} ref={navRef}>
      <span aria-hidden="true" className="bottom-nav__indicator" data-ready="false" data-visible="false" ref={indicatorRef} />
      {items.map(({ to, label: itemLabel, icon: Icon, end = false, active, ariaLabel, badge }) => {
        const content = (
          <>
            <span className="bottom-nav__icon">
              <Icon size={19} aria-hidden="true" />
              {badge > 0 && (
                <span aria-hidden="true" className="logistik-nav-badge">{badge > 99 ? '99+' : badge}</span>
              )}
            </span>
            <span>{itemLabel}</span>
          </>
        )

        if (typeof active === 'boolean') {
          return (
            <Link
              aria-current={active ? 'page' : undefined}
              aria-label={ariaLabel || itemLabel}
              className={`peminjam-bottom-nav__link${active ? ' is-active' : ''}`}
              key={to}
              to={to}
            >
              {content}
            </Link>
          )
        }

        return (
          <NavLink
            aria-label={ariaLabel}
            className={({ isActive }) => `peminjam-bottom-nav__link${isActive ? ' is-active' : ''}`}
            end={end}
            key={to}
            to={to}
          >
            {content}
          </NavLink>
        )
      })}
    </nav>
  )
}

export default BottomNavigation
