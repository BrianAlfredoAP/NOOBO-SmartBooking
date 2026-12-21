import { useLocation, useOutletContext } from 'react-router'
import NotificationInbox from '../../components/layout/NotificationInbox.jsx'

export default function LogisticsNotificationPage() {
  const { notifications = [], notificationError, notificationLoading, markNotificationRead } = useOutletContext()
  const location = useLocation()
  return (
    <NotificationInbox
      notifications={notifications}
      notificationError={notificationError}
      notificationLoading={notificationLoading}
      markNotificationRead={markNotificationRead}
      backTo={location.state?.from || '/logistik'}
      showHeading={false}
    />
  )
}
