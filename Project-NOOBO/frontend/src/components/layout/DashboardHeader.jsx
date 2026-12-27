import { Bell } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import Brand from './Brand.jsx'

export default function DashboardHeader({ home, notificationCount }) {
  const { pathname, search } = useLocation()
  const inbox = home + '/notifikasi'
  const from = pathname.startsWith(inbox) ? home : pathname + search

  return (
    <header className="app-header dashboard-header logistik-header">
      <Brand to={home} />
      <div className="dashboard-header__actions">
        <Link aria-label={`Notifikasi, ${notificationCount} belum dibaca`} className="dashboard-notification" title="Notifikasi" state={{ from }} to={inbox}>
          <Bell size={20} aria-hidden="true" />
          {notificationCount > 0 && <span className="dashboard-notification__count">{notificationCount > 99 ? '99+' : notificationCount}</span>}
        </Link>
      </div>
    </header>
  )
}
