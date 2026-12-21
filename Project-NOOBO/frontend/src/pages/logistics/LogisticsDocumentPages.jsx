import { useEffect, useRef, useState } from 'react'
import { FileText, PackageCheck, Printer, Search, X } from 'lucide-react'
import LineChevron from '../../components/ui/LineChevron.jsx'
import { useLocation, useNavigate, useParams } from 'react-router'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Modal from '../../components/ui/Modal.jsx'
import FilterDropdown from '../../components/ui/FilterDropdown.jsx'
import { apiGetLogisticsReturnDetail } from '../../api/client.js'
import SbpgDocument from '../../components/documents/SbpgDocument.jsx'
import SbpDocument from '../../components/documents/SbpDocument.jsx'
import { InfoRows, PageTitle, StatusBadge } from './logisticsShared.jsx'
import { requestDate } from './logisticsUtils.js'

/* ── FindingForm — isolated per-item form with its own local state ── */
function FindingForm({ onAdd, targetLabel }) {
  const [type, setType] = useState('')
  const [qty, setQty] = useState('1')
  const [desc, setDesc] = useState('')
  const [error, setError] = useState('')
  const descRef = useRef(null)

  const handleAdd = () => {
    if (!type) { setError('Pilih jenis temuan.'); return }
    if (!desc.trim()) { setError('Deskripsi wajib diisi.'); descRef.current?.focus(); return }
    onAdd({ type, qty, desc: desc.trim() })
    setType(''); setQty('1'); setDesc(''); setError('')
  }

  return (
    <div className="logistik-inline-finding-form">
      <div className="logistik-inline-finding-form__row">
        <select
          className="form-control"
          onChange={(e) => { setType(e.target.value); setError('') }}
          value={type}
        >
          <option value="">Kondisi / temuan…</option>
          <option value="DAMAGED">Rusak</option>
          <option value="LOST">Hilang</option>
          <option value="INCOMPLETE">Tidak Lengkap</option>
        </select>
        <Input
          aria-label="Jumlah"
          min="1"
          onChange={(e) => setQty(e.target.value)}
          placeholder="Jml"
          style={{ width: '64px' }}
          type="number"
          value={qty}
        />
        <button className="logistik-inline-finding-form__add" onClick={handleAdd} type="button">
          Tambah
        </button>
      </div>
      <textarea
        aria-label={`Deskripsi temuan untuk ${targetLabel}`}
        className="form-control logistik-textarea"
        maxLength="500"
        onChange={(e) => { setDesc(e.target.value); setError('') }}
        placeholder="Deskripsi temuan…"
        ref={descRef}
        rows={2}
        value={desc}
      />
      {error && <p className="form-feedback form-feedback--error" role="alert">{error}</p>}
    </div>
  )
}

export function DocumentList({ ctx, detail = false }) {
  const navigate = useNavigate()
  const { id } = useParams()
  const location = useLocation()
  const navigateToDocument = (path, state) => {
    const isSbpg = path.includes('/sbpg/')
    const root = document.documentElement
    if (isSbpg) root.classList.add('logistik-transition-bottom')
    navigate(path, { state, viewTransition: typeof document.startViewTransition === 'function' })
    if (isSbpg) window.setTimeout(() => root.classList.remove('logistik-transition-bottom'), 500)
  }
  const sbpRecords = ctx.requests.filter((item) => item.sbpPublished || item.sbp)
  const sbpgRecords = ctx.requests.filter((item) => Boolean(item.sbpg || item.returned))

  if (detail) {
    const item = sbpRecords.find((value) => String(value.id) === String(id))
    if (!item) {
      return <div className="logistik-page"><Card><h2>Dokumen belum tersedia</h2><p>SBP hanya tersedia setelah persetujuan Pembina & Logistik serta penerbitan SBP.</p></Card></div>
    }
    return (
      <div className="logistik-page sbpg-print-page">
        <SbpDocument record={item} />
        <div className="logistik-detail-actions is-single">
          <Button onClick={() => window.print()}><Printer size={16} />Cetak / Simpan PDF</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="logistik-page">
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
              <Button onClick={() => navigateToDocument(`/logistik/dokumen/${item.id}`, { from: '/logistik/dokumen' })} variant="secondary">Lihat</Button>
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
              <Button onClick={() => navigateToDocument(`/logistik/dokumen/sbpg/${item.id}`, { from: '/logistik/dokumen' })} variant="secondary">Lihat</Button>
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
  const [detail, setDetail] = useState(null)

  useEffect(() => {
    apiGetLogisticsReturnDetail(id).then(setDetail).catch(() => {})
  }, [id])

  const item = detail || ctx.requests.find((entry) => String(entry.id) === String(id))
  if (!item || !item.sbpg) {
    return <div className="logistik-page"><Card><h2>SBPG belum tersedia</h2><p>Laporan pengembalian belum dikirim oleh Peminjam.</p></Card></div>
  }

  return (
    <div className="logistik-page sbpg-print-page">
      <SbpgDocument record={item} sbpg={item.sbpg} returnDetails={item.return_details || []} />
      <div className="logistik-detail-actions is-single">
        <Button onClick={() => window.print()}><Printer size={16} />Cetak / Simpan PDF</Button>
      </div>
    </div>
  )
}

export function ReturnList({ ctx, detail = false, background = null, requestId = null, onClose = null, renderUnderlay = true }) {
  const navigate = useNavigate()
  const routeParams = useParams()
  const id = requestId || routeParams.id
  const location = useLocation()
  const rooms = ctx.rooms || []
  const [selectedId, setSelectedId] = useState(null)
  const [detailRecord, setDetailRecord] = useState(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [findings, setFindings] = useState([])            // accumulated list
  const [draftError, setDraftError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  // track which item is currently being inspected (index into targetOptions)
  const [currentItemIdx, setCurrentItemIdx] = useState(0)
  const [filter, setFilter] = useState(() => {
    if (background?.filter) return background.filter
    const status = new URLSearchParams(location.search).get('status')
    return status === 'active' ? 'Peminjaman aktif' : status === 'inspection' ? 'Menunggu pemeriksaan' : 'Semua'
  })
  const [query, setQuery] = useState(background?.query || '')

  useEffect(() => {
    if (background) return
    const status = new URLSearchParams(location.search).get('status')
    setFilter(status === 'active' ? 'Peminjaman aktif' : status === 'inspection' ? 'Menunggu pemeriksaan' : 'Semua')
  }, [background, location.search])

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
  const requestPhoto = (request) => {
    const room = request.room || request.allocations?.rooms?.[0]
    if (room?.photo || room?.foto) return room.photo || room.foto
    const roomId = room?.id || room?.id_ruangan
    const roomName = room?.name || room?.nama_ruangan
    return rooms.find((candidate) =>
      (roomId && String(candidate.id) === String(roomId)) || (roomName && candidate.name === roomName)
    )?.photo || ''
  }
  const item = (detailRecord && String(detailRecord.id) === String(id) ? detailRecord : null) || records.find((value) => String(value.id) === String(id))

  const inspect = async () => {
    if (!item || submitting) return
    setSubmitting(true)
    setFeedback('')
    try {
      const temuan = findings.map((f) => {
        const parts = f.target ? f.target.split(':') : []
        const targetPayload = parts[0] === 'log' && parts[1]
          ? { id_logistik: Number(parts[1]) }
          : parts[0] === 'room' && parts[1]
            ? { id_ruangan: Number(parts[1]) }
            : {}
        return {
          ...targetPayload,
          jenis_temuan: f.type,
          jumlah: Math.max(1, Number(f.qty) || 1),
          deskripsi: f.desc,
        }
      })
      await ctx.submitInspection(item.id, {
        catatan: message.trim() || undefined,
        ...(temuan.length ? { temuan } : {}),
      })
      setConfirmOpen(false)
      setFeedback('Pemeriksaan pengembalian selesai dan alokasi telah dilepas.')
      setFindings([])
      setMessage('')
      await loadDetail()
    } catch (error) {
      setConfirmOpen(false)
      setFeedback(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (detail) {
    if (loading && !item) return <div className="logistik-page"><Card><p>Memuat data pemeriksaan…</p></Card></div>
    if (!item) return <div className="logistik-page"><Card><h2>Transaksi tidak ditemukan</h2></Card></div>
    const closeDetail = () => {
      if (onClose) {
        onClose()
        return
      }
      navigate(location.state?.from || (location.pathname.startsWith('/logistik/pemeriksaan') ? '/logistik/pemeriksaan' : '/logistik/pengembalian'), { viewTransition: false })
    }
    const hasReport = Boolean(item.sbpg || item.returned || item.status_code === 'RETURN_REPORTED' || item.status_code === 'COMPLETED')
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
      <div className="logistik-return-sheet-overlay">
        {renderUnderlay && <div aria-hidden="true" className="logistik-return-sheet-underlay" style={{ '--underlay-scroll-y': `${location.state?.background?.scrollY || 0}px` }}><ReturnList background={location.state?.background} ctx={ctx} /></div>}
        <button aria-label="Tutup detail pemeriksaan" className="logistik-return-sheet-backdrop" onClick={closeDetail} onWheel={(event) => event.preventDefault()} type="button" />
        <section aria-label="Detail pemeriksaan" aria-modal="true" className="logistik-return-sheet" role="dialog">
          <header className="logistik-return-sheet__header">
            <h1>Detail Pemeriksaan</h1>
            <button aria-label="Tutup" className="logistik-return-sheet__close" onClick={closeDetail} type="button"><X size={23} /></button>
          </header>
          <div className="logistik-return-sheet__content">
        <div className="logistik-page logistik-inspection-page">
        <Card className="logistik-inspection-summary">
          <div className="logistik-inspection-card-heading">
            <h2>Jadwal &amp; pengembalian</h2>
            <StatusBadge status={item.status} />
          </div>
          <InfoRows rows={[
            ['Kegiatan', item.event?.name],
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
                  {returnDetails.map((line, index) => {
                    const lineKey = line.id_detail_pengembalian || index
                    const targetValue = line.id_alokasi_logistik
                      ? `log:${line.id_alokasi_logistik}`
                      : line.id_alokasi_ruangan
                        ? `room:${line.id_alokasi_ruangan}`
                        : `line:${index}`
                    const lineName = line.nama_ruangan
                      ? `Ruangan: ${line.nama_ruangan}`
                      : line.nama_logistik || `Item #${index + 1}`
                    const lineFindings = findings.filter((f) => f.target === targetValue)
                    const isActive = currentItemIdx === lineKey

                    return (
                      <div
                        className={`logistik-return-line${isActive ? ' is-inspecting' : ''}${lineFindings.length ? ' has-findings' : ''}`}
                        key={lineKey}
                      >
                        {/* ── Baris data dari peminjam ── */}
                        <div className="logistik-return-line__heading">
                          <strong>{lineName}</strong>
                          <span className="logistik-return-condition">
                            {line.kondisi_kembali || 'Kondisi belum diisi'}
                          </span>
                        </div>
                        <div className="logistik-return-line__quantities">
                          <span>
                            <small>Dipinjam</small>
                            <strong>{line.jumlah_dipinjam ?? '-'} {line.satuan || (line.nama_ruangan ? 'ruangan' : 'unit')}</strong>
                          </span>
                          <span>
                            <small>Dikembalikan</small>
                            <strong>{line.jumlah_dikembalikan ?? '-'} {line.satuan || (line.nama_ruangan ? 'ruangan' : 'unit')}</strong>
                          </span>
                        </div>
                        {line.catatan && <p className="logistik-return-line__note">{line.catatan}</p>}

                        {/* ── Temuan yang sudah dicatat untuk baris ini ── */}
                        {lineFindings.length > 0 && (
                          <ul className="logistik-finding-list">
                            {lineFindings.map((f, fi) => (
                              <li className="logistik-finding-list__item" key={fi}>
                                <span className={`logistik-finding-type logistik-finding-type--${f.type.toLowerCase()}`}>
                                  {f.type}
                                </span>
                                <span className="logistik-finding-desc">{f.qty} unit — {f.desc}</span>
                                <button
                                  aria-label="Hapus temuan"
                                  className="logistik-finding-remove"
                                  onClick={() => setFindings((prev) => {
                                    let count = -1
                                    return prev.filter((x) => {
                                      if (x.target !== targetValue) return true
                                      count++
                                      return count !== fi
                                    })
                                  })}
                                  type="button"
                                >
                                  ✕
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}

                        {/* ── Toggle form temuan per baris ── */}
                        {!isCompleted && (
                          isActive ? (
                            <div className="logistik-return-line__inspect-wrap">
                              <FindingForm
                                onAdd={(finding) => setFindings((prev) => [...prev, { target: targetValue, ...finding }])}
                                targetLabel={lineName}
                              />
                              <button
                                className="logistik-return-line__inspect-toggle is-cancel"
                                onClick={() => setCurrentItemIdx(-1)}
                                type="button"
                              >
                                Tutup
                              </button>
                            </div>
                          ) : (
                            <button
                              className="logistik-return-line__inspect-toggle"
                              onClick={() => setCurrentItemIdx(lineKey)}
                              type="button"
                            >
                              {lineFindings.length ? 'Tambah temuan lagi' : 'Catat temuan'}
                            </button>
                          )
                        )}
                      </div>
                    )
                  })}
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
            {!isCompleted && (
              <Card className="logistik-inspection-form">
                <div className="logistik-inspection-card-heading">
                  <h2>Selesaikan pemeriksaan</h2>
                </div>

                {findings.length > 0 && (
                  <div className="logistik-findings-summary">
                    <p className="logistik-findings-summary__title">{findings.length} temuan tercatat</p>
                    <ul>
                      {findings.map((f, i) => {
                        const opt = targetOptions.find((o) => o.value === f.target)
                        const lineName = returnDetails.find((l, idx) => {
                          const tv = l.id_alokasi_logistik ? `log:${l.id_alokasi_logistik}` : l.id_alokasi_ruangan ? `room:${l.id_alokasi_ruangan}` : `line:${idx}`
                          return tv === f.target
                        })
                        const label = opt?.label || (lineName?.nama_logistik || lineName?.nama_ruangan) || f.target
                        return (
                          <li key={i}>
                            <strong>{label}</strong> — {f.type} · {f.qty} unit · {f.desc}
                            <button
                              aria-label="Hapus"
                              className="logistik-finding-remove"
                              onClick={() => setFindings((prev) => prev.filter((_, idx) => idx !== i))}
                              type="button"
                            >✕</button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}

                <label className="form-field">
                  <span className="form-field__label">Catatan umum pemeriksaan (opsional)</span>
                  <textarea
                    aria-label="Catatan pemeriksaan Logistik"
                    className="form-control logistik-textarea"
                    maxLength="1000"
                    onChange={(event) => { setMessage(event.target.value); setFeedback('') }}
                    placeholder="Catatan keseluruhan untuk laporan pemeriksaan…"
                    value={message}
                  />
                </label>

                {feedback && <p className="form-feedback" role="status">{feedback}</p>}

                <Button
                  className="logistik-inspection-submit"
                  disabled={submitting}
                  onClick={() => setConfirmOpen(true)}
                >
                  {submitting ? 'Menyimpan…' : 'Selesaikan Pemeriksaan'}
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
          <footer className="logistik-return-sheet__footer">
            <Button className="logistik-inspection-document-button" disabled={!hasReport} onClick={() => window.print()} variant="secondary">
              <Printer size={16} />Cetak / Simpan SBPG
            </Button>
            {!hasReport && <small>SBPG belum tersedia untuk pengajuan ini.</small>}
          </footer>
          </div>
        </section>
        {hasReport && <div className="logistik-sbpg-print-source sbpg-print-page"><SbpgDocument record={item} sbpg={item.sbpg} returnDetails={returnDetails} /></div>}
      </div>
    )
  }

  const shown = records.filter((value) => (
    `${value.id} ${value.nomor_pengajuan || ''} ${value.event?.name || ''} ${value.borrower?.name || ''}`.toLowerCase().includes(query.toLowerCase())
    && (filter === 'Semua'
      || (filter === 'Peminjaman aktif'
        ? value.status_code === 'ONGOING'
        : filter === 'Menunggu laporan'
        ? value.status_code === 'ONGOING'
        : filter === 'Menunggu pemeriksaan'
          ? value.status_code === 'RETURN_REPORTED'
          : value.status_code === 'COMPLETED'))
  ))

  return (
    <>
    <div className="logistik-page logistik-returns-page">
      <header className="workflow-heading logistik-data-home__heading"><h1>Pemeriksaan &amp; Pengembalian</h1></header>
      <label className="workspace-search">
        <Search size={17} />
        <input aria-label="Cari transaksi pengembalian" onChange={(event) => setQuery(event.target.value)} placeholder="Cari nomor, kegiatan, atau peminjam" value={query} />
      </label>
      <FilterDropdown label="Filter status" onChange={setFilter} options={['Semua', 'Peminjaman aktif', 'Menunggu laporan', 'Menunggu pemeriksaan', 'Selesai']} value={filter} />
      <div className="logistik-list">
        {shown.map((value) => (
          <button className="logistik-request-card" key={value.id} onClick={() => setSelectedId(value.id)} type="button">
            <span className="logistik-home-card-photo">
              {requestPhoto(value) ? <img alt="" loading="lazy" src={requestPhoto(value)} /> : <Building2 aria-hidden="true" size={26} />}
            </span>
            <span className="logistik-request-card__body">
              <strong>{value.event?.name}</strong>
              <small>{value.nomor_pengajuan || value.id} · {value.event?.date} · {value.borrower?.name || 'Peminjam'}</small>
              <StatusBadge status={value.status_code === 'COMPLETED' ? 'Selesai' : value.status_code === 'RETURN_REPORTED' ? 'Menunggu pemeriksaan' : 'Menunggu laporan peminjam'} />
            </span>
            <LineChevron className="logistik-chevron" />
          </button>
        ))}
      </div>
      {!shown.length && <p className="logistik-filter-empty">Tidak ada transaksi pada filter ini.</p>}
    </div>
    {selectedId && <ReturnList ctx={ctx} detail onClose={() => setSelectedId(null)} renderUnderlay={false} requestId={selectedId} />}
    </>
  )
}
