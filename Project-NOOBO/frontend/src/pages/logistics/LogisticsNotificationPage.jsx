import { useLocation, useNavigate, useOutletContext } from 'react-router'
import NotificationInbox from '../../components/layout/NotificationInbox.jsx'

export default function LogisticsNotificationPage() {
  const { notifications = [], notificationError, notificationLoading, markNotificationRead } = useOutletContext()
  const location = useLocation()
  const navigate = useNavigate()
  return (
    <NotificationInbox
      notifications={notifications}
      notificationError={notificationError}
      notificationLoading={notificationLoading}
      markNotificationRead={markNotificationRead}
      backTo={location.state?.from || '/logistik'}
      onOpen={(item) => {
        if (item.requestId) {
          navigate(`/logistik/pengajuan/${item.requestId}`, { state: { from: location.pathname } })
        }
      }}
      showHeading={false}
    />
  )
}
