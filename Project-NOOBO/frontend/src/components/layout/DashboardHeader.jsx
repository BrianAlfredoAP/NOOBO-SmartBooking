import { Bell } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import Brand from './Brand.jsx'
import LineChevron from '../ui/LineChevron.jsx'

export default function DashboardHeader({ home, notificationCount, className = '', hidden = false, profile = null, notificationPage = false, sectionPage = null }) {
  const { pathname, search, state } = useLocation()
  const inbox = home + '/notifikasi'
  const from = pathname.startsWith(inbox) ? (state?.from || home) : pathname + search

  return (
    <header aria-hidden={hidden || undefined} className={`app-header dashboard-header logistik-header${notificationPage ? ' logistik-notification-header' : sectionPage ? ' logistik-section-header' : ` ${className}`}`.trim()} inert={hidden || undefined}>
      {notificationPage ? (
        <>
          <Link aria-label="Keluar dari notifikasi" className="logistik-notification-back" to={from}><LineChevron direction="left" size={21} /></Link>
          <h1>Notification</h1>
        </>
      ) : sectionPage ? (
        <>
          <Link aria-label="Kembali" className="logistik-section-header-back" to={sectionPage.backTo}><LineChevron direction="left" size={21} /></Link>
          <h1>{sectionPage.title}</h1>
        </>
      ) : (
        <>
          <Brand to={home} />
          <div className="dashboard-header__actions">
            {profile && (
              <div className="dashboard-header__profile">
                <strong>{profile.label || profile.name}</strong>
                {profile.photo ? <img alt="" src={profile.photo} /> : <span aria-hidden="true">{profile.initials}</span>}
              </div>
            )}
            {notificationCount !== null && notificationCount !== undefined && (
              <Link aria-label={`Notifikasi, ${notificationCount} belum dibaca`} className="dashboard-notification" title="Notifikasi" state={{ from }} to={inbox} viewTransition>
                <Bell size={20} aria-hidden="true" />
                {notificationCount > 0 && <span className="dashboard-notification__count">{notificationCount > 99 ? '99+' : notificationCount}</span>}
              </Link>
            )}
          </div>
        </>
      )}
    </header>
  )
}
