// File: prisma/seed.js
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Menghapus data lama (User, JobPosition & QuestionBank)...');
  
  // Hapus semua relasi terlebih dahulu agar tidak ada conflict (Cascade)
  await prisma.message.deleteMany();
  await prisma.interviewSession.deleteMany();
  await prisma.questionBank.deleteMany();
  await prisma.jobPosition.deleteMany();
  // Hanya hapus user dengan role USER (kandidat), biarkan ADMIN tetap ada
  await prisma.user.deleteMany({ where: { role: 'USER' } }); 

  console.log('Membuat 3 Akun User (Kandidat)...');
  
  // Hash password menggunakan bcrypt (Pastikan npm install bcryptjs sudah dilakukan)
  const passwordHash = await bcrypt.hash('password123', 10);

  const users = [
    { email: 'aldo@test.com', username: 'aldo', password: passwordHash, gender: 'Laki-laki', phoneNumber: '081234567890' },
    { email: 'budi@test.com', username: 'budi_santoso', password: passwordHash, gender: 'Laki-laki', phoneNumber: '089876543210' },
    { email: 'siti@test.com', username: 'siti_aminah', password: passwordHash, gender: 'Perempuan', phoneNumber: '085678901234' }
  ];

  for (const u of users) {
    await prisma.user.create({ data: u });
  }

  console.log('Membuat data Mock HRD (Posisi Digital Marketing & General)...');

  // 1. Membuat Posisi Pekerjaan (Dengan Keywords/Hard Skills)
  const digitalMarketingJob = await prisma.jobPosition.create({
    data: {
      title: 'Digital Marketing Specialist',
      description: 'Bertanggung jawab atas strategi pemasaran digital, manajemen iklan berbayar (Paid Ads), dan analisis data audiens.',
      keywords: 'Facebook Ads, Google Analytics, SEO, SEM, Copywriting, A/B Testing, CPA, ROAS, Campaign Management, Meta Ads',
    },
  });

  const generalJob = await prisma.jobPosition.create({
    data: {
      title: 'General Interview (Umum)',
      description: 'Wawancara umum untuk mendeteksi profil dan kemampuan dasar kandidat.',
      keywords: 'komunikasi, adaptasi, kepemimpinan, pemecahan masalah, kerja sama tim, integritas, manajemen waktu',
    },
  });

  // 2. Membuat Bank Pertanyaan STAR untuk Digital Marketing
  const dmQuestions = [
    {
      orderNumber: 1,
      questionText: "Ceritakan pengalaman Anda saat harus mengelola kampanye iklan digital dengan anggaran terbatas, namun dituntut mencapai target konversi yang tinggi. Bagaimana Anda mengatur strateginya?",
      hrdIndicator: "[STANDAR LULUS HRD] Kandidat merinci metrik (ROAS/CPA), melakukan riset audiens, dan melakukan A/B Testing.\n[RED FLAG] Hanya menyalahkan budget kecil tanpa inisiatif, atau tidak menyebut angka konversi.\n[PANDUAN PROBING] Kejar kandidat untuk menyebutkan teknik targeting spesifik dan hasil angka konversinya."
    },
    {
      orderNumber: 2,
      questionText: "Digital marketing sangat bergantung pada data. Ceritakan satu momen nyata di mana Anda mengambil keputusan berisiko untuk mengubah strategi kampanye yang sedang berjalan karena melihat anomali pada Google Analytics.",
      hrdIndicator: "[STANDAR LULUS HRD] Kandidat menyebutkan metrik yang memicu perubahan (misal: Bounce rate tinggi) dan tindakan penyesuaian yang diambil (misal: mengubah Landing Page).\n[RED FLAG] Kandidat mengubah strategi hanya berdasarkan insting, bukan data metrik.\n[PANDUAN PROBING] Jika jawaban mengambang, tanyakan metrik spesifik apa yang ia lihat di Analytics yang membuatnya mengambil keputusan tersebut."
    },
    {
      orderNumber: 3,
      questionText: "Pernahkah Anda membuat materi promosi (copywriting atau visual) yang menurut Anda sangat bagus, tetapi ternyata gagal menarik audiens? Apa yang Anda pelajari dan bagaimana Anda mengevaluasinya?",
      hrdIndicator: "[STANDAR LULUS HRD] Kandidat mau mengakui kegagalan, tidak menyalahkan audiens, dan melakukan A/B testing atau perbaikan berdasarkan feedback/data CTR.\n[RED FLAG] Kandidat bersikeras bahwa karyanya sempurna dan menyalahkan algoritma/audiens.\n[PANDUAN PROBING] Kejar tindakan korektif (Action) apa yang dilakukan setelah mengetahui materi tersebut gagal."
    },
    {
      orderNumber: 4,
      questionText: "Dalam dunia marketing, sering terjadi konflik prioritas antara tim Sales yang mengejar jumlah Leads, dan tim Brand yang menjaga kualitas audiens. Ceritakan pengalaman Anda menjembatani konflik semacam ini.",
      hrdIndicator: "[STANDAR LULUS HRD] Mengedepankan komunikasi asertif, mediasi antar departemen, dan mencari win-win solution (kuantitas vs kualitas).\n[RED FLAG] Bersikap kaku pada satu sisi atau menghindari konflik tanpa solusi.\n[PANDUAN PROBING] Tanyakan hasil (Result) spesifik dari mediasi tersebut terhadap kinerja kampanye."
    },
    {
      orderNumber: 5,
      questionText: "Sebagai pertanyaan penutup teknis, sebutkan satu tools (misal: Meta Ads, Google Ads, atau SEO tools) yang paling Anda kuasai. Ceritakan langkah paling efisien yang selalu Anda lakukan saat men-setup awal campaign di tools tersebut.",
      hrdIndicator: "[STANDAR LULUS HRD] Mampu menyebutkan langkah teknis setup secara runtut (dari definisi audiens, instalasi pixel/tracking, hingga pembuatan ad copy).\n[RED FLAG] Jawaban terlalu konseptual (teori buku) tanpa pengalaman hands-on yang nyata.\n[PANDUAN PROBING] Jika kandidat hanya menyebutkan nama tools, minta ia menjabarkan langkah klik-demi-klik setup awalnya."
    }
  ];

  for (const q of dmQuestions) {
    await prisma.questionBank.create({
      data: { ...q, jobPositionId: digitalMarketingJob.id }
    });
  }

  // Pertanyaan General (Cadangan)
  await prisma.questionBank.create({
    data: {
      jobPositionId: generalJob.id,
      orderNumber: 1,
      questionText: "Ceritakan pengalaman saat Anda menghadapi masalah mendadak di tempat kerja atau kampus. Bagaimana langkah Anda menyelesaikannya?",
      hrdIndicator: "[STANDAR LULUS HRD] Merinci masalah, tindakan penyelesaian, dan hasil yang positif.\n[RED FLAG] Panik dan lepas tanggung jawab.\n[PANDUAN PROBING] Tanyakan detail langkah yang diambil secara mandiri."
    }
  });

  console.log('Seed berhasil! 3 Akun Kandidat (Password: password123) dan Bank Soal HRD telah dibuat.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });