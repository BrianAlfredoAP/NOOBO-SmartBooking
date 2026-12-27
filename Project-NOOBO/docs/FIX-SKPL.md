# Catatan Alur Aplikasi NOOBO dan Evaluasi terhadap SKPL

Dokumen ini menjelaskan alur aplikasi NOOBO berdasarkan implementasi yang tersedia di project. SKPL lama digunakan sebagai referensi pembanding untuk menemukan perbedaan; isi dokumen ini tidak menganggap kebutuhan SKPL sebagai fitur aplikasi yang sudah tersedia.

## 1. Pendahuluan

### 1.1 Tujuan Penulisan Dokumen

Dokumen ini bertujuan mendeskripsikan alur NOOBO yang telah dibuat, termasuk peran pengguna, halaman, aksi, status pengajuan, dan dokumen yang digunakan. Deskripsi disusun dari struktur route, halaman frontend, pemanggilan API, serta alur status yang ditemukan di project.

Setelah alur aplikasi dijelaskan, SKPL lama dipakai sebagai referensi untuk mencatat kesesuaian dan perbedaan. Tujuannya agar evaluasi maupun perubahan berikutnya berangkat dari kondisi aplikasi sebenarnya dan tidak menyatakan fitur yang belum diimplementasikan sebagai fitur yang sudah ada.

### 1.2 Ruang Lingkup / Cakupan Dokumen

Dokumen ini mencakup alur aplikasi yang sudah ditemukan pada project:

- login dan akses berdasarkan peran Peminjam atau Logistik;
- pengisian FSK bertahap untuk data peminjam/kegiatan, jadwal, peserta, dan kebutuhan fasilitas;
- permintaan rekomendasi paket, perbandingan pilihan, dan pemilihan paket ruangan beserta logistik;
- peninjauan draft FPP, pemilihan Pembina, persetujuan syarat, konfirmasi, dan pengiriman pengajuan;
- keputusan Pembina melalui tautan persetujuan;
- pemeriksaan dan keputusan Logistik, termasuk persetujuan, penolakan atau permintaan perbaikan, serta penerbitan SBP;
- pemantauan status pengajuan oleh Peminjam;
- pengiriman laporan pengembalian SBPG oleh Peminjam dan pemeriksaan kondisi/temuan oleh Logistik;
- halaman pendukung seperti dashboard, riwayat, dokumen, notifikasi, data ruangan/inventaris, dan profil.

Dokumen ini membedakan perilaku yang tampak pada kode dari hal yang belum dipastikan atau belum diverifikasi saat aplikasi dijalankan. Cakupannya tidak menyatakan bahwa aplikasi sudah mendukung semua kebutuhan SKPL, termasuk penggunaan AI atau konfigurasi multi-kampus; hal tersebut harus dibuktikan tersendiri.

### 1.3 Definisi, Singkatan, dan Akronim

| Istilah | Kepanjangan | Arti dalam aplikasi |
|---|---|---|
| SKPL | Spesifikasi Kebutuhan Perangkat Lunak | Dokumen referensi yang digunakan untuk membandingkan kebutuhan dengan implementasi aplikasi. |
| NOOBO | — | Aplikasi web untuk mengelola pengajuan peminjaman ruangan dan fasilitas kampus. |
| Peminjam | — | Pengguna yang mengisi FSK, memilih paket, mengirim dan memantau pengajuan, serta melaporkan pengembalian. |
| Logistik | Logistik Kampus | Pengguna yang mengelola data ruangan dan inventaris, memproses pengajuan, menerbitkan SBP, serta memeriksa pengembalian. |
| Pembina | — | Pihak yang meninjau pengajuan dan memberi keputusan melalui tautan persetujuan. |
| FSK | Form Spesifikasi Kebutuhan | Form bertahap untuk mengisi data peminjam/kegiatan, jadwal, jumlah peserta, dan kebutuhan fasilitas. |
| FPP | Form Pengajuan Peminjaman | Tahap untuk meninjau draft pengajuan, memilih Pembina, menyetujui syarat, dan meneruskan pengajuan untuk dikonfirmasi. |
| SBP | Surat Bukti Peminjaman | Dokumen peminjaman yang dapat diterbitkan Logistik setelah persetujuan yang disyaratkan tercapai. |
| SBPG | Surat Bukti Pengembalian | Laporan Peminjam mengenai fasilitas yang dikembalikan, jumlah, kondisi, dan catatan. |
| API | *Application Programming Interface* | Antarmuka yang dipakai frontend untuk berkomunikasi dengan backend aplikasi. |
| Status pengajuan | — | Tahap proses yang tercatat, misalnya menunggu Pembina, menunggu Logistik, perlu perbaikan, dipinjam, menunggu pemeriksaan pengembalian, atau selesai. |
| AI | *Artificial Intelligence* | Istilah yang digunakan SKPL; pencantumannya di referensi tidak menyatakan bahwa implementasi rekomendasi saat ini telah diverifikasi menggunakan AI. |

### 1.4 Referensi

1. Source code aplikasi NOOBO pada direktori `frontend/src/` dan `backend/src/`, terutama route frontend, halaman alur Peminjam/Pembina/Logistik, API client, dan definisi status pengajuan.
2. `docs/SKPL-NOOBO.docx` dan salinan HTML `docs/SKPL-NOOBO/SKPLNOOBO.html` — digunakan sebagai referensi pembanding kebutuhan, bukan sumber deskripsi implementasi aktual.

## 2. Deskripsi Global Perangkat Lunak

### 2.1 Statement of Objective Perangkat Lunak

Aplikasi NOOBO yang tersedia di project ini adalah aplikasi web untuk mengelola peminjaman ruangan dan fasilitas logistik kampus. Aplikasi mendukung Peminjam dalam mengisi kebutuhan kegiatan, melihat dan memilih rekomendasi paket, mengirim pengajuan kepada Pembina, memantau keputusan, mengakses dokumen, dan melaporkan pengembalian. Aplikasi mendukung Logistik dalam mengelola data ruangan dan inventaris, memeriksa pengajuan, memberi keputusan, menerbitkan SBP, serta mencatat hasil pemeriksaan pengembalian.

Rekomendasi pada backend saat ini dihitung dengan fungsi penilaian berbobot berdasarkan kecocokan kapasitas, stok, kondisi, dan kelengkapan kebutuhan. Karena itu, dokumen ini menyebutnya sebagai **rekomendasi paket** dan tidak mengasumsikan bahwa implementasinya memakai model AI.

### 2.2 Perspektif dan Goal Perangkat Lunak

NOOBO tersusun dari frontend web, backend API, dan basis data MySQL. Frontend menyediakan antarmuka sesuai peran. Backend menangani autentikasi, validasi, aturan alur peminjaman, akses data, keputusan, dokumen, dan notifikasi. Data utama disimpan di MySQL.

Tujuan operasional yang didukung implementasi:

- menyimpan dan menampilkan data kebutuhan kegiatan serta pengajuan peminjaman;
- menghasilkan pilihan paket berdasarkan data kebutuhan dan data fasilitas;
- mengarahkan pengajuan melalui keputusan Pembina dan pemeriksaan Logistik;
- mencatat status proses agar Peminjam dapat memantau pengajuan;
- menghasilkan dokumen SBP dan mencatat pelaporan/pemeriksaan pengembalian;
- menyediakan pengelolaan data ruangan dan inventaris bagi Logistik.

Alur lintas peran yang tersedia:

```mermaid
flowchart LR
    P[Peminjam] -->|Isi FSK| R[Rekomendasi paket]
    R -->|Pilih paket dan isi FPP| A[Pengajuan]
    A -->|Tautan persetujuan| B[Pembina]
    B -->|Setujui| L[Logistik memeriksa dan memutuskan]
    B -->|Tolak| X[Pengajuan ditolak]
    L -->|Setujui dan terbitkan| S[SBP]
    L -->|Minta perbaikan atau tolak| A
    S --> O[Peminjaman berlangsung]
    O -->|Peminjam kirim SBPG| G[Logistik memeriksa pengembalian]
    G --> C[Selesai]
```

Diagram menunjukkan alur utama dari implementasi; cabang pembatalan, kedaluwarsa, dan transisi status lainnya dapat dilihat pada bagian alur/status berikutnya.

### 2.3 Profil dan Kelas Pengguna

| Pengguna | Cara akses | Kegiatan yang tersedia |
|---|---|---|
| Peminjam | Login melalui halaman autentikasi; diarahkan ke area Peminjam. | Mengisi FSK, meminta rekomendasi, membandingkan dan memilih paket, memilih Pembina, mengonfirmasi pengajuan, melihat status/riwayat/notifikasi/dokumen, membatalkan pengajuan yang masih dapat dibatalkan, dan mengirim laporan pengembalian saat transaksi memenuhi syarat. |
| Logistik Kampus | Login melalui halaman autentikasi; diarahkan ke area Logistik. | Melihat dashboard, mengelola data ruangan dan inventaris, meninjau pengajuan setelah tahap Pembina, menyetujui/menolak/meminta perbaikan, menerbitkan atau mengunduh SBP, serta memeriksa laporan pengembalian dan mencatat temuan. |
| Pembina | Membuka tautan persetujuan khusus yang memuat token; tidak menggunakan dashboard internal pada alur yang ditinjau. | Melihat ringkasan pengajuan dan memberi persetujuan atau penolakan. Alasan wajib diisi ketika menolak. |

Antarmuka login menyediakan pilihan peran Peminjam dan Logistik. Pembina mengakses halaman terpisah melalui tautan persetujuan. Hak akses tetap diperiksa backend melalui autentikasi dan otorisasi; pilihan peran pada antarmuka bukan pengganti pemeriksaan tersebut.

### 2.4 Lingkungan Operasi

Project memisahkan frontend, backend, dan basis data ke dalam direktori serta konfigurasi masing-masing. Frontend dan backend memiliki `package.json` dan lockfile tersendiri. Docker Compose yang tersedia menyiapkan MySQL; frontend dan backend dijalankan sebagai aplikasi terpisah.

#### 2.4.1 Lingkungan Klien (Client-Side)

Klien berupa browser yang menjalankan aplikasi React 19 yang dibangun dengan Vite. Navigasi halaman menggunakan React Router. Antarmuka memakai Tailwind CSS dan komponen React lokal. Frontend berkomunikasi dengan backend melalui HTTP berbasis JSON ke API ber-prefix `/api/v1`; pada development, Vite memproksikan `/api` ke backend lokal `http://localhost:3000`.

Access token dan refresh token disimpan di `sessionStorage`. Frontend mencoba memperbarui access token setelah menerima respons 401 dan mengulang permintaan jika refresh berhasil. Versi browser minimum dan matriks dukungan perangkat tidak ditetapkan dalam konfigurasi project yang ditinjau.

#### 2.4.2 Lingkungan Server (Server-Side)

Backend berupa aplikasi NestJS 12 berbasis TypeScript yang menyediakan REST API ber-prefix `/api/v1`. Secara default, backend menggunakan port 3000 dan memerlukan koneksi MySQL. Pengaturan koneksi basis data, JWT, URL aplikasi, masa berlaku token persetujuan, penyimpanan dokumen, dan konfigurasi email dibaca dari environment backend.

Basis data menggunakan MySQL; Docker Compose menyediakan MySQL 8.0 dan volume persisten. `database/schema.sql` dan `database/seed.sql` menjadi acuan skema dan data awal. Menurut dokumentasi struktur project, aplikasi tidak menjalankan schema atau seed secara otomatis.

Backend menyediakan dokumentasi API Swagger pada `/api/v1/docs`. PDF SBP dibuat menggunakan `pdfmake` dan disimpan pada direktori penyimpanan dokumen yang dikonfigurasi.

#### 2.4.3 Komponen Perangkat Lunak Pendukung

| Komponen | Fungsi dalam project |
|---|---|
| React 19, Vite, React Router | Antarmuka web, proses build, dan navigasi frontend. |
| Tailwind CSS 4, Lucide React | Styling antarmuka dan ikon. |
| NestJS 12, TypeScript | Framework dan bahasa backend/API. |
| MySQL 8.0, `mysql2` | Penyimpanan data aplikasi dan koneksi dari backend. |
| JWT, Passport, `bcrypt` | Autentikasi token dan pengelolaan kata sandi. |
| `class-validator`, `class-transformer` | Validasi dan transformasi input API. |
| Helmet | Pengaturan header keamanan HTTP backend. |
| `nodemailer` | Pengiriman email, termasuk tautan keputusan Pembina bila SMTP dikonfigurasi. |
| `pdfmake` | Pembuatan dokumen SBP dalam format PDF. |
| Docker Compose | Menjalankan MySQL lokal dengan volume data persisten dan file SQL inisialisasi. |

Daftar ini merangkum dependency pada konfigurasi project; keberhasilan integrasi tetap bergantung pada konfigurasi runtime.

#### 2.4.4 Antarmuka dan Hubungan Antarkomponen

1. Pengguna berinteraksi dengan halaman React melalui browser.
2. Frontend memanggil API backend melalui HTTP/JSON. Frontend mengirim access token sebagai Bearer token pada endpoint yang memerlukan autentikasi.
3. Backend NestJS memvalidasi input dan akses, menjalankan aturan domain, lalu mengakses MySQL melalui modul/repository.
4. Backend mengembalikan hasil API kepada frontend untuk ditampilkan sebagai status, detail, atau pesan.
5. Backend dapat mengirim email melalui Nodemailer jika pengaturan SMTP tersedia.
6. Backend menghasilkan PDF SBP melalui `pdfmake` dan menulisnya ke penyimpanan dokumen yang dikonfigurasi.

```mermaid
flowchart LR
    U[Browser dan pengguna] -->|UI| F[Frontend React / Vite]
    F -->|HTTP JSON, Bearer token| API[Backend NestJS /api/v1]
    API --> DB[(MySQL)]
    API -->|SMTP bila dikonfigurasi| MAIL[Layanan email]
    API -->|pdfmake| PDF[Penyimpanan PDF SBP]
```

### 2.5 Batasan Perangkat Lunak / Sistem

- Project yang ditinjau menyediakan aplikasi web; tidak ditemukan aplikasi native Android/iOS.
- Area login internal menyediakan peran Peminjam dan Logistik. Pembina mengakses halaman melalui tautan persetujuan bertoken, bukan dashboard Pembina.
- Rekomendasi paket menggunakan perhitungan skor berbobot yang kodenya mempertimbangkan kapasitas, stok, kondisi, dan kelengkapan kebutuhan. Implementasi yang ditinjau tidak menunjukkan penggunaan model AI atau layanan AI eksternal.
- Hasil rekomendasi dan pemeriksaan ketersediaan bergantung pada kelengkapan serta ketepatan data ruangan, inventaris, jadwal, dan aturan yang tersimpan.
- Backend memerlukan MySQL yang dapat diakses dan environment yang valid. Skema dan data awal perlu disiapkan mengikuti berkas SQL project.
- Pengiriman email bergantung pada konfigurasi SMTP. Tanpa konfigurasi tersebut, email tidak dapat diasumsikan terkirim.
- PDF SBP bergantung pada direktori penyimpanan dokumen yang dapat ditulis oleh proses backend.
- Docker Compose yang tersedia hanya mendefinisikan layanan MySQL; frontend dan backend tidak didefinisikan sebagai service Compose.
- Dukungan multi-kampus dan isolasi data per kampus belum dapat disimpulkan dari alur dan konfigurasi yang ditinjau.
- Beberapa halaman lanjutan bergantung pada data atau state pengajuan yang dimuat dari backend; bila data terkait tidak tersedia, aplikasi dapat meminta pengguna kembali ke langkah sebelumnya.

### 2.6 Asumsi dan Dependensi

#### 2.6.1 Asumsi

- Pengguna memiliki browser yang dapat menjalankan aplikasi web modern dan koneksi ke frontend serta backend.
- Akun, peran, data fasilitas, Pembina, dan aturan peminjaman sudah tersedia dan benar di basis data sebelum proses terkait digunakan.
- Peminjam mengisi data kegiatan, jadwal, peserta, dan kebutuhan fasilitas dengan benar.
- Logistik memperbarui data ruangan, kondisi, stok, dan ketersediaan agar rekomendasi serta pemeriksaan pengajuan menggunakan data yang relevan.
- Pembina membuka tautan persetujuan yang tokennya masih berlaku dan belum digunakan.
- Untuk pengiriman email, konfigurasi SMTP disediakan; untuk penerbitan SBP, direktori penyimpanan tersedia dan dapat ditulis.
- Skema basis data dan data awal disiapkan mengikuti berkas SQL project karena aplikasi tidak menjalankannya otomatis.

#### 2.6.2 Dependensi

- Frontend bergantung pada layanan backend API dengan base path `/api/v1` dan konfigurasi `VITE_API_BASE_URL` atau proxy Vite saat development.
- Backend bergantung pada MySQL serta environment `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, dan `DB_NAME`.
- Autentikasi bergantung pada konfigurasi secret serta masa berlaku JWT dan refresh token.
- Persetujuan Pembina melalui email bergantung pada `APP_URL` dan konfigurasi layanan email (`MAIL_HOST`, `MAIL_PORT`, kredensial bila diperlukan, dan `MAIL_FROM`).
- Penerbitan dan unduhan SBP bergantung pada `pdfmake` serta direktori `DOCUMENT_STORAGE_DIR` yang dapat diakses backend.
- Pengembangan lokal basis data dapat memakai layanan MySQL dari `docker-compose.yml`; aplikasi frontend dan backend dijalankan terpisah.

## Alur yang sudah tersedia

Alur utama yang tampak di aplikasi saat ini:

1. Peminjam mengisi Form Spesifikasi Kebutuhan (FSK), meliputi data kegiatan, jadwal, peserta, dan fasilitas.
2. Sistem menampilkan rekomendasi paket ruangan dan logistik.
3. Peminjam memilih paket, memilih Pembina, meninjau ringkasan, lalu mengirim pengajuan.
4. Pembina menyetujui atau menolak pengajuan melalui tautan persetujuan.
5. Logistik memeriksa ketersediaan, memutuskan pengajuan, dan menerbitkan Surat Bukti Peminjaman (SBP) setelah persetujuan yang diperlukan.
6. Peminjam melaporkan pengembalian melalui Surat Bukti Pengembalian (SBPG), lalu Logistik memeriksa fasilitas.

## Area yang perlu dicocokkan dengan SKPL

### 1. Metode rekomendasi

SKPL menyebut rekomendasi paket menggunakan AI. Implementasi yang ditinjau memiliki endpoint rekomendasi dan logika penilaian paket. Perlu dipastikan apakah pendekatan tersebut memenuhi definisi AI dalam SKPL. Jika tidak, tentukan apakah implementasi atau dokumen kebutuhan yang perlu disesuaikan.

### 2. Informasi dan kendali pemilihan paket

SKPL mengharuskan peminjam dapat melihat detail paket, membandingkan alternatif, memilih paket, serta kembali ke FSK untuk mengubah kebutuhan. Aplikasi sudah menyediakan halaman rekomendasi, pembanding, dan aksi ubah kebutuhan. Perlu verifikasi bahwa informasi paket dan perilaku kembali memenuhi seluruh kebutuhan SKPL.

### 3. Validasi ketersediaan oleh Logistik

SKPL mengharuskan Logistik memeriksa ulang ketersediaan ruangan dan fasilitas sebelum menyetujui pengajuan, karena kondisi dapat berubah setelah rekomendasi dibuat. Pastikan pemeriksaan ini menggunakan kondisi aktual dan hasilnya jelas bagi petugas maupun peminjam.

### 4. Urutan persetujuan dan penerbitan SBP

Menurut SKPL, SBP tidak boleh diterbitkan sebelum pengajuan disetujui Pembina dan Logistik. Cocokkan aturan ini dengan seluruh transisi status dan aksi penerbitan SBP.

### 5. Pengembalian dan SBPG

SKPL mencakup pencatatan jumlah serta kondisi fasilitas yang dikembalikan, termasuk kerusakan atau kehilangan. Cocokkan form SBPG, pemeriksaan Logistik, dan hasil akhir transaksi dengan kebutuhan tersebut.

### 6. Dukungan berbagai kampus

SKPL menyebut konfigurasi data untuk berbagai kampus serta pemisahan data fasilitas dan rekomendasi per kampus. Perlu dipastikan apakah dukungan ini termasuk cakupan implementasi saat ini dan apakah data antar kampus sudah terisolasi.

## Langkah peninjauan berikutnya

1. Cocokkan setiap kebutuhan alur pada SKPL dengan halaman, aksi, API, dan status di aplikasi.
2. Tandai tiap kebutuhan sebagai **sesuai**, **sebagian sesuai**, **belum tersedia**, atau **perlu klarifikasi**.
3. Sepakati perubahan yang diperlukan sebelum mengubah implementasi.

## Batas catatan saat ini

Catatan ini dibuat dari peninjauan awal terhadap struktur dan kode aplikasi serta bagian SKPL yang terkait alur. Ini belum merupakan audit lengkap seluruh kebutuhan SKPL dan belum memverifikasi perilaku aplikasi secara visual atau end-to-end.
