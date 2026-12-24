import { useEffect, useRef, useState } from 'react'
import { Bell, Boxes, Building2, CalendarDays, ClipboardCheck, Clock3, ImagePlus, Loader2, MapPin, Package, Plus, Search, Trash2, X } from 'lucide-react'
import LineChevron from '../../components/ui/LineChevron.jsx'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Modal from '../../components/ui/Modal.jsx'
import FilterDropdown from '../../components/ui/FilterDropdown.jsx'
import { prefersReducedMotion } from '../../components/ui/motion-origin.js'
import StageProgress from '../../components/common/StageProgress.jsx'
import { InfoRows, PageTitle, StatusBadge } from './logisticsShared.jsx'
import { formatDashboardDate, inventoryStages, roomStages } from './logisticsUtils.js'

function SleepyCalendarIllustration() {
  return (
    <svg aria-hidden="true" className="logistik-sleepy-calendar" fill="none" viewBox="0 0 132 92">
      <circle cx="73" cy="50" r="35" fill="#eaf3fb" />
      <path d="m91 27 12 8 10 39-13 4-9-7V27Z" fill="#e3eef9" stroke="#2864a3" strokeLinejoin="round" strokeWidth="2.5" />
      <path d="m35 29 54-3q5 0 6 5l8 39q1 6-5 7l-60 4q-6 0-7-6l-3-39q0-6 7-7Z" fill="#fff" stroke="#2864a3" strokeLinejoin="round" strokeWidth="2.5" />
      <path d="m35 29 54-3q5 0 6 5l2 10-63 3-2-8q-1-6 3-7Z" fill="#dceafb" stroke="#2864a3" strokeLinejoin="round" strokeWidth="2.5" />
      <path d="m46 21 1 10M77 19l1 10" stroke="#2864a3" strokeLinecap="round" strokeWidth="3" />
      <path d="M48 54q6 6 12-1M68 52q6 6 12-1" stroke="#2864a3" strokeLinecap="round" strokeWidth="3.5" />
      <circle cx="64" cy="65" r="2.7" fill="#2864a3" />
      <path d="m11 29 13-1-12 13h13M22 54l9-.5-8 9h10" stroke="#2864a3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" />
    </svg>
  )
}

export function Dashboard({ ctx }) {
  const { rooms, inventory, requests, dataError, notificationCount = 0 } = ctx
  const scheduleRef = useRef(null)
  const [activeScheduleIndex, setActiveScheduleIndex] = useState(0)
  const pendingInspection = requests.filter((request) => request.status_code === 'RETURN_REPORTED')
  const activeLoans = requests.filter((request) => request.status_code === 'ONGOING')
  const availableRooms = rooms.filter((room) => room.available).length
  const latest = requests.slice(0, 3)
  const attention = inventory.filter((item) => item.stock <= 2 || item.condition !== 'Baik')
  const requestPhoto = (request) => {
    const room = request.room || request.allocations?.rooms?.[0]
    if (room?.photo || room?.foto) return room.photo || room.foto
    const roomId = room?.id || room?.id_ruangan
    const roomName = room?.name || room?.nama_ruangan
    return rooms.find((candidate) =>
      (roomId && String(candidate.id) === String(roomId)) || (roomName && candidate.name === roomName)
    )?.photo || ''
  }
  const today = new Date().toLocaleDateString('en-CA')
  const todayLabel = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())
  const todaySchedule = requests.filter((request) =>
    (request.status_code === 'APPROVED_LOGISTIK' || request.status_code === 'ONGOING') &&
    request.event?.date <= today && (request.event?.endDate || request.event?.date) >= today,
  )
  const upcomingSchedule = requests
    .filter((request) => request.status_code === 'APPROVED_LOGISTIK' && request.event?.date > today)
    .sort((first, second) => first.event.date.localeCompare(second.event.date))
    .slice(0, 3)

  useEffect(() => {
    const track = scheduleRef.current
    if (!track || todaySchedule.length < 2) {
      setActiveScheduleIndex(0)
      return undefined
    }
    const updateActive = () => {
      const cards = [...track.querySelectorAll('.logistik-schedule-card')]
      if (!cards.length) return
      const trackLeft = track.getBoundingClientRect().left
      const active = cards.reduce((closestIndex, card, index) => {
        const closestCard = cards[closestIndex]
        const distance = Math.abs(card.getBoundingClientRect().left - trackLeft)
        const closestDistance = Math.abs(closestCard.getBoundingClientRect().left - trackLeft)
        return distance < closestDistance ? index : closestIndex
      }, 0)
      setActiveScheduleIndex((current) => current === active ? current : active)
    }
    updateActive()
    track.addEventListener('scroll', updateActive, { passive: true })
    window.addEventListener('resize', updateActive)
    return () => {
      track.removeEventListener('scroll', updateActive)
      window.removeEventListener('resize', updateActive)
    }
  }, [todaySchedule.length])

  useEffect(() => {
    const track = scheduleRef.current
    if (!track || todaySchedule.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    let intervalId
    let resumeId
    const stop = () => {
      window.clearInterval(intervalId)
      intervalId = undefined
    }
    const advance = () => {
      const card = track.querySelector('.logistik-schedule-card')
      if (!card) return
      const maxScroll = track.scrollWidth - track.clientWidth
      if (maxScroll <= 1) return
      const gap = Number.parseFloat(window.getComputedStyle(track).gap) || 0
      const nextLeft = track.scrollLeft >= maxScroll - 4
        ? 0
        : Math.min(maxScroll, track.scrollLeft + card.getBoundingClientRect().width + gap)
      track.scrollTo({ left: nextLeft, behavior: 'smooth' })
    }
    const start = () => {
      stop()
      intervalId = window.setInterval(advance, 4200)
    }
    const pause = () => {
      stop()
      window.clearTimeout(resumeId)
    }
    const resume = () => {
      window.clearTimeout(resumeId)
      resumeId = window.setTimeout(start, 5000)
    }
    track.addEventListener('pointerdown', pause)
    track.addEventListener('pointerup', resume)
    track.addEventListener('pointercancel', resume)
    track.addEventListener('pointerenter', pause)
    track.addEventListener('pointerleave', resume)
    track.addEventListener('focusin', pause)
    track.addEventListener('focusout', resume)
    start()
    return () => {
      stop()
      window.clearTimeout(resumeId)
      track.removeEventListener('pointerdown', pause)
      track.removeEventListener('pointerup', resume)
      track.removeEventListener('pointercancel', resume)
      track.removeEventListener('pointerenter', pause)
      track.removeEventListener('pointerleave', resume)
      track.removeEventListener('focusin', pause)
      track.removeEventListener('focusout', resume)
    }
  }, [todaySchedule.length])
  const activitySummary = [
    { label: 'Ruangan Tersedia', count: availableRooms, to: '/logistik/ruangan' },
    { label: 'Peminjaman Aktif', count: activeLoans.length, to: '/logistik/pengajuan?status=active' },
    { label: 'Inventaris Perlu Dicek', count: attention.length, to: '/logistik/inventaris?status=attention' },
    { label: 'Menunggu Pemeriksaan', count: pendingInspection.length, to: '/logistik/pemeriksaan?status=inspection' },
  ]

  return (
    <div className="logistik-page logistik-home">
      <div className="logistik-home-top">
        <section className="logistik-home-hero" aria-label="Ringkasan hari ini">
          <div className="logistik-home-identity">
            <Link aria-label={`Profil ${ctx.profile.name}`} className="logistik-home-profile-pill" to="/logistik/profil">
              {ctx.profile.avatarUrl
                ? <img alt="" className="logistik-home-avatar-photo" src={ctx.profile.avatarUrl} />
                : <span aria-hidden="true">{ctx.profile.initials}</span>}
              <span className="logistik-home-profile-copy">
                <strong>{ctx.profile.name}</strong>
                <small>{ctx.profile.roleLabel.replace(/^Petugas\s*·\s*/, '')}</small>
              </span>
            </Link>
            <Link aria-label={`Notifikasi, ${notificationCount} belum dibaca`} className="logistik-home-notification" to="/logistik/notifikasi">
              <Bell size={20} aria-hidden="true" />
              {notificationCount > 0 && <span>{notificationCount > 99 ? '99+' : notificationCount}</span>}
            </Link>
          </div>
          <div className="logistik-home-schedule-heading">
            <h1>Jadwal Hari Ini</h1>
            <span>{todayLabel}</span>
          </div>
          {todaySchedule.length ? (
            <>
            <div className="logistik-home-schedule" aria-label="Jadwal fasilitas hari ini" ref={scheduleRef}>
              {todaySchedule.map((item) => {
                const photo = requestPhoto(item)
                const scheduledRoom = item.room || item.allocations?.rooms?.[0]
                const roomName = scheduledRoom?.name || scheduledRoom?.nama_ruangan || ''
                return (
                  <Link className="logistik-schedule-card" key={item.id} state={{ from: '/logistik' }} to={`/logistik/pengajuan/${item.id}`}>
                    <span className="logistik-schedule-card__content">
                      <strong>{item.event?.name || 'Peminjaman fasilitas'}</strong>
                      <span><Clock3 size={16} />{item.event?.startTime || '--:--'}–{item.event?.endTime || '--:--'} WIB</span>
                      <span><MapPin size={16} />{roomName || 'Ruangan belum tercatat'}</span>
                      <StatusBadge status={item.status_code === 'ONGOING' ? 'Sedang berlangsung' : 'Disetujui'} />
                    </span>
                    {photo && <img alt={`Foto ${roomName || 'ruangan'}`} className="logistik-schedule-card__photo" loading="lazy" src={photo} />}
                  </Link>
                )
              })}
            </div>
            {todaySchedule.length > 1 && (
              <div aria-label="Halaman jadwal" className="logistik-home-schedule-pagination" role="group">
                {todaySchedule.map((item, index) => (
                  <button
                    aria-current={activeScheduleIndex === index ? 'true' : undefined}
                    aria-label={`Tampilkan jadwal ${index + 1}`}
                    className={activeScheduleIndex === index ? 'is-active' : ''}
                    key={item.id}
                    onClick={() => {
                      const track = scheduleRef.current
                      const card = track?.querySelectorAll('.logistik-schedule-card')[index]
                      if (!track || !card) return
                      const left = track.scrollLeft + card.getBoundingClientRect().left - track.getBoundingClientRect().left
                      track.scrollTo({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
                    }}
                    type="button"
                  >
                    <span aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
            </>
          ) : (
            <div className="logistik-schedule-empty">
              <SleepyCalendarIllustration />
              <span><strong>Belum ada jadwal fasilitas hari ini</strong><small>Pengajuan yang sudah disetujui akan tampil di sini.</small></span>
            </div>
          )}
        </section>
        <div className="logistik-home-sheet">
        <section aria-label="Ringkasan aktivitas" className="logistik-activity-summary">
          <h2>Ringkasan Aktivitas</h2>
          <div className="logistik-activity-grid">
            {activitySummary.map(({ label, count, to }) => (
              <Link aria-label={`${label}: ${count}`} className="logistik-activity-card" key={to} to={to}>
                <span className="logistik-activity-card__copy">{label}</span>
                <strong aria-hidden="true" className="logistik-activity-card__count">{count}</strong>
              </Link>
            ))}
          </div>
        </section>
      {dataError && <p className="logistik-error" role="alert">{dataError}</p>}
      <section className="logistik-section">
        <div className="logistik-section__title"><h2>Pengajuan Terbaru</h2><Link to="/logistik/pengajuan">Lihat semua <LineChevron className="logistik-chevron" /></Link></div>
        {latest.length ? (
          <div className="logistik-home-list">
            {latest.map((item) => (
              <Link className="logistik-list-row logistik-home-request" key={item.id} state={{ from: '/logistik' }} to={`/logistik/pengajuan/${item.id}`}>
                <span className="logistik-home-card-photo">
                  {requestPhoto(item) ? <img alt="" loading="lazy" src={requestPhoto(item)} /> : <Building2 aria-hidden="true" size={26} />}
                </span>
                <span className="logistik-home-row-copy">
                  <strong>{item.event?.name || 'Kegiatan tanpa nama'}</strong>
                  <small>{item.nomor_pengajuan || item.id} · {formatDashboardDate(item.event?.date)} · {item.borrower?.name || 'Peminjam'}</small>
                  <StatusBadge status={item.status} />
                </span>
                <LineChevron className="logistik-home-row-arrow logistik-chevron" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="logistik-empty logistik-home-empty">Belum ada pengajuan.</div>
        )}
      </section>
      <section className="logistik-section">
        <div className="logistik-section__title">
          <div className="logistik-home-section-heading"><h2>Perlu Diperiksa</h2>{pendingInspection.length > 0 && <span className="logistik-section-caption">{pendingInspection.length} laporan</span>}</div>
          <Link to="/logistik/pemeriksaan">Lihat semua <LineChevron className="logistik-chevron" /></Link>
        </div>
        {pendingInspection.length ? (
          <div className="logistik-home-list">
            {pendingInspection.slice(0, 3).map((item) => (
              <Link className="logistik-list-row logistik-home-inspection" key={item.id} to={`/logistik/pemeriksaan/${item.id}`}>
                <span className="logistik-home-card-photo">
                  {requestPhoto(item) ? <img alt="" loading="lazy" src={requestPhoto(item)} /> : <ClipboardCheck aria-hidden="true" size={26} />}
                </span>
                <span className="logistik-home-row-copy">
                  <strong>{item.event?.name || `Transaksi ${item.id}`}</strong>
                  <small>{item.borrower?.name || 'Peminjam'} · {item.nomor_pengajuan || item.id}</small>
                  <StatusBadge status={item.status} />
                </span>
                <LineChevron className="logistik-home-row-arrow logistik-chevron" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="logistik-empty logistik-home-empty">
            <span className="logistik-empty-icon"><ClipboardCheck size={19} /></span>
            <span>Belum ada laporan pengembalian yang perlu diperiksa.</span>
          </div>
        )}
      </section>
      <section className="logistik-section">
        <div className="logistik-section__title">
          <div className="logistik-home-section-heading"><h2>Jadwal Mendatang</h2>{upcomingSchedule.length > 0 && <span className="logistik-section-caption">{upcomingSchedule.length} jadwal</span>}</div>
          <Link to="/logistik/pengajuan">Lihat semua <LineChevron className="logistik-chevron" /></Link>
        </div>
        {upcomingSchedule.length ? (
          <div className="logistik-home-list">
            {upcomingSchedule.map((item) => (
              <Link className="logistik-list-row logistik-home-inspection" key={item.id} state={{ from: '/logistik' }} to={`/logistik/pengajuan/${item.id}`}>
                <span className="logistik-home-card-photo">
                  {requestPhoto(item) ? <img alt="" loading="lazy" src={requestPhoto(item)} /> : <Building2 aria-hidden="true" size={26} />}
                </span>
                <span className="logistik-home-row-copy">
                  <strong>{item.event?.name || 'Peminjaman fasilitas'}</strong>
                  <small>{formatDashboardDate(item.event?.date)} · {item.room?.name || 'Ruangan belum tercatat'}</small>
                  <StatusBadge status="Disetujui" />
                </span>
                <LineChevron className="logistik-home-row-arrow logistik-chevron" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="logistik-empty logistik-home-empty">
            <span className="logistik-empty-icon"><CalendarDays size={19} aria-hidden="true" /></span>
            <span>Belum ada jadwal yang akan datang.</span>
          </div>
        )}
      </section>
        </div>
      </div>
    </div>
  )
}

export function DataHome() {
  return (
    <div className="logistik-page logistik-data-home">
      <header className="workflow-heading logistik-data-home__heading"><h1>Data Fasilitas</h1></header>
      <div className="logistik-data-options">
        <Link className="logistik-data-option" to="/logistik/ruangan"><span><Building2 size={21} /></span><strong>Data Ruangan</strong><small>Kelola ruang, kapasitas, dan fasilitas.</small><LineChevron className="logistik-chevron" /></Link>
        <Link className="logistik-data-option" to="/logistik/inventaris"><span><Boxes size={21} /></span><strong>Inventaris</strong><small>Kelola stok dan kondisi barang.</small><LineChevron className="logistik-chevron" /></Link>
      </div>
    </div>
  )
}

function createInitialResourceForm(kind, initialValue) {
  const isRoom = kind === 'room'
  if (initialValue) return { ...initialValue, photo: initialValue.photoPath || initialValue.photo || '' }
  return isRoom
    ? { name: '', code: '', building: '', floor: '', category: '', capacity: '', equipment: [], available: true, condition: 'Baik', description: '', photo: '' }
    : { name: '', category: '', code: '', stock: '', unit: 'unit', condition: 'Baik', location: 'Gudang Logistik', available: true, description: '', photo: '' }
}

function ResourceEditorForm({ kind, initialValue, onSave, onClose, saving = false }) {
  const isRoom = kind === 'room'
  const resourceLabel = isRoom ? 'ruangan' : 'inventaris'
  const stages = isRoom ? roomStages : inventoryStages
  const [step, setStep] = useState(0)
  const [stepDir, setStepDir] = useState('initial')
  const [errors, setErrors] = useState({})
  const [form, setForm] = useState(() => createInitialResourceForm(kind, initialValue))
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(() => initialValue?.photo || '')
  const [photoLoading, setPhotoLoading] = useState(false)
  const photoLoadStartedAt = useRef(0)
  const photoLoadTimer = useRef(null)

  useEffect(() => () => {
    window.clearTimeout(photoLoadTimer.current)
    if (photoPreview.startsWith('blob:')) URL.revokeObjectURL(photoPreview)
  }, [photoPreview])

  const finishPhotoLoading = () => {
    window.clearTimeout(photoLoadTimer.current)
    const minDuration = prefersReducedMotion() ? 0 : 220
    const elapsed = performance.now() - photoLoadStartedAt.current
    const remaining = Math.max(0, minDuration - elapsed)
    if (remaining === 0) {
      setPhotoLoading(false)
    } else {
      photoLoadTimer.current = window.setTimeout(() => setPhotoLoading(false), remaining)
    }
  }

  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: '' }))
  }

  const validate = () => {
    const next = {}
    if (step === 0) {
      if (!form.name?.trim()) next.name = 'Nama wajib diisi.'
      if (!isRoom && !form.category?.trim()) next.category = 'Kategori wajib diisi.'
      if (isRoom && !form.code?.trim()) next.code = 'Kode ruang wajib diisi.'
      if (isRoom && !form.building?.trim()) next.building = 'Gedung wajib diisi.'
      if (!form.photo && !photoFile) next.photo = `Foto ${resourceLabel} wajib ditambahkan.`
    }
    if (step === 1) {
      if (isRoom && (!Number.isInteger(Number(form.capacity)) || Number(form.capacity) < 1)) next.capacity = 'Kapasitas harus bilangan positif.'
      if (!isRoom && (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 1)) next.stock = 'Stok harus berupa bilangan bulat minimal 1.'
    }
    setErrors(next)
    return !Object.keys(next).length
  }

  const advance = async () => {
    if (!validate() || photoLoading) return
    if (step < stages.length - 1) {
      setStepDir('forward')
      setStep((current) => current + 1)
    } else {
      await onSave({ ...form, photoFile, capacity: Number(form.capacity) || 0, stock: Number(form.stock) || 0 })
    }
  }

  const goPrev = () => {
    if (step === 0) {
      onClose()
      return
    }
    setStepDir('backward')
    setStep((current) => current - 1)
  }

  const toggleEquipment = (value) => update('equipment', form.equipment.includes(value) ? form.equipment.filter((item) => item !== value) : [...form.equipment, value])

  return (
    <div className="logistik-editor">
      <StageProgress activeIndex={step} stages={stages} label="Tahapan formulir" />
      <div className="logistik-editor__body">
        <div className="logistik-editor__step" data-dir={stepDir} key={step}>
          {step === 0 && (
            <>
              <Input aria-label={isRoom ? 'Nama ruangan' : 'Nama barang'} error={errors.name} onChange={(event) => update('name', event.target.value)} placeholder={isRoom ? 'Nama ruangan' : 'Nama barang'} required value={form.name} />
              {isRoom ? (
                <>
                  <Input aria-label="Kode ruangan" error={errors.code} onChange={(event) => update('code', event.target.value)} placeholder="Kode ruangan" required value={form.code} />
                  <Input aria-label="Gedung" error={errors.building} onChange={(event) => update('building', event.target.value)} placeholder="Nama gedung" required value={form.building} />
                  <Input aria-label="Lt." onChange={(event) => update('floor', event.target.value)} placeholder="Lt." value={form.floor} />
                  <Input aria-label="Kategori ruangan" onChange={(event) => update('category', event.target.value)} placeholder="Kategori ruangan" value={form.category} />
                </>
              ) : (
                <>
                  <Input aria-label="Kategori inventaris" error={errors.category} onChange={(event) => update('category', event.target.value)} placeholder="Kategori inventaris" required value={form.category} />
                  <Input aria-label="Kode inventaris" onChange={(event) => update('code', event.target.value)} placeholder="Kode inventaris (opsional)" value={form.code} />
                  <Input aria-label="Satuan" onChange={(event) => update('unit', event.target.value)} placeholder="Satuan, misalnya unit" value={form.unit} />
                  <Input aria-label="Lokasi penyimpanan" onChange={(event) => update('location', event.target.value)} placeholder="Lokasi penyimpanan" value={form.location} />
                </>
              )}
              <div className="form-field">
                <span className="form-field__label">Foto {resourceLabel} <span aria-hidden="true">*</span></span>
                <label className={`logistik-photo-upload${photoLoading ? ' is-loading' : ''}`}>
                  {photoLoading ? <Loader2 className="logistik-photo-spinner" size={17} aria-hidden="true" /> : <ImagePlus size={17} aria-hidden="true" />}
                  <span>{photoLoading ? 'Memuat foto…' : photoFile || photoPreview ? 'Ganti foto' : 'Tambahkan foto'}</span>
                  <input
                    accept="image/jpeg,image/png,image/webp"
                    aria-label={`Tambahkan foto ${resourceLabel}`}
                    aria-required="true"
                    disabled={saving}
                    onClick={(event) => { event.currentTarget.value = '' }}
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (!file) return
                      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                        setErrors((current) => ({ ...current, photo: 'Pilih foto berformat JPG, PNG, atau WebP.' }))
                        event.target.value = ''
                        return
                      }
                      if (file.size > 5 * 1024 * 1024) {
                        setErrors((current) => ({ ...current, photo: 'Ukuran foto maksimal 5 MB.' }))
                        event.target.value = ''
                        return
                      }
                      setErrors((current) => ({ ...current, photo: '' }))
                      window.clearTimeout(photoLoadTimer.current)
                      photoLoadStartedAt.current = performance.now()
                      setPhotoLoading(true)
                      setPhotoFile(file)
                      setPhotoPreview(URL.createObjectURL(file))
                    }}
                    type="file"
                  />
                </label>
                <small className="logistik-photo-hint">
                  {photoFile ? `${photoFile.name} · ${(photoFile.size / (1024 * 1024)).toFixed(2)} MB` : 'JPG, PNG, atau WebP · Maksimal 5 MB'}
                </small>
                {errors.photo && <p className="form-field__message form-field__message--error">{errors.photo}</p>}
                {photoPreview && (
                  <div className={`logistik-photo-preview-wrap${photoLoading ? ' is-loading' : ''}`}>
                    <img
                      alt={`Pratinjau foto ${form.name || resourceLabel}`}
                      className={`logistik-photo-preview${photoLoading ? ' is-loading' : ' is-ready'}`}
                      onError={() => { window.clearTimeout(photoLoadTimer.current); setPhotoLoading(false) }}
                      onLoad={finishPhotoLoading}
                      src={photoPreview}
                    />
                    {photoLoading && (
                      <div aria-live="polite" className="logistik-photo-loading-overlay" role="status">
                        <Loader2 className="logistik-photo-spinner" size={20} aria-hidden="true" />
                        <span>Memuat pratinjau…</span>
                      </div>
                    )}
                    <button
                      aria-label={`Hapus foto ${resourceLabel}`}
                      className="logistik-photo-remove"
                      disabled={saving}
                      onClick={() => {
                        window.clearTimeout(photoLoadTimer.current)
                        setPhotoLoading(false)
                        setPhotoFile(null)
                        setPhotoPreview('')
                        update('photo', '')
                      }}
                      type="button"
                    ><X size={15} /></button>
                  </div>
                )}
              </div>
            </>
          )}
          {step === 1 && (
            isRoom ? (
              <>
                <Input aria-label="Kapasitas (orang)" error={errors.capacity} min="1" onChange={(event) => update('capacity', event.target.value)} placeholder="Kapasitas (orang)" required type="number" value={form.capacity} />
                <fieldset className="logistik-check-options">
                  <legend>Fasilitas bawaan</legend>
                  {['AC', 'Proyektor', 'Mikrofon', 'Sound system', 'Papan tulis', 'Kursi'].map((item) => (
                    <label key={item}><input checked={form.equipment.includes(item)} onChange={() => toggleEquipment(item)} type="checkbox" />{item}</label>
                  ))}
                </fieldset>
                <label className="form-field">
                  <span className="form-field__label">Kondisi</span>
                  <select className="form-control" onChange={(event) => update('condition', event.target.value)} value={form.condition}>
                    <option>Baik</option><option>Sangat Baik</option><option>Cukup</option><option>Rusak</option>
                  </select>
                </label>
                {initialValue && (
                  <label className="form-field">
                    <span className="form-field__label">Ketersediaan</span>
                    <select className="form-control" onChange={(event) => update('available', event.target.value === 'true')} value={String(form.available)}>
                      <option value="true">Tersedia</option><option value="false">Tidak tersedia</option>
                    </select>
                  </label>
                )}
              </>
            ) : (
              <>
                <Input aria-label="Jumlah stok" error={errors.stock} min="1" onChange={(event) => update('stock', event.target.value)} placeholder="Jumlah stok" required type="number" value={form.stock} />
                <label className="form-field">
                  <span className="form-field__label">Kondisi</span>
                  <select className="form-control" onChange={(event) => update('condition', event.target.value)} value={form.condition}>
                    <option>Baik</option><option>Sangat Baik</option><option>Cukup</option><option>Rusak</option>
                  </select>
                </label>
                <label className="form-field">
                  <span className="form-field__label">Ketersediaan</span>
                  <select className="form-control" onChange={(event) => update('available', event.target.value === 'true')} value={String(form.available)}>
                    <option value="true">Tersedia</option><option value="false">Tidak tersedia</option>
                  </select>
                </label>
              </>
            )
          )}
          {step === 2 && (
            <Card className="logistik-confirm-card">
              {photoPreview && (
                <div className={`logistik-photo-preview-wrap logistik-photo-preview-wrap--confirm${saving && photoFile ? ' is-uploading' : ''}`}>
                  <img alt={`Foto ${form.name || resourceLabel}`} className="logistik-photo-preview is-ready" src={photoPreview} />
                  {saving && photoFile && (
                    <div aria-live="polite" className="logistik-photo-loading-overlay" role="status">
                      <Loader2 className="logistik-photo-spinner" size={20} aria-hidden="true" />
                      <span>Mengunggah foto…</span>
                      <span aria-hidden="true" className="logistik-photo-upload-bar"><i /></span>
                    </div>
                  )}
                </div>
              )}
              <h3>Konfirmasi data</h3>
              <InfoRows rows={isRoom
                ? [['Nama', form.name], ['Kode', form.code], ['Lokasi', `${form.building}${form.floor ? ` · Lt. ${form.floor}` : ''}`], ['Kapasitas', `${form.capacity} orang`], ['Fasilitas', form.equipment.join(', ') || 'Belum dipilih'], ['Kondisi', form.condition]]
                : [['Barang', form.name], ['Kategori', form.category], ['Stok', `${form.stock} ${form.unit}`], ['Kondisi', form.condition], ['Lokasi', form.location]]}
              />
            </Card>
          )}
        </div>
        <textarea aria-label="Deskripsi (opsional)" className="form-control logistik-textarea" disabled={saving} maxLength="300" onChange={(event) => update('description', event.target.value)} placeholder="Deskripsi (opsional)" value={form.description} />
      </div>
      <div className="logistik-editor__actions">
        <Button disabled={saving} onClick={goPrev} variant="secondary">{step === 0 ? 'Batal' : 'Kembali'}</Button>
        <Button disabled={photoLoading} loading={saving} onClick={advance}>
          {step === stages.length - 1
            ? (saving ? (photoFile ? 'Mengunggah foto' : 'Menyimpan') : 'Simpan')
            : 'Lanjut'}
          {step < stages.length - 1 && <LineChevron className="logistik-chevron" />}
        </Button>
      </div>
    </div>
  )
}

export function ResourceEditor({ open = true, sessionKey = 0, kind, initialValue, onSave, onClose, saving = false }) {
  const isRoom = kind === 'room'
  return (
    <Modal className="logistik-editor-modal" onClose={onClose} open={open} title={`${initialValue ? 'Ubah' : 'Tambah'} ${isRoom ? 'ruangan' : 'inventaris'}`}>
      <ResourceEditorForm
        initialValue={initialValue}
        key={sessionKey}
        kind={kind}
        onClose={onClose}
        onSave={onSave}
        saving={saving}
      />
    </Modal>
  )
}

export function ResourceList({ kind, ctx }) {
  const isRoom = kind === 'room'
  const data = isRoom ? ctx.rooms : ctx.inventory
  const navigate = useNavigate()
  const location = useLocation()
  const [query, setQuery] = useState('')
  const [filterSelection, setFilterSelection] = useState(null)
  const requestedFilter = new URLSearchParams(location.search).get('status') === 'attention' ? 'Perlu Dicek' : 'Semua'
  const filter = filterSelection?.search === location.search ? filterSelection.value : requestedFilter
  const [editor, setEditor] = useState(() => {
    const target = data.find((item) => item.id === location.state?.editId)
    return target ? { open: true, initial: target, key: 1 } : { open: false, initial: null, key: 0 }
  })
  const openEditor = (initial = null) => setEditor((current) => ({ open: true, initial, key: current.key + 1 }))
  const closeEditor = () => setEditor((current) => ({ ...current, open: false }))
  const [deleteItem, setDeleteItem] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const updateFilter = (value) => setFilterSelection({ search: location.search, value })

  const categories = [...new Set(data.map((item) => item.category).filter(Boolean))]
  const shown = data.filter((item) => (
    `${item.name} ${item.id} ${item.code || ''} ${item.category || ''} ${item.building || ''}`.toLowerCase().includes(query.toLowerCase())
    && (filter === 'Semua'
      || (filter === 'Perlu Dicek' && !isRoom
        ? item.stock <= 2 || item.condition !== 'Baik'
        : filter === 'Tersedia'
          ? item.available
          : item.condition === filter || item.category === filter))
  ))

  const save = async (value) => {
    if (saving) return
    setSaving(true)
    try {
      await ctx.saveResource(kind, value, editor.initial?.id)
      setFeedback(`${isRoom ? 'Data ruangan' : 'Data inventaris'} berhasil ${editor.initial ? 'diperbarui' : 'ditambahkan'}.`)
      closeEditor()
    } catch (error) {
      setFeedback(error.message)
    } finally {
      setSaving(false)
    }
  }

  const deleteResource = async () => {
    if (deleting || !deleteItem) return
    setDeleting(true)
    try {
      await ctx.deleteResource(kind, deleteItem.id)
      setFeedback(`${isRoom ? 'Ruangan' : 'Inventaris'} dinonaktifkan.`)
      setDeleteItem(null)
    } catch (error) {
      setFeedback(error.message)
      setDeleteItem(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="logistik-page">
      <div className="logistik-toolbar">
        <label className="workspace-search">
          <Search size={17} />
          <input aria-label={`Cari ${isRoom ? 'ruangan' : 'inventaris'}`} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama atau kode" value={query} />
        </label>
        <FilterDropdown
          label={`Filter ${isRoom ? 'status' : 'kategori / status'}`}
          onChange={updateFilter}
          options={isRoom
            ? ['Semua', 'Tersedia', 'Sangat Baik', 'Baik', 'Cukup', 'Rusak']
            : [...new Set(['Semua', 'Perlu Dicek', ...categories, 'Tersedia', 'Baik', 'Cukup', 'Rusak'])]}
          value={filter}
        />
      </div>
      <div className="logistik-list">
        {shown.length ? shown.map((item) => (
          <Card className="logistik-resource-row" key={item.id}>
            <div className="logistik-resource-row__main">
              {item.photo ? <img alt="" className="logistik-resource-photo" src={item.photo} /> : <span className="logistik-row-icon">{isRoom ? <Building2 size={19} /> : <Package size={19} />}</span>}
              <div>
                <h2>{item.name}</h2>
                <p>{isRoom ? `${item.building}${item.floor ? ` · Lt. ${item.floor}` : ''} · ${item.capacity} orang` : `${item.category} · stok ${item.stock} ${item.unit}`}</p>
                <small>{isRoom ? item.code : item.location}</small>
                <StatusBadge status={item.available ? item.condition : 'Tidak tersedia'} />
              </div>
            </div>
            <div className="logistik-resource-actions">
              <Button onClick={() => navigate(`/logistik/${isRoom ? 'ruangan' : 'inventaris'}/${item.id}`, { state: { from: location.pathname } })} variant="secondary">Detail</Button>
              <Button onClick={() => openEditor(item)} variant="secondary">Ubah</Button>
              <Button aria-label={`Hapus ${item.name}`} onClick={() => setDeleteItem(item)} variant="tertiary"><Trash2 size={16} /></Button>
            </div>
          </Card>
        )) : (
          <p className="logistik-filter-empty">Tidak ada data sesuai pencarian atau filter.</p>
        )}
      </div>
      <Button className="logistik-add-button" onClick={() => { setFeedback(''); openEditor(null) }}>
        <Plus size={18} />{isRoom ? 'Tambah Ruangan' : 'Tambah Inventaris'}
      </Button>
      {feedback && <p className="form-feedback" role="status">{feedback}</p>}
      <ResourceEditor initialValue={editor.initial} kind={kind} onClose={() => !saving && closeEditor()} onSave={save} open={editor.open} saving={saving} sessionKey={editor.key} />
      <Modal onClose={() => !deleting && setDeleteItem(null)} open={Boolean(deleteItem)} title={`Nonaktifkan ${isRoom ? 'ruangan' : 'inventaris'}?`}>
        <p className="modal-copy">Data “{deleteItem?.name}” akan dinonaktifkan di sistem. Penghapusan ditolak otomatis bila masih terkait pengajuan aktif.</p>
        <div className="modal-actions">
          <Button disabled={deleting} onClick={() => setDeleteItem(null)} variant="secondary">Batal</Button>
          <Button loading={deleting} onClick={deleteResource} variant="destructive">Nonaktifkan</Button>
        </div>
      </Modal>
    </div>
  )
}

export function ResourceDetail({ kind, ctx }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isRoom = kind === 'room'
  const item = (isRoom ? ctx.rooms : ctx.inventory).find((value) => value.id === id)
  if (!item) return <div className="logistik-page"><Card><h2>Data tidak ditemukan</h2></Card></div>
  return (
    <div className="logistik-page">
      <PageTitle eyebrow={isRoom ? 'DETAIL RUANGAN' : 'DETAIL INVENTARIS'} title={item.name} />
      <Card className="logistik-detail-card">
        {item.photo ? <img alt={`Foto ${item.name}`} className="logistik-detail-photo" src={item.photo} /> : <span className="logistik-detail-icon">{isRoom ? <Building2 size={26} /> : <Package size={26} />}</span>}
        <InfoRows rows={isRoom
          ? [['Kode ruangan', item.code], ['Gedung', item.building], ['Lt.', item.floor], ['Kategori', item.category], ['Kapasitas', `${item.capacity} orang`], ['Fasilitas bawaan', item.equipment.join(', ')], ['Kondisi', item.condition], ['Status', item.available ? 'Tersedia' : 'Tidak tersedia'], ['Deskripsi', item.description]]
          : [['Kode inventaris', item.code || item.id], ['Kategori', item.category], ['Stok', `${item.stock} ${item.unit}`], ['Kondisi', item.condition], ['Lokasi', item.location], ['Status', item.available ? 'Tersedia' : 'Tidak tersedia'], ['Deskripsi', item.description]]}
        />
      </Card>
      <div className="logistik-detail-actions">
        <Button onClick={() => navigate(`/logistik/${isRoom ? 'ruangan' : 'inventaris'}`, { state: { editId: item.id } })} variant="secondary">Ubah Data</Button>
        <Button onClick={() => {
          navigate(-1, { viewTransition: false })
        }} variant="secondary">Kembali ke daftar</Button>
      </div>
    </div>
  )
}
