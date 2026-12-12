import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, ClipboardCheck, ClipboardList, Database, House, UserRound } from 'lucide-react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import Brand from './Brand.jsx'
import PageContainer from './PageContainer.jsx'
import Modal from '../ui/Modal.jsx'
import Button from '../ui/Button.jsx'
import { useAuth } from '../../context/auth-context.js'
import { demoLogistikUser } from '../../data/logistik-demo.js'
import { isAwaitingLogistics } from '../../utils/logistik-workflow.js'
import {
  apiIssueSbp,
  apiListAllLoanRequests,
  apiListLogisticItems,
  apiListNotifications,
  apiListRooms,
  apiMarkAllNotificationsRead,
  apiMarkNotificationRead,
  apiRequest,
  apiSubmitInspection,
  apiSubmitLogisticsDecision,
  apiUploadResourcePhoto,
} from '../../api/client.js'

const navItems = [
  ['/logistik', 'Beranda', House],
  ['/logistik/data', 'Data', Database],
  ['/logistik/pengajuan', 'Pengajuan', ClipboardList],
  ['/logistik/pemeriksaan', 'Pemeriksaan', ClipboardCheck],
  ['/logistik/profil', 'Profil', UserRound],
]

function initialsOf(name) {
  return (name || 'LG').split(/\s+/).filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'LG'
}

function LogistikLayout() {
  const { user, endDemoSession, loading: sessionLoading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [rooms, setRooms] = useState([])
  const [inventory, setInventory] = useState([])
  const [applications, setApplications] = useState([])
  const [notifications, setNotifications] = useState([])
  const [notificationError, setNotificationError] = useState('')
  const [notificationLoading, setNotificationLoading] = useState(false)
  const [pullDistance, setPullDistance] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const pullStartY = useRef(null)
  const pullDistanceRef = useRef(0)
  const [dataError, setDataError] = useState('')
  const [dataLoading, setDataLoading] = useState(true)
  const [logoutOpen, setLogoutOpen] = useState(false)

  const refreshRequests = useCallback(async () => {
    const list = await apiListAllLoanRequests(100)
    setApplications(list)
    return list
  }, [])

  const refreshNotifications = useCallback(async () => {
    setNotificationLoading(true)
    try {
      const list = await apiListNotifications()
      setNotifications(list)
      setNotificationError('')
      return list
    } catch (error) {
      setNotificationError(error.message || 'Notifikasi gagal dimuat.')
      throw error
    } finally {
      setNotificationLoading(false)
    }
  }, [])

  const refreshPage = useCallback(async () => {
    setIsRefreshing(true)
    try {
      const [roomList, inventoryList, requestList] = await Promise.all([
        apiListRooms('limit=100'),
        apiListLogisticItems('limit=100'),
        apiListAllLoanRequests(100),
      ])
      setRooms(roomList)
      setInventory(inventoryList)
      setApplications(requestList)
      setDataError('')
      await refreshNotifications()
    } catch (error) {
      setDataError(error.message || 'Data gagal dimuat. Periksa koneksi jaringan.')
    } finally {
      setIsRefreshing(false)
      setPullDistance(0)
    }
  }, [refreshNotifications])

  const isLogistikUser = user?.role === 'logistik'
  const userEmail = user?.email

  useEffect(() => {
    if (!isLogistikUser) return
    let active = true
    Promise.all([apiListRooms('limit=100'), apiListLogisticItems('limit=100'), apiListAllLoanRequests(100)])
      .then(([roomList, inventoryList, requestList]) => {
        if (!active) return
        setRooms(roomList)
        setInventory(inventoryList)
        setApplications(requestList)
        setDataError('')
      })
      .catch((error) => {
        if (active) setDataError(error.message)
      })
      .finally(() => {
        if (active) setDataLoading(false)
      })
    return () => { active = false }
  }, [isLogistikUser, userEmail])

  useEffect(() => {
    if (!isLogistikUser) return
    let active = true
    Promise.resolve().then(() => {
      if (active) refreshNotifications().catch(() => {})
    })
    return () => { active = false }
  }, [isLogistikUser, userEmail, refreshNotifications])

  useEffect(() => {
    const isAtPageTop = () => Math.max(window.scrollY, document.documentElement.scrollTop, document.body.scrollTop) <= 1
    const onTouchStart = (event) => {
      if (isAtPageTop() && event.touches.length === 1) {
        pullStartY.current = event.touches[0].clientY
        pullDistanceRef.current = 0
      }
      else pullStartY.current = null
    }
    const onTouchMove = (event) => {
      if (pullStartY.current === null || isRefreshing || !isAtPageTop()) return
      const distance = Math.max(0, Math.min(96, event.touches[0].clientY - pullStartY.current))
      pullDistanceRef.current = distance
      setPullDistance(distance)
    }
    const onTouchEnd = () => {
      if (pullStartY.current !== null && pullDistanceRef.current >= 58 && !isRefreshing) refreshPage()
      else {
        pullDistanceRef.current = 0
        setPullDistance(0)
      }
      pullStartY.current = null
    }
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [isRefreshing, refreshPage])

  if (sessionLoading) return null
  if (!user || user.role !== 'logistik') return <Navigate to="/auth" replace />

  const pendingApplicationCount = applications.filter((request) => isAwaitingLogistics(request)).length
  const notificationCount = notifications.filter((item) => !item.read).length
  const profile = { ...demoLogistikUser, name: user.name, email: user.email, initials: initialsOf(user.name) }
  const logout = async () => { setLogoutOpen(false); await endDemoSession(); navigate('/auth', { replace: true }) }

  const saveResource = async (kind, item, existingId) => {
    const room = kind === 'room'
    const photoPath = item.photoFile
      ? await apiUploadResourcePhoto(item.photoFile, room ? 'room' : 'inventory')
      : item.photo
    const safePhoto = typeof photoPath === 'string' && photoPath.length <= 255 ? photoPath : undefined
    const payload = room
      ? {
          nama_ruangan: item.name,
          jenis: item.category || 'Ruangan',
          lokasi: item.building,
          kapasitas: Number(item.capacity),
          kondisi_fasilitas: item.condition,
          ...(item.code ? { kode_ruangan: item.code } : {}),
          ...(item.building ? { gedung: item.building } : {}),
          ...(item.floor ? { lantai: item.floor } : {}),
          ...(Array.isArray(item.equipment) ? { fasilitas: item.equipment } : {}),
          ...(item.description ? { deskripsi: item.description } : {}),
          ...(safePhoto !== undefined ? { foto: safePhoto } : {}),
        }
      : {
          nama_logistik: item.name,
          jenis: item.category,
          stok_total: Number(item.stock),
          kondisi_fasilitas: item.condition,
          ...(item.code ? { kode_logistik: item.code } : {}),
          ...(item.location ? { lokasi: item.location } : {}),
          ...(item.unit ? { satuan: item.unit } : {}),
          ...(item.description ? { deskripsi: item.description } : {}),
          ...(safePhoto ? { foto: safePhoto } : {}),
        }

    if (existingId) {
      payload.status_aktif = Boolean(item.available)
      await apiRequest(`/${room ? 'rooms' : 'logistic-items'}/${existingId}`, { method: 'PATCH', body: payload })
    } else {
      await apiRequest(`/${room ? 'rooms' : 'logistic-items'}`, { method: 'POST', body: payload })
    }

    if (room) setRooms(await apiListRooms('limit=100'))
    else setInventory(await apiListLogisticItems('limit=100'))
  }

  const deleteResource = async (kind, id) => {
    await apiRequest(`/${kind === 'room' ? 'rooms' : 'logistic-items'}/${id}`, { method: 'DELETE' })
    if (kind === 'room') setRooms(await apiListRooms('limit=100'))
    else setInventory(await apiListLogisticItems('limit=100'))
  }

  const submitDecision = async (id, keputusan, alasan) => {
    const result = await apiSubmitLogisticsDecision(id, {
      keputusan,
      alasan: alasan?.trim() || undefined,
    })
    await refreshRequests()
    return result
  }

  const issueSbp = async (id) => {
    const result = await apiIssueSbp(id)
    await refreshRequests()
    return result
  }

  const submitInspection = async (id, body) => {
    const result = await apiSubmitInspection(id, body)
    const [, roomList, inventoryList] = await Promise.all([
      refreshRequests(),
      apiListRooms('limit=100'),
      apiListLogisticItems('limit=100'),
    ])
    setRooms(roomList)
    setInventory(inventoryList)
    return result
  }

  const markNotificationRead = async (notification) => {
    if (notification.read) return
    await apiMarkNotificationRead(notification.rawId)
    setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, read: true } : item))
  }

  const markAllNotificationsRead = async () => {
    await apiMarkAllNotificationsRead()
    setNotifications((current) => current.map((item) => ({ ...item, read: true })))
  }

  const context = {
    rooms,
    setRooms,
    inventory,
    setInventory,
    applications,
    notifications,
    notificationError,
    notificationLoading,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    profile,
    logout,
    saveResource,
    deleteResource,
    refreshRequests,
    submitDecision,
    issueSbp,
    submitInspection,
    dataError,
    dataLoading,
  }

  return (
    <div className="app-shell app-shell--logistik">
      <header className="app-header dashboard-header logistik-header">
        <Brand to="/logistik" />
        <div className="dashboard-header__actions">
          <Link aria-label={`Notifikasi, ${notificationCount} belum dibaca`} className="dashboard-notification" title="Notifikasi Logistik" to="/logistik/notifikasi">
            <Bell size={20} aria-hidden="true" />
            {notificationCount > 0 && <span className="dashboard-notification__count">{notificationCount > 99 ? '99+' : notificationCount}</span>}
          </Link>
        </div>
      </header>
      {(pullDistance > 8 || isRefreshing) && <div aria-label={isRefreshing ? 'Memuat ulang' : 'Tarik untuk memuat ulang'} className={`pull-refresh-indicator${isRefreshing ? ' is-refreshing' : ''}`} style={{ '--pull-distance': `${isRefreshing ? 0 : pullDistance}px` }}><span className="pull-refresh-spinner" /></div>}
      <PageContainer className="logistik-main"><Outlet context={context} /></PageContainer>
      <nav aria-label="Navigasi Logistik" className="logistik-bottom-nav">
        {navItems.map(([to, label, Icon], index) => {
          const path = location.pathname
          const active = index === 0
            ? path === '/logistik'
            : index === 1
              ? path.startsWith('/logistik/data') || path.startsWith('/logistik/ruangan') || path.startsWith('/logistik/inventaris')
              : index === 2
                ? path.startsWith('/logistik/pengajuan') || path.startsWith('/logistik/dokumen')
                : index === 3
                  ? path.startsWith('/logistik/pemeriksaan') || path.startsWith('/logistik/pengembalian')
                  : path.startsWith('/logistik/profil')
          return (
            <Link
              aria-current={active ? 'page' : undefined}
              aria-label={index === 2 && pendingApplicationCount ? `${label}, ${pendingApplicationCount} belum ditindaklanjuti` : label}
              className={`logistik-bottom-nav__link${active ? ' is-active' : ''}`}
              key={to}
              to={to}
            >
              <span className="logistik-bottom-nav__icon">
                <Icon size={19} />
                {index === 2 && pendingApplicationCount > 0 && (
                  <span aria-hidden="true" className="logistik-nav-badge">{pendingApplicationCount > 99 ? '99+' : pendingApplicationCount}</span>
                )}
              </span>
              <span>{label}</span>
            </Link>
          )
        })}
      </nav>
      <Modal open={logoutOpen} onClose={() => setLogoutOpen(false)} title="Keluar dari akun?">
        <p className="modal-copy">Sesi Logistik Anda akan diakhiri.</p>
        <div className="modal-actions">
          <Button onClick={() => setLogoutOpen(false)} variant="secondary">Batal</Button>
          <Button onClick={logout}>Keluar</Button>
        </div>
      </Modal>
    </div>
  )
}

export default LogistikLayout
