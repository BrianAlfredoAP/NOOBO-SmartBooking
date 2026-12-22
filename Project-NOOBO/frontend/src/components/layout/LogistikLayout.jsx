import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ClipboardCheck, ClipboardList, Database, House, UserRound } from 'lucide-react'
import { Link, Navigate, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router'
import DashboardHeader from './DashboardHeader.jsx'
import PageContainer from './PageContainer.jsx'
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

function LogisticsPageSkeleton({ pathname }) {
  const isDashboard = pathname === '/logistik'
  const isDataHome = pathname === '/logistik/data'
  const isNotification = pathname === '/logistik/notifikasi'
  const isRoomOrInventoryList = pathname === '/logistik/ruangan' || pathname === '/logistik/inventaris'
  const isApplicationList = pathname === '/logistik/pengajuan'
  const isReturnList = pathname === '/logistik/pemeriksaan' || pathname === '/logistik/pengembalian'
  const isDocumentList = pathname === '/logistik/dokumen'
  const isProfile = pathname.startsWith('/logistik/profil')
  const isDetail = /\/(ruangan|inventaris|pengajuan|pemeriksaan|pengembalian|dokumen)\/[^/]+/.test(pathname)

  return (
    <div aria-label="Memuat halaman Logistik" aria-live="polite" className={`logistik-page-skeleton logistik-page-skeleton--${isDashboard ? 'dashboard' : isDataHome ? 'data-home' : isNotification ? 'notifications' : isRoomOrInventoryList ? 'resource-list' : isApplicationList ? 'applications' : isReturnList ? 'returns' : isDocumentList ? 'documents' : isProfile ? 'profile' : isDetail ? 'detail' : 'default'}`} role="status">
      <div className="logistik-skeleton-heading">
        <div className="logistik-page-skeleton__title" />
        {!isDashboard && <div className="logistik-page-skeleton__line is-short" />}
      </div>
      {isDashboard && (
        <>
          <div className="logistik-skeleton-hero">
            <div className="logistik-page-skeleton__line is-short" />
            <div className="logistik-page-skeleton__line is-wide" />
            <div className="logistik-page-skeleton__line" />
          </div>
          <div className="logistik-skeleton-metrics">{Array.from({ length: 4 }, (_, index) => <div className="logistik-page-skeleton__card" key={index}><div className="logistik-page-skeleton__line is-short" /><div className="logistik-page-skeleton__line is-wide" /></div>)}</div>
          <div className="logistik-page-skeleton__card"><div className="logistik-page-skeleton__line is-wide" /><div className="logistik-page-skeleton__line" /><div className="logistik-page-skeleton__line is-short" /></div>
        </>
      )}
      {isDataHome && <div className="logistik-skeleton-options">{Array.from({ length: 2 }, (_, index) => <div className="logistik-page-skeleton__card logistik-skeleton-option" key={index}><span /><div className="logistik-page-skeleton__line is-wide" /><div className="logistik-page-skeleton__line" /></div>)}</div>}
      {(isRoomOrInventoryList || isApplicationList || isReturnList || isDocumentList || isNotification || isProfile) && (
        <div className="logistik-skeleton-list">{Array.from({ length: 4 }, (_, index) => <div className="logistik-page-skeleton__card logistik-skeleton-row" key={index}><span /><div><div className="logistik-page-skeleton__line is-wide" /><div className="logistik-page-skeleton__line is-short" /></div><div className="logistik-page-skeleton__line" /></div>)}</div>
      )}
      {isDetail && <div className="logistik-page-skeleton__card logistik-skeleton-detail">{Array.from({ length: 6 }, (_, index) => <div className="logistik-skeleton-detail-row" key={index}><div className="logistik-page-skeleton__line is-short" /><div className="logistik-page-skeleton__line is-wide" /></div>)}</div>}
      {!isDashboard && !isDataHome && !isRoomOrInventoryList && !isApplicationList && !isReturnList && !isDocumentList && !isNotification && !isProfile && !isDetail && <div className="logistik-page-skeleton__card"><div className="logistik-page-skeleton__line is-wide" /><div className="logistik-page-skeleton__line" /><div className="logistik-page-skeleton__line is-short" /></div>}
    </div>
  )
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
  const [homeHeaderVisible, setHomeHeaderVisible] = useState(false)
  const [pageLoading, setPageLoading] = useState(false)
  const pageLoadingTimer = useRef(null)
  const previousLocationKey = useRef(location.key)

  useEffect(() => {
    const onInternalLinkClick = (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!anchor || !anchor.closest('.app-shell--logistik') || anchor.matches('.dashboard-notification,.logistik-notification-back') || anchor.target || anchor.hasAttribute('download')) return

      const destination = new URL(anchor.href, window.location.href)
      if (destination.origin !== window.location.origin) return
      const target = `${destination.pathname}${destination.search}${destination.hash}`
      const current = `${location.pathname}${location.search}${location.hash}`
      if (target === current) return

      event.preventDefault()
      setPageLoading(true)
      navigate(target, { viewTransition: false })
    }

    document.addEventListener('click', onInternalLinkClick, true)
    return () => document.removeEventListener('click', onInternalLinkClick, true)
  }, [location.hash, location.pathname, location.search, navigate])

  useLayoutEffect(() => {
    if (previousLocationKey.current === location.key) return undefined
    previousLocationKey.current = location.key
    setPageLoading(true)
    window.clearTimeout(pageLoadingTimer.current)
    pageLoadingTimer.current = window.setTimeout(() => setPageLoading(false), 500)
    return () => window.clearTimeout(pageLoadingTimer.current)
  }, [location.key])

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
    const loadNotifications = () => Promise.resolve().then(() => {
      if (active) refreshNotifications().catch(() => {})
    })
    loadNotifications()
    const intervalId = window.setInterval(loadNotifications, 30_000)
    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [isLogistikUser, userEmail, refreshNotifications])

  useEffect(() => {
    if (location.pathname !== '/logistik') return undefined
    let frame = 0
    const heroParallaxFactor = 0.8
    const updateHeader = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        const scrollY = Math.max(window.scrollY, document.documentElement.scrollTop, document.body.scrollTop)
        const hero = document.querySelector('.logistik-home-hero')
        hero?.style.setProperty('--hero-parallax-y', `${(scrollY * heroParallaxFactor).toFixed(2)}px`)
        const panel = document.querySelector('.logistik-home-sheet')
        const panelTop = panel?.getBoundingClientRect().top ?? window.innerHeight
        const atTop = scrollY <= 1
        const headerProgress = atTop ? 0 : Math.max(0, Math.min(1, (216 - panelTop) / (216 - 96)))
        const header = document.querySelector('.logistik-home-header')
        header?.style.setProperty('--home-header-color-alpha', headerProgress.toFixed(3))
        hero?.style.setProperty('--header-color-progress', headerProgress.toFixed(3))
        const visible = Boolean(panel && !atTop && panelTop <= 96)
        setHomeHeaderVisible((current) => current === visible ? current : visible)
      })
    }
    updateHeader()
    window.addEventListener('scroll', updateHeader, { passive: true })
    window.addEventListener('resize', updateHeader)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', updateHeader)
      window.removeEventListener('resize', updateHeader)
      document.querySelector('.logistik-home-hero')?.style.removeProperty('--hero-parallax-y')
      document.querySelector('.logistik-home-hero')?.style.removeProperty('--header-color-progress')
      document.querySelector('.logistik-home-header')?.style.removeProperty('--home-header-color-alpha')
    }
  }, [location.pathname])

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
  const isHomePage = location.pathname === '/logistik'
  const isNotificationPage = location.pathname === '/logistik/notifikasi'
  const isProfilePage = location.pathname.startsWith('/logistik/profil')
  const isInspectionDetailPage = /^\/logistik\/(pemeriksaan|pengembalian)\/[^/]+/.test(location.pathname)
  const isRoomDataPage = location.pathname === '/logistik/ruangan' || location.pathname.startsWith('/logistik/ruangan/')
  const isRoomDetailPage = location.pathname.startsWith('/logistik/ruangan/')
  const isInventoryDataPage = location.pathname === '/logistik/inventaris' || location.pathname.startsWith('/logistik/inventaris/')
  const isInventoryDetailPage = location.pathname.startsWith('/logistik/inventaris/')
  const isDataAreaPage = isRoomDataPage || isInventoryDataPage
  const isRequestDetailPage = /^\/logistik\/pengajuan\/[^/]+/.test(location.pathname)
  const isSbpDocumentPage = /^\/logistik\/dokumen\/[^/]+/.test(location.pathname)
  const isSbpgDocumentPage = /^\/logistik\/dokumen\/sbpg\/[^/]+/.test(location.pathname)
  const isDocumentDetailPage = isSbpDocumentPage || isSbpgDocumentPage
  const isNoBottomNavPage = isDataAreaPage || isRequestDetailPage || isDocumentDetailPage || isNotificationPage
  const subpageHeader = isRoomDataPage
    ? { title: 'Data Ruangan', backTo: isRoomDetailPage ? '/logistik/ruangan' : '/logistik/data', consistentHeader: true }
    : isInventoryDataPage
      ? { title: 'Data Inventaris', backTo: isInventoryDetailPage ? '/logistik/inventaris' : '/logistik/data', consistentHeader: true }
      : isRequestDetailPage
        ? { title: 'Detail Pengajuan', backTo: '/logistik/pengajuan' }
        : isInspectionDetailPage
          ? { title: 'Pemeriksaan & Pengembalian', backTo: location.pathname.startsWith('/logistik/pemeriksaan/') ? '/logistik/pemeriksaan' : '/logistik/pengembalian' }
          : isDocumentDetailPage
            ? {
                title: isSbpgDocumentPage ? 'Surat Bukti Pengembalian' : 'Surat Bukti Peminjaman',
                backTo: location.state?.from || '/logistik/dokumen',
              }
            : null
  const profileHeader = isProfilePage && location.pathname !== '/logistik/profil'
    ? {
        title: location.pathname === '/logistik/profil/informasi'
          ? 'Informasi Petugas'
          : location.pathname === '/logistik/profil/bantuan'
            ? 'Bantuan & Kontak'
            : location.pathname === '/logistik/profil/tentang'
              ? 'Tentang NOOBO'
                : '',
        backTo: '/logistik/profil',
        consistentHeader: true,
      }
    : null
  const profile = {
    ...demoLogistikUser,
    name: user.name,
    email: user.email,
    initials: initialsOf(user.name),
    avatarUrl: user.foto_profil || user.foto || user.photoUrl || '',
  }
  const logout = async () => { await endDemoSession(); navigate('/auth', { replace: true }) }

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
    notificationCount,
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
      <DashboardHeader
        className={isHomePage ? `logistik-home-header${homeHeaderVisible ? ' is-visible' : ''}` : ''}
        hidden={isHomePage && !homeHeaderVisible}
        home="/logistik"
        loading={pageLoading || dataLoading}
        notificationCount={!isProfilePage && !isNotificationPage ? notificationCount : null}
        notificationPage={isNotificationPage}
        sectionPage={isInspectionDetailPage ? null : profileHeader || subpageHeader}
        profile={isHomePage ? { label: 'Logistik', initials: profile.initials, photo: profile.avatarUrl } : null}
      />
      {(pullDistance > 8 || isRefreshing) && <div aria-label={isRefreshing ? 'Memuat ulang' : 'Tarik untuk memuat ulang'} className={`pull-refresh-indicator${isRefreshing ? ' is-refreshing' : ''}`} style={{ '--pull-distance': `${isRefreshing ? 0 : pullDistance}px` }}><span className="pull-refresh-spinner" /></div>}
      <PageContainer aria-busy={pageLoading || dataLoading || undefined} className={`logistik-main${isHomePage ? '' : ' logistik-main--fixed-header'}${isNoBottomNavPage ? ' logistik-main--no-bottom-nav' : ''}`}>
        {pageLoading || dataLoading ? <LogisticsPageSkeleton pathname={location.pathname} /> : <Outlet context={context} />}
      </PageContainer>
      {!isNoBottomNavPage && <nav aria-label="Navigasi Logistik" className="peminjam-bottom-nav">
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
              className={`peminjam-bottom-nav__link${active ? ' is-active' : ''}`}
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
      </nav>}
      <ScrollRestoration getKey={(location) => {
        const persistentPaths = ['/logistik', '/logistik/data', '/logistik/ruangan', '/logistik/inventaris', '/logistik/pengajuan', '/logistik/pemeriksaan', '/logistik/pengembalian', '/logistik/profil']
        return persistentPaths.includes(location.pathname) ? location.pathname : location.key
      }} />
    </div>
  )
}

export default LogistikLayout
