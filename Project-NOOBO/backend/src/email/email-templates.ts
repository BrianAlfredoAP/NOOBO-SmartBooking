const COLORS = {
  navy: '#153d70',
  blue: '#2463a6',
  soft: '#dcebfa',
  light: '#eef5fc',
  background: '#f7f8fa',
  white: '#ffffff',
  text: '#182b42',
  muted: '#65758b',
  border: '#dce3ec',
  success: '#16845b',
  successBg: '#e9f6ef',
  warning: '#b7791f',
  warningBg: '#fff5e5',
  danger: '#c53d3d',
  dangerBg: '#fdecec',
} as const;

type BadgeTone = 'info' | 'success' | 'warning' | 'danger';

interface DetailRow {
  label: string;
  value: string;
  mono?: boolean;
}

interface CalloutBox {
  title: string;
  body: string;
  tone: BadgeTone;
}

interface EmailLayoutInput {
  badgeText: string;
  badgeTone: BadgeTone;
  title: string;
  subtitle?: string;
  greeting: string;
  intro: string;
  details: DetailRow[];
  logisticsList?: string[];
  callout?: CalloutBox;
  cta?: { label: string; url: string };
  footnote?: string;
}

export interface PembinaApprovalEmailInput {
  namaPembina: string;
  peminjamEmail: string;
  nomorPengajuan: string;
  namaKegiatan: string;
  tujuanKegiatan?: string;
  tanggalMulai: Date | string;
  tanggalSelesai: Date | string;
  waktuMulai: string;
  waktuSelesai: string;
  jumlahPeserta: number;
  namaPaket: string;
  ruanganLabel?: string;
  logistikItems?: Array<{ nama: string; jumlah: number; satuan?: string }>;
  approvalUrl: string;
  ttlHours: number;
  expiresAt?: Date;
}

export interface PembinaDecisionEmailInput {
  namaPembina: string;
  nomorPengajuan: string;
  namaKegiatan: string;
  decision: 'APPROVE' | 'REJECT';
  reason?: string | null;
}

export interface PeminjamRejectedEmailInput {
  namaPeminjam: string;
  nomorPengajuan: string;
  namaKegiatan: string;
  reason?: string | null;
}

export interface LogisticsDecisionEmailInput {
  namaPeminjam: string;
  nomorPengajuan: string;
  namaKegiatan: string;
  keputusan: 'APPROVE' | 'REVISION' | 'REJECT';
  statusLabel: string;
  alasan?: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function toneColors(tone: BadgeTone): { fg: string; bg: string } {
  switch (tone) {
    case 'success':
      return { fg: COLORS.success, bg: COLORS.successBg };
    case 'warning':
      return { fg: COLORS.warning, bg: COLORS.warningBg };
    case 'danger':
      return { fg: COLORS.danger, bg: COLORS.dangerBg };
    default:
      return { fg: COLORS.blue, bg: COLORS.soft };
  }
}

export function formatIndonesianDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

function formatIndonesianDateTime(value: Date): string {
  if (Number.isNaN(value.getTime())) return '-';
  return `${new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Jakarta',
  }).format(value)} WIB`;
}

export function formatScheduleLabel(
  tanggalMulai: Date | string,
  waktuMulai: string,
  tanggalSelesai: Date | string,
  waktuSelesai: string,
): string {
  const start = formatIndonesianDate(tanggalMulai);
  const end = formatIndonesianDate(tanggalSelesai);
  if (start === end) {
    return `${start} · ${waktuMulai} – ${waktuSelesai} WIB`;
  }
  return `${start} (${waktuMulai}) – ${end} (${waktuSelesai}) WIB`;
}

function renderNooboEmail(input: EmailLayoutInput): string {
  const badge = toneColors(input.badgeTone);

  const detailRowsHtml = input.details
    .filter((row) => row.value.trim().length > 0)
    .map(
      (row, index, list) => `
      <tr>
        <td style="padding:10px 14px;font-size:13px;color:${COLORS.muted};width:38%;vertical-align:top;${index < list.length - 1 ? `border-bottom:1px solid ${COLORS.border};` : ''}">${escapeHtml(row.label)}</td>
        <td style="padding:10px 14px;font-size:13px;color:${COLORS.text};font-weight:600;vertical-align:top;${row.mono ? 'font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:0.3px;' : ''}${index < list.length - 1 ? `border-bottom:1px solid ${COLORS.border};` : ''}">${escapeHtml(row.value)}</td>
      </tr>`,
    )
    .join('');

  const logisticsHtml =
    input.logisticsList && input.logisticsList.length > 0
      ? `
      <div style="margin-top:16px;padding:14px 16px;background:${COLORS.light};border:1px solid ${COLORS.soft};border-radius:10px;">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:${COLORS.navy};margin-bottom:8px;">Daftar Logistik Diminta</div>
        <ul style="margin:0;padding-left:18px;color:${COLORS.text};font-size:13px;line-height:1.6;">
          ${input.logisticsList.map((item) => `<li style="margin-bottom:4px;">${escapeHtml(item)}</li>`).join('')}
        </ul>
      </div>`
      : '';

  const calloutHtml = input.callout
    ? (() => {
        const tone = toneColors(input.callout.tone);
        return `
        <div style="margin-top:16px;padding:14px 16px;background:${tone.bg};border-left:4px solid ${tone.fg};border-radius:8px;">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:${tone.fg};margin-bottom:4px;">${escapeHtml(input.callout.title)}</div>
          <div style="font-size:13px;line-height:1.6;color:${COLORS.text};">${escapeHtml(input.callout.body)}</div>
        </div>`;
      })()
    : '';

  const ctaHtml = input.cta
    ? `
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:24px;">
        <tr>
          <td align="center">
            <a href="${escapeHtml(input.cta.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:${COLORS.blue};color:${COLORS.white};text-decoration:none;font-size:14px;font-weight:700;padding:13px 28px;border-radius:10px;box-shadow:0 4px 12px rgba(21,61,112,0.22);">
              ${escapeHtml(input.cta.label)}
            </a>
          </td>
        </tr>
      </table>
      <div style="margin-top:16px;padding:12px 14px;background:${COLORS.background};border:1px dashed ${COLORS.border};border-radius:8px;font-size:12px;color:${COLORS.muted};line-height:1.5;word-break:break-all;">
        Jika tombol di atas tidak berfungsi, salin dan buka tautan ini di browser:<br/>
        <a href="${escapeHtml(input.cta.url)}" style="color:${COLORS.blue};text-decoration:underline;">${escapeHtml(input.cta.url)}</a>
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(input.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:${COLORS.background};font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${COLORS.text};">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:${COLORS.background};padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background-color:${COLORS.white};border:1px solid ${COLORS.border};border-radius:16px;overflow:hidden;box-shadow:0 6px 20px rgba(24,43,66,0.06);">
          <tr>
            <td style="background:linear-gradient(135deg,${COLORS.navy} 0%,${COLORS.blue} 100%);padding:24px 28px;color:${COLORS.white};">
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td>
                    <div style="font-size:20px;font-weight:800;letter-spacing:1.2px;color:${COLORS.white};">NOOBO</div>
                    <div style="font-size:12px;color:${COLORS.soft};margin-top:2px;">SmartBooking Campus · Sistem Peminjaman Fasilitas</div>
                  </td>
                  <td align="right" valign="top">
                    <span style="display:inline-block;padding:5px 12px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.4px;background-color:${badge.bg};color:${badge.fg};">${escapeHtml(input.badgeText)}</span>
                  </td>
                </tr>
              </table>
              <h1 style="margin:18px 0 4px 0;font-size:20px;line-height:1.3;font-weight:700;color:${COLORS.white};">${escapeHtml(input.title)}</h1>
              ${input.subtitle ? `<p style="margin:0;font-size:13px;color:${COLORS.soft};">${escapeHtml(input.subtitle)}</p>` : ''}
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px;">
              <p style="margin:0 0 8px 0;font-size:15px;font-weight:600;color:${COLORS.text};">${escapeHtml(input.greeting)}</p>
              <p style="margin:0 0 20px 0;font-size:14px;line-height:1.65;color:${COLORS.muted};">${escapeHtml(input.intro)}</p>
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:${COLORS.background};border:1px solid ${COLORS.border};border-radius:12px;border-collapse:separate;overflow:hidden;">
                ${detailRowsHtml}
              </table>
              ${logisticsHtml}
              ${calloutHtml}
              ${ctaHtml}
              ${input.footnote ? `<p style="margin:20px 0 0 0;font-size:12px;line-height:1.6;color:${COLORS.muted};">${escapeHtml(input.footnote)}</p>` : ''}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background-color:${COLORS.background};border-top:1px solid ${COLORS.border};text-align:center;">
              <p style="margin:0;font-size:12px;color:${COLORS.muted};">Email ini dikirim otomatis oleh <strong>NOOBO SmartBooking Campus</strong>. Mohon tidak membalas email ini.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildPembinaApprovalEmail(input: PembinaApprovalEmailInput): {
  subject: string;
  text: string;
  html: string;
} {
  const schedule = formatScheduleLabel(
    input.tanggalMulai,
    input.waktuMulai,
    input.tanggalSelesai,
    input.waktuSelesai,
  );
  const logisticsList = (input.logistikItems ?? []).map(
    (item) => `${item.nama} — ${item.jumlah} ${item.satuan || 'unit'}`,
  );
  const expiryText = input.expiresAt
    ? `${formatIndonesianDateTime(input.expiresAt)} (${input.ttlHours} jam)`
    : `${input.ttlHours} jam sejak email ini dikirim`;

  const details: DetailRow[] = [
    { label: 'Nomor Pengajuan', value: input.nomorPengajuan, mono: true },
    { label: 'Nama Kegiatan', value: input.namaKegiatan },
    ...(input.tujuanKegiatan
      ? [{ label: 'Tujuan Kegiatan', value: input.tujuanKegiatan }]
      : []),
    { label: 'Jadwal Kegiatan', value: schedule },
    { label: 'Jumlah Peserta', value: `${input.jumlahPeserta} orang` },
    {
      label: 'Paket & Ruangan',
      value: input.ruanganLabel
        ? `${input.namaPaket} (${input.ruanganLabel})`
        : input.namaPaket,
    },
    { label: 'Diajukan Oleh', value: input.peminjamEmail },
    { label: 'Batas Persetujuan', value: expiryText },
  ];

  const subject = `[NOOBO] Permohonan Persetujuan: ${input.namaKegiatan} (${input.nomorPengajuan})`;
  const text = [
    `Yth. ${input.namaPembina},`,
    '',
    `${input.peminjamEmail} mengajukan permohonan peminjaman fasilitas kampus melalui NOOBO SmartBooking.`,
    '',
    `Nomor Pengajuan : ${input.nomorPengajuan}`,
    `Kegiatan        : ${input.namaKegiatan}`,
    ...(input.tujuanKegiatan ? [`Tujuan          : ${input.tujuanKegiatan}`] : []),
    `Jadwal          : ${schedule}`,
    `Jumlah Peserta  : ${input.jumlahPeserta} orang`,
    `Paket           : ${input.namaPaket}${input.ruanganLabel ? ` (${input.ruanganLabel})` : ''}`,
    ...(logisticsList.length
      ? [`Logistik        : ${logisticsList.join(', ')}`]
      : []),
    `Batas Tautan    : ${expiryText}`,
    '',
    `Silakan buka tautan berikut untuk meninjau detail dan memberi keputusan:`,
    input.approvalUrl,
    '',
    'Tautan persetujuan bersifat rahasia dan hanya dapat digunakan satu kali.',
  ].join('\n');

  const html = renderNooboEmail({
    badgeText: 'MENUNGGU PERSETUJUAN',
    badgeTone: 'warning',
    title: 'Permohonan Persetujuan Peminjaman',
    subtitle: `${input.namaKegiatan} · ${input.nomorPengajuan}`,
    greeting: `Yth. ${input.namaPembina},`,
    intro: `Terdapat pengajuan peminjaman fasilitas kampus baru dari ${input.peminjamEmail} yang memerlukan tinjauan dan persetujuan Anda sebagai Pembina.`,
    details,
    logisticsList,
    callout: {
      title: 'Tautan Sekali Pakai',
      body: `Anda tidak perlu membuat akun untuk memberikan keputusan. Klik tombol di bawah untuk menyetujui atau menolak pengajuan sebelum ${expiryText}.`,
      tone: 'info',
    },
    cta: {
      label: 'Tinjau & Beri Keputusan →',
      url: input.approvalUrl,
    },
    footnote:
      'Demi keamanan, tautan persetujuan hanya berlaku untuk satu kali keputusan dan tidak dapat dibagikan ke pihak lain.',
  });

  return { subject, text, html };
}

export function buildPembinaDecisionEmail(input: PembinaDecisionEmailInput): {
  subject: string;
  text: string;
  html: string;
} {
  const approved = input.decision === 'APPROVE';
  const decisionLabel = approved ? 'DISETUJUI' : 'DITOLAK';
  const subject = `[NOOBO] Konfirmasi Keputusan (${decisionLabel}): ${input.nomorPengajuan}`;
  const text = [
    `Yth. ${input.namaPembina},`,
    '',
    `Keputusan Anda untuk pengajuan ${input.nomorPengajuan} telah tercatat.`,
    `Keputusan: ${decisionLabel}`,
    `Kegiatan: ${input.namaKegiatan}`,
    ...(input.reason ? [`Alasan: ${input.reason}`] : []),
    '',
    'Terima kasih.',
  ].join('\n');

  const html = renderNooboEmail({
    badgeText: decisionLabel,
    badgeTone: approved ? 'success' : 'danger',
    title: 'Konfirmasi Keputusan Pembina',
    subtitle: input.nomorPengajuan,
    greeting: `Yth. ${input.namaPembina},`,
    intro: approved
      ? 'Keputusan persetujuan Anda telah tercatat di sistem. Pengajuan kini diteruskan ke antrean pemeriksaan Logistik Kampus.'
      : 'Keputusan penolakan Anda telah tercatat di sistem dan notifikasi telah dikirimkan kepada Peminjam.',
    details: [
      { label: 'Nomor Pengajuan', value: input.nomorPengajuan, mono: true },
      { label: 'Nama Kegiatan', value: input.namaKegiatan },
      { label: 'Keputusan Anda', value: decisionLabel },
    ],
    callout: input.reason
      ? {
          title: 'Catatan / Alasan',
          body: input.reason,
          tone: approved ? 'info' : 'danger',
        }
      : undefined,
    footnote: 'Terima kasih telah menggunakan NOOBO SmartBooking Campus.',
  });

  return { subject, text, html };
}

export function buildPeminjamRejectedEmail(
  input: PeminjamRejectedEmailInput,
): {
  subject: string;
  text: string;
  html: string;
} {
  const subject = `[NOOBO] Pengajuan ${input.nomorPengajuan} Ditolak Pembina`;
  const text = [
    `Halo ${input.namaPeminjam},`,
    '',
    `Pengajuan ${input.nomorPengajuan} (${input.namaKegiatan}) ditolak oleh Pembina.`,
    ...(input.reason ? [`Alasan: ${input.reason}`] : []),
    '',
    'Silakan ajukan ulang setelah memperbaiki pengajuan.',
  ].join('\n');

  const html = renderNooboEmail({
    badgeText: 'DITOLAK PEMBINA',
    badgeTone: 'danger',
    title: 'Pengajuan Peminjaman Ditolak',
    subtitle: `${input.namaKegiatan} · ${input.nomorPengajuan}`,
    greeting: `Halo ${input.namaPeminjam},`,
    intro:
      'Mohon maaf, pengajuan peminjaman fasilitas Anda belum dapat disetujui oleh Pembina. Silakan tinjau alasan di bawah sebelum mengajukan ulang.',
    details: [
      { label: 'Nomor Pengajuan', value: input.nomorPengajuan, mono: true },
      { label: 'Nama Kegiatan', value: input.namaKegiatan },
      { label: 'Status', value: 'Ditolak Pembina' },
    ],
    callout: input.reason
      ? {
          title: 'Alasan Penolakan',
          body: input.reason,
          tone: 'danger',
        }
      : undefined,
    footnote:
      'Anda dapat membuat pengajuan baru di aplikasi NOOBO setelah menyesuaikan kebutuhan kegiatan.',
  });

  return { subject, text, html };
}

export function buildLogisticsDecisionEmail(
  input: LogisticsDecisionEmailInput,
): {
  subject: string;
  text: string;
  html: string;
} {
  const tone: BadgeTone =
    input.keputusan === 'APPROVE'
      ? 'success'
      : input.keputusan === 'REVISION'
        ? 'warning'
        : 'danger';
  const nextInfo =
    input.keputusan === 'APPROVE'
      ? 'Fasilitas dan stok telah dikunci untuk jadwal kegiatan Anda. Silakan unduh Surat Bukti Peminjaman (SBP) setelah diterbitkan oleh Logistik.'
      : input.keputusan === 'REVISION'
        ? 'Logistik meminta beberapa perbaikan pada pengajuan Anda. Silakan periksa catatan dan tindak lanjuti melalui aplikasi.'
        : 'Silakan periksa catatan Logistik dan ajukan ulang bila diperlukan.';

  const subject = `[NOOBO] Keputusan Logistik (${input.statusLabel}): ${input.nomorPengajuan}`;
  const text = [
    `Halo ${input.namaPeminjam},`,
    '',
    `Keputusan Logistik untuk pengajuan ${input.nomorPengajuan} (${input.namaKegiatan}) telah dicatat.`,
    `Status: ${input.statusLabel}`,
    ...(input.alasan ? [`Catatan Logistik: ${input.alasan}`] : []),
    '',
    nextInfo,
  ].join('\n');

  const html = renderNooboEmail({
    badgeText: input.statusLabel.toUpperCase(),
    badgeTone: tone,
    title: 'Pembaruan Keputusan Logistik Kampus',
    subtitle: `${input.namaKegiatan} · ${input.nomorPengajuan}`,
    greeting: `Halo ${input.namaPeminjam},`,
    intro: nextInfo,
    details: [
      { label: 'Nomor Pengajuan', value: input.nomorPengajuan, mono: true },
      { label: 'Nama Kegiatan', value: input.namaKegiatan },
      { label: 'Status Terbaru', value: input.statusLabel },
    ],
    callout: input.alasan
      ? {
          title: 'Catatan Logistik Kampus',
          body: input.alasan,
          tone,
        }
      : undefined,
    footnote:
      'Buka aplikasi NOOBO untuk memantau progres peminjaman dan mengakses dokumen resmi.',
  });

  return { subject, text, html };
}
