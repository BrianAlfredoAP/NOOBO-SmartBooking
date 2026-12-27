import { describe, expect, it } from 'vitest';
import {
  buildLogisticsDecisionEmail,
  buildPembinaApprovalEmail,
  buildPembinaDecisionEmail,
} from './email-templates.js';

describe('NOOBO HTML email templates', () => {
  it('renders dynamic Pembina approval email with NOOBO colors, CTA button, and escaped HTML', () => {
    const mail = buildPembinaApprovalEmail({
      namaPembina: 'Gibran <Pembina>',
      peminjamEmail: 'mahasiswa@campus.ac.id',
      nomorPengajuan: 'FPP-20261214-D4094C1E',
      namaKegiatan: 'Workshop Fotografi',
      tujuanKegiatan: 'Pelatihan kamera & lighting',
      tanggalMulai: '2026-12-15',
      tanggalSelesai: '2026-12-15',
      waktuMulai: '09:00',
      waktuSelesai: '15:00',
      jumlahPeserta: 30,
      namaPaket: 'Paket Ruang Rapat UKM',
      ruanganLabel: 'Ruang Rapat UKM · Gedung PKM Lt. 2 · kapasitas 30 orang',
      logistikItems: [{ nama: 'Proyektor Epson', jumlah: 1, satuan: 'unit' }],
      approvalUrl: 'https://noobo-app.gebe-lab.my.id/pembina/approval/token123',
      ttlHours: 48,
    });

    expect(mail.subject).toContain('Workshop Fotografi');
    expect(mail.html).toContain('#153d70');
    expect(mail.html).toContain('#2463a6');
    expect(mail.html).toContain('Tinjau &amp; Beri Keputusan');
    expect(mail.html).toContain('Gibran &lt;Pembina&gt;');
    expect(mail.html).toContain('Proyektor Epson — 1 unit');
    expect(mail.html).toContain('30 orang');
    expect(mail.text).toContain('https://noobo-app.gebe-lab.my.id/pembina/approval/token123');
  });

  it('uses distinct status colors for APPROVE vs REJECT decisions', () => {
    const approved = buildPembinaDecisionEmail({
      namaPembina: 'Dr. Budi',
      nomorPengajuan: 'FPP-1',
      namaKegiatan: 'Seminar',
      decision: 'APPROVE',
    });
    const rejected = buildLogisticsDecisionEmail({
      namaPeminjam: 'Aria',
      nomorPengajuan: 'FPP-1',
      namaKegiatan: 'Seminar',
      keputusan: 'REJECT',
      statusLabel: 'Ditolak Logistik',
      alasan: 'Jadwal bentrok',
    });

    expect(approved.html).toContain('#16845b');
    expect(rejected.html).toContain('#c53d3d');
    expect(rejected.html).toContain('Jadwal bentrok');
  });
});
