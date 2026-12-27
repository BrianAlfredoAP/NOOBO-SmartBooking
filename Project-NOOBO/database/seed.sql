USE smartbooking_db;

INSERT INTO roles (id, name) VALUES
(1, 'PEMINJAM'),
(2, 'LOGISTIK'),
(3, 'PEMBINA'),
(4, 'ADMIN')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Akun login hanya PEMINJAM & LOGISTIK (Pembina = token-only, tanpa akun).
-- Password untuk semua akun: password123
INSERT INTO users (id_user, role_id, nama, email, password_hash, status_aktif) VALUES
(1, 1, 'Mahasiswa Demo (Peminjam)', 'mahasiswa@campus.ac.id', '$2b$10$QI/wsr4RY4x3KTUMqllcSeSamCMlakdbkS5YzqjxIZwqwTo0r9OUO', 1),
(3, 2, 'Ahmad Fauzi (Logistik)', 'logistik@campus.ac.id', '$2b$10$QI/wsr4RY4x3KTUMqllcSeSamCMlakdbkS5YzqjxIZwqwTo0r9OUO', 1),
(4, 1, 'User Nonaktif', 'inactive@campus.ac.id', '$2b$10$QI/wsr4RY4x3KTUMqllcSeSamCMlakdbkS5YzqjxIZwqwTo0r9OUO', 0)
ON DUPLICATE KEY UPDATE nama=VALUES(nama), role_id=VALUES(role_id), password_hash=VALUES(password_hash), status_aktif=VALUES(status_aktif);


INSERT INTO pembina (id_pembina, nama_pembina, email_pembina, status_aktif) VALUES
(1, 'Dr. Ir. Budi Santoso', 'pembina@campus.ac.id', 1),
(2, 'Siti Rahmawati, M.T.', 'siti.rahmawati@campus.ac.id', 1)
ON DUPLICATE KEY UPDATE nama_pembina=VALUES(nama_pembina), status_aktif=VALUES(status_aktif);

INSERT INTO aturan_peminjaman (id_aturan, nama_aturan, deskripsi, ketentuan, aktif) VALUES
(1, 'Ketentuan Umum Peminjaman Fasilitas Kampus', 'Aturan dasar kegiatan kemahasiswaan di lingkungan kampus.', '1. Pengajuan wajib diserahkan minimal 7 hari sebelum kegiatan.\n2. Kegiatan maksimal selesai pukul 21:00 WIB.\n3. Wajib menjaga kebersihan dan mengembalikan fasilitas dalam kondisi awal.\n4. Segala kerusakan wajib dilaporkan pada form SBPG.', 1)
ON DUPLICATE KEY UPDATE nama_aturan=VALUES(nama_aturan), ketentuan=VALUES(ketentuan);

INSERT INTO ruangan (
  id_ruangan, nama_ruangan, jenis, lokasi, kode_ruangan, gedung, lantai,
  fasilitas, foto, deskripsi, kapasitas, kondisi_fasilitas, status_aktif
) VALUES
(1, 'Auditorium Utama Gd. A', 'Auditorium', 'Gedung Rektorat Lt. 3', 'AUD-A3', 'Gedung Rektorat', '3',
  '["Panggung","Sound System","Proyektor LCD","AC Sentral","Pencahayaan Panggung"]',
  'https://images.pexels.com/photos/36900080/pexels-photo-36900080.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Auditorium besar bertingkat dengan panggung utama terbuka untuk acara formal, wisuda, seminar nasional, dan pentas seni.', 350, 'Sangat Baik', 1),
(2, 'Ruang Seminar B-201', 'Ruang Seminar', 'Gedung Perkuliahan B Lt. 2', 'SEM-B201', 'Gedung Perkuliahan B', '2',
  '["Proyektor LCD","Sound System","AC","Papan Tulis","Podium"]',
  'https://images.pexels.com/photos/8761301/pexels-photo-8761301.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Ruang seminar berkonfigurasi teater dengan visibilitas layar optimal untuk kuliah tamu, talkshow, dan sosialisasi.', 80, 'Baik', 1),
(3, 'Laboratorium Komputer Terpadu', 'Laboratorium', 'Gedung Lab Lt. 1', 'LAB-K101', 'Gedung Lab', '1',
  '["Komputer","Proyektor LCD","AC","Jaringan LAN","Papan Tulis"]',
  'https://images.pexels.com/photos/18471488/pexels-photo-18471488.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Laboratorium praktikum dilengkapi 50 unit komputer tetap dan jaringan internet cepat untuk pelatihan pemrograman dan software.', 50, 'Baik', 1),
(4, 'Ruang Rapat UKM', 'Ruang Rapat', 'Gedung Pusat Kegiatan Mahasiswa Lt. 2', 'RPT-PKM2', 'Gedung PKM', '2',
  '["TV Smart 65 Inch","Papan Tulis","AC","Meja Rapat"]',
  'https://images.pexels.com/photos/5511124/pexels-photo-5511124.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Ruang rapat kolaboratif dengan meja melingkar yang nyaman untuk diskusi pengurus, evaluasi, dan koordinasi organisasi.', 30, 'Baik', 1),
(5, 'Aula Serbaguna Student Center', 'Auditorium', 'Student Center Lt. 1', 'AUL-SC1', 'Student Center', '1',
  '["Area Terbuka Tanpa Meja Tetap","Sound System","AC","Panggung Portable"]',
  'https://images.pexels.com/photos/34789956/pexels-photo-34789956.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Aula serbaguna lantai datar tanpa kursi permanen, ideal untuk latihan tari, pameran expo, bazaar, dan kegiatan dinamis.', 250, 'Sangat Baik', 1),
(6, 'Auditorium Mini Fakultas Teknik', 'Auditorium', 'Gedung Fakultas Teknik Lt. 2', 'AUD-FT2', 'Gedung Fakultas Teknik', '2',
  '["Proyektor LCD","Sound System","Podium","AC Sentral"]',
  'https://images.pexels.com/photos/36834057/pexels-photo-36834057.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Auditorium menengah dengan akustik baik untuk seminar regional, debat mahasiswa, dan bedah buku.', 150, 'Sangat Baik', 1),
(7, 'Ruang Seminar C-302', 'Ruang Seminar', 'Gedung Perkuliahan C Lt. 3', 'SEM-C302', 'Gedung Perkuliahan C', '3',
  '["Proyektor LCD","Wireless Mic","AC","Papan Tulis"]',
  'https://images.pexels.com/photos/8761313/pexels-photo-8761313.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Ruang seminar modern berkapasitas besar dengan kursi lipat fleksibel untuk workshop dan simposium.', 120, 'Sangat Baik', 1),
(8, 'Ruang Kuliah Umum D-105', 'Ruang Seminar', 'Gedung Perkuliahan D Lt. 1', 'SEM-D105', 'Gedung Perkuliahan D', '1',
  '["Proyektor LCD","Papan Tulis","AC"]',
  'https://images.pexels.com/photos/3747481/pexels-photo-3747481.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Ruang kelas berjenjang yang nyaman untuk lokakarya, pelatihan kelas, dan kuliah umum.', 60, 'Baik', 1),
(9, 'Lab Multimedia & Desain', 'Laboratorium', 'Gedung Kreatif Lt. 2', 'LAB-MM2', 'Gedung Kreatif', '2',
  '["Komputer","Proyektor LCD","Sound System","AC","Papan Tulis"]',
  'https://images.pexels.com/photos/18471533/pexels-photo-18471533.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Laboratorium komputer spesifikasi tinggi untuk lokakarya desain grafis, fotografi, editing video, dan UI/UX.', 35, 'Sangat Baik', 1),
(10, 'Lab Jaringan & IoT', 'Laboratorium', 'Gedung Lab Lt. 2', 'LAB-IOT1', 'Gedung Lab', '2',
  '["Komputer","Jaringan LAN","AC","Stopkontak Meja","Papan Tulis"]',
  'https://images.pexels.com/photos/18471568/pexels-photo-18471568.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Laboratorium praktikum jaringan komputer, perangkat keras, dan simulasi IoT dengan meja kerja khusus.', 40, 'Baik', 1),
(11, 'Ruang Rapat Senat', 'Ruang Rapat', 'Gedung Rektorat Lt. 2', 'RPT-SN3', 'Gedung Rektorat', '2',
  '["TV Smart 75 Inch","Conference Mic","AC Sentral","Papan Tulis"]',
  'https://images.pexels.com/photos/5506064/pexels-photo-5506064.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Ruang rapat formal berkapasitas menengah dilengkapi sistem konferensi untuk rapat pleno, audiensi, dan tamu VIP.', 45, 'Sangat Baik', 1),
(12, 'Ruang Diskusi Co-Working Lt. 1', 'Ruang Rapat', 'Perpustakaan Pusat Lt. 1', 'RPT-CW1', 'Perpustakaan Pusat', '1',
  '["Papan Tulis","AC","Stopkontak Meja","WiFi Cepat"]',
  'https://images.pexels.com/photos/12018875/pexels-photo-12018875.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Ruang diskusi santai bergaya co-working yang fleksibel untuk brainstorming, kerja kelompok, dan wawancara.', 20, 'Sangat Baik', 1),
(13, 'Studio Seni & Tari PKM', 'Studio', 'Gedung Pusat Kegiatan Mahasiswa Lt. 1', 'STD-PKM1', 'Gedung PKM', '1',
  '["Cermin Dinding","Sound System","AC","Lantai Parket Luas"]',
  'https://images.pexels.com/photos/10275128/pexels-photo-10275128.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Ruang studio luas bebas meja dengan cermin dinding dan lantai parket, khusus untuk latihan tari, teater, dan musik akustik.', 40, 'Baik', 1),
(14, 'Ruang Workshop Kreatif', 'Workshop', 'Gedung Kreatif Lt. 1', 'WKS-K102', 'Gedung Kreatif', '1',
  '["Proyektor LCD","Papan Tulis","Meja Modular","AC","Stopkontak Meja"]',
  'https://images.pexels.com/photos/29545947/pexels-photo-29545947.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Ruang kerja fleksibel dengan meja modular yang mudah disusun melingkar atau berkelompok untuk hackathon dan lokakarya.', 55, 'Baik', 1)
ON DUPLICATE KEY UPDATE
  nama_ruangan=VALUES(nama_ruangan),
  jenis=VALUES(jenis),
  lokasi=VALUES(lokasi),
  kode_ruangan=VALUES(kode_ruangan),
  gedung=VALUES(gedung),
  lantai=VALUES(lantai),
  fasilitas=VALUES(fasilitas),
  foto=VALUES(foto),
  deskripsi=VALUES(deskripsi),
  kapasitas=VALUES(kapasitas),
  kondisi_fasilitas=VALUES(kondisi_fasilitas),
  status_aktif=VALUES(status_aktif);

INSERT INTO logistik (
  id_logistik, nama_logistik, jenis, stok_total, kode_logistik, lokasi, satuan,
  foto, deskripsi, kondisi_fasilitas, status_aktif
) VALUES
(1, 'Proyektor Epson EB-X400', 'Elektronik', 15, 'ELK-001', 'Gudang Logistik A', 'unit',
  'https://images.pexels.com/photos/6062806/pexels-photo-6062806.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Proyektor LCD 3300 lumens resolusi XGA untuk presentasi seminar dan kelas.', 'Baik', 1),
(2, 'Wireless Microphone Set (2 Mic)', 'Audio', 10, 'AUD-001', 'Gudang Logistik A', 'set',
  'https://images.pexels.com/photos/31575851/pexels-photo-31575851.png?auto=compress&cs=tinysrgb&w=960',
  'Paket 2 mikrofon nirkabel UHF lengkap dengan receiver untuk MC dan narasumber.', 'Baik', 1),
(3, 'Portable Sound System 200W', 'Audio', 6, 'AUD-002', 'Gudang Logistik A', 'unit',
  'https://images.pexels.com/photos/1251746/pexels-photo-1251746.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Speaker aktif portabel 200W dengan Bluetooth dan input mikrofon untuk aula maupun luar ruang.', 'Baik', 1),
(4, 'Kabel Roll 25 Meter', 'Kelistrikan', 25, 'KLS-001', 'Gudang Logistik B', 'unit',
  'https://images.pexels.com/photos/8101095/pexels-photo-8101095.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Kabel roll panjang 25 meter 4 lubang dengan pengaman beban berlebih.', 'Baik', 1),
(5, 'Kursi Lipat Chitose', 'Furnitur', 200, 'FRN-001', 'Gudang Logistik B', 'unit',
  'https://images.pexels.com/photos/6292987/pexels-photo-6292987.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Kursi lipat rangka besi ringan dan kokoh untuk tambahan kapasitas peserta.', 'Baik', 1),
(6, 'Meja Registrasi Lipat Ganda', 'Furnitur', 20, 'FRN-002', 'Gudang Logistik B', 'unit',
  'https://images.pexels.com/photos/26832125/pexels-photo-26832125.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Meja lipat serbaguna ukuran 180x75 cm untuk meja registrasi, konsumsi, atau booth pameran.', 'Baik', 1),
(7, 'Proyektor Laser BenQ Full HD', 'Elektronik', 4, 'ELK-002', 'Gudang Logistik A', 'unit',
  'https://images.pexels.com/photos/31726719/pexels-photo-31726719.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Proyektor laser Full HD 4000 lumens kontras tinggi untuk auditorium dan tayangan detail.', 'Sangat Baik', 1),
(8, 'Layar Proyektor Tripod 84 Inch', 'Elektronik', 10, 'ELK-003', 'Gudang Logistik A', 'unit',
  'https://images.pexels.com/photos/8761299/pexels-photo-8761299.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Layar proyektor portabel berdiri dengan tripod 84 inci untuk ruang tanpa layar permanen.', 'Baik', 1),
(9, 'HDMI Cable & Splitter Kit', 'Elektronik', 12, 'ELK-004', 'Gudang Logistik A', 'set',
  'https://images.pexels.com/photos/33693716/pexels-photo-33693716.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Set kabel HDMI 10 meter + splitter 1-to-2 dan adaptor USB-C ke HDMI.', 'Sangat Baik', 1),
(10, 'Audio Mixer 8 Channel', 'Audio', 4, 'AUD-003', 'Gudang Logistik A', 'unit',
  'https://images.pexels.com/photos/8198136/pexels-photo-8198136.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Mixer audio 8 channel untuk pengelolaan beberapa mikrofon, instrumen, dan audio presentasi.', 'Sangat Baik', 1),
(11, 'Stand Mic & Boom Stand', 'Audio', 12, 'AUD-004', 'Gudang Logistik A', 'unit',
  'https://images.pexels.com/photos/8198157/pexels-photo-8198157.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Tiang penyangga mikrofon berdiri dan boom fleksibel untuk panggung dan podium.', 'Baik', 1),
(12, 'Papan Tulis Portabel (Whiteboard)', 'Perlengkapan', 8, 'PRL-001', 'Gudang Logistik B', 'unit',
  'https://images.pexels.com/photos/6814351/pexels-photo-6814351.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Papan tulis putih beroda ukuran 120x240 cm untuk workshop, diskusi kelompok, dan lokakarya.', 'Baik', 1),
(13, 'Kamera DSLR Dokumentasi Kit', 'Dokumentasi', 5, 'DOK-001', 'Ruang Multimedia', 'set',
  'https://images.pexels.com/photos/14418888/pexels-photo-14418888.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Kamera DSLR dengan lensa kit 18-55mm, baterai cadangan, dan SD card untuk dokumentasi acara.', 'Sangat Baik', 1),
(14, 'Tripod Kamera & Ring Light', 'Dokumentasi', 8, 'DOK-002', 'Ruang Multimedia', 'set',
  'https://images.pexels.com/photos/8389708/pexels-photo-8389708.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Tripod kokoh tinggi 170cm dilengkapi ring light LED untuk live streaming dan dokumentasi video.', 'Baik', 1),
(15, 'Standing Banner & Tiang Antrean', 'Perlengkapan', 15, 'PRL-002', 'Gudang Logistik B', 'set',
  'https://images.pexels.com/photos/14540966/pexels-photo-14540966.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Stand display poster/X-banner dan tiang pembatas antrean untuk registrasi serta expo.', 'Baik', 1),
(16, 'HT (Handy Talky) Komunikasi Panitia', 'Elektronik', 20, 'ELK-005', 'Gudang Logistik A', 'unit',
  'https://images.pexels.com/photos/5733665/pexels-photo-5733665.jpeg?auto=compress&cs=tinysrgb&w=960',
  'Radio komunikasi dua arah UHF dengan earpiece untuk koordinasi panitia di lapangan.', 'Sangat Baik', 1)
ON DUPLICATE KEY UPDATE
  nama_logistik=VALUES(nama_logistik),
  jenis=VALUES(jenis),
  stok_total=VALUES(stok_total),
  kode_logistik=VALUES(kode_logistik),
  lokasi=VALUES(lokasi),
  satuan=VALUES(satuan),
  foto=VALUES(foto),
  deskripsi=VALUES(deskripsi),
  kondisi_fasilitas=VALUES(kondisi_fasilitas),
  status_aktif=VALUES(status_aktif);
