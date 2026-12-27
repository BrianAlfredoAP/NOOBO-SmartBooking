function SkeletonLine({ className = '' }) {
  return <span aria-hidden="true" className={`loan-skeleton__line ${className}`.trim()} />
}

function LoanRecordSkeleton() {
  return (
    <div className="loan-skeleton__record">
      <span aria-hidden="true" className="loan-skeleton__icon" />
      <span className="loan-skeleton__record-copy">
        <SkeletonLine className="loan-skeleton__line--title" />
        <SkeletonLine className="loan-skeleton__line--detail" />
        <SkeletonLine className="loan-skeleton__line--badge" />
      </span>
    </div>
  )
}

export default function LoanLoadingSkeleton({ variant = 'list' }) {
  if (variant === 'dashboard') {
    return (
      <div aria-busy="true" aria-label="Memuat ringkasan peminjaman" className="loan-skeleton loan-skeleton--dashboard" role="status">
        <span className="loan-skeleton__greeting">
          <span aria-hidden="true" className="loan-skeleton__avatar" />
          <span><SkeletonLine className="loan-skeleton__line--detail" /><SkeletonLine className="loan-skeleton__line--title" /></span>
        </span>
        <section className="loan-skeleton__summary">
          <SkeletonLine className="loan-skeleton__line--label" />
          <SkeletonLine className="loan-skeleton__line--title" />
          <span className="loan-skeleton__counts"><SkeletonLine /><SkeletonLine /></span>
          <SkeletonLine className="loan-skeleton__line--detail" />
        </section>
        <SkeletonLine className="loan-skeleton__action" />
        <section className="loan-skeleton__section">
          <SkeletonLine className="loan-skeleton__line--section" />
          <LoanRecordSkeleton />
        </section>
        <section className="loan-skeleton__section">
          <SkeletonLine className="loan-skeleton__line--section" />
          <LoanRecordSkeleton />
          <LoanRecordSkeleton />
        </section>
        <span className="loan-skeleton__sr">Memuat data peminjaman…</span>
      </div>
    )
  }

  return (
    <div aria-busy="true" aria-label="Memuat daftar peminjaman" className="loan-skeleton loan-skeleton--list" role="status">
      {[0, 1, 2].map((item) => <LoanRecordSkeleton key={item} />)}
      <span className="loan-skeleton__sr">Memuat data peminjaman…</span>
    </div>
  )
}
