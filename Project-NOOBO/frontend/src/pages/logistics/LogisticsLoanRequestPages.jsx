import { useEffect, useRef, useState } from 'react'
import { Building2, CheckCircle2, FileText, Search, ShieldCheck, X, XCircle } from 'lucide-react'
import LineChevron from '../../components/ui/LineChevron.jsx'
import { useLocation, useNavigate, useParams } from 'react-router'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Modal from '../../components/ui/Modal.jsx'
import FilterDropdown from '../../components/ui/FilterDropdown.jsx'
import { prefersReducedMotion } from '../../components/ui/motion-origin.js'
import SbpDocument from '../../components/documents/SbpDocument.jsx'
import { formatTimeRange } from '../../utils/time-format.js'
import { isAwaitingLogistics } from '../../utils/logistik-workflow.js'
import { apiGetLogisticsRequestDetail } from '../../api/client.js'
import { InfoRows, StatusBadge } from './logisticsShared.jsx'
import { logisticTabs } from './logisticsUtils.js'

export function RequestList({ ctx }) {
  const { rooms = [] } = ctx
  const location = useLocation()
  const [query, setQuery] = useState('')
  const initialStatus = new URLSearchParams(location.search).get('status')
  const [filter, setFilter] = useState(initialStatus === 'pending' ? 'Menunggu Logistik' : initialStatus === 'active' ? 'Peminjaman Aktif' : 'Semua')
  const [selectedId, setSelectedId] = useState(null)
  const requestPhoto = (request) => {
    const room = request.room || request.allocations?.rooms?.[0]
    if (room?.photo || room?.foto) return room.photo || room.foto
    const roomId = room?.id || room?.id_ruangan
    const roomName = room?.name || room?.nama_ruangan
    return rooms.find((candidate) =>
      (roomId && String(candidate.id) === String(roomId)) || (roomName && candidate.name === roomName)
    )?.photo || ''
  }

  const visible = ctx.requests.filter((item) => (
    `${item.id} ${item.nomor_pengajuan || ''} ${item.event?.name || ''} ${item.borrower?.name || ''}`.toLowerCase().includes(query.toLowerCase())
    && (filter === 'Semua'
      || (filter === 'Peminjaman Aktif'
        ? item.status_code === 'ONGOING'
        : filter === 'Menunggu Logistik'
        ? isAwaitingLogistics(item)
        : filter === 'Ditolak'
          ? item.status_code === 'REJECTED_LOGISTIK' || item.status_code === 'REJECTED_PEMBINA' || item.status_code === 'CANCELLED'
          : filter === 'Disetujui'
            ? item.status_code === 'APPROVED_LOGISTIK' || item.status_code === 'ONGOING' || item.status_code === 'RETURN_REPORTED'
            : item.status_code === 'COMPLETED'))
  ))

  return (
    <>
    <div className="logistik-page">
      <header className="workflow-heading logistik-data-home__heading"><h1>Pengajuan Peminjaman</h1></header>
      <label className="workspace-search">
        <Search size={17} />
        <input aria-label="Cari pengajuan" onChange={(event) => setQuery(event.target.value)} placeholder="Cari kegiatan, peminjam, atau nomor" value={query} />
      </label>
      <FilterDropdown label="Filter status" onChange={setFilter} options={logisticTabs.map((item) => item.label)} value={filter} />
      <div className="logistik-list">
        {visible.length ? visible.map((item) => (
          <button className="logistik-request-card" key={item.id} onClick={() => setSelectedId(item.id)} type="button">
            <span className="logistik-home-card-photo">
              {requestPhoto(item) ? <img alt="" loading="lazy" src={requestPhoto(item)} /> : <Building2 aria-hidden="true" size={26} />}
            </span>
            <span className="logistik-request-card__body">
              <strong>{item.event?.name}</strong>
              <small>{item.nomor_pengajuan || item.id} · {item.event?.date} · {item.borrower?.name}</small>
              <StatusBadge status={item.status} />
            </span>
            <LineChevron className="logistik-chevron" />
          </button>
        )) : (
          <p className="logistik-filter-empty">Tidak ada pengajuan yang sesuai filter.</p>
        )}
      </div>
    </div>
    {selectedId && <RequestDetail ctx={ctx} onClose={() => setSelectedId(null)} requestId={selectedId} />}
    </>
  )
}

export function RequestDetail({ ctx, requestId = null, onClose = null }) {
  const routeParams = useParams()
  const id = requestId || routeParams.id
  const location = useLocation()
  const navigate = useNavigate()
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [decision, setDecision] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [actionFeedback, setActionFeedback] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [publishOpen, setPublishOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const closeTimerRef = useRef(null)

  useEffect(() => () => window.clearTimeout(closeTimerRef.current), [])

  const loadDetail = async () => {
    setLoading(true)
    try {
      const data = await apiGetLogisticsRequestDetail(id)
      setDetail(data)
    } catch {
      setDetail(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    apiGetLogisticsRequestDetail(id)
      .then((data) => {
        if (active) setDetail(data)
      })
      .catch(() => {
        if (active) setDetail(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [id])

  const item = detail || ctx.requests.find((entry) => String(entry.id) === String(id))
  if (loading && !item) return <div className="logistik-page"><Card><p>Memuat detail pengajuan…</p></Card></div>
  if (!item) return <div className="logistik-page"><Card><h2>Pengajuan tidak ditemukan</h2></Card></div>

  const closeDetail = () => {
    if (closing) return
    const finish = () => {
      if (onClose) {
        onClose()
        return
      }
      navigate(location.state?.from || '/logistik/pengajuan', { viewTransition: false })
    }
    if (prefersReducedMotion()) {
      finish()
      return
    }
    setClosing(true)
    closeTimerRef.current = window.setTimeout(finish, 200)
  }

  const awaitingLogistics = item.status_code === 'WAITING_LOGISTIK' || item.status_code === 'REVISION_LOGISTIK'
  const waitingPembina = item.status_code === 'WAITING_PEMBINA' || item.status_code === 'SUBMITTED'
  const availability = item.availability
  const isAvailable = availability ? Boolean(availability.available) : true
  const issues = availability?.issues || []

  const commitDecision = async () => {
    if (submitting) return
    const code = decision === 'approve' ? 'APPROVE' : decision === 'reject' ? 'REJECT' : 'REVISION'
    if ((code === 'REJECT' || code === 'REVISION') && !note.trim()) {
      setError('Alasan wajib diisi untuk keputusan ini.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await ctx.submitDecision(item.id, code, note)
      setDecision('')
      setNote('')
      setActionFeedback('Keputusan Logistik berhasil disimpan.')
      await loadDetail()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const publishDocument = async () => {
    if (submitting) return
    setSubmitting(true)
    setActionFeedback('')
    try {
      await ctx.issueSbp(item.id)
      setPublishOpen(false)
      setActionFeedback('SBP resmi berhasil diterbitkan.')
      await loadDetail()
    } catch (err) {
      setPublishOpen(false)
      setActionFeedback(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const sheetState = closing ? 'closing' : 'open'

  return (
    <div className="logistik-return-sheet-overlay" data-state={sheetState}>
      {!onClose && <div aria-hidden="true" className="logistik-return-sheet-underlay"><RequestList ctx={ctx} /></div>}
      <button aria-label="Tutup detail pengajuan" className="logistik-return-sheet-backdrop" data-state={sheetState} onClick={closeDetail} onWheel={(event) => event.preventDefault()} type="button" />
      <section aria-label="Detail pengajuan" aria-modal="true" className="logistik-return-sheet" data-state={sheetState} role="dialog">
        <header className="logistik-return-sheet__header">
          <h1>Detail Pengajuan</h1>
          <button aria-label="Tutup" className="logistik-return-sheet__close" onClick={closeDetail} type="button"><X size={23} /></button>
        </header>
        <div className="logistik-return-sheet__content">
      <div className="logistik-page logistik-request-detail-page">
      <div className="logistik-detail-stack">
        <Card>
          <div className="logistik-card-heading"><h2>Status proses</h2><StatusBadge status={item.status} /></div>
          <InfoRows rows={[
            ['Pembina', item.supervisorStatus || item.pembina],
            ['Logistik Kampus', item.logisticsStatus || item.logistik],
            ['Catatan pemeriksaan', item.logisticsNote || item.rejectionReason || 'Belum ada catatan'],
            ['Nomor SBP', item.sbp?.nomor_sbp || 'Belum diterbitkan'],
          ]} />
        </Card>
        <Card>
          <h2>Informasi peminjam dan kegiatan</h2>
          <InfoRows rows={[
            ['Peminjam', item.borrower?.name],
            ['Email peminjam', item.borrower?.email],
            ['WhatsApp', item.borrower?.whatsapp || '-'],
            ['Email Pembina', item.supervisorEmail],
            ['Nama kegiatan', item.event?.name],
            ['Tujuan', item.event?.purpose],
            ['Peserta', `${item.event?.participants || 0} orang`],
            ['Jadwal', `${item.event?.date || ''}${item.event?.endDate && item.event.endDate !== item.event.date ? ` – ${item.event.endDate}` : ''} · ${formatTimeRange(item.event?.startTime, item.event?.endTime)}`],
          ]} />
        </Card>
        <Card>
          <h2>Ruangan</h2>
          <InfoRows rows={[
            ['Ruangan dipilih', item.room?.name],
            ['Gedung / Lokasi', item.room?.building],
            ['Lt.', item.room?.floor],
            ['Kapasitas', `${item.room?.capacity ?? '-'} orang`],
            ['Kondisi', item.room?.condition || 'Baik'],
          ]} />
        </Card>
        <Card>
          <h2>Logistik yang diminta</h2>
          {(item.logistics || []).length ? (
            <div className="logistik-requested-items">
              {item.logistics.map((line) => (
                <div key={line.id || line.label}>
                  <span><strong>{line.label}</strong><small>Diminta {line.quantity} {line.unit}</small></span>
                  <StatusBadge status={`Stok total ${line.stock} ${line.unit}`} />
                </div>
              ))}
            </div>
          ) : (
            <p>Tidak ada barang tambahan pada permintaan ini.</p>
          )}
        </Card>
      </div>

      {waitingPembina && (
        <div className="logistik-notice">
          <ShieldCheck size={18} />
          <span>Pengajuan ini masih menunggu persetujuan Pembina. Logistik belum dapat memberikan keputusan.</span>
        </div>
      )}

      {awaitingLogistics && issues.length > 0 && (
        <Card>
          <h2>Peringatan Ketersediaan</h2>
          {issues.map((issue, idx) => (
            <p className="logistik-error" key={idx}>
              {issue.type === 'ROOM_CONFLICT'
                ? `Ruangan bentrok: ${issue.nama_ruangan || '-'}`
                : `Stok kurang: ${issue.nama_logistik || '-'} (diminta ${issue.diminta}, tersedia ${issue.tersedia})`}
            </p>
          ))}
        </Card>
      )}

      {actionFeedback && <p className="form-feedback" role="status">{actionFeedback}</p>}

      {awaitingLogistics && (
        <div className="logistik-detail-actions">
          <Button disabled={!isAvailable} onClick={() => { setDecision('approve'); setNote(''); setError('') }}><CheckCircle2 size={16} />Terima</Button>
          <Button onClick={() => { setDecision('revision'); setNote(''); setError('') }} variant="secondary">Minta Perbaikan</Button>
          <Button onClick={() => { setDecision('reject'); setNote(''); setError('') }} variant="destructive"><XCircle size={16} />Tolak</Button>
        </div>
      )}

      {item.status_code === 'APPROVED_LOGISTIK' && !item.sbpPublished && (
        <Button onClick={() => setPublishOpen(true)}><FileText size={16} />Terbitkan SBP (PDF)</Button>
      )}

      {item.sbpPublished && (
        <Button className="logistik-request-sbp-print" onClick={() => window.print()} variant="secondary">
          <FileText size={16} />Cetak / Simpan SBP
        </Button>
      )}

      </div>
        </div>
      </section>
      <Modal onClose={() => !submitting && setDecision('')} open={Boolean(decision)} title={decision === 'approve' ? 'Terima pengajuan?' : decision === 'reject' ? 'Tolak pengajuan?' : 'Minta perbaikan?'}>
        <p className="modal-copy">
          {decision === 'approve'
            ? 'Ketersediaan ruangan dan stok akan dikunci dalam transaksi untuk pengajuan ini.'
            : 'Keputusan dan catatan akan dikirim ke Peminjam melalui notifikasi dan email.'}
        </p>
        <label className="form-field">
          <textarea aria-label={decision === 'approve' ? 'Catatan pemeriksaan (opsional)' : 'Catatan pemeriksaan (wajib)'} className="form-control logistik-textarea" maxLength="1000" onChange={(event) => { setNote(event.target.value); setError('') }} placeholder={decision === 'approve' ? 'Catatan pemeriksaan (opsional)' : 'Catatan pemeriksaan (wajib)'} value={note} />
          {error && <small className="form-field__message form-field__message--error">{error}</small>}
        </label>
        <div className="modal-actions">
          <Button disabled={submitting} onClick={() => setDecision('')} variant="secondary">Batal</Button>
          <Button loading={submitting} onClick={commitDecision}>{decision === 'approve' ? 'Terima' : decision === 'reject' ? 'Tolak' : 'Kirim catatan'}</Button>
        </div>
      </Modal>

      <Modal onClose={() => !submitting && setPublishOpen(false)} open={publishOpen} title="Terbitkan SBP resmi?">
        <p className="modal-copy">Sistem akan menghasilkan file PDF Surat Bukti Peminjaman dan mengubah status pengajuan menjadi Dipinjam.</p>
        <div className="modal-actions">
          <Button disabled={submitting} onClick={() => setPublishOpen(false)} variant="secondary">Batal</Button>
          <Button loading={submitting} onClick={publishDocument}>Terbitkan SBP</Button>
        </div>
      </Modal>
      {item.sbpPublished && <div className="logistik-sbpg-print-source sbpg-print-page"><SbpDocument record={item} /></div>}
    </div>
  )
}
