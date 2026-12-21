import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Download, Archive } from 'lucide-react'
import { apiDownloadSbpPdf, apiListHistory } from '../../api/client.js'
import Badge from '../../components/ui/Badge.jsx'
import { StatusBadge } from '../logistics/logisticsShared.jsx'
import './history.css'

const statuses = {
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
  EXPIRED: 'Kedaluwarsa',
  REJECTED_PEMBINA: 'Ditolak Pembina',
  REJECTED_LOGISTIK: 'Ditolak Logistik',
}
const limit = 10
const date = value => value ? new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

export default function HistoryPage() {
  const [params, setParams] = useSearchParams()
  const [retry, setRetry] = useState(0)
  const query = params.toString()
  const from = '/peminjam/riwayat' + (query ? '?' + query : '')
  const page = Number(params.get('page')) || 1

  function apply(event) {
    event.preventDefault()
    const next = new URLSearchParams()
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (value.trim()) next.set(key, value.trim())
    }
    setParams(next)
  }

  function go(number) {
    const next = new URLSearchParams(params)
    next.set('page', number)
    setParams(next)
  }

  return (
    <div className="workflow-page archive-page">
      <header className="workflow-heading">
        <p className="eyebrow">ARSIP</p>
        <h1>Riwayat Peminjaman</h1>
        <p className="page-description">Pengajuan yang selesai, ditolak, dibatalkan, atau kedaluwarsa.</p>
      </header>
      <section className="archive-panel">
        <form key={query} onSubmit={apply}>
          <label>Pencarian<input type="search" name="q" placeholder="Kegiatan atau nomor pengajuan" defaultValue={params.get('q') || ''} /></label>
          <label>Status akhir<select name="status" defaultValue={params.get('status') || ''}>
            <option value="">Semua status</option>
            {Object.entries(statuses).map(([code, label]) => <option value={code} key={code}>{label}</option>)}
          </select></label>
          <label>Mulai kegiatan<input type="date" name="from" defaultValue={params.get('from') || ''} onChange={e => { e.target.form.elements.to.min = e.target.value }} /></label>
          <label>Akhir kegiatan<input type="date" name="to" min={params.get('from') || ''} defaultValue={params.get('to') || ''} /></label>
          <button className="archive-apply">Terapkan</button>
          <button type="button" onClick={e => {
            e.currentTarget.form.reset()
            e.currentTarget.form.elements.to.min = ''
            setParams({})
          }}>Reset</button>
        </form>
        <Results key={query + ':' + retry} query={query} page={page} go={go} from={from} retry={() => setRetry(retry + 1)} />
      </section>
    </div>
  )
}

function Results({ query, page, go, from, retry }) {
  const [result, setResult] = useState(null)
  const [failed, setFailed] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    const params = new URLSearchParams(query)
    params.set('limit', limit)
    apiListHistory(params.toString())
      .then(data => { if (active) setResult(data) })
      .catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [query])

  async function download(row) {
    setError('')
    try {
      await apiDownloadSbpPdf(row.id, row.sbp?.nomor_sbp)
    } catch (err) {
      setError(err.message)
    }
  }

  if (failed) return <div className="archive-note" role="alert">Riwayat gagal dimuat. <button onClick={retry}>Coba lagi</button></div>
  if (!result) return <div className="archive-note" role="status">Memuat riwayat…</div>
  const { data, meta } = result
  const total = meta?.total ?? data.length
  return <>
    {error && <p role="alert">{error}</p>}
    {data.length ? <div className="archive-scroll">
      <table aria-label="Riwayat peminjaman">
        <thead><tr><th>Detail kegiatan</th><th>Status &amp; aksi</th></tr></thead>
        <tbody>{data.map(row => (
          <tr key={row.id}>
            <th scope="row">
              <small>{row.nomor_pengajuan || row.id}</small>
              <strong>{row.event?.name}</strong>
              <small>{row.room?.name}</small>
              <small>{date(row.event?.date)}</small>
              {row.sbpg?.waktu_kirim && <small>Laporan dikirim {date(row.sbpg.waktu_kirim)}</small>}
            </th>
            <td>
              <StatusBadge status={row.status} />
              <div className="archive-links">
              <Link to={`/peminjam/pengajuan/${row.id}`} state={{ from }}>Detail</Link>
              {row.sbpPublished && <button title="Unduh SBP" aria-label={`Unduh SBP ${row.nomor_pengajuan}`} onClick={() => download(row)}><Download size={16} /></button>}
              </div>
            </td>
          </tr>
        ))}</tbody>
      </table>
    </div> : <div className="archive-note" role="status"><Archive size={26} /><strong>{query ? 'Tidak ada riwayat yang cocok' : 'Belum ada riwayat'}</strong>{query ? 'Coba ubah atau reset filter.' : 'Pengajuan yang sudah berakhir akan muncul di sini.'}</div>}
    <footer><span>{total} pengajuan</span>
      {total > limit && <><button disabled={page <= 1} onClick={() => go(page - 1)}>Sebelumnya</button>
        {page} / {Math.ceil(total / limit)}
        <button disabled={page * limit >= total} onClick={() => go(page + 1)}>Berikutnya</button></>}
    </footer>
  </>
}

