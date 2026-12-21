export default function RouteLoadingSkeleton() {
  return (
    <div className="route-loading-skeleton" role="status" aria-live="polite" aria-label="Memuat halaman">
      <span className="route-loading-skeleton__status"><span aria-hidden="true" /> Memuat halaman</span>
      <span className="route-loading-skeleton__heading" />
      <span className="route-loading-skeleton__subheading" />
      <span className="route-loading-skeleton__panel">
        <span /><span /><span />
      </span>
      <span className="route-loading-skeleton__panel route-loading-skeleton__panel--short">
        <span /><span />
      </span>
    </div>
  )
}
