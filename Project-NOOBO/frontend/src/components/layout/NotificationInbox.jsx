import { useState } from 'react'
import { Bell, Inbox } from 'lucide-react'
import { Link } from 'react-router'
import LineChevron from '../ui/LineChevron.jsx'
import { setMutationLoading } from '../ui/mutation-loading.js'

export default function NotificationInbox({
  notifications, notificationError, notificationLoading, markNotificationRead,
  backTo, onOpen, children, showHeading = true,
}) {
  const [actionError, setActionError] = useState('')
  const [loadingNotificationId, setLoadingNotificationId] = useState(null)
  const isLogisticsInbox = !showHeading

  const readNotification = async (item) => {
    setActionError('')
    if (isLogisticsInbox) {
      setLoadingNotificationId(item.id)
      setMutationLoading(`notification-read-${item.id}`, true)
    }
    try {
      await markNotificationRead(item)
      onOpen?.(item)
    } catch (error) {
      setActionError(error.message || 'Status notifikasi gagal diperbarui.')
    } finally {
      if (isLogisticsInbox) {
        setMutationLoading(`notification-read-${item.id}`, false)
        setLoadingNotificationId(null)
      }
    }
  }

  return (
    <div className="logistik-page logistics-notifications">
      {showHeading && (
        <header className="workflow-heading">
          <Link aria-label="Kembali" className="notification-back" title="Kembali" to={backTo}><LineChevron direction="left" size={19} /></Link>
          <h1>Notifikasi</h1>
        </header>
      )}

      {children}
      {(notificationError || actionError) && <p className="notification-error" role="alert">{actionError || notificationError}</p>}

      {notificationLoading && notifications.length === 0 ? (
        <div className="notification-empty"><strong>Memuat notifikasi...</strong></div>
      ) : notifications.length === 0 ? (
        <div className="notification-empty"><Inbox size={21} /><strong>Belum ada notifikasi</strong></div>
      ) : (
        <section aria-label="Daftar notifikasi" className="notification-list">
          {notifications.map((item) => <button aria-busy={isLogisticsInbox && loadingNotificationId === item.id || undefined} className={`notification-card${item.read ? ' is-read' : ' is-unread'}`} disabled={isLogisticsInbox && loadingNotificationId !== null} key={item.id} onClick={() => readNotification(item)} type="button">
            <Bell size={17} aria-hidden="true" />
            <span className="notification-card__content"><strong>{item.title || 'Informasi'}</strong><span>{item.body}</span><time>{item.date}</time></span>
            {isLogisticsInbox && loadingNotificationId === item.id && <span aria-hidden="true" className="notification-action-dots"><i /><i /><i /></span>}
            <span
              aria-hidden={item.read || undefined}
              aria-label={item.read ? undefined : 'Belum dibaca'}
              className={`notification-unread-dot${item.read ? ' is-read' : ''}`}
            />
          </button>)}
        </section>
      )}
    </div>
  )
}
