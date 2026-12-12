import { useEffect, useState } from 'react'
import { ArrowRight, Boxes, Building2, ChevronRight, ClipboardCheck, ClipboardList, ImagePlus, Package, PackageCheck, Plus, Search, Trash2, X } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import Button from '../../components/ui/Button.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Modal from '../../components/ui/Modal.jsx'
import StageProgress from '../../components/common/StageProgress.jsx'
import { isAwaitingLogistics } from '../../utils/logistik-workflow.js'
import { BackLink, InfoRows, PageTitle, StatusBadge } from './logisticsShared.jsx'
import { formatDashboardDate, inventoryStages, roomStages } from './logisticsUtils.js'

export function Dashboard({ ctx }) {
  const { rooms, inventory, requests, dataError } = ctx
  const ready = requests.filter((request) => isAwaitingLogistics(request)).length
  const pendingInspection = requests.filter((request) => request.status_code === 'RETURN_REPORTED')
  const latest = requests.slice(0, 3)
  const attention = inventory.filter((item) => item.stock <= 2 || item.condition !== 'Baik')
  const inventorySummary = (attention.length ? attention : inventory).slice(0, 3)
  const totalInventoryUnits = inventory.reduce((sum, item) => sum + Number(item.stock || 0), 0)

  return (
    <div className="logistik-page logistik-home">
      <PageTitle eyebrow="AREA LOGISTIK KAMPUS" title={`Halo, ${ctx.profile.name}`} description="Ringkasan operasional dan pemeriksaan fasilitas kampus." />
      <div className="logistik-greeting">
        <span className="dashboard-avatar">{ctx.profile.initials}</span>
        <div><strong>{ctx.profile.roleLabel}</strong><small>{ctx.profile.unit}</small></div>
      </div>
      {dataError && <p className="logistik-error" role="alert">{dataError}</p>}
      <section className="logistik-metrics" aria-label="Ringkasan operasional">
        <Link className="metric-room" to="/logistik/ruangan"><span className="logistik-metric-icon"><Building2 size={19} /></span><span className="logistik-metric-label">Ruangan</span><strong>{rooms.length}</strong><small>Data fasilitas</small></Link>
        <Link className="metric-inventory" to="/logistik/inventaris"><span className="logistik-metric-icon"><Boxes size={19} /></span><span className="logistik-metric-label">Inventaris</span><strong>{inventory.length}</strong><small>Jenis barang · {totalInventoryUnits} unit</small></Link>
        <Link className="metric-applications" to="/logistik/pengajuan?status=pending"><span className="logistik-metric-icon"><ClipboardList size={19} /></span><span className="logistik-metric-label">Perlu diproses</span><strong>{ready}</strong><small>Menunggu tindak lanjut</small></Link>
        <Link className="metric-returns" to="/logistik/pemeriksaan"><span className="logistik-metric-icon"><PackageCheck size={19} /></span><span className="logistik-metric-label">Pengembalian</span><strong>{pendingInspection.length}</strong><small>Laporan perlu diperiksa</small></Link>
      </section>
      <section className="logistik-section">
        <div className="logistik-section__title"><h2>Pengajuan Terbaru</h2><Link to="/logistik/pengajuan">Lihat semua <ArrowRight aria-hidden="true" size={15} /></Link></div>
        {latest.length ? (
          <div className="logistik-home-list">
            {latest.map((item) => (
              <Link className="logistik-list-row logistik-home-request" key={item.id} to={`/logistik/pengajuan/${item.id}`}>
                <span className="logistik-row-icon"><ClipboardList size={19} /></span>
                <span className="logistik-home-row-copy">
                  <strong>{item.event?.name || 'Kegiatan tanpa nama'}</strong>
                  <small>{item.borrower?.name || 'Peminjam'}</small>
                  <small>{formatDashboardDate(item.event?.date)}</small>
                  <StatusBadge status={item.status} />
                </span>
                <ChevronRight aria-hidden="true" className="logistik-home-row-arrow" size={18} />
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
          <Link to="/logistik/pemeriksaan">Lihat semua <ArrowRight aria-hidden="true" size={15} /></Link>
        </div>
        {pendingInspection.length ? (
          <div className="logistik-home-list">
            {pendingInspection.slice(0, 3).map((item) => (
              <Link className="logistik-list-row logistik-home-inspection" key={item.id} to={`/logistik/pemeriksaan/${item.id}`}>
                <span className="logistik-row-icon"><ClipboardCheck size={19} /></span>
                <span className="logistik-home-row-copy">
                  <strong>{item.event?.name || `Transaksi ${item.id}`}</strong>
                  <small>{item.borrower?.name || 'Peminjam'} · {item.nomor_pengajuan || item.id}</small>
                  <StatusBadge status={item.status} />
                </span>
                <ChevronRight aria-hidden="true" className="logistik-home-row-arrow" size={18} />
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
          <div className="logistik-home-section-heading"><h2>Ringkasan Inventaris</h2>{inventory.length > 0 && <span className="logistik-section-caption">{inventory.length} jenis</span>}</div>
          <Link to="/logistik/inventaris">Lihat semua <ArrowRight aria-hidden="true" size={15} /></Link>
        </div>
        {inventorySummary.length ? (
          <div className="logistik-home-list">
            {inventorySummary.map((item) => (
              <div className="inventory-attention logistik-home-inventory" key={item.id}>
                <span className="inventory-attention__icon"><Boxes size={18} /></span>
                <span className="logistik-home-inventory-copy">
                  <strong>{item.name}</strong>
                  <small>Stok {item.stock} {item.unit} · {item.condition}</small>
                </span>
                <Badge className="logistik-home-availability" tone={item.available ? 'success' : 'neutral'}>{item.available ? 'Tersedia' : 'Tidak tersedia'}</Badge>
              </div>
            ))}
          </div>
        ) : (
          <div className="logistik-empty logistik-home-empty">Belum ada data inventaris.</div>
        )}
      </section>
    </div>
  )
}

export function DataHome() {
  return (
    <div className="logistik-page">
      <PageTitle eyebrow="DATA FASILITAS" title="Data" description="Kelola ruangan dan inventaris Logistik Kampus." />
      <div className="logistik-data-options">
        <Link className="logistik-data-option" to="/logistik/ruangan"><span><Building2 size={21} /></span><strong>Data Ruangan</strong><small>Kelola ruang, kapasitas, dan fasilitas.</small><ChevronRight size={18} /></Link>
        <Link className="logistik-data-option" to="/logistik/inventaris"><span><Boxes size={21} /></span><strong>Inventaris</strong><small>Kelola stok dan kondisi barang.</small><ChevronRight size={18} /></Link>
      </div>
    </div>
  )
}

export function ResourceEditor({ kind, initialValue, onSave, onClose }) {
  const isRoom = kind === 'room'
  const resourceLabel = isRoom ? 'ruangan' : 'inventaris'
  const stages = isRoom ? roomStages : inventoryStages
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState({})
  const [form, setForm] = useState(() => initialValue
    ? { ...initialValue, photo: initialValue.photoPath || initialValue.photo || '' }
    : (isRoom
    ? { name: '', code: '', building: '', floor: '', category: '', capacity: '', equipment: [], available: true, condition: 'Baik', description: '', photo: '' }
    : { name: '', category: '', code: '', stock: '', unit: 'unit', condition: 'Baik', location: 'Gudang Logistik', available: true, description: '', photo: '' }))
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(() => initialValue?.photo || '')

  useEffect(() => () => {
    if (photoPreview.startsWith('blob:')) URL.revokeObjectURL(photoPreview)
  }, [photoPreview])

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

  const advance = () => {
    if (!validate()) return
    if (step < stages.length - 1) setStep(step + 1)
    else onSave({ ...form, photoFile, capacity: Number(form.capacity) || 0, stock: Number(form.stock) || 0 })
  }

  const toggleEquipment = (value) => update('equipment', form.equipment.includes(value) ? form.equipment.filter((item) => item !== value) : [...form.equipment, value])

  return (
    <Modal className="logistik-editor-modal" onClose={onClose} open title={`${initialValue ? 'Ubah' : 'Tambah'} ${isRoom ? 'ruangan' : 'inventaris'}`}>
      <div className="logistik-editor">
        <StageProgress activeIndex={step} stages={stages} label="Tahapan formulir" />
        <div className="logistik-editor__body">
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
                <label className="logistik-photo-upload">
                  <ImagePlus size={17} aria-hidden="true" />
                  <span>{photoFile ? 'Ganti foto' : photoPreview ? 'Ganti foto' : 'Tambahkan foto'}</span>
                  <input
                    accept="image/jpeg,image/png,image/webp"
                    aria-label={`Tambahkan foto ${resourceLabel}`}
                    aria-required="true"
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
                      setPhotoFile(file)
                      setPhotoPreview(URL.createObjectURL(file))
                    }}
                    type="file"
                  />
                </label>
                <small className="logistik-photo-hint">JPG, PNG, atau WebP · Maksimal 5 MB</small>
                {errors.photo && <p className="form-field__message form-field__message--error">{errors.photo}</p>}
                {photoPreview && (
                  <div className="logistik-photo-preview-wrap">
                    <img alt={`Pratinjau foto ${form.name || resourceLabel}`} className="logistik-photo-preview" src={photoPreview} />
                    <button
                      aria-label={`Hapus foto ${resourceLabel}`}
                      className="logistik-photo-remove"
                      onClick={() => {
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
              {isRoom && photoPreview && <img alt={`Foto ${form.name}`} className="logistik-photo-preview" src={photoPreview} />}
              <h3>Konfirmasi data</h3>
              <InfoRows rows={isRoom
                ? [['Nama', form.name], ['Kode', form.code], ['Lokasi', `${form.building}${form.floor ? ` · Lt. ${form.floor}` : ''}`], ['Kapasitas', `${form.capacity} orang`], ['Fasilitas', form.equipment.join(', ') || 'Belum dipilih'], ['Kondisi', form.condition]]
                : [['Barang', form.name], ['Kategori', form.category], ['Stok', `${form.stock} ${form.unit}`], ['Kondisi', form.condition], ['Lokasi', form.location]]}
              />
            </Card>
          )}
          <textarea aria-label="Deskripsi (opsional)" className="form-control logistik-textarea" maxLength="300" onChange={(event) => update('description', event.target.value)} placeholder="Deskripsi (opsional)" value={form.description} />
        </div>
        <div className="logistik-editor__actions">
          <Button onClick={() => (step === 0 ? onClose() : setStep(step - 1))} variant="secondary">{step === 0 ? 'Batal' : 'Kembali'}</Button>
          <Button onClick={advance}>{step === stages.length - 1 ? 'Simpan' : 'Lanjut'}<ArrowRight size={15} /></Button>
        </div>
      </div>
    </Modal>
  )
}

export function ResourceList({ kind, ctx }) {
  const isRoom = kind === 'room'
  const data = isRoom ? ctx.rooms : ctx.inventory
  const navigate = useNavigate()
  const location = useLocation()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('Semua')
  const [editor, setEditor] = useState(() => {
    const target = data.find((item) => item.id === location.state?.editId)
    return target ? { initial: target } : null
  })
  const [deleteItem, setDeleteItem] = useState(null)
  const [feedback, setFeedback] = useState('')

  const categories = [...new Set(data.map((item) => item.category).filter(Boolean))]
  const shown = data.filter((item) => (
    `${item.name} ${item.id} ${item.code || ''} ${item.category || ''} ${item.building || ''}`.toLowerCase().includes(query.toLowerCase())
    && (filter === 'Semua' || (filter === 'Tersedia' ? item.available : item.condition === filter || item.category === filter))
  ))

  const save = async (value) => {
    try {
      await ctx.saveResource(kind, value, editor.initial?.id)
      setFeedback(`${isRoom ? 'Data ruangan' : 'Data inventaris'} berhasil ${editor.initial ? 'diperbarui' : 'ditambahkan'}.`)
      setEditor(null)
    } catch (error) {
      setFeedback(error.message)
    }
  }

  const deleteResource = async () => {
    try {
      await ctx.deleteResource(kind, deleteItem.id)
      setFeedback(`${isRoom ? 'Ruangan' : 'Inventaris'} dinonaktifkan.`)
      setDeleteItem(null)
    } catch (error) {
      setFeedback(error.message)
      setDeleteItem(null)
    }
  }

  return (
    <div className="logistik-page">
      <BackLink to="/logistik/data" label="Data" />
      <PageTitle
        eyebrow={isRoom ? 'PENGELOLAAN FASILITAS' : 'PENGELOLAAN INVENTARIS'}
        title={isRoom ? 'Data Ruangan' : 'Inventaris Logistik'}
        description={isRoom ? 'Kelola kapasitas, fasilitas, kondisi, dan ketersediaan ruang.' : 'Pantau stok dan kondisi barang logistik kampus.'}
      />
      <div className="logistik-toolbar">
        <label className="workspace-search">
          <Search size={17} />
          <input aria-label={`Cari ${isRoom ? 'ruangan' : 'inventaris'}`} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama atau kode" value={query} />
        </label>
        <label className="logistik-filter">
          <span>Filter {isRoom ? 'status' : 'kategori / status'}</span>
          <select onChange={(event) => setFilter(event.target.value)} value={filter}>
            <option>Semua</option>
            {isRoom ? (
              <><option>Tersedia</option><option>Sangat Baik</option><option>Baik</option><option>Cukup</option><option>Rusak</option></>
            ) : (
              <>{categories.map((category) => <option key={category}>{category}</option>)}<option>Tersedia</option><option>Baik</option><option>Cukup</option><option>Rusak</option></>
            )}
          </select>
        </label>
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
              <Button onClick={() => setEditor({ initial: item })} variant="secondary">Ubah</Button>
              <Button aria-label={`Hapus ${item.name}`} onClick={() => setDeleteItem(item)} variant="tertiary"><Trash2 size={16} /></Button>
            </div>
          </Card>
        )) : (
          <Card className="logistik-empty">Tidak ada data sesuai pencarian atau filter.</Card>
        )}
      </div>
      <Button className="logistik-add-button" onClick={() => { setFeedback(''); setEditor({ initial: null }) }}>
        <Plus size={18} />{isRoom ? 'Tambah Ruangan' : 'Tambah Inventaris'}
      </Button>
      {feedback && <p className="form-feedback" role="status">{feedback}</p>}
      {editor && <ResourceEditor initialValue={editor.initial} kind={kind} onClose={() => setEditor(null)} onSave={save} />}
      <Modal onClose={() => setDeleteItem(null)} open={Boolean(deleteItem)} title={`Nonaktifkan ${isRoom ? 'ruangan' : 'inventaris'}?`}>
        <p className="modal-copy">Data “{deleteItem?.name}” akan dinonaktifkan di sistem. Penghapusan ditolak otomatis bila masih terkait pengajuan aktif.</p>
        <div className="modal-actions">
          <Button onClick={() => setDeleteItem(null)} variant="secondary">Batal</Button>
          <Button onClick={deleteResource} variant="destructive">Nonaktifkan</Button>
        </div>
      </Modal>
    </div>
  )
}

export function ResourceDetail({ kind, ctx }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const isRoom = kind === 'room'
  const item = (isRoom ? ctx.rooms : ctx.inventory).find((value) => value.id === id)
  if (!item) return <div className="logistik-page"><BackLink to={location.state?.from || `/logistik/${isRoom ? 'ruangan' : 'inventaris'}`} /><Card><h2>Data tidak ditemukan</h2></Card></div>
  return (
    <div className="logistik-page">
      <BackLink to={location.state?.from || `/logistik/${isRoom ? 'ruangan' : 'inventaris'}`} />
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
        <Button onClick={() => navigate(-1)} variant="secondary">Kembali ke daftar</Button>
      </div>
    </div>
  )
}
