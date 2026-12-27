import Card from '../ui/Card.jsx'

function issuedDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
    hourCycle: 'h23',
  }).format(date)
}

function InfoRows({ rows }) {
  return <dl className="confirmation-details">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '-'}</dd></div>)}</dl>
}

function dateOnly(value) {
  return value ? String(value).slice(0, 10) : '-'
}

export default function SbpDocument({ record }) {
  const event = record.event || {}
  const room = record.room || {}
  const logistics = Array.isArray(record.logistics) ? record.logistics : []
  const loanDate = `${dateOnly(event.date)} ${event.startTime || ''} - ${dateOnly(event.endDate || event.date)} ${event.endTime || ''}`.trim()
  const supervisor = typeof record.pembina === 'string' ? record.pembina : record.pembina?.nama_pembina || record.supervisorName

  return (
    <Card className="logistik-document-preview logistik-sbpg-document">
      <header className="logistik-sbpg-document__header">
        <h2>SURAT BUKTI PEMINJAMAN</h2>
        <p>Nomor: {record.sbp?.nomor_sbp || `SBP-${record.id}`}</p>
        <p>Diterbitkan: {issuedDate(record.sbp?.tanggal_terbit || record.sbp?.created_at)}</p>
      </header>
      <section className="logistik-sbpg-document__section">
        <h3>Data Peminjam</h3>
        <InfoRows rows={[
          ['Nama', record.borrower?.name],
          ['Email', record.borrower?.email],
          ['WhatsApp', record.borrower?.whatsapp],
        ]} />
      </section>
      <section className="logistik-sbpg-document__section">
        <h3>Informasi Kegiatan</h3>
        <InfoRows rows={[
          ['Nama kegiatan', event.name],
          ['Tujuan', event.purpose],
          ['Nomor pengajuan', record.nomor_pengajuan || record.id],
          ['Jadwal', loanDate],
          ['Jumlah peserta', event.participants],
          ['Pembina', supervisor],
        ]} />
      </section>
      <section className="logistik-sbpg-document__section">
        <h3>Ruangan</h3>
        {room.name ? <ul className="logistik-sbpg-list"><li>{room.name}{room.building ? ` · ${room.building}` : ''}</li></ul> : <p className="logistik-sbpg-document__empty">Tidak ada ruangan tercatat.</p>}
      </section>
      <section className="logistik-sbpg-document__section">
        <h3>Logistik</h3>
        {logistics.length
          ? <ul className="logistik-sbpg-list">{logistics.map((item, index) => <li key={item.id || index}>{item.label || item.name} — {item.quantity ?? 1} {item.unit || 'unit'}</li>)}</ul>
          : <p className="logistik-sbpg-document__empty">Tidak ada logistik tercatat.</p>}
      </section>
      <p className="logistik-sbpg-document__footer">Dokumen ini diterbitkan oleh Logistik Kampus dan wajib dibawa saat penggunaan fasilitas.</p>
    </Card>
  )
}
