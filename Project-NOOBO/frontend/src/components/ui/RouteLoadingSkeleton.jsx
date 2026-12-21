export default function RouteLoadingSkeleton({ pathname = '' }) {
  const isHome = pathname === '/peminjam'
  const isApplicationList = pathname === '/peminjam/pengajuan'
  const isList = isApplicationList || pathname === '/peminjam/riwayat' || pathname === '/peminjam/dokumen' || pathname === '/peminjam/notifikasi'
  const isProfile = pathname.startsWith('/peminjam/profil')
  const isDetail = /\/(pengajuan|notifikasi)\/[^/]+/.test(pathname)
  return (
    <div className={`logistik-page-skeleton logistik-page-skeleton--${isHome ? 'dashboard' : isApplicationList ? 'applications' : isList || isProfile ? 'resource-list' : isDetail ? 'detail' : 'default'}`} role="status" aria-live="polite" aria-label="Memuat halaman Peminjam">
      <div className="logistik-skeleton-heading"><div className="logistik-page-skeleton__title" /><div className="logistik-page-skeleton__line is-short" /></div>
      {isHome && <><div className="logistik-skeleton-hero"><div className="logistik-page-skeleton__line is-short" /><div className="logistik-page-skeleton__line is-wide" /><div className="logistik-page-skeleton__line" /></div><div className="logistik-skeleton-metrics">{Array.from({ length: 4 }, (_, i) => <div className="logistik-page-skeleton__card" key={i}><div className="logistik-page-skeleton__line is-short" /><div className="logistik-page-skeleton__line is-wide" /></div>)}</div><div className="logistik-page-skeleton__card"><div className="logistik-page-skeleton__line is-wide" /><div className="logistik-page-skeleton__line" /><div className="logistik-page-skeleton__line is-short" /></div></>}
      {(isList || isProfile) && <div className="logistik-skeleton-list">{Array.from({ length: 4 }, (_, i) => <div className="logistik-page-skeleton__card logistik-skeleton-row" key={i}><span /><div><div className="logistik-page-skeleton__line is-wide" /><div className="logistik-page-skeleton__line is-short" /></div><div className="logistik-page-skeleton__line" /></div>)}</div>}
      {isDetail && <div className="logistik-page-skeleton__card logistik-skeleton-detail">{Array.from({ length: 6 }, (_, i) => <div className="logistik-skeleton-detail-row" key={i}><div className="logistik-page-skeleton__line is-short" /><div className="logistik-page-skeleton__line is-wide" /></div>)}</div>}
      {!isHome && !isList && !isProfile && !isDetail && <div className="logistik-skeleton-list">{Array.from({ length: 3 }, (_, i) => <div className="logistik-page-skeleton__card logistik-skeleton-detail" key={i}><div className="logistik-page-skeleton__line is-wide" /><div className="logistik-page-skeleton__line" /><div className="logistik-page-skeleton__line is-short" /></div>)}</div>}
    </div>
  )
}
