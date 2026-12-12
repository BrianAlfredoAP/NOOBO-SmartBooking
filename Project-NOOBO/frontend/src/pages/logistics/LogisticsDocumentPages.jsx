import { useEffect, useState } from 'react'
import { CheckCircle2, ChevronRight, FileText, PackageCheck, Printer, Search } from 'lucide-react'
import { useLocation, useNavigate, useParams } from 'react-router'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Select from '../../components/ui/Select.jsx'
import { apiGetLogisticsReturnDetail } from '../../api/client.js'
import SbpgDocument from '../../components/documents/SbpgDocument.jsx'
import SbpDocument from '../../components/documents/SbpDocument.jsx'
import { BackLink, InfoRows, PageTitle, StatusBadge } from './logisticsShared.jsx'
import { requestDate } from './logisticsUtils.js'

export function DocumentList({ ctx, detail = false }) {
  const navigate = useNavigate()
  const { id } = useParams()
  const location = useLocation()
  const sbpRecords = ctx.requests.filter((item) => item.sbpPublished || item.sbp)
  const sbpgRecords = ctx.requests.filter((item) => Boolean(item.sbpg || item.returned))

  if (detail) {
    const item = sbpRecords.find((value) => String(value.id) === String(id))
    if (!item) {
      return <div className="logistik-page"><BackLink to="/logistik/dokumen" /><Card><h2>Dokumen belum tersedia</h2><p>SBP hanya tersedia setelah persetujuan Pembina & Logistik serta penerbitan SBP.</p></Card></div>
    }
    return (
      <div className="logistik-page sbpg-print-page">
        <BackLink to={location.state?.from || '/logistik/dokumen'} />
        <PageTitle eyebrow="DOKUMEN RESMI" title={item.sbp?.nomor_sbp || `SBP · ${item.id}`} />
        <SbpDocument record={item} />
        <div className="logistik-detail-actions is-single">
          <Button onClick={() => window.print()}><Printer size={16} />Cetak / Simpan PDF</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="logistik-page">
      <BackLink to="/logistik" label="Beranda" />
      <PageTitle eyebrow="ARSIP DOKUMEN" title="Dokumen Peminjaman & Pengembalian" description="Daftar dokumen SBP dan laporan pengembalian SBPG." />
      <section className="logistik-section">
        <div className="logistik-section__title"><h2>SBP · Surat Bukti Peminjaman</h2></div>
        <div className="logistik-list">
          {sbpRecords.length ? sbpRecords.map((item) => (
            <div className="logistik-list-row" key={`sbp-${item.id}`}>
              <span className="logistik-row-icon"><FileText size={18} /></span>
              <span>
                <strong>{item.event?.name}</strong>
                <small>{item.sbp?.nomor_sbp || `SBP-${item.id}`} · {item.room?.name} · {item.event?.date}</small>
                <StatusBadge status="SBP tersedia" />
              </span>
              <Button onClick={() => navigate(`/logistik/dokumen/${item.id}`, { state: { from: '/logistik/dokumen' } })} variant="secondary">Lihat</Button>
            </div>
          )) : (
            <Card className="logistik-empty">Belum ada SBP yang diterbitkan.</Card>
          )}
        </div>
      </section>
      <section className="logistik-section">
        <div className="logistik-section__title"><h2>SBPG · Surat Bukti Pengembalian</h2></div>
        <div className="logistik-list">
          {sbpgRecords.length ? sbpgRecords.map((item) => (
            <div className="logistik-list-row" key={`sbpg-${item.id}`}>
              <span className="logistik-row-icon"><PackageCheck size={18} /></span>
              <span>
                <strong>{item.event?.name}</strong>
                <small>SBPG-{item.nomor_pengajuan || item.id} · {item.borrower?.name}</small>
                <StatusBadge status={item.status_code === 'COMPLETED' ? 'Selesai diperiksa' : 'Menunggu pemeriksaan'} />
              </span>
              <Button onClick={() => navigate(`/logistik/dokumen/sbpg/${item.id}`, { state: { from: '/logistik/dokumen' } })} variant="secondary">Lihat</Button>
            </div>
          )) : (
            <Card className="logistik-empty">Belum ada SBPG yang dikirim Peminjam.</Card>
          )}
        </div>
      </section>
    </div>
  )
}

export function ReturnDocument({ ctx }) {
  const { id } = useParams()
  const location = useLocation()
  const [detail, setDetail] = useState(null)

  useEffect(() => {
    apiGetLogisticsReturnDetail(id).then(setDetail).catch(() => {})
  }, [id])

  const item = detail || ctx.requests.find((entry) => String(entry.id) === String(id))
  if (!item || !item.sbpg) {
    return <div className="logistik-page"><BackLink to="/logistik/dokumen" /><Card><h2>SBPG belum tersedia</h2><p>Laporan pengembalian belum dikirim oleh Peminjam.</p></Card></div>
  }

  return (
    <div className="logistik-page sbpg-print-page">
      <BackLink to={location.state?.from || `/logistik/pemeriksaan/${id}`} />
      <PageTitle eyebrow="DOKUMEN RESMI" title={`SBPG-${item.nomor_pengajuan || item.id}`} />
      <SbpgDocument record={item} sbpg={item.sbpg} returnDetails={item.return_details || []} />
      <div className="logistik-detail-actions is-single">
        <Button onClick={() => window.print()}><Printer size={16} />Cetak / Simpan PDF</Button>
      </div>
    </div>
  )
}

export function ReturnList({ ctx, detail = false }) {
  const navigate = useNavigate()
  const { id } = useParams()
  const location = useLocation()
  const [detailRecord, setDetailRecord] = useState(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [findingType, setFindingType] = useState('')
  const [findingTarget, setFindingTarget] = useState('')
  const [findingQty, setFindingQty] = useState('1')
  const [findingDesc, setFindingDesc] = useState('')
  const [feedback, setFeedback] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [filter, setFilter] = useState('Semua')
  const [query, setQuery] = useState('')

  const loadDetail = async () => {
    if (!detail || !id) return
    setLoading(true)
    try {
      setDetailRecord(await apiGetLogisticsReturnDetail(id))
    } catch {
      setDetailRecord(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!detail || !id) return
    let active = true
    apiGetLogisticsReturnDetail(id)
      .then((data) => {
        if (active) setDetailRecord(data)
      })
      .catch(() => {
        if (active) setDetailRecord(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [detail, id])

  const records = ctx.requests.filter((item) => item.status_code === 'ONGOING' || item.status_code === 'RETURN_REPORTED' || item.status_code === 'COMPLETED')
  const item = (detailRecord && String(detailRecord.id) === String(id) ? detailRecord : null) || records.find((value) => String(value.id) === String(id))

  const inspect = async () => {
    if (!item || submitting) return
    setSubmitting(true)
    setFeedback('')
    try {
      const targetParts = findingTarget ? findingTarget.split(':') : []
      const targetPayload = targetParts[0] === 'log' && targetParts[1]
        ? { id_logistik: Number(targetParts[1]) }
        : targetParts[0] === 'room' && targetParts[1]
          ? { id_ruangan: Number(targetParts[1]) }
          : {}
      const temuan = findingType && findingDesc.trim()
        ? [{
            ...targetPayload,
            jenis_temuan: findingType,
            jumlah: Math.max(1, Number(findingQty) || 1),
            deskripsi: findingDesc.trim(),
          }]
        : []
      await ctx.submitInspection(item.id, {
        catatan: message.trim() || undefined,
        ...(temuan.length ? { temuan } : {}),
      })
      setConfirmOpen(false)
      setFeedback('Pemeriksaan pengembalian selesai dan alokasi telah dilepas.')
      await loadDetail()
    } catch (error) {
      setConfirmOpen(false)
      setFeedback(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (detail) {
    if (loading && !item) return <div className="logistik-page"><BackLink to="/logistik/pengembalian" /><Card><p>Memuat data pemeriksaan…</p></Card></div>
    if (!item) return <div className="logistik-page"><BackLink to="/logistik/pengembalian" /><Card><h2>Transaksi tidak ditemukan</h2></Card></div>
    const hasReport = Boolean(item.sbpg)
    const isCompleted = item.status_code === 'COMPLETED'
    const returnDetails = item.return_details || []
    const targetOptions = [
      ...(item.allocations?.items || item.logistics || []).map((l) => ({
        value: `log:${l.id_logistik ?? l.id}`,
        label: `${l.nama_logistik ?? l.label} (${l.jumlah_dialokasikan ?? l.quantity ?? 1} ${l.satuan ?? l.unit ?? 'unit'})`,
      })),
      ...(item.allocations?.rooms || (item.room ? [{ id_ruangan: item.room.id, nama_ruangan: item.room.name }] : [])).map((r) => ({
        value: `room:${r.id_ruangan}`,
        label: `Ruangan: ${r.nama_ruangan}`,
      })),
    ]
    const inspectionHasil = item.inspection?.hasil
    const inspectionTemuan = item.inspection?.temuan || []

    return (
      <div className="logistik-page logistik-inspection-page">
        <BackLink to={location.state?.from || '/logistik/pengembalian'} />
        <PageTitle eyebrow="PEMERIKSAAN PENGEMBALIAN" title={item.event?.name} description={`Transaksi ${item.nomor_pengajuan || item.id}`} />
        <Card className="logistik-inspection-summary">
          <div className="logistik-inspection-card-heading">
            <h2>Jadwal &amp; pengembalian</h2>
            <StatusBadge status={item.status} />
          </div>
          <InfoRows rows={[
            ['Peminjam', item.borrower?.name],
            ['Kegiatan selesai', `${requestDate(item)} ${item.event?.endTime || ''} WIB`],
            ['Waktu kirim SBPG', item.sbpg?.waktu_kirim ? new Date(item.sbpg.waktu_kirim).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }) + ' WIB' : 'Belum dikirim'],
            ['Ketepatan waktu', item.sbpg?.status_ketepatan_waktu === 'TERLAMBAT' ? 'Terlambat' : item.sbpg?.status_ketepatan_waktu === 'TEPAT_WAKTU' ? 'Tepat waktu' : '-'],
          ]} />
        </Card>

        {!hasReport ? (
          <div className="logistik-notice">
            <PackageCheck size={18} />
            <span>Peminjam belum mengirim laporan SBPG. Pemeriksaan dapat dilakukan setelah SBPG diterima.</span>
          </div>
        ) : (
          <>
            <Card className="logistik-inspection-report">
              <div className="logistik-inspection-card-heading">
                <h2>Rincian barang kembali</h2>
              </div>
              {returnDetails.length ? (
                <div className="logistik-return-lines">
                  {returnDetails.map((line, index) => (
                    <div className="logistik-return-line" key={line.id_detail_pengembalian || index}>
                      <div className="logistik-return-line__heading">
                        <strong>{line.nama_ruangan
                          ? `Ruangan: ${line.nama_ruangan}`
                          : line.nama_logistik
                            ? line.nama_logistik
                            : line.id_alokasi_ruangan
                              ? 'Ruangan'
                              : `Item Alokasi #${line.id_alokasi_logistik}`}</strong>
                        <span className="logistik-return-condition">
                          {line.kondisi_kembali || 'Kondisi belum diisi'}
                        </span>
                      </div>
                      <div className="logistik-return-line__quantities">
                        <span><small>Jumlah dipinjam</small><strong>{line.jumlah_dipinjam ?? '-'} {line.satuan || (line.nama_ruangan ? 'ruangan' : 'unit')}</strong></span>
                        <span><small>Jumlah kembali</small><strong>{line.jumlah_dikembalikan ?? '-'} {line.satuan || (line.nama_ruangan ? 'ruangan' : 'unit')}</strong></span>
                      </div>
                      {line.catatan && <p className="logistik-return-line__note">{line.catatan}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <p>Laporan pengembalian telah diterima.</p>
              )}
              <div className="logistik-borrower-note"><span>Catatan peminjam</span><p>{item.sbpg?.catatan_peminjam || 'Tidak ada catatan.'}</p></div>
            </Card>
            {inspectionHasil && (
              <Card className="logistik-inspection-history">
                <div className="logistik-inspection-card-heading">
                  <h2>Hasil pemeriksaan</h2>
                </div>
                <InfoRows rows={[
                  ['Status pemeriksaan', inspectionHasil.status_pemeriksaan],
                  ['Catatan pemeriksa', inspectionHasil.catatan || 'Tidak ada catatan'],
                  ['Temuan', inspectionTemuan.length
                    ? inspectionTemuan.map((t) => `${t.nama_logistik || t.nama_ruangan || 'Fasilitas'}: ${t.jenis_temuan} (${t.jumlah}) — ${t.deskripsi}`).join('; ')
                    : 'Tidak ada temuan kerusakan/kehilangan'],
                ]} />
              </Card>
            )}
            <Button className="logistik-inspection-document-button" onClick={() => navigate(`/logistik/dokumen/sbpg/${item.id}`, { state: { from: location.pathname } })} variant="secondary">
              <FileText size={16} />Lihat SBPG
            </Button>
            {!isCompleted && (
              <Card className="logistik-inspection-form">
                <div className="logistik-inspection-card-heading">
                  <h2>Catat hasil pemeriksaan</h2>
                </div>
                <p className="logistik-inspection-form-intro">Periksa jumlah dan kondisi fasilitas yang dikembalikan. Catat temuan jika ada.</p>
                  <label className="form-field">
                    <textarea aria-label="Catatan pemeriksaan Logistik" className="form-control logistik-textarea" maxLength="1000" onChange={(event) => { setMessage(event.target.value); setFeedback('') }} placeholder="Catatan pemeriksaan Logistik" value={message} />
                  </label>
                  <label className="form-field">
                    <span className="form-field__label">Temuan kerusakan/kehilangan (opsional)</span>
                    <select className="form-control" onChange={(e) => setFindingType(e.target.value)} value={findingType}>
                      <option value="">Tidak ada temuan (Semua OK)</option>
                      <option value="DAMAGED">Rusak (DAMAGED)</option>
                      <option value="LOST">Hilang (LOST)</option>
                      <option value="INCOMPLETE">Tidak Lengkap (INCOMPLETE)</option>
                    </select>
                  </label>
                  {findingType && (
                    <>
                      <label className="form-field">
                        <span className="form-field__label">Fasilitas terkait temuan</span>
                        <select className="form-control" onChange={(e) => setFindingTarget(e.target.value)} value={findingTarget}>
                          <option value="">Pilih barang atau ruangan</option>
                          {targetOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                        </select>
                      </label>
                      <Input aria-label="Jumlah item temuan" min="1" onChange={(e) => setFindingQty(e.target.value)} placeholder="Jumlah item temuan" type="number" value={findingQty} />
                      <label className="form-field">
                        <textarea aria-label="Deskripsi temuan" className="form-control logistik-textarea" maxLength="1000" onChange={(e) => setFindingDesc(e.target.value)} placeholder="Deskripsi temuan" value={findingDesc} />
                      </label>
                    </>
                  )}
                {feedback && <p className="form-feedback" role="status">{feedback}</p>}
                <Button className="logistik-inspection-submit" disabled={submitting} onClick={() => setConfirmOpen(true)}>
                  <CheckCircle2 size={16} />{submitting ? 'Menyimpan…' : 'Selesaikan Pemeriksaan'}
                </Button>
              </Card>
            )}
            {isCompleted && feedback && <p className="form-feedback" role="status">{feedback}</p>}
            <Modal open={confirmOpen} onClose={() => !submitting && setConfirmOpen(false)} title="Konfirmasi pemeriksaan">
              <p className="modal-copy">Alokasi ruangan dan logistik akan dilepas dan transaksi ditandai Selesai.</p>
              <div className="modal-actions">
                <Button disabled={submitting} onClick={() => setConfirmOpen(false)} variant="secondary">Kembali</Button>
                <Button disabled={submitting} onClick={inspect}>{submitting ? 'Menyimpan…' : 'Konfirmasi'}</Button>
              </div>
            </Modal>
          </>
        )}
      </div>
    )
  }

  const shown = records.filter((value) => (
    `${value.id} ${value.nomor_pengajuan || ''} ${value.event?.name || ''} ${value.borrower?.name || ''}`.toLowerCase().includes(query.toLowerCase())
    && (filter === 'Semua'
      || (filter === 'Menunggu laporan'
        ? value.status_code === 'ONGOING'
        : filter === 'Menunggu pemeriksaan'
          ? value.status_code === 'RETURN_REPORTED'
          : value.status_code === 'COMPLETED'))
  ))

  return (
    <div className="logistik-page logistik-returns-page">
      <BackLink to="/logistik" label="Beranda" />
      <PageTitle eyebrow="FASILITAS KEMBALI" title="Pemeriksaan & Pengembalian" description="Tinjau laporan SBPG dan catat hasil pemeriksaan fasilitas." />
      <label className="workspace-search">
        <Search size={17} />
        <input aria-label="Cari transaksi pengembalian" onChange={(event) => setQuery(event.target.value)} placeholder="Cari nomor, kegiatan, atau peminjam" value={query} />
      </label>
      <div className="logistik-status-filter">
        <Select className="logistik-select-control" label="Filter status" onChange={(event) => setFilter(event.target.value)} value={filter}>
          {['Semua', 'Menunggu laporan', 'Menunggu pemeriksaan', 'Selesai'].map((value) => <option key={value}>{value}</option>)}
        </Select>
      </div>
      <div className="logistik-list">
        {shown.map((value) => (
          <button className="logistik-request-card" key={value.id} onClick={() => navigate(`/logistik/pengembalian/${value.id}`, { state: { from: '/logistik/pengembalian' } })} type="button">
            <span className="logistik-row-icon"><PackageCheck size={18} /></span>
            <span className="logistik-request-card__body">
              <strong>{value.event?.name}</strong>
              <small>{value.nomor_pengajuan || value.id} · {value.event?.date} · {value.borrower?.name}</small>
              <StatusBadge status={value.status_code === 'COMPLETED' ? 'Selesai' : value.status_code === 'RETURN_REPORTED' ? 'Menunggu pemeriksaan' : 'Menunggu laporan peminjam'} />
            </span>
            <ChevronRight size={18} />
          </button>
        ))}
      </div>
      {!shown.length && <Card className="logistik-empty">Tidak ada transaksi pada filter ini.</Card>}
    </div>
  )
}
