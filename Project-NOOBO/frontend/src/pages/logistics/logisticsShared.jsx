import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'
import Badge from '../../components/ui/Badge.jsx'

export function BackLink({ to, label = 'Kembali' }) {
  return <Link className="workflow-back-link" to={to}><ArrowLeft size={17} />{label}</Link>
}

export function PageTitle({ eyebrow = 'AREA LOGISTIK', title, description }) {
  return (
    <header className="workflow-heading">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {description && <p className="page-description">{description}</p>}
    </header>
  )
}

export function InfoRows({ rows }) {
  return (
    <dl className="confirmation-details">
      {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '-'}</dd></div>)}
    </dl>
  )
}

export function StatusBadge({ status }) {
  const tone = /Disetujui|Selesai|Baik|Tersedia|Dipinjam/i.test(status || '')
    ? 'success'
    : /Ditolak|Perlu Perbaikan|Rusak|Hilang|Tidak tersedia|Batal/i.test(status || '')
      ? 'danger'
      : 'warning'
  return <Badge tone={tone}>{status}</Badge>
}

