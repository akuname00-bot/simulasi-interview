-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Waktu pembuatan: 13 Nov 2026 pada 18.28
-- Versi server: 8.0.30
-- Versi PHP: 8.1.10

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Basis data: `db_simulasi_interview`
--

-- --------------------------------------------------------

--
-- Struktur dari tabel `questionbank`
--

CREATE TABLE `questionbank` (
  `id` int NOT NULL,
  `jobPositionId` int NOT NULL,
  `questionText` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `hrdIndicator` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `orderNumber` int NOT NULL DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `questionbank`
--

INSERT INTO `questionbank` (`id`, `jobPositionId`, `questionText`, `hrdIndicator`, `orderNumber`) VALUES
(126, 21, 'Selamat datang di sesi wawancara ini. Sebagai pembuka, silakan perkenalkan diri Anda mencakup latar belakang pendidikan, pengalaman, keahlian utama, serta kelebihan atau karakter diri Anda secara profesional.', 'Kandidat wajib menyebutkan 4 aspek: (1) latar belakang pendidikan, (2) pengalaman kerja/proyek/organisasi, (3) keahlian utama yang dikuasai, dan (4) kelebihan/karakter diri secara terstruktur. Jika ada aspek yang terlewat atau hanya menyebut sifat umum tanpa bukti, kejar kelengkapannya.', 1),
(127, 21, 'Anda tadi menyebutkan kelebihan dan karakter diri Anda. Jangan hanya menyebut klaim sifat—berikan satu bukti nyata ketika karakter tersebut berhasil menyelesaikan masalah sulit, serta apa kelemahan terbesar Anda dan tindakan konkret yang sudah Anda lakukan untuk mengatasinya?', 'Kelebihan wajib dibuktikan dengan studi kasus nyata berstruktur STAR (Situation, Task, Action, Result). Kelemahan harus jujur dan disertai langkah mitigasi nyata yang sedang dijalankan, bukan jawaban klise.', 2),
(128, 21, 'Ceritakan satu kasus nyata ketika Anda terlibat perbedaan pendapat yang tajam atau konflik terbuka dengan rekan kerja/anggota tim. Apa tindakan spesifik yang Anda ambil saat itu dan bagaimana hasil akhirnya?', 'Menggunakan alur STAR: menjelaskan akar konflik secara objektif tanpa menyalahkan pihak lain, merinci tindakan komunikasi/mediasi langsung (Action), serta menghasilkan kesepakatan yang menjaga target kerja (Result).', 3),
(129, 21, 'Ceritakan situasi ketika Anda dihadapkan pada beberapa tugas mendesak sekaligus dengan tenggat waktu (deadline) yang sangat sempit. Bagaimana metode Anda menyusun prioritas dan apa buktinya target tersebut selesai tanpa mengorbankan kualitas?', 'Menjelaskan metode penentuan skala prioritas (berdasarkan urgensi dan dampak), langkah eksekusi jadwal kerja, komunikasi proaktif dengan atasan/tim, serta bukti terukur bahwa tugas selesai tepat waktu.', 4),
(130, 21, 'Setiap profesional pasti pernah melakukan kesalahan atau gagal mencapai target. Ceritakan satu kegagalan nyata yang pernah Anda alami, bagaimana Anda mempertanggungjawabkannya, dan perubahan apa yang Anda terapkan setelah kejadian itu?', 'Menunjukkan akuntabilitas penuh (tidak mencari kambing hitam), menjelaskan langkah perbaikan darurat (recovery action), serta membuktikan adanya sistem evaluasi diri agar kesalahan yang sama tidak terulang.', 5),
(131, 21, 'Jika Anda ditempatkan pada lingkungan kerja dengan prosedur yang berubah mendadak atau harus bekerja di bawah arahan atasan yang sangat menuntut, langkah konkret apa yang Anda lakukan agar tetap produktif?', 'Menunjukkan ketahanan mental (resilience), kecepatan mempelajari SOP baru, inisiatif meminta klarifikasi ekspektasi kerja, serta kemampuan menjaga performa di bawah tekanan.', 6),
(132, 21, 'Mengapa kami harus memilih Anda dibandingkan kandidat lain yang memiliki kualifikasi serupa, dan target terukur apa yang berani Anda janjikan dalam 3 hingga 6 bulan pertama bekerja?', 'Menunjukkan nilai tambah unik (unique value proposition) yang didukung bukti kompetensi sebelumnya, serta merumuskan rencana kontribusi 3-6 bulan yang realistis, spesifik, dan terukur.', 7),
(133, 22, 'Selamat datang di sesi wawancara ini. Sebagai pembuka, silakan perkenalkan diri Anda mencakup latar belakang pendidikan, pengalaman, keahlian utama, serta kelebihan atau karakter diri Anda secara profesional.', 'Kandidat wajib menyebutkan latar belakang pendidikan IT/terkait, pengalaman membangun aplikasi web, penguasaan tech stack spesifik (seperti JavaScript, React, Next.js, Node.js, PHP, Laravel, atau MySQL), serta karakter kerja teknis seperti ketelitian dalam kode.', 1),
(134, 22, 'Dari keahlian pemrograman web yang Anda klaim tadi, jelaskan satu aplikasi web paling kompleks yang pernah Anda bangun sendiri atau bersama tim. Apa arsitektur yang Anda terapkan, bagian kode mana yang Anda tulis langsung, dan bagaimana hasilnya?', 'Mampu membedah arsitektur frontend dan backend secara spesifik, menjelaskan alur kerja API dan database yang dibuat sendiri (Action), serta menyebutkan dampak atau performa sistem setelah berjalan (Result).', 2),
(135, 22, 'Ketika aplikasi web yang Anda kembangkan mengalami bug kritis atau error di sisi produksi sedangkan waktu perbaikan sangat terbatas, bagaimana tahapan teknis Anda melakukan debugging hingga akar masalahnya ditemukan?', 'Menjelaskan metodologi debugging yang sistematis: memeriksa error log/stack trace, mereproduksi bug di lingkungan lokal, mengisolasi endpoint API atau state komponen yang bermasalah, menerapkan perbaikan kode, dan melakukan pengujian ulang.', 3),
(136, 22, 'Bagaimana cara Anda merancang skema database relasional (seperti MySQL/PostgreSQL) dan mengoptimalkan query agar aplikasi tidak melambat ketika jumlah data mencapai ratusan ribu baris?', 'Memahami normalisasi tabel relasional, pembuatan indexing pada kolom pencarian/foreign key, pencegahan masalah N+1 query pada ORM (seperti Prisma), serta penerapan pagination atau caching.', 4),
(137, 22, 'Banyak pengembang hanya fokus membuat fitur berjalan tanpa memikirkan celah keamanan. Langkah teknis apa yang Anda terapkan di kode Anda untuk mencegah serangan SQL Injection, XSS, dan pembobolan sesi autentikasi?', 'Menyebutkan validasi dan sanitasi input di sisi server, penggunaan parameterized query/ORM, hashing password dengan Bcrypt, serta penyimpanan token JWT pada HTTP-Only Cookie.', 5),
(138, 22, 'Bagaimana cara Anda menjamin antarmuka web yang Anda bangun benar-benar responsif di berbagai ukuran layar (HP, tablet, desktop) sekaligus memiliki waktu muat (loading performance) yang cepat?', 'Menerapkan desain mobile-first dengan Tailwind CSS/CSS Grid & Flexbox, optimasi ukuran aset/gambar, pemisahan komponen (code splitting/lazy loading), serta meminimalkan render ulang yang tidak perlu.', 6),
(139, 22, 'Ceritakan pengalaman Anda saat terjadi konflik penggabungan kode (merge conflict) di Git atau perbedaan standar penulisan kode dengan rekan developer lain. Bagaimana Anda menyelesaikannya?', 'Memahami alur kerja Git (branching, pull request, code review), melakukan peninjauan baris kode yang bentrok bersama rekan tim, serta menjaga standar clean code agar aplikasi tetap stabil.', 7),
(140, 23, 'Selamat datang di sesi wawancara ini. Sebagai pembuka, silakan perkenalkan diri Anda mencakup latar belakang pendidikan, pengalaman, keahlian utama, serta kelebihan atau karakter diri Anda secara profesional.', 'Kandidat wajib menyebutkan latar belakang pendidikan, pengalaman mengolah dataset/proyek analitik, keahlian tools utama (SQL, Python, Excel, Tableau/Power BI), serta karakter ketelitian dan berpikir kritis.', 1),
(141, 23, 'Anda menyebutkan penguasaan pengolahan data. Jika saya berikan dataset mentah yang penuh dengan missing values, duplikasi, dan angka outlier ekstrem, jelaskan langkah teknis Anda membersihkannya tanpa merusak validitas distribusi datanya!', 'Menjelaskan alur data preprocessing secara tajam: mengidentifikasi persentase missing values, memilih metode imputasi (mean/median/modus) atau penghapusan secara beralasan, menghapus duplikasi, dan menangani outlier secara terukur.', 2),
(142, 23, 'Ceritakan kasus nyata ketika Anda harus menarik dan menggabungkan data dari banyak tabel menggunakan SQL atau Python. Seberapa rumit logika query yang Anda tulis dan insight apa yang berhasil Anda temukan?', 'Menjelaskan penggunaan klausa SQL tingkat lanjut (JOIN multi-tabel, GROUP BY, HAVING, Subquery, atau Window Functions) maupun manipulasi dataframe Python untuk menghasilkan metrik yang akurat.', 3),
(143, 23, 'Saat merancang dashboard visualisasi di Tableau, Power BI, atau Excel, bagaimana cara Anda menentukan metrik utama (KPI) dan memilih jenis grafik agar manajemen tidak salah mengambil kesimpulan?', 'Mampu membedakan fungsi tiap grafik (line chart untuk tren waktu, bar chart untuk komparasi, scatter plot untuk korelasi), menghindari grafik yang menyesatkan, dan menonjolkan indikator performa bisnis utama.', 4),
(144, 23, 'Pernahkah hasil analisis atau angka laporan Anda diragukan oleh manajer atau divisi lain? Bagaimana langkah Anda memvalidasi keakuratan data tersebut dan mempertahankan argumen Anda secara objektif?', 'Menunjukkan ketelitian audit data: melakukan rekonsiliasi/pengecekan silang ke database sumber, menguji ulang rumus perhitungan, dan menyajikan bukti data secara transparan.', 5),
(145, 23, 'Bagaimana cara Anda menerjemahkan temuan statistik atau pola data yang rumit menjadi rekomendasi tindakan (actionable insight) yang mudah dipahami oleh pimpinan non-teknis?', 'Menguasai teknik data storytelling: menyederhanakan istilah teknis menjadi dampak bisnis (pendapatan, efisiensi biaya, retensi pelanggan) disertai solusi konkret yang dapat langsung dieksekusi.', 6),
(146, 23, 'Berikan satu bukti nyata ketika rekomendasi berbasis data yang Anda susun berhasil meningkatkan efisiensi atau menyelesaikan masalah bisnis di organisasi/proyek Anda sebelumnya!', 'Menguraikan masalah bisnis awal (Situation), metode analisis data yang dikerjakan (Action), serta persentase atau dampak nyata peningkatan performa setelah rekomendasi diterapkan (Result).', 7),
(147, 24, 'Selamat datang di sesi wawancara ini. Sebagai pembuka, silakan perkenalkan diri Anda mencakup latar belakang pendidikan, pengalaman, keahlian utama, serta kelebihan atau karakter diri Anda secara profesional.', 'Kandidat wajib menyebutkan latar belakang pendidikan (Psikologi/Manajemen SDM/Hukum/terkait), pengalaman mengelola manusia/rekrutmen/organisasi, keahlian asesmen/administrasi HR, serta karakter objektif, tegas, dan empatik.', 1),
(148, 24, 'Dalam proses rekrutmen, banyak kandidat yang pandai berbicara namun tidak memiliki kompetensi nyata. Bagaimana langkah konkret Anda menyaring CV hingga menggali kejujuran kandidat saat wawancara?', 'Menjelaskan alur seleksi berbasis kompetensi: menetapkan matriks kualifikasi jabatan, menerapkan teknik Behavioral Event Interview (STAR), serta mengajukan pertanyaan kejaran (probing) untuk menguji keaslian pengalaman kandidat.', 2),
(149, 24, 'Jika terjadi perselisihan tajam antara dua karyawan atau antara karyawan dengan atasan yang mulai mengganggu target divisi, langkah mediasi apa yang Anda ambil sebagai HRD agar tetap netral namun tegas?', 'Menunjukkan prinsip objektivitas: memanggil kedua pihak secara terpisah untuk mengumpulkan fakta (investigasi), melakukan mediasi tertutup mengacu pada Peraturan Perusahaan/UU Ketenagakerjaan, dan membuat kesepakatan tertulis.', 3),
(150, 24, 'Bagaimana tindakan terukur Anda ketika menghadapi karyawan tetap yang mengalami penurunan kinerja (underperforming) atau sering melanggar disiplin kerja selama berbulan-bulan?', 'Menjelaskan tahapan pembinaan yang sistematis: evaluasi berbasis data KPI, sesi konseling untuk mencari akar masalah, pemberian Performance Improvement Plan (PIP) berbatas waktu, hingga prosedur surat peringatan sesuai aturan.', 4),
(151, 24, 'Sebagai HRD, Anda memegang data sensitif seperti gaji, hasil evaluasi, dan masalah pribadi karyawan. Bagaimana jika rekan kerja dekat atau manajer divisi lain mendesak Anda membocorkan informasi tersebut?', 'Menunjukkan integritas dan etika kerahasiaan mutlak: menolak permintaan yang melanggar otorisasi data secara tegas dan sopan, serta mengacu pada SOP privasi dokumen perusahaan.', 5),
(152, 24, 'Bagaimana cara Anda merancang program pelatihan (training) atau onboarding karyawan baru agar benar-benar berdampak pada produktivitas kerja, bukan sekadar formalitas acara?', 'Menjelaskan tahapan Training Need Analysis (TNA), penyusunan materi sesuai kesenjangan kompetensi, pendampingan selama masa percobaan (probation), serta evaluasi dampak pelatihan terhadap kinerja.', 6),
(153, 24, 'Jika tingkat keluar-masuk karyawan (turnover rate) di perusahaan tiba-tiba meningkat, analisis apa yang Anda lakukan dan solusi konkret apa yang Anda ajukan kepada manajemen?', 'Melakukan analisis data exit interview, memetakan penyebab utama (beban kerja, kompensasi, atau kepemimpinan), serta menyusun strategi retensi karyawan yang terukur.', 7),
(154, 25, 'Selamat datang di sesi wawancara ini. Sebagai pembuka, silakan perkenalkan diri Anda mencakup latar belakang pendidikan, pengalaman, keahlian utama, serta kelebihan atau karakter diri Anda secara profesional.', 'Kandidat wajib menyebutkan latar belakang pendidikan, pengalaman mengelola kampanye digital/media sosial, keahlian utama (Content Marketing, Copywriting, SEO/SEM, atau Meta/Google/TikTok Ads), serta karakter kreatif dan berbasis data.', 1),
(155, 25, 'Ceritakan satu kampanye pemasaran digital yang pernah Anda rancang dan jalankan sendiri. Bagaimana cara Anda menentukan buyer persona, apa strategi kontennya, dan berapa angka pertumbuhan atau konversi nyata yang berhasil dicapai?', 'Menguraikan riset audiens dan kompetitor (Situation/Task), eksekusi konten atau iklan yang dikerjakan (Action), serta bukti metrik terukur seperti peningkatan reach, engagement rate, leads, atau penjualan (Result).', 2),
(156, 25, 'Jika kampanye konten atau iklan berbayar (Ads) yang sudah menghabiskan anggaran ternyata menghasilkan Click-Through Rate (CTR) dan konversi yang sangat rendah, apa langkah analisis dan perbaikan cepat yang Anda lakukan?', 'Menunjukkan kemampuan evaluasi berbasis data: membedah funnel iklan, mengidentifikasi letak kebocoran (hook visual, copywriting, targeting audiens, atau landing page), serta menjalankan A/B testing secara terukur.', 3),
(157, 25, 'Banyak marketer hanya membanggakan jumlah views atau likes yang tinggi namun tidak berdampak pada penjualan. Menurut Anda, metrik apa yang paling valid untuk membuktikan keberhasilan kampanye Digital Marketing?', 'Mampu membedakan vanity metrics (sekadar likes/views) dengan actionable metrics yang berdampak pada bisnis seperti Conversion Rate, Cost Per Acquisition (CPA), kualitas Leads, Customer Retention, dan ROI/ROAS.', 4),
(158, 25, 'Bagaimana langkah teknis Anda menerapkan optimasi SEO atau riset kata kunci agar konten website maupun media sosial mampu menjangkau audiens secara organik dalam jangka panjang?', 'Menjelaskan proses keyword research (search intent & volume), optimasi struktur on-page/caption, konsistensi kualitas konten yang menjawab kebutuhan audiens, serta pemantauan trafik organik.', 5),
(159, 25, 'Bagaimana cara Anda menulis copywriting yang mampu mengubah audiens yang awalnya hanya melihat-lihat menjadi tertarik membeli atau mengklik tautan produk?', 'Memahami formula copywriting (seperti AIDA: Attention, Interest, Desire, Action atau PAS: Problem, Agitate, Solution), menonjolkan manfaat produk bagi konsumen, dan menyertakan Call to Action (CTA) yang kuat.', 6),
(160, 25, 'Algoritma platform digital dan tren audiens berubah sangat cepat. Ceritakan pengalaman Anda ketika strategi lama tidak lagi efektif dan bagaimana Anda melakukan pivot strategi hingga performa kembali naik!', 'Menunjukkan kepekaan membaca tren dan analitik platform, keberanian bereksperimen dengan format konten baru secara cepat, serta membuktikan adanya pemulihan performa metrik.', 7);

--
-- Indeks untuk tabel yang dibuang
--

--
-- Indeks untuk tabel `questionbank`
--
ALTER TABLE `questionbank`
  ADD PRIMARY KEY (`id`),
  ADD KEY `QuestionBank_jobPositionId_fkey` (`jobPositionId`);

--
-- AUTO_INCREMENT untuk tabel yang dibuang
--

--
-- AUTO_INCREMENT untuk tabel `questionbank`
--
ALTER TABLE `questionbank`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=161;

--
-- Ketidakleluasaan untuk tabel pelimpahan (Dumped Tables)
--

--
-- Ketidakleluasaan untuk tabel `questionbank`
--
ALTER TABLE `questionbank`
  ADD CONSTRAINT `QuestionBank_jobPositionId_fkey` FOREIGN KEY (`jobPositionId`) REFERENCES `jobposition` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
