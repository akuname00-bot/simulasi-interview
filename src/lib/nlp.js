// File: src/lib/nlp.js

const INDONESIAN_STOPWORDS = new Set([
  'yang', 'di', 'dan', 'itu', 'dengan', 'untuk', 'tidak', 'ini', 'dari',
  'dalam', 'akan', 'pada', 'juga', 'saya', 'ke', 'karena', 'tersebut',
  'bisa', 'ada', 'mereka', 'lebih', 'sudah', 'atau', 'saat', 'oleh',
  'sebagai', 'menjadi', 'ia', 'nya', 'adalah', 'secara', 'hal', 'seperti',
  'dapat', 'kita', 'kami', 'anda', 'jadi', 'kalau', 'ketika', 'bagi',
  'namun', 'tetapi', 'serta', 'agar', 'supaya', 'masih', 'pun', 'sangat',
  'cukup', 'hanya', 'para', 'tentang', 'melalui', 'sebuah', 'halo',
  'perkenalkan', 'nama', 'aku', 'diri', 'terima', 'kasih', 'selamat', 'lalu'
]);

const INDICATOR_META_WORDS = new Set([
  'standar', 'lulus', 'hrd', 'red', 'flag', 'panduan', 'probing',
  'jawaban', 'kandidat', 'wajib', 'menjelaskan', 'menyebutkan', 'tanyakan',
  'kejar', 'gali', 'minta', 'spesifik', 'konkret', 'nyata', 'atau', 'tanpa'
]);

// 1. KAMUS NORMALISASI BAHASA GAUL & SINGKATAN UMUM (Sebelum Stopword Removal)
const SLANG_NORMALIZATION_MAP = {
  // Kata tugas, penghubung, & pronomina (otomatis tersaring oleh stopword setelah dinormalisasi)
  yg: 'yang',
  yng: 'yang',
  dgn: 'dengan',
  dg: 'dengan',
  utk: 'untuk',
  tuk: 'untuk',
  gak: 'tidak',
  nggak: 'tidak',
  ngga: 'tidak',
  ga: 'tidak',
  gk: 'tidak',
  enggak: 'tidak',
  tdk: 'tidak',
  tak: 'tidak',
  bgt: 'sangat',
  banget: 'sangat',
  bngt: 'sangat',
  gue: 'saya',
  gw: 'saya',
  gua: 'saya',
  aku: 'saya',
  aq: 'saya',
  sy: 'saya',
  sya: 'saya',
  krn: 'karena',
  karna: 'karena',
  soalnya: 'karena',
  jd: 'jadi',
  jdi: 'jadi',
  tp: 'tetapi',
  tpi: 'tetapi',
  tapi: 'tetapi',
  klo: 'kalau',
  kalo: 'kalau',
  klu: 'kalau',
  udh: 'sudah',
  udah: 'sudah',
  sdh: 'sudah',
  blm: 'belum',
  belom: 'belum',
  bs: 'bisa',
  bsa: 'bisa',
  dlm: 'dalam',
  dr: 'dari',
  dri: 'dari',
  pd: 'pada',
  jg: 'juga',
  jga: 'juga',
  sbg: 'sebagai',
  tsb: 'tersebut',
  lbh: 'lebih',
  biar: 'agar',
  kyk: 'seperti',
  kayak: 'seperti',
  aja: 'hanya',
  saja: 'hanya',
  cuma: 'hanya',
  cuman: 'hanya',
  trs: 'lalu',
  trus: 'lalu',

  // Kata kerja non-baku / percakapan & serapan informal (agar terbaca detektor Action STAR)
  ngerjain: 'mengerjakan',
  kerjain: 'mengerjakan',
  bikin: 'membuat',
  ngebikin: 'membuat',
  bikinin: 'membuat',
  bikinkan: 'membuat',
  beresin: 'menyelesaikan',
  ngeberesin: 'menyelesaikan',
  nyelesain: 'menyelesaikan',
  nyelesaiin: 'menyelesaikan',
  selesaiin: 'menyelesaikan',
  pake: 'menggunakan',
  pakai: 'menggunakan',
  make: 'menggunakan',
  ngebantu: 'membantu',
  bantuin: 'membantu',
  ngecek: 'memeriksa',
  cekin: 'memeriksa',
  periksa: 'memeriksa',
  ngurus: 'mengelola',
  ngurusin: 'mengelola',
  urusin: 'mengelola',
  ngatur: 'mengatur',
  ngaturin: 'mengatur',
  ngasih: 'memberikan',
  kasih: 'memberikan',
  ngasi: 'memberikan',
  ngembangin: 'mengembangkan',
  kembangin: 'mengembangkan',
  benerin: 'memperbaiki',
  ngebenerin: 'memperbaiki',
  perbaikin: 'memperbaiki',
  nyiapin: 'menyiapkan',
  siapin: 'menyiapkan',
  nyusun: 'menyusun',
  susunin: 'menyusun',
  nyari: 'mencari',
  cariin: 'mencari',
  ngolah: 'mengolah',
  olahin: 'mengolah',
  ngoding: 'coding',
  ngedebug: 'debugging',
  menghandle: 'menangani',
  ngehandle: 'menangani',
  memanage: 'mengelola',
  ngemanage: 'mengelola',
  ngereport: 'melaporkan',
  laporin: 'melaporkan',
  menganalisa: 'menganalisis',
  analisa: 'analisis',
  rapihin: 'merapikan',
  rapiin: 'merapikan',
  jalanin: 'menjalankan',
  ngejalanin: 'menjalankan',
  nerapin: 'menerapkan',
  terapin: 'menerapkan',
  kerjaan: 'pekerjaan',
};

// 2. DAFTAR PENGECUALIAN SINGKATAN TEKNIS BAWAAN (Digabung dinamis dengan JobPosition.keywords)
const DEFAULT_DOMAIN_WHITELIST = new Set([
  'sop', 'qc', 'k3', '5r', 'kpi', 'seo', 'sem', 'roas', 'cpa',
  'cpc', 'cpm', 'ctr', 'roi', 'crm', 'erp', 'ui', 'ux', 'qa',
  'it', 'hr', 'hrd', 'ai', 'ml', 'bi', 'pr', 'cs', 'sla', 'okr',
  'b2b', 'b2c', 'sql', 'api', 'css', 'git', 'aws', 'gcp', 'php',
  'hse', 'ppic', 'rnd', 'ga4', 'pos', 'wms', 'sap', 'cad', 'plc',
  'iot', 'vpn', 'dns', 'ssl', 'ci', 'cd', 'p3k', 'apd', 'fifo',
  'fefo', 'iso', 'sni'
]);

// 3. INDIKATOR ACTION STAR (Bahasa Indonesia + Padanan Code-Mixing Inggris)
const ACTION_INDICATORS = new Set([
  // Bahasa Indonesia
  'membuat', 'membangun', 'merancang', 'menganalisis', 'mengelola', 'menyelesaikan',
  'memperbaiki', 'mengembangkan', 'menerapkan', 'melakukan', 'menggunakan', 'berkoordinasi',
  'berdiskusi', 'mengoptimalkan', 'mengevaluasi', 'mencari', 'menguji', 'menangani',
  'memimpin', 'menyusun', 'mengatur', 'menengahi', 'mediasi', 'debugging', 'coding',
  'riset', 'kampanye', 'mengolah', 'membersihkan', 'visualisasi', 'wawancara', 'rekrutmen',
  'berkolaborasi', 'menginisiasi', 'memecahkan', 'mengimplementasikan', 'membuatkan',
  'menjalankan', 'memasang', 'mendesain', 'menulis', 'memprogram', 'menyeleksi',
  'melacak', 'mengidentifikasi', 'memvalidasi', 'mengoreksi', 'mengaudit',
  'mengerjakan', 'membantu', 'memeriksa', 'memberikan', 'menyiapkan', 'melaporkan',
  'merapikan', 'mengurus', 'berkomunikasi', 'presentasi', 'negosiasi',

  // Code-Mixing Bahasa Inggris
  'handle', 'handled', 'handling',
  'manage', 'managed', 'managing',
  'troubleshoot', 'troubleshooting', 'troubleshooted',
  'improve', 'improving',
  'report', 'reported', 'reporting',
  'develop', 'developed', 'developing',
  'design', 'designed', 'designing',
  'build', 'built', 'building',
  'create', 'created', 'creating',
  'analyze', 'analyse', 'analyzed', 'analysed', 'analyzing', 'analysing',
  'optimize', 'optimise', 'optimized', 'optimised', 'optimizing', 'optimising',
  'implement', 'implemented', 'implementing',
  'coordinate', 'coordinated', 'coordinating',
  'collaborate', 'collaborated', 'collaborating',
  'solve', 'solving', 'resolve', 'resolving',
  'fix', 'fixed', 'fixing',
  'test', 'tested', 'testing',
  'debug', 'debugged',
  'deploy', 'deployed', 'deploying',
  'maintain', 'maintained', 'maintaining',
  'monitor', 'monitored', 'monitoring',
  'audit', 'audited', 'auditing',
  'lead', 'led', 'leading',
  'execute', 'executed', 'executing',
  'review', 'reviewed', 'reviewing',
  'research', 'researched',
  'negotiate', 'negotiated',
  'recruit', 'recruited',
  'support', 'supported',
  'assist', 'assisted',
  'track', 'tracked', 'tracking',
  'validate', 'validated',
  'verify', 'verified',
  'automate', 'automated',
  'integrate', 'integrated',
  'configure', 'configured',
  'migrate', 'migrated',
  'launch', 'launched',
]);

// 4. INDIKATOR RESULT STAR (Bahasa Indonesia + Padanan Code-Mixing Inggris)
const RESULT_INDICATORS = new Set([
  // Bahasa Indonesia
  'hasil', 'hasilnya', 'berhasil', 'meningkat', 'meningkatkan', 'peningkatan',
  'menurunkan', 'penurunan', 'naik', 'turun', 'bertambah', 'berkurang',
  'selesai', 'efisien', 'efisiensi', 'efektif', 'cepat', 'hemat', 'dampak',
  'dampaknya', 'solusi', 'teratasi', 'pencapaian', 'capaian', 'persen', 'sukses',
  'target', 'tercapai', 'optimal', 'lancar', 'puas', 'positif', 'konversi',
  'akurasi', 'produktivitas', 'kinerja', 'mengurangi', 'mempercepat', 'terbukti',
  'penjualan', 'engagement', 'stabil', 'roas', 'ctr', 'kpi', 'kontribusi',

  // Code-Mixing Bahasa Inggris
  'achieve', 'achieved', 'achieving', 'achievement', 'achievements',
  'targets', 'targeted',
  'decrease', 'decreased', 'decreasing',
  'increase', 'increased', 'increasing',
  'improved', 'improvement', 'improvements',
  'reduce', 'reduced', 'reducing', 'reduction',
  'boost', 'boosted', 'growth',
  'saved', 'saving', 'savings',
  'faster', 'efficient', 'efficiency', 'effective', 'effectiveness',
  'impact', 'impactful', 'result', 'results', 'outcome', 'outcomes',
  'success', 'successful', 'successfully',
  'solved', 'resolved', 'completed', 'delivered', 'passed', 'approved',
  'accuracy', 'productivity', 'performance', 'conversion', 'conversions',
  'revenue', 'profit', 'sales', 'retention', 'satisfaction', 'uptime',
  'exceeded', 'reached', 'ontime', 'cpa', 'cpc', 'roi', 'sla',
]);

const EDUCATION_MARKERS = new Set([
  'lulusan', 'sarjana', 'diploma', 'kuliah', 'universitas', 'institut', 'politeknik',
  'sekolah', 'smk', 'sma', 'jurusan', 'prodi', 'informatika', 'komputer', 'sistem',
  'manajemen', 'psikologi', 'komunikasi', 'bisnis', 'ekonomi', 'statistika', 'matematika',
  'teknik', 'mahasiswa', 'semester', 'pendidikan', 'akademik', 'kampus'
]);

const EXPERIENCE_MARKERS = new Set([
  'pengalaman', 'berpengalaman', 'magang', 'internship', 'bekerja', 'kerja', 'proyek',
  'project', 'organisasi', 'kepanitiaan', 'freelance', 'pernah', 'membangun', 'mengelola',
  'menangani', 'divisi', 'perusahaan', 'klien', 'tim', 'portofolio', 'praktik'
]);

const CHARACTER_MARKERS = new Set([
  'teliti', 'disiplin', 'jujur', 'komunikatif', 'adaptif', 'kreatif', 'analitis',
  'tekun', 'bertanggung', 'jawab', 'pekerja', 'keras', 'inisiatif', 'pemimpin',
  'leadership', 'sabar', 'kritis', 'rapi', 'tegas', 'empati', 'kolaboratif',
  'kelebihan', 'karakter', 'sifat', 'konsisten', 'cepat', 'belajar', 'antusias'
]);

const NUMERIC_RESULT_REGEX = /\b\d+(?:[.,]\d+)?\s*(?:%|(?:persen|percent|x|kali|jam|menit|hari|minggu|bulan|tahun|juta|ribu|miliar|orang|user|users|client|clients|klien|pelanggan|leads|tiket|ticket|tickets|dokumen|proyek|project|projects|kampanye|campaign|campaigns|unit|pcs|order|orders)\b)/i;

function normalizeText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseKeywordsList(keywordsStr = '') {
  return String(keywordsStr || '')
    .toLowerCase()
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
}

// Bangun Domain-Specific Whitelist dari kamus bawaan + kolom keywords pada tabel JobPosition
function buildDomainWhitelist(availableJobs = []) {
  const whitelist = new Set(DEFAULT_DOMAIN_WHITELIST);

  if (Array.isArray(availableJobs)) {
    availableJobs.forEach((job) => {
      const keywords = parseKeywordsList(job?.keywords);
      keywords.forEach((kw) => {
        const normalizedKw = normalizeText(kw);
        if (!normalizedKw) return;
        normalizedKw.split(' ').forEach((token) => {
          if (token.length >= 2 && !INDONESIAN_STOPWORDS.has(token)) {
            whitelist.add(token);
          }
        });
      });
    });
  }

  return whitelist;
}

// Terapkan Normalisasi Slang/Singkatan dengan tetap melindungi istilah pada Domain Whitelist
function normalizeSlangTokens(rawTokens = [], domainWhitelist = DEFAULT_DOMAIN_WHITELIST) {
  const normalized = [];

  for (const token of rawTokens) {
    if (!token) continue;
    if (domainWhitelist.has(token)) {
      normalized.push(token);
      continue;
    }

    const mapped = SLANG_NORMALIZATION_MAP[token];
    if (mapped) {
      normalized.push(...mapped.split(' ').filter(Boolean));
    } else {
      normalized.push(token);
    }
  }

  return normalized;
}

export function preprocessTextNLP(rawText, referenceIndicatorText = '', availableJobs = []) {
  if (!rawText || typeof rawText !== 'string') {
    return {
      originalText: '',
      cleanedText: '',
      tokens: [],
      meaningfulTokens: [],
      wordCount: 0,
      meaningfulWordCount: 0,
      matchedKeywords: [],
      missingIndicatorKeywords: [],
      hasActionIndicator: false,
      hasResultIndicator: false,
      matchedActionWords: [],
      matchedResultWords: [],
      introComponents: {
        hasEducation: false,
        hasExperience: false,
        hasHardSkills: false,
        hasCharacter: false,
        completedCount: 0,
        missingIntroAspects: ['latar belakang pendidikan', 'pengalaman', 'keahlian utama', 'kelebihan/karakter diri'],
      },
    };
  }

  const domainWhitelist = buildDomainWhitelist(availableJobs);

  // Tahap 1: Case folding & pembersihan tanda baca
  const baseCleanedText = normalizeText(rawText);
  const rawTokens = baseCleanedText ? baseCleanedText.split(' ').filter(Boolean) : [];

  // Tahap 2: Normalisasi bahasa gaul & singkatan umum (kecuali istilah teknis di whitelist)
  const tokens = normalizeSlangTokens(rawTokens, domainWhitelist);
  const cleanedText = tokens.join(' ');

  // Tahap 3: Stopword removal (istilah teknis pendek 2-3 karakter di whitelist tetap dipertahankan)
  const meaningfulTokens = tokens.filter(
    (token) => domainWhitelist.has(token) || (token.length >= 3 && !INDONESIAN_STOPWORDS.has(token))
  );

  let matchedKeywords = [];
  let missingIndicatorKeywords = [];

  if (referenceIndicatorText) {
    const refTokens = [
      ...new Set(
        normalizeText(referenceIndicatorText)
          .split(' ')
          .filter(
            (t) =>
              t &&
              !INDICATOR_META_WORDS.has(t) &&
              (domainWhitelist.has(t) || (t.length >= 3 && !INDONESIAN_STOPWORDS.has(t)))
          )
      ),
    ];

    const userTokenSet = new Set(meaningfulTokens);
    matchedKeywords = refTokens.filter((refWord) =>
      meaningfulTokens.some(
        (userWord) =>
          userWord === refWord ||
          (userWord.length >= 4 && refWord.length >= 4 && (refWord.includes(userWord) || userWord.includes(refWord)))
      )
    );

    missingIndicatorKeywords = refTokens
      .filter((refWord) => !matchedKeywords.includes(refWord) && !userTokenSet.has(refWord))
      .slice(0, 8);
  }

  const matchedActionWords = [
    ...new Set(meaningfulTokens.filter((t) => ACTION_INDICATORS.has(t))),
  ];
  const matchedResultWords = [
    ...new Set(meaningfulTokens.filter((t) => RESULT_INDICATORS.has(t))),
  ];

  const hasNumericResult = NUMERIC_RESULT_REGEX.test(rawText);
  const hasActionIndicator = matchedActionWords.length > 0;
  const hasResultIndicator = matchedResultWords.length > 0 || hasNumericResult;

  const allTechnicalPhrases = [];
  if (availableJobs && availableJobs.length > 0) {
    availableJobs.forEach((job) => {
      allTechnicalPhrases.push(...parseKeywordsList(job.keywords));
    });
  }

  const hasEducation = tokens.some((t) => EDUCATION_MARKERS.has(t));
  const hasExperience = tokens.some((t) => EXPERIENCE_MARKERS.has(t)) || hasActionIndicator;
  const hasHardSkills =
    allTechnicalPhrases.some((kw) => {
      const normalizedKw = normalizeText(kw);
      if (!normalizedKw) return false;
      return normalizedKw.includes(' ')
        ? cleanedText.includes(normalizedKw)
        : tokens.includes(normalizedKw);
    }) || matchedKeywords.length > 0;
  const hasCharacter = tokens.some((t) => CHARACTER_MARKERS.has(t));

  const missingIntroAspects = [];
  if (!hasEducation) missingIntroAspects.push('latar belakang pendidikan');
  if (!hasExperience) missingIntroAspects.push('pengalaman kerja/proyek/organisasi');
  if (!hasHardSkills) missingIntroAspects.push('keahlian teknis utama (hard skills/tools)');
  if (!hasCharacter) missingIntroAspects.push('kelebihan atau karakter diri');

  const completedCount =
    (hasEducation ? 1 : 0) +
    (hasExperience ? 1 : 0) +
    (hasHardSkills ? 1 : 0) +
    (hasCharacter ? 1 : 0);

  return {
    originalText: rawText.trim(),
    cleanedText,
    tokens,
    meaningfulTokens,
    wordCount: tokens.length,
    meaningfulWordCount: meaningfulTokens.length,
    matchedKeywords,
    missingIndicatorKeywords,
    hasActionIndicator,
    hasResultIndicator,
    matchedActionWords,
    matchedResultWords,
    introComponents: {
      hasEducation,
      hasExperience,
      hasHardSkills,
      hasCharacter,
      completedCount,
      missingIntroAspects,
    },
  };
}

export function detectJobRoleFromText(rawText, availableJobs = []) {
  const domainWhitelist = buildDomainWhitelist(availableJobs);
  const nlp = preprocessTextNLP(rawText, '', availableJobs);
  const userTokens = nlp.tokens;

  if (userTokens.length === 0) {
    return {
      isSpecificRoleDetected: false,
      detectedJobId: null,
      detectedJobTitle: 'General Interview (Umum)',
      confidenceScore: 0,
      matchedRoleKeywords: [],
      introComponents: nlp.introComponents,
    };
  }

  let bestMatch = {
    jobId: null,
    jobTitle: 'General Interview (Umum)',
    matchScore: 0,
    matchedWords: [],
  };

  for (const job of availableJobs) {
    if (job.title.toLowerCase().includes('general')) continue;

    const titleTokens = normalizeText(job.title)
      .split(' ')
      .filter((w) => domainWhitelist.has(w) || w.length >= 3);
    const descTokens = normalizeText(job.description)
      .split(' ')
      .filter((w) => domainWhitelist.has(w) || (w.length > 4 && !INDONESIAN_STOPWORDS.has(w)));
    const specificKeywords = parseKeywordsList(job.keywords);

    let currentScore = 0;
    const matchedWords = [];

    // Pencocokan frasa multi-kata terlebih dahulu (contoh: "meta ads", "clean code", "microsoft excel")
    specificKeywords.forEach((kw) => {
      const normalizedKw = normalizeText(kw);
      if (normalizedKw.includes(' ') && nlp.cleanedText.includes(normalizedKw)) {
        currentScore += 2.5;
        matchedWords.push(kw);
      }
    });

    // Pencocokan token tunggal (termasuk singkatan pendek seperti QC, K3, 5R, SOP, KPI, SEO)
    userTokens.forEach((token) => {
      const matchSpecific = specificKeywords.find((kw) => {
        const normalizedKw = normalizeText(kw);
        if (!normalizedKw || normalizedKw.includes(' ')) return false;
        return (
          normalizedKw === token ||
          (normalizedKw.length >= 4 &&
            token.length >= 4 &&
            (normalizedKw.includes(token) || token.includes(normalizedKw)))
        );
      });
      if (matchSpecific) {
        currentScore += 2;
        matchedWords.push(matchSpecific);
        return;
      }

      const matchTitle = titleTokens.find((kw) => kw === token);
      if (matchTitle) {
        currentScore += 1.5;
        matchedWords.push(matchTitle);
        return;
      }

      const matchDesc = descTokens.find((kw) => kw === token);
      if (matchDesc) {
        currentScore += 1;
        matchedWords.push(matchDesc);
      }
    });

    const uniqueMatchedWords = [...new Set(matchedWords)];

    if (currentScore > bestMatch.matchScore) {
      bestMatch = {
        jobId: job.id,
        jobTitle: job.title,
        matchScore: currentScore,
        matchedWords: uniqueMatchedWords,
      };
    }
  }

  const generalJob = availableJobs.find((j) => j.title.toLowerCase().includes('general'));
  const isSpecificRoleDetected = bestMatch.matchScore >= 2 && bestMatch.jobId !== null;

  return {
    isSpecificRoleDetected,
    detectedJobId: isSpecificRoleDetected ? bestMatch.jobId : (generalJob?.id || null),
    detectedJobTitle: isSpecificRoleDetected ? bestMatch.jobTitle : (generalJob?.title || 'General Interview (Umum)'),
    confidenceScore: Math.min(100, Math.round(bestMatch.matchScore * 25)),
    matchedRoleKeywords: bestMatch.matchedWords,
    introComponents: nlp.introComponents,
  };
}