import { useState } from 'react'
import AboutBrand from '../../components/layout/AboutBrand.jsx'
import { CalendarCheck, CircleHelp, ClipboardList, FileCheck2, Info, LogOut, PackageCheck, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import AccordionItem from '../../components/ui/Accordion.jsx'
import LineChevron from '../../components/ui/LineChevron.jsx'
import { Link } from 'react-router'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { BackLink, PageTitle } from './logisticsShared.jsx'

export function LogisticsAboutPage() {
  const features = [
    [ClipboardList, 'Form Spesifikasi Kebutuhan (FSK)', 'Mencatat kebutuhan kegiatan, jadwal, dan fasilitas.'],
    [Sparkles, 'Rekomendasi Paket', 'Membantu memilih paket ruangan dan logistik yang sesuai.'],
    [FileCheck2, 'Form Pengajuan Peminjaman (FPP)', 'Menyusun informasi pengajuan untuk ditinjau.'],
    [ShieldCheck, 'Persetujuan', 'Melibatkan Pembina dan Logistik Kampus.'],
    [CalendarCheck, 'SBP', 'Dokumen bukti peminjaman setelah persetujuan.'],
    [PackageCheck, 'SBPG', 'Laporan fasilitas dan proses pengembalian.'],
  ]
  const developers = ['Aria Restu Pambudi', 'Bagas Dwi Andra', 'Brian Alfredo Adhita Putra', 'Tungkot Isahito Eleazar', 'M Gibran Khalilullah']
  return (
    <div className="workflow-page about-page">
      <BackLink to="/logistik/profil" />
      <header className="workflow-heading"><p className="eyebrow">INFORMASI APLIKASI</p><h1>Tentang NOOBO</h1></header>
      <AboutBrand />
      <section className="about-editorial"><p className="about-lead">Sistem peminjaman ruangan dan fasilitas logistik kampus berbasis web dengan rekomendasi paket.</p><p>NOOBO membantu peminjam menyampaikan kebutuhan kegiatan, memilih ruangan dan logistik, mengajukan peminjaman, serta mengikuti proses persetujuan dan pengelolaan dokumen peminjaman maupun pengembalian.</p></section>
      <section className="about-section"><h2>Fitur utama</h2><div className="about-feature-list">{features.map(([Icon, title, description]) => <div className="about-feature" key={title}><Icon size={19} /><div><h3>{title}</h3><p>{description}</p></div></div>)}</div></section>
      <section className="about-section"><h2>Pengembang</h2><ol className="developer-list">{developers.map((name, index) => <li key={name}><span>{String(index + 1).padStart(2, '0')}</span>{name}</li>)}</ol></section>
    </div>
  )
}

export function ProfilePage({ ctx, section }) {
  const [logoutOpen, setLogoutOpen] = useState(false)
  const p = ctx.profile
  if (section === 'info') {
    return (
      <div className="workflow-page">
        <BackLink to="/logistik/profil" />
        <header className="workflow-heading"><p className="eyebrow">AKUN LOGISTIK</p><h1>Informasi Petugas</h1></header>
        <Card className="profile-card">
          <div aria-hidden="true" className="dashboard-avatar">{p.initials}</div>
          <div className="profile-identity"><h2>{p.name}</h2><p>{p.roleLabel}</p></div>
          <dl className="confirmation-details profile-readonly">
            <div><dt>Email Akun</dt><dd>{p.email}</dd></div>
            <div><dt>Bagian/Unit Kerja</dt><dd>{p.unit}</dd></div>
          </dl>
        </Card>
      </div>
    )
  }
  if (section === 'help') {
    return (
      <div className="logistik-page">
        <BackLink to="/logistik/profil" />
        <PageTitle eyebrow="DUKUNGAN" title="Bantuan & Kontak" description="Panduan singkat untuk pekerjaan Logistik Kampus." />
        <div className="help-faq help-faq--logistik">
          <AccordionItem className="help-faq__item" contentClassName="faq-answer-body" icon={<LineChevron className="logistik-chevron" />} title="Bagaimana memproses pengajuan?" triggerClassName="help-faq__trigger">
            <p>Proses pengajuan setelah Pembina menyetujuinya. Periksa jadwal, kapasitas ruangan, ketersediaan, dan stok sebelum memberi keputusan.</p>
          </AccordionItem>
          <AccordionItem className="help-faq__item" contentClassName="faq-answer-body" icon={<LineChevron className="logistik-chevron" />} title="Kapan dokumen SBP tersedia?" triggerClassName="help-faq__trigger">
            <p>SBP resmi (PDF) dapat diterbitkan setelah pengajuan disetujui Pembina dan Logistik.</p>
          </AccordionItem>
          <AccordionItem className="help-faq__item" contentClassName="faq-answer-body" icon={<LineChevron className="logistik-chevron" />} title="Bagaimana memeriksa pengembalian?" triggerClassName="help-faq__trigger">
            <p>Buka transaksi yang memiliki laporan SBPG, periksa kondisi barang, catat temuan bila ada, lalu selesaikan pemeriksaan.</p>
          </AccordionItem>
        </div>
      </div>
    )
  }
  if (section === 'about') return <LogisticsAboutPage />
  return (
    <div className="workflow-page logistik-profile-page">
      <header className="workflow-heading logistik-data-home__heading"><h1>Profil Saya</h1></header>
      <Card className="profile-card">
        <div aria-hidden="true" className="dashboard-avatar">{p.initials}</div>
        <div className="profile-identity"><h2>{p.name}</h2><p>{p.roleLabel}</p></div>
        <dl className="confirmation-details profile-readonly">
          <div><dt>Email Akun</dt><dd>{p.email}</dd></div>
          <div><dt>Bagian/Unit Kerja</dt><dd>{p.unit}</dd></div>
        </dl>
      </Card>
      <section className="profile-menu">
        <h2>Pengaturan &amp; informasi</h2>
        <Link className="profile-menu-card" to="/logistik/profil/informasi"><UserRound size={19} /><span><strong>Informasi Petugas</strong><small>Lihat informasi akun.</small></span><LineChevron className="logistik-chevron" /></Link>
        <Link className="profile-menu-card" to="/logistik/profil/bantuan"><CircleHelp size={19} /><span><strong>Bantuan &amp; Kontak</strong><small>Panduan penggunaan layanan.</small></span><LineChevron className="logistik-chevron" /></Link>
        <Link className="profile-menu-card" to="/logistik/profil/tentang"><Info size={19} /><span><strong>Tentang NOOBO</strong><small>Informasi aplikasi dan fitur.</small></span><LineChevron className="logistik-chevron" /></Link>
      </section>
      <Button className="profile-logout" onClick={() => setLogoutOpen(true)} variant="tertiary"><LogOut size={16} />Keluar</Button>
      <Modal onClose={() => setLogoutOpen(false)} open={logoutOpen} title="Keluar dari akun?">
        <p className="modal-copy">Sesi Logistik Anda akan diakhiri.</p>
        <div className="modal-actions"><Button onClick={() => setLogoutOpen(false)} variant="secondary">Batal</Button><Button onClick={ctx.logout}>Keluar</Button></div>
      </Modal>
    </div>
  )
}
