import { jsPDF } from 'jspdf'
import { formatTimeRange } from './time-format.js'

export function buildSimulatedApplicationPdf({ fsk, room, logistics, supervisorEmail }) {
  const pdf = new jsPDF({ format: 'a4', unit: 'mm' })
  pdf.setProperties({ title: 'Draf surat pengajuan peminjaman' })
  const left = 24
  const width = 162
  let y = 25

  function write(value, { x = left, bold = false, size = 11 } = {}) {
    pdf.setFont('times', bold ? 'bold' : 'normal')
    pdf.setFontSize(size)
    const lines = pdf.splitTextToSize(String(value ?? ''), width - (x - left))
    for (const line of lines) {
      if (y > 268) {
        pdf.addPage()
        y = 25
      }
      pdf.text(line, x, y)
      y += size * 0.5
    }
  }

  function field(label, value) {
    if (y > 268) {
      pdf.addPage()
      y = 25
    }
    pdf.setFont('times', 'normal')
    pdf.setFontSize(11)
    pdf.text(label, left, y)
    pdf.text(':', left + 34, y)
    write(value, { x: left + 40 })
    y += 1
  }

  write('Surat Pengajuan Peminjaman', { bold: true, size: 18 })
  write('Draf simulasi - bukan dokumen resmi', { size: 10 })
  pdf.setLineWidth(0.25)
  pdf.line(left, y, left + width, y)
  y += 12
  write('Yth. Pembina Kegiatan')
  if (supervisorEmail) write(supervisorEmail)
  y += 4
  write('Dengan hormat,')
  write('Kami mengajukan permohonan peminjaman ruangan dan perlengkapan untuk kegiatan berikut.')
  y += 4
  field('Nama kegiatan', fsk.eventName)
  field('Tujuan', fsk.purpose)
  const dates = [fsk.date]
  if (fsk.endDate && fsk.endDate !== fsk.date) dates.push(fsk.endDate)
  field('Tanggal', dates.join(' s.d. '))
  field('Waktu', formatTimeRange(fsk.startTime, fsk.endTime))
  field('Jumlah peserta', fsk.participants + ' orang')
  field('Ruangan', room.name)
  field('Lokasi', room.building)
  field('Kapasitas', room.capacity + ' orang')
  y += 3
  write('Perlengkapan yang diajukan', { bold: true })
  if (!logistics.length) write('Tidak ada perlengkapan tambahan.')
  logistics.forEach(({ label, quantity, unit }, index) => {
    write((index + 1) + '. ' + label + ' - ' + quantity + ' ' + unit)
  })
  y += 5
  write('Demikian permohonan ini kami sampaikan. Terima kasih atas pertimbangan Bapak/Ibu.')
  y += 6
  write('Hormat kami,')
  write(fsk.borrowerName, { bold: true })
  write(fsk.organization)
  if (fsk.whatsapp) write('WhatsApp: ' + fsk.whatsapp)

  const pages = pdf.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page)
    pdf.setFont('times', 'normal')
    pdf.setFontSize(9)
    pdf.text('NOOBO-SIM-DRAFT', left, 282)
    pdf.text(page + ' / ' + pages, left + width, 282, { align: 'right' })
  }
  return pdf.output('blob')
}

export function simulatedDocumentFileName() {
  return 'NOOBO-Draf-Surat-Pengajuan-Peminjaman.pdf'
}
