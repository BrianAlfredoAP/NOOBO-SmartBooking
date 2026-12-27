import { Bell } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import Brand from './Brand.jsx'
import LineChevron from '../ui/LineChevron.jsx'

export default function DashboardHeader({ home, notificationCount, className = '', hidden = false, loading = false, profile = null, notificationPage = false, sectionPage = null }) {
  const { pathname, search, state } = useLocation()
  const inbox = home + '/notifikasi'
  const from = pathname.startsWith(inbox) ? (state?.from || home) : pathname + search

  return (
    <header aria-busy={loading || undefined} aria-hidden={hidden || undefined} className={`app-header dashboard-header logistik-header${loading ? ' is-loading' : ''}${notificationPage ? ' logistik-notification-header' : sectionPage && !sectionPage.showBrand ? ` logistik-section-header${sectionPage.consistentHeader ? ' logistik-section-header--large' : ''}` : ` ${className}`}`.trim()} inert={hidden || undefined}>
      {loading && (
        <span aria-hidden="true" className={`logistik-header-skeleton${notificationPage ? ' is-notification' : sectionPage && !sectionPage.showBrand ? ' is-section' : ' is-branded'}`}>
          {notificationPage ? (
            <><i className="logistik-header-skeleton__circle" /><i className="logistik-header-skeleton__title" /></>
          ) : sectionPage && !sectionPage.showBrand ? (
            <><i className="logistik-header-skeleton__circle" /><i className="logistik-header-skeleton__title" /></>
          ) : sectionPage?.showBrand ? (
            <i className="logistik-header-skeleton__logo" />
          ) : (
            <><i className="logistik-header-skeleton__logo" /><span><i className="logistik-header-skeleton__circle" /></span></>
          )}
        </span>
      )}
      {notificationPage ? (
        <>
          <Link aria-label="Keluar dari notifikasi" className="logistik-notification-back" to={from}><LineChevron direction="left" size={21} /></Link>
          <h1>Notification</h1>
        </>
      ) : sectionPage ? (
        <>
          {sectionPage.showBrand
            ? <><Brand to={home} />{sectionPage.title && <h1>{sectionPage.title}</h1>}</>
            : <><Link aria-label="Kembali" className="logistik-section-header-back" to={sectionPage.backTo}><LineChevron direction="left" size={21} /></Link><h1>{sectionPage.title}</h1></>}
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
              <Link aria-label={`Notifikasi, ${notificationCount} belum dibaca`} className="dashboard-notification" title="Notifikasi" state={{ from }} to={inbox}>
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
