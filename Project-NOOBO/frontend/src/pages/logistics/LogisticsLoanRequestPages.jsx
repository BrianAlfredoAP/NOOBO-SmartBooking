import { useEffect, useState } from 'react'
import { CheckCircle2, ChevronRight, ClipboardList, FileText, Search, ShieldCheck, XCircle } from 'lucide-react'
import { useLocation, useNavigate, useParams } from 'react-router'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Select from '../../components/ui/Select.jsx'
import { formatTimeRange } from '../../utils/time-format.js'
import { isAwaitingLogistics } from '../../utils/logistik-workflow.js'
import { apiGetLogisticsRequestDetail } from '../../api/client.js'
import { BackLink, InfoRows, PageTitle, StatusBadge } from './logisticsShared.jsx'
import { logisticTabs } from './logisticsUtils.js'

export function RequestList({ ctx }) {
  const location = useLocation()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(new URLSearchParams(location.search).get('status') === 'pending' ? 'Menunggu Logistik' : 'Semua')
  const navigate = useNavigate()

  const visible = ctx.requests.filter((item) => (
    `${item.id} ${item.nomor_pengajuan || ''} ${item.event?.name || ''} ${item.borrower?.name || ''}`.toLowerCase().includes(query.toLowerCase())
    && (filter === 'Semua'
      || (filter === 'Menunggu Logistik'
        ? isAwaitingLogistics(item)
        : filter === 'Ditolak'
          ? item.status_code === 'REJECTED_LOGISTIK' || item.status_code === 'REJECTED_PEMBINA' || item.status_code === 'CANCELLED'
          : filter === 'Disetujui'
            ? item.status_code === 'APPROVED_LOGISTIK' || item.status_code === 'ONGOING' || item.status_code === 'RETURN_REPORTED'
            : item.status_code === 'COMPLETED'))
  ))

  return (
    <div className="logistik-page">
      <BackLink to="/logistik" label="Beranda" />
      <PageTitle eyebrow="TRANSAKSI PEMINJAMAN" title="Pengajuan Peminjaman" description="Periksa pengajuan yang masuk dan proses setelah persetujuan Pembina." />
      <label className="workspace-search">
        <Search size={17} />
        <input aria-label="Cari pengajuan" onChange={(event) => setQuery(event.target.value)} placeholder="Cari kegiatan, peminjam, atau nomor" value={query} />
      </label>
      <div className="logistik-status-filter">
        <Select className="logistik-select-control" label="Filter status" onChange={(event) => setFilter(event.target.value)} value={filter}>
          {logisticTabs.map((item) => <option key={item.id} value={item.label}>{item.label}</option>)}
        </Select>
      </div>
      <div className="logistik-list">
        {visible.length ? visible.map((item) => (
          <button className="logistik-request-card" key={item.id} onClick={() => navigate(`/logistik/pengajuan/${item.id}`, { state: { from: '/logistik/pengajuan' } })} type="button">
            <span className="logistik-row-icon"><ClipboardList size={18} /></span>
            <span className="logistik-request-card__body">
              <strong>{item.event?.name}</strong>
              <small>{item.borrower?.name} · {item.nomor_pengajuan || item.id}</small>
              <small>{item.event?.date} · {item.room?.name || 'Ruangan'}</small>
              <small>{item.event?.participants || 0} peserta</small>
              <StatusBadge status={item.status} />
            </span>
            <ChevronRight size={18} />
          </button>
        )) : (
          <Card className="logistik-empty">Tidak ada pengajuan yang sesuai filter.</Card>
        )}
      </div>
    </div>
  )
}

export function RequestDetail({ ctx }) {
  const { id } = useParams()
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
  if (loading && !item) return <div className="logistik-page"><BackLink to={location.state?.from || '/logistik/pengajuan'} /><Card><p>Memuat detail pengajuan…</p></Card></div>
  if (!item) return <div className="logistik-page"><BackLink to={location.state?.from || '/logistik/pengajuan'} /><Card><h2>Pengajuan tidak ditemukan</h2></Card></div>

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

  return (
    <div className="logistik-page">
      <BackLink to={location.state?.from || '/logistik/pengajuan'} />
      <PageTitle eyebrow={`DETAIL PENGAJUAN · ${item.nomor_pengajuan || item.id}`} title={item.event?.name || 'Pengajuan'} description="Pemeriksaan Logistik dilakukan setelah keputusan Pembina." />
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
            ['Lantai', item.room?.floor],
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
        <Button onClick={() => navigate(`/logistik/dokumen/${item.id}`, { state: { from: location.state?.from || '/logistik/pengajuan' } })} variant="secondary">
          <FileText size={16} />Lihat SBP
        </Button>
      )}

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
          <Button disabled={submitting} onClick={commitDecision}>{submitting ? 'Menyimpan…' : decision === 'approve' ? 'Terima' : decision === 'reject' ? 'Tolak' : 'Kirim catatan'}</Button>
        </div>
      </Modal>

      <Modal onClose={() => !submitting && setPublishOpen(false)} open={publishOpen} title="Terbitkan SBP resmi?">
        <p className="modal-copy">Sistem akan menghasilkan file PDF Surat Bukti Peminjaman dan mengubah status pengajuan menjadi Dipinjam.</p>
        <div className="modal-actions">
          <Button disabled={submitting} onClick={() => setPublishOpen(false)} variant="secondary">Batal</Button>
          <Button disabled={submitting} onClick={publishDocument}>{submitting ? 'Menerbitkan…' : 'Terbitkan SBP'}</Button>
        </div>
      </Modal>
    </div>
  )
}
