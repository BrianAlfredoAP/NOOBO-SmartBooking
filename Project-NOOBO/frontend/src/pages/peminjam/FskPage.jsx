import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ClipboardList, Loader2, Sparkles } from 'lucide-react'
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Time24Input from '../../components/ui/Time24Input.jsx'
import { validateFskStep } from '../../utils/peminjam-workflow.js'
import { formatTimeRange } from '../../utils/time-format.js'
import StageProgress from '../../components/common/StageProgress.jsx'

const stages = ['Data & kegiatan', 'Jadwal', 'Fasilitas']

function FskPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    fsk,
    setFsk,
    fskStep,
    setFskStep,
    equipmentCatalog = [],
    generateRecommendations,
    clearRecommendations,
  } = useOutletContext()
  const [selectedEquipmentIds, setSelectedEquipmentIds] = useState(() => new Set(
    Object.entries(fsk.equipment).filter(([, quantity]) => Number(quantity) > 0).map(([id]) => id),
  ))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [stepDir, setStepDir] = useState('none')
  const submittingRef = useRef(false)

  const updateField = (name, value) => {
    if (location.state?.from === '/peminjam/ajukan/rekomendasi') clearRecommendations()
    if (name === 'date') setFsk({ date: value, ...(!fsk.endDate || fsk.endDate === fsk.date ? { endDate: value } : {}) })
    else setFsk({ [name]: value })
    if (errors[name]) setErrors((current) => ({ ...current, [name]: '' }))
    if (submitError) setSubmitError('')
  }

  const updateEquipment = (id, value) => {
    if (location.state?.from === '/peminjam/ajukan/rekomendasi') clearRecommendations()
    setFsk({ equipment: { ...fsk.equipment, [id]: value } })
    const stock = equipmentCatalog.find((item) => item.id === id)?.stock
    const quantity = Number(value)
    const message = value !== '' && stock != null && quantity > stock
      ? `Jumlah melebihi stok yang tersedia (${stock} unit).`
      : ''
    setErrors((current) => ({ ...current, [`equipment_${id}`]: message }))
    if (submitError) setSubmitError('')
  }

  const toggleEquipment = (id, checked) => {
    setSelectedEquipmentIds((current) => {
      const next = new Set(current)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
    updateEquipment(id, checked ? (fsk.equipment[id] || 1) : '')
  }

  const continueStep = async (event) => {
    event.preventDefault()
    if (submittingRef.current) return
    setSubmitError('')
    const nextErrors = validateFskStep(fskStep, fsk, equipmentCatalog, [...selectedEquipmentIds])
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    if (fskStep < stages.length - 1) {
      setStepDir('forward')
      setFskStep(fskStep + 1)
      return
    }
    submittingRef.current = true
    setSubmitting(true)
    try {
      await generateRecommendations()
    } catch (error) {
      setSubmitError(error.message)
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const goBack = () => {
    setErrors({})
    setSubmitError('')
    if (fskStep > 0) {
      setStepDir('backward')
      setFskStep(fskStep - 1)
    } else {
      navigate(location.state?.from || '/peminjam')
    }
  }

  const selectedEquipment = equipmentCatalog.filter(({ id }) => selectedEquipmentIds.has(id))
  const stepHasErrors = Object.keys(validateFskStep(fskStep, fsk, equipmentCatalog, [...selectedEquipmentIds])).length > 0

  return (
    <div className="workflow-page">
      <Link className="workflow-back-link" to="/peminjam"><ArrowLeft size={17} aria-hidden="true" />Dashboard</Link>
      <header className="workflow-heading">
        <p className="eyebrow">FORM SPESIFIKASI KEBUTUHAN</p>
        <h1>Ajukan Peminjaman</h1>
        <p className="page-description">Lengkapi kebutuhan kegiatan untuk mendapatkan rekomendasi ruangan dan logistik dari sistem.</p>
      </header>

      <StageProgress activeIndex={fskStep} stages={stages} label="Tahapan pengisian FSK" />

      <form className="workflow-form fsk-form" noValidate onSubmit={continueStep}>
        <div className="fsk-step-panel" data-dir={stepDir} key={fskStep}>
          {fskStep === 0 && (
            <>
              <Card className="workflow-card">
                <div className="workflow-card__heading"><span className="workflow-card__icon"><ClipboardList size={19} aria-hidden="true" /></span><div><h2>Data peminjam</h2><p>Pastikan identitas kontak sudah sesuai sebelum melanjutkan.</p></div></div>
                <div className="workflow-fields">
                  <Input error={errors.borrowerName} label="Nama lengkap" placeholder="Masukkan nama lengkapmu" onChange={(event) => updateField('borrowerName', event.target.value)} required value={fsk.borrowerName} />
                  <Input error={errors.organization} label="Organisasi atau unit kegiatan" placeholder="Masukkan nama organisasi atau unit kegiatan" onChange={(event) => updateField('organization', event.target.value)} required value={fsk.organization} />
                  <Input autoComplete="tel" inputMode="numeric" hint="Opsional untuk kebutuhan kontak." label="Nomor WhatsApp" placeholder="081XXXXXXXXX" onChange={(event) => updateField('whatsapp', event.target.value.replace(/[^0-9]/g, ''))} type="tel" value={fsk.whatsapp} />
                </div>
              </Card>
              <Card className="workflow-card fsk-event-details">
                <h2>Informasi kegiatan</h2>
                <div className="workflow-fields">
                  <Input error={errors.eventName} label="Nama kegiatan" placeholder="Contoh: Lokakarya Fotografi" onChange={(event) => updateField('eventName', event.target.value)} required value={fsk.eventName} />
                  <label className="form-field" htmlFor="event-purpose">
                    <span className="form-field__label">Tujuan atau informasi kegiatan<span aria-hidden="true"> *</span></span>
                    <textarea id="event-purpose" required placeholder="Contoh: Melatih anggota baru menggunakan kamera dan mengatur pencahayaan." className={`form-control workflow-textarea ${errors.purpose ? 'form-control--error' : ''}`} aria-invalid={Boolean(errors.purpose)} maxLength={500} onChange={(event) => updateField('purpose', event.target.value)} value={fsk.purpose} />
                    <span className={`form-field__message ${errors.purpose ? 'form-field__message--error' : ''}`}>{errors.purpose || `Wajib diisi · ${fsk.purpose.length}/500 karakter`}</span>
                  </label>
                </div>
              </Card>
            </>
          )}

          {fskStep === 1 && (
            <Card className="workflow-card">
              <h2>Jumlah peserta dan jadwal</h2>
              <div className="workflow-fields">
                <Input error={errors.participants} label="Jumlah peserta" placeholder="Contoh: 30" min="1" max="10000" onChange={(event) => updateField('participants', event.target.value)} required type="number" value={fsk.participants} />
                <Input error={errors.date} label="Tanggal mulai kegiatan" hint="Pilih hari pertama kegiatan di kalender." onChange={(event) => updateField('date', event.target.value)} required type="date" value={fsk.date} />
                <Input error={errors.endDate} label="Tanggal selesai kegiatan" hint="Untuk kegiatan satu hari, pilih tanggal yang sama." onChange={(event) => updateField('endDate', event.target.value)} required type="date" value={fsk.endDate} />
                <div className="workflow-time-grid">
                  <Time24Input error={errors.startTime} label="Waktu mulai" onChange={(value) => updateField('startTime', value)} required value={fsk.startTime} />
                  <Time24Input error={errors.endTime} label="Waktu selesai" onChange={(value) => updateField('endTime', value)} required value={fsk.endTime} />
                </div>
              </div>
            </Card>
          )}

          {fskStep === 2 && (
            <>
              <Card className="workflow-card">
                <h2>Fasilitas dan barang yang dibutuhkan</h2>
                <p className="workflow-card__description">Centang barang yang dibutuhkan, lalu isi jumlahnya sesuai stok.</p>
                <div className="equipment-list">
                  {equipmentCatalog.map(({ id, label, unit, stock }) => {
                    const chosen = selectedEquipmentIds.has(id)
                    return (
                      <div className={`equipment-row ${chosen ? 'is-selected' : ''}`} key={id}>
                        <label className="equipment-row__choice">
                          <input checked={chosen} onChange={(event) => toggleEquipment(id, event.target.checked)} type="checkbox" />
                          <span>{label}{stock != null ? ` (stok ${stock} ${unit})` : ''}</span>
                        </label>
                        {chosen && errors[`equipment_${id}`] && <small className="equipment-row__error" role="alert">{errors[`equipment_${id}`].startsWith('Jumlah melebihi stok') ? 'melebihi stok.' : errors[`equipment_${id}`]}</small>}
                        {id !== 'lainnya' && (
                          <div aria-hidden={!chosen} className={`equipment-quantity-wrap ${chosen ? 'is-open' : ''}`}>
                            <label className="equipment-quantity">
                              <span>Jumlah</span>
                              <input
                                aria-invalid={Boolean(chosen && errors[`equipment_${id}`])}
                                aria-label={`Jumlah ${label}`}
                                className={`form-control ${chosen && errors[`equipment_${id}`] ? 'form-control--error' : ''}`}
                                disabled={!chosen}
                                max={stock || 999}
                                min="1"
                                onChange={(event) => updateEquipment(id, event.target.value)}
                                tabIndex={chosen ? 0 : -1}
                                type="number"
                                value={fsk.equipment[id] ?? ''}
                              />
                              <small>{unit}</small>
                            </label>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
                <div aria-hidden={!fsk.equipment.lainnya} className={`fsk-other-equipment ${fsk.equipment.lainnya ? 'is-open' : ''}`}>
                  <div className="fsk-other-equipment__inner">
                    <Input
                      disabled={!fsk.equipment.lainnya}
                      error={fsk.equipment.lainnya ? errors.otherEquipment : ''}
                      hint="Sebutkan fasilitas atau barang yang dimaksud."
                      label="Keterangan lainnya"
                      maxLength={100}
                      onChange={(event) => updateField('otherEquipment', event.target.value)}
                      placeholder="Contoh: Papan tulis portabel"
                      required={Boolean(fsk.equipment.lainnya)}
                      tabIndex={fsk.equipment.lainnya ? 0 : -1}
                      value={fsk.otherEquipment}
                    />
                  </div>
                </div>
              </Card>
              <Card className="workflow-card">
                <label className="form-field" htmlFor="special-needs">
                  <span className="form-field__label">Kebutuhan khusus atau catatan tambahan</span>
                  <textarea id="special-needs" placeholder="Contoh: Susun kursi membentuk lingkaran untuk diskusi." className="form-control workflow-textarea" maxLength={500} onChange={(event) => updateField('specialNeeds', event.target.value)} value={fsk.specialNeeds} />
                  <span className="form-field__message">Opsional · {fsk.specialNeeds.length}/500 karakter</span>
                </label>
              </Card>
              <Card className="fsk-summary">
                <h2>Ringkasan kebutuhan</h2>
                <dl>
                  <div><dt>Kegiatan</dt><dd>{fsk.eventName}</dd></div>
                  <div><dt>Peserta</dt><dd>{fsk.participants} orang</dd></div>
                  <div><dt>Jadwal</dt><dd>{fsk.date}{fsk.endDate && fsk.endDate !== fsk.date ? ` – ${fsk.endDate}` : ''} · {formatTimeRange(fsk.startTime, fsk.endTime)}</dd></div>
                  <div>
                    <dt>Fasilitas</dt>
                    <dd>{selectedEquipment.length ? (
                      <ul>
                        {selectedEquipment.map((item) => <li key={item.id}>{item.label}</li>)}
                      </ul>
                    ) : 'Belum memilih fasilitas tambahan'}</dd>
                  </div>
                </dl>
              </Card>
            </>
          )}
        </div>

        {submitError && <p className="logistik-error" role="alert">{submitError}</p>}

        <div className="workflow-actions">
          <Button disabled={submitting} onClick={goBack} type="button" variant="secondary">Kembali</Button>
          <Button disabled={submitting} type="submit" variant={stepHasErrors ? 'muted' : 'primary'}>
            {fskStep === stages.length - 1 ? (submitting ? 'Memproses dengan Noobo Ai Assistant…' : 'Lihat Rekomendasi') : 'Lanjut'}
            {!submitting && <ArrowRight size={16} aria-hidden="true" />}
          </Button>
        </div>
      </form>

      {submitting && (
        <div className="modal-backdrop ai-loading-backdrop" role="status" aria-live="polite" aria-busy="true">
          <div className="ui-modal ai-loading-card">
            <span className="ai-loading-badge" aria-hidden="true">
              <Sparkles size={20} />
              <Loader2 className="ai-loading-spinner" size={16} />
            </span>
            <h2>Noobo Ai Assistant</h2>
            <p>Sedang menganalisis kebutuhan kegiatan, ketersediaan jadwal, dan stok untuk menyusun rekomendasi paket terbaik…</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default FskPage
