import { useState } from 'react'
import { ArrowRight, Building2, CalendarDays, ChevronRight, ClipboardList, ClipboardPlus } from 'lucide-react'
import { Link, useNavigate, useOutletContext } from 'react-router'
import { StatusBadge } from '../logistics/logisticsShared.jsx'
import Button from '../../components/ui/Button.jsx'
import Modal from '../../components/ui/Modal.jsx'
import LoanLoadingSkeleton from '../../components/ui/LoanLoadingSkeleton.jsx'
import { formatTimeRange } from '../../utils/time-format.js'

const ACTIVE_CODES = new Set([
  'SUBMITTED',
  'WAITING_PEMBINA',
  'WAITING_LOGISTIK',
  'REVISION_LOGISTIK',
  'APPROVED_LOGISTIK',
  'ONGOING',
  'RETURN_REPORTED',
])

function formatShortDate(value) {
  if (!value) return '-'
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

function PeminjamHomePage() {
  const { profile, submittedApplications = [], dataLoading, dataError } = useOutletContext()
  const [selected, setSelected] = useState(null)
  const navigate = useNavigate()
  const active = submittedApplications.filter((item) => ACTIVE_CODES.has(item.status_code))
  const waitingPembina = submittedApplications.filter((item) => item.status_code === 'WAITING_PEMBINA' || item.status_code === 'SUBMITTED')
  const processingLogistik = submittedApplications.filter((item) => item.status_code === 'WAITING_LOGISTIK' || item.status_code === 'REVISION_LOGISTIK')
  const upcoming = submittedApplications
    .filter((item) => item.status_code === 'APPROVED_LOGISTIK' || item.status_code === 'ONGOING')
    .sort((a, b) => (a.event?.date || '').localeCompare(b.event?.date || ''))
    .slice(0, 3)
  const latest = submittedApplications.slice(0, 3)

  if (dataLoading) return <LoanLoadingSkeleton variant="dashboard" />

  return (
    <div className="borrower-dashboard">
      <section aria-label="Profil peminjam" className="dashboard-greeting">
        <div aria-hidden="true" className="dashboard-avatar">
          {profile.name.split(/\s+/).filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
        </div>
        <div>
          <p>Selamat datang,</p>
          <h1>{profile.name}</h1>
          <span>{profile.roleLabel}</span>
        </div>
      </section>

      {dataError && <p className="logistik-error" role="alert">{dataError}</p>}

      <section aria-labelledby="active-requests-title" className="active-summary">
        <p className="dashboard-eyebrow">PENGAJUAN AKTIF</p>
        <h2 id="active-requests-title">{dataLoading ? 'Memuat…' : `${active.length} proses berjalan`}</h2>
        <div className="active-summary__counts">
<<<<<<< HEAD
          <div><strong>{String(waitingPembina.length).padStart(2, '0')}</strong><span>Menunggu Pembina</span></div>
          <div><strong>{String(processingLogistik.length).padStart(2, '0')}</strong><span>Diproses Logistik</span></div>
=======
          <div><strong>{waitingPembina.length}</strong><span>Menunggu Pembina</span></div>
          <div><strong>{processingLogistik.length}</strong><span>Diproses Logistik</span></div>
>>>>>>> 615df66c8771fed4b512830664d684f5e9c91022
        </div>
        <Link className="active-summary__link" to="/peminjam/pengajuan">
          Lihat Semua Status <ArrowRight size={16} aria-hidden="true" />
        </Link>
<<<<<<< HEAD
        <span aria-hidden="true" className="active-summary__watermark">{String(active.length).padStart(2, '0')}</span>
=======
>>>>>>> 615df66c8771fed4b512830664d684f5e9c91022
      </section>

      <Link className="dashboard-apply-button" to="/peminjam/ajukan">
        <ClipboardPlus size={19} aria-hidden="true" />
        <span>Ajukan Peminjaman</span>
        <ArrowRight size={17} aria-hidden="true" />
      </Link>

      <section className="dashboard-section" aria-labelledby="upcoming-title">
        <div className="dashboard-section__heading">
<<<<<<< HEAD
          <div><p className="dashboard-section-kicker">JADWAL TERDEKAT</p><h2 id="upcoming-title">Peminjaman mendatang</h2></div>
=======
          <h2 id="upcoming-title">Peminjaman mendatang</h2>
>>>>>>> 615df66c8771fed4b512830664d684f5e9c91022
        </div>
        {upcoming.length ? (
          <div className="status-list">
            {upcoming.map((item) => (
              <Link className="workspace-record" key={item.id} to={`/peminjam/pengajuan/${item.id}`}>
                <span className="workspace-record__icon"><CalendarDays size={18} aria-hidden="true" /></span>
                <span className="workspace-record__body">
                  <strong>{item.event?.name}</strong>
                  <small>{item.room?.name || 'Ruangan'} · {formatShortDate(item.event?.date)} · {formatTimeRange(item.event?.startTime, item.event?.endTime)}</small>
                  <StatusBadge status={item.status} />
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="dashboard-empty">
            <CalendarDays size={18} aria-hidden="true" />
            Belum ada peminjaman terjadwal.
          </p>
        )}
      </section>

      <section className="dashboard-section dashboard-activity" aria-labelledby="activity-title">
        <div className="dashboard-section__heading">
<<<<<<< HEAD
          <div><p className="dashboard-section-kicker">AKTIVITAS</p><h2 id="activity-title">Pengajuan terbaru</h2></div>
=======
          <h2 id="activity-title">Pengajuan terbaru</h2>
<<<<<<< HEAD
>>>>>>> 615df66c8771fed4b512830664d684f5e9c91022
=======
          <Link to="/peminjam/pengajuan">Lihat semua <ChevronRight size={17} aria-hidden="true" /></Link>
>>>>>>> a4053dc0f3dba0e2f0cd73bc21a876d2b3876f28
        </div>
        {latest.length ? (
          <div className="dashboard-latest-list">
            {latest.map((item) => (
              <button className="dashboard-latest-card" key={item.id} onClick={() => setSelected(item)} type="button">
                <span className="dashboard-latest-card__photo">
                  {item.room?.photo || item.room?.foto
                    ? <img alt="" loading="lazy" src={item.room.photo || item.room.foto} />
                    : <Building2 size={25} aria-hidden="true" />}
                </span>
                <span className="dashboard-latest-card__body">
                  <strong>{item.event?.name}</strong>
                  <small>{item.room?.name || 'Ruangan belum ditentukan'}</small>
                  <small>{item.nomor_pengajuan || item.id} · {formatShortDate(item.event?.date)}</small>
                  <StatusBadge status={item.status} />
                </span>
                <ChevronRight className="dashboard-latest-card__arrow" size={18} aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : (
          <p className="dashboard-empty">
            <ClipboardList size={18} aria-hidden="true" />
            Belum ada pengajuan.
          </p>
        )}
      </section>
      <Modal className="request-detail-modal" open={Boolean(selected)} onClose={() => setSelected(null)} title="Detail Pengajuan">
        {selected && <div className="request-detail-modal__body">
          <section className="request-detail-modal__section">
            <header><h3>Status proses</h3><StatusBadge status={selected.status} /></header>
            <dl><dt>Nomor pengajuan</dt><dd>{selected.nomor_pengajuan || selected.id}</dd><dt>Status Pembina</dt><dd>{selected.pembina || selected.supervisorStatus || 'Menunggu'}</dd><dt>Status Logistik</dt><dd>{selected.logistik || selected.logisticsStatus || 'Menunggu'}</dd></dl>
          </section>
          <section className="request-detail-modal__section">
            <h3>Informasi peminjam dan kegiatan</h3>
            <dl><dt>Peminjam</dt><dd>{selected.borrower?.name || profile.name}</dd><dt>Email peminjam</dt><dd>{selected.borrower?.email || profile.email || '—'}</dd><dt>WhatsApp</dt><dd>{selected.borrower?.whatsapp || profile.whatsapp || '—'}</dd><dt>Email Pembina</dt><dd>{selected.supervisorEmail || '—'}</dd><dt>Nama kegiatan</dt><dd>{selected.event?.name || '—'}</dd><dt>Tujuan</dt><dd>{selected.event?.purpose || '—'}</dd><dt>Peserta</dt><dd>{selected.event?.participants || 0} orang</dd><dt>Jadwal</dt><dd>{selected.event?.date || '—'}{selected.event?.endDate && selected.event.endDate !== selected.event.date ? ' – ' + selected.event.endDate : ''} · {selected.event?.startTime || ''}–{selected.event?.endTime || ''}</dd></dl>
          </section>
          <section className="request-detail-modal__section">
            <h3>Ruangan &amp; fasilitas</h3>
            <dl><dt>Ruangan dipilih</dt><dd>{selected.room?.name || '—'}</dd><dt>Gedung / lokasi</dt><dd>{selected.room?.building || '—'}</dd><dt>Lantai</dt><dd>{selected.room?.floor || '—'}</dd><dt>Kapasitas</dt><dd>{selected.room?.capacity ? selected.room.capacity + ' orang' : '—'}</dd><dt>Kondisi</dt><dd>{selected.room?.condition || '—'}</dd><dt>Fasilitas</dt><dd>{selected.room?.equipment?.join(', ') || '—'}</dd><dt>Logistik</dt><dd>{selected.logistics?.length ? selected.logistics.map(x => x.label + ' (' + x.quantity + ' ' + x.unit + ')').join(', ') : 'Tidak ada'}</dd></dl>
          </section>
          <Button onClick={() => { const id = selected.id; setSelected(null); navigate(`/peminjam/pengajuan/${id}`, { state: { from: '/peminjam' } }) }}>Buka halaman peminjaman</Button>
        </div>}
      </Modal>
    </div>
  )
}

export default PeminjamHomePage
