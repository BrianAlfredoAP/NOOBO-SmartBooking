import Card from '../ui/Card.jsx'

function InfoRows({ rows }) {
  return (
    <dl className="confirmation-details">
      {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '-'}</dd></div>)}
    </dl>
  )
}

function formatIssuedDate(value) {
  if (!value) return '-'
  return new Intl.DateTimeFormat('sv-SE', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
    hourCycle: 'h23',
  }).format(new Date(value))
}

export default function SbpgDocument({ record, sbpg, returnDetails = [] }) {
  const documentNumber = `SBPG-${record.nomor_pengajuan || record.id}`
  const rooms = returnDetails.filter((line) => line.nama_ruangan)
  const logistics = returnDetails.filter((line) => line.nama_logistik)
  const roomEntries = rooms.length
    ? rooms.map((line) => ({ name: line.nama_ruangan, quantity: line.jumlah_dikembalikan, condition: line.kondisi_kembali }))
    : record.room?.name ? [{ name: record.room.name, condition: record.room.condition }] : []
  const supervisorName = record.supervisorName
    || (typeof record.pembina === 'object' ? record.pembina?.nama_pembina : '')

  return (
    <Card className="logistik-document-preview logistik-sbpg-document">
      <header className="logistik-sbpg-document__header">
        <h2>SURAT BUKTI PENGEMBALIAN</h2>
        <p>Nomor: {documentNumber}</p>
        <p>Diterbitkan: {formatIssuedDate(sbpg?.waktu_kirim)}</p>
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
          ['Nama kegiatan', record.event?.name || sbpg?.nama_kegiatan],
          ['Tujuan', record.event?.purpose],
          ['Nomor pengajuan', record.nomor_pengajuan || record.id],
          ['Jadwal', `${record.event?.date || '-'} ${record.event?.startTime || ''} - ${record.event?.endDate || record.event?.date || '-'} ${record.event?.endTime || ''}`],
          ['Jumlah peserta', record.event?.participants],
          ['Pembina', supervisorName],
          ['SBP terkait', record.sbp?.nomor_sbp],
        ]} />
      </section>
      <section className="logistik-sbpg-document__section">
        <h3>Ruangan</h3>
        {roomEntries.length
          ? <ul className="logistik-sbpg-list">{roomEntries.map((room, index) => <li key={`${room.name}-${index}`}>{room.name}{room.quantity ? ` — ${room.quantity} ruangan kembali` : ''}{room.condition ? ` · kondisi ${room.condition}` : ''}</li>)}</ul>
          : <p className="logistik-sbpg-document__empty">Tidak ada ruangan tercatat.</p>}
      </section>
      <section className="logistik-sbpg-document__section">
        <h3>Logistik</h3>
        {logistics.length
          ? <ul className="logistik-sbpg-list">{logistics.map((line, index) => <li key={line.id_detail_pengembalian || index}>{line.nama_logistik} — {line.jumlah_dikembalikan ?? '-'} {line.satuan || 'unit'} kembali ({line.kondisi_kembali || 'kondisi belum dicatat'}){line.catatan ? ` · ${line.catatan}` : ''}</li>)}</ul>
          : <p className="logistik-sbpg-document__empty">Tidak ada logistik tercatat.</p>}
      </section>
      <section className="logistik-sbpg-document__section">
        <h3>Catatan Peminjam</h3>
        <p className="logistik-sbpg-document__note">{sbpg?.catatan_peminjam || '-'}</p>
      </section>
      <p className="logistik-sbpg-document__footer">Dokumen ini memuat laporan pengembalian fasilitas yang disampaikan oleh peminjam.</p>
    </Card>
  )
}
