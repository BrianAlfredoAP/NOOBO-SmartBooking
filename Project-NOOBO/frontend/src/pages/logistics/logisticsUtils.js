export const roomStages = ['Informasi', 'Fasilitas', 'Konfirmasi']
export const inventoryStages = ['Informasi', 'Stok & kondisi', 'Konfirmasi']
export const logisticTabs = [
  { id: 'semua', label: 'Semua' },
  { id: 'pending', label: 'Menunggu Logistik' },
  { id: 'active', label: 'Peminjaman Aktif' },
  { id: 'approved', label: 'Disetujui' },
  { id: 'rejected', label: 'Ditolak' },
  { id: 'done', label: 'Selesai' },
]

export function requestDate(record) {
  return record.event?.endDate || record.event?.date || ''
}

export function formatDashboardDate(value) {
  if (!value) return 'Tanggal belum tersedia'
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}
