import { useState } from 'react'
import { ArrowLeft, Bell, Inbox } from 'lucide-react'
import { Link, useOutletContext } from 'react-router'

export default function LogisticsNotificationPage() {
  const { notifications = [], notificationError, notificationLoading, markNotificationRead } = useOutletContext()
  const [actionError, setActionError] = useState('')

  const readNotification = async (item) => {
    setActionError('')
    try {
      await markNotificationRead(item)
    } catch (error) {
      setActionError(error.message || 'Status notifikasi gagal diperbarui.')
    }
  }

  return (
    <main className="logistik-page logistics-notifications">
      <header className="workflow-heading">
        <Link aria-label="Kembali ke beranda Logistik" className="notification-back" title="Kembali" to="/logistik"><ArrowLeft aria-hidden="true" size={18} /></Link>
        <h1>Notifikasi</h1>
      </header>

      {(notificationError || actionError) && <p className="notification-error" role="alert">{actionError || notificationError}</p>}

      {notificationLoading && notifications.length === 0 ? (
        <div className="notification-empty"><strong>Memuat notifikasi...</strong></div>
      ) : notifications.length === 0 ? (
        <div className="notification-empty"><Inbox size={21} /><strong>Belum ada notifikasi</strong></div>
      ) : (
        <section aria-label="Daftar notifikasi" className="notification-list">
          {notifications.map((item) => <button className={`notification-card${item.read ? ' is-read' : ' is-unread'}`} key={item.id} onClick={() => readNotification(item)} type="button">
            <Bell size={17} aria-hidden="true" />
            <span className="notification-card__content"><strong>{item.title || 'Informasi'}</strong><span>{item.body}</span><time>{item.date}</time></span>
            {!item.read && <span className="notification-unread-dot" aria-label="Belum dibaca" />}
          </button>)}
        </section>
      )}
    </main>
  )
}
