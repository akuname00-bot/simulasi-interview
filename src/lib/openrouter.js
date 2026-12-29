// File: src/lib/openrouter.js
import OpenAI from 'openai';
import prisma from '@/lib/prisma';

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

const FALLBACK_MODELS = [
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'nvidia/nemotron-3.5-lightning:free',
  'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free'
];

export const AI_PROVIDER_CONFIG = {
  provider: 'OpenRouter API',
  baseUrl: OPENROUTER_BASE_URL,
  primaryModel: FALLBACK_MODELS[0],
  fallbackModels: FALLBACK_MODELS,
};

function getOpenRouterClient() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({
    baseURL: OPENROUTER_BASE_URL,
    apiKey: apiKey,
  });
}

async function recordAiUsageLog({ modelName, taskType, status, latencyMs, errorMessage = null }) {
  try {
    await prisma.aiUsageLog.create({
      data: {
        provider: AI_PROVIDER_CONFIG.provider,
        modelName,
        taskType,
        status,
        latencyMs: typeof latencyMs === 'number' ? Math.max(0, Math.round(latencyMs)) : null,
        errorMessage: errorMessage ? String(errorMessage).slice(0, 500) : null,
      },
    });
  } catch (err) {
    console.warn('[AI Usage Log] Gagal menyimpan log:', err?.message || err);
  }
}

function extractJSON(rawText) {
  try {
    const firstBrace = rawText.indexOf('{');
    const lastBrace = rawText.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(rawText.substring(firstBrace, lastBrace + 1));
    }
    return JSON.parse(rawText);
  } catch (error) {
    console.error('Gagal parsing JSON dari OpenRouter:', rawText);
    return {};
  }
}

function cleanPlainText(text = '') {
  return String(text)
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/[*#_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeEvaluasiPoints(list, fallback) {
  if (!Array.isArray(list)) return fallback;
  const cleaned = list
    .map((item) =>
      cleanPlainText(item)
        .replace(/^(?:strengths?|weaknesses?|opportunities|threats?|kekuatan|kelemahan|peluang|tantangan)\s*:\s*/i, '')
        .trim()
    )
    .filter(Boolean)
    .slice(0, 4);
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeClosingText(text = '', fallbackText = '') {
  const cleaned = cleanPlainText(text)
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .trim();

  if (!cleaned) return fallbackText;

  const forbiddenClosingPattern =
    /menghubungi\s+anda|tahapan\s+selanjutnya|tahap\s+selanjutnya|paling\s+lambat|estimasi\s+waktu|jadwal\s+wawancara\s+lanjutan|proses\s+rekrutmen|proses\s+seleksi|kabar\s+selanjutnya|tim\s+hrd\s+akan|\[[^\]]*\]/i;

  if (forbiddenClosingPattern.test(cleaned)) {
    return fallbackText;
  }

  return cleaned;
}

function getFuzzyLabel(score) {
  if (score < 50) return 'Sangat Kurang';
  if (score < 65) return 'Kurang';
  if (score < 75) return 'Standar';
  if (score < 85) return 'Bagus';
  return 'Sangat Bagus';
}

async function fetchWithMultiModel(aiClient, messages, temperature, taskType = 'INTERVIEW_TURN') {
  for (let i = 0; i < FALLBACK_MODELS.length; i++) {
    const currentModel = FALLBACK_MODELS[i];
    const startedAt = Date.now();
    try {
      const response = await aiClient.chat.completions.create({ model: currentModel, messages, temperature });
      const latencyMs = Date.now() - startedAt;
      await recordAiUsageLog({
        modelName: currentModel,
        taskType,
        status: 'SUCCESS',
        latencyMs,
      });
      return response.choices[0]?.message?.content || '';
    } catch (error) {
      const latencyMs = Date.now() - startedAt;
      await recordAiUsageLog({
        modelName: currentModel,
        taskType,
        status: 'FAILED',
        latencyMs,
        errorMessage: error?.message || 'Gagal merespons',
      });
      console.warn(`[Fallback System] Model ${currentModel} gagal: ${error.message}.`);
      if (i === FALLBACK_MODELS.length - 1) throw new Error('Semua model gagal merespons.');
      await new Promise((res) => setTimeout(res, 500));
    }
  }
}

export const MIN_INTERVIEW_QUESTIONS = 5;
export const MAX_INTERVIEW_QUESTIONS = 10;
export const MANDATORY_OPENING_QUESTION = 'Selamat datang di sesi wawancara ini. Sebagai pembuka, silakan perkenalkan diri Anda secara profesional.';

// 1. MESIN FORWARD CHAINING (DATA-DRIVEN DARI DATABASE & METODE STAR)
export function runInterviewerForwardChaining({ lastNlpAnalysis, roleDetection, currentJobTitle, answeredCount, questionBank, conversationHistory }) {
  const aiMessagesText = conversationHistory.filter((m) => m.sender === 'AI').map((m) => m.messageText.toLowerCase()).join(' ');
  const unaskedCompetencies = questionBank.filter((q, idx) => {
    if (idx === 0) return false;
    const sampleKeywords = q.questionText.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(' ').filter((w) => w.length > 4).slice(0, 3);
    return !sampleKeywords.every((kw) => aiMessagesText.includes(kw));
  });

  const targetNextCompetency = unaskedCompetencies[0] || questionBank[answeredCount % questionBank.length] || questionBank[1] || questionBank[0];
  const isTooShort = lastNlpAnalysis.meaningfulWordCount < 10;
  const missingStarActionOrResult = !lastNlpAnalysis.hasActionIndicator || !lastNlpAnalysis.hasResultIndicator;

  let selectedRule = '';
  let ruleInstruction = '';

  if (answeredCount === 1) {
    if (roleDetection?.isSpecificRoleDetected) {
      selectedRule = 'KONDISI_IDEAL';
      ruleInstruction = `Ajukan 1 pertanyaan lanjutan berdasarkan indikator HRD berikut: "${targetNextCompetency.hrdIndicator}".`;
      return { selectedRule, ruleInstruction, targetNextCompetency, unaskedCount: unaskedCompetencies.length };
    } else {
      selectedRule = 'SKENARIO_1_PROBING';
      const missingIntro = lastNlpAnalysis.introComponents?.missingIntroAspects?.join(' dan ') || 'pengalaman spesifik';
      ruleInstruction = `Tanyakan secara natural mengenai ${missingIntro} kandidat. Cukup 1 pertanyaan sederhana.`;
      return { selectedRule, ruleInstruction, targetNextCompetency: questionBank[0], unaskedCount: unaskedCompetencies.length };
    }
  }

  if (answeredCount === 2 && currentJobTitle.toLowerCase().includes('general')) {
    selectedRule = 'SKENARIO_2_GENERAL';
    ruleInstruction = `Ajukan 1 pertanyaan dari bank soal berikut: "${targetNextCompetency.questionText}".`;
    return { selectedRule, ruleInstruction, targetNextCompetency, unaskedCount: unaskedCompetencies.length };
  }

  if (isTooShort || missingStarActionOrResult) {
    selectedRule = 'RULE_1_PROBING';
    ruleInstruction = `Gali lebih dalam berdasarkan Indikator HRD: "${targetNextCompetency.hrdIndicator}". Ajukan 1 pertanyaan sederhana untuk mencari bukti yang hilang.`;
  } else if (lastNlpAnalysis.matchedKeywords.length >= 1) {
    selectedRule = 'RULE_2_DEEPENING';
    ruleInstruction = `Ajukan 1 pertanyaan lanjutan dari Indikator HRD: "${targetNextCompetency.hrdIndicator}" berdasarkan poin yang baru dibahas kandidat.`;
  } else {
    selectedRule = 'RULE_3_TRANSITION';
    ruleInstruction = `Beralih topik. Ajukan 1 pertanyaan baru dari bank soal: "${targetNextCompetency.questionText}".`;
  }

  return { selectedRule, ruleInstruction, targetNextCompetency, unaskedCount: unaskedCompetencies.length };
}

export async function generateAdaptiveInterviewerTurn({ jobTitle, questionBank, conversationHistory, lastNlpAnalysis, roleDetection, answeredCount }) {
  const ai = getOpenRouterClient();
  const reachedMax = answeredCount >= MAX_INTERVIEW_QUESTIONS;
  const canFinish = answeredCount >= MIN_INTERVIEW_QUESTIONS;

  const fcDecision = runInterviewerForwardChaining({ lastNlpAnalysis, roleDetection, currentJobTitle: jobTitle, answeredCount, questionBank, conversationHistory });
  const lastUserMessage = [...conversationHistory].reverse().find((m) => m.sender === 'USER')?.messageText || '';

  const targetQuestionCoverage = Math.min(questionBank.length, MAX_INTERVIEW_QUESTIONS);
  const allCompetenciesCovered =
    canFinish &&
    fcDecision.unaskedCount === 0 &&
    answeredCount >= targetQuestionCoverage &&
    lastNlpAnalysis.meaningfulWordCount >= 12 &&
    lastNlpAnalysis.hasActionIndicator &&
    lastNlpAnalysis.hasResultIndicator;

  const slidingHistory = conversationHistory.slice(-6).map((m) => ({ peran: m.sender === 'AI' ? 'HRD' : 'Kandidat', pesan: m.messageText }));

  const defaultClosingReply = `Terima kasih atas waktu dan jawaban Anda. Sesi simulasi wawancara untuk posisi ${jobTitle} telah selesai. Silakan tekan tombol Evaluasi Sekarang di bawah untuk melihat hasil dan analisis kemampuan Anda.`;

  if (reachedMax || allCompetenciesCovered) {
    if (ai) {
      try {
        const closingPrompt = `Anda adalah sistem simulasi latihan wawancara untuk posisi "${jobTitle}". Kandidat baru saja menyelesaikan jawaban terakhirnya: "${lastUserMessage}".
Buat 1 sampai 2 kalimat penutup yang sopan, netral, dan ringkas untuk mengakhiri sesi simulasi ini.
ATURAN KETAT:
- Ini adalah aplikasi simulasi mandiri, BUKAN proses rekrutmen perusahaan nyata.
- DILARANG membungkus jawaban dengan tanda kutip.
- DILARANG menyatakan akan menghubungi pengguna, menjanjikan kabar/tahapan rekrutmen selanjutnya, menyebutkan estimasi waktu, atau memakai tanda kurung siku [...].
- Arahkan pengguna untuk menekan tombol Evaluasi Sekarang guna melihat hasil simulasi.`;
        const rawText = await fetchWithMultiModel(ai, [{ role: 'user', content: closingPrompt }], 0.35, 'SESSION_CLOSING');
        const safeClosing = sanitizeClosingText(rawText, defaultClosingReply);
        return { isFinished: true, forwardChainingRule: 'SESSION_COMPLETE', replyText: safeClosing };
      } catch (e) {}
    }
    return { isFinished: true, forwardChainingRule: 'SESSION_COMPLETE', replyText: defaultClosingReply };
  }

  const buildFallbackReply = () => fcDecision.targetNextCompetency.questionText;
  if (!ai) return { isFinished: false, forwardChainingRule: fcDecision.selectedRule, replyText: buildFallbackReply() };

  const prompt = `
Anda adalah Pewawancara Kerja (HRD) di perusahaan Indonesia.
- DILARANG mengkritik jawaban kandidat. DILARANG basa-basi/memuji.
- JIKA jawaban kandidat kurang lengkap, LANGSUNG SAJA ajukan pertanyaan lanjutannya (Maks 1-2 kalimat).
POSISI: "${jobTitle}".
RIWAYAT (3 PERCAKAPAN TERAKHIR): ${JSON.stringify(slidingHistory)}
FAKTA JAWABAN TERAKHIR KANDIDAT: "${lastUserMessage}"
INSTRUKSI AI SAAT INI (Berdasarkan Database HRD): ${fcDecision.ruleInstruction}

TUGAS ANDA:
Buat 1 pertanyaan lanjutan MURNI BERDASARKAN INSTRUKSI AI DI ATAS secara sederhana.
KEMBALIKAN OUTPUT WAJIB FORMAT JSON MURNI (TANPA MARKDOWN):
{ "isFinished": false, "replyText": "[Pertanyaan Anda]" }`;

  try {
    const rawText = await fetchWithMultiModel(ai, [{ role: 'user', content: prompt }], 0.6, 'INTERVIEW_TURN');
    const parsed = extractJSON(rawText);
    const cleanReply = cleanPlainText(parsed.replyText || '');
    let finalIsFinished = Boolean(parsed.isFinished);
    if (answeredCount < MIN_INTERVIEW_QUESTIONS) finalIsFinished = false;
    if (answeredCount >= MAX_INTERVIEW_QUESTIONS) finalIsFinished = true;
    return { isFinished: finalIsFinished, forwardChainingRule: fcDecision.selectedRule, replyText: cleanReply || buildFallbackReply() };
  } catch (error) {
    return { isFinished: false, forwardChainingRule: fcDecision.selectedRule, replyText: buildFallbackReply() };
  }
}

// 2. IMPLEMENTASI FUZZY LOGIC SUGENO BERBASIS NLP & STAR
function fuzzyFuzzification(wordCount, keywordCount, hasAction, hasResult) {
  let wordShort = 0, wordIdeal = 0, wordLong = 0;
  if (wordCount <= 5) { wordShort = 1; }
  else if (wordCount > 5 && wordCount <= 12) { wordShort = (12 - wordCount) / 7; wordIdeal = (wordCount - 5) / 7; }
  else if (wordCount > 12 && wordCount <= 25) { wordIdeal = 1; }
  else if (wordCount > 25 && wordCount <= 35) { wordIdeal = (35 - wordCount) / 10; wordLong = (wordCount - 25) / 10; }
  else { wordLong = 1; }

  let kwLow = 0, kwMedium = 0, kwHigh = 0;
  if (keywordCount === 0) { kwLow = 1; }
  else if (keywordCount === 1) { kwLow = 0.5; kwMedium = 0.5; }
  else if (keywordCount === 2 || keywordCount === 3) { kwMedium = 1; }
  else if (keywordCount === 4) { kwMedium = 0.5; kwHigh = 0.5; }
  else { kwHigh = 1; }

  let starScore = 0;
  if (hasAction && hasResult) starScore = 1;
  else if (hasAction || hasResult) starScore = 0.5;

  return { wordShort, wordIdeal, wordLong, kwLow, kwMedium, kwHigh, starScore };
}

function fuzzyInferencing(fuzzySets) {
  let rScore = 0, sScore = 0, cScore = 0, totalWeight = 0;

  const addRule = (weight, rVal, sVal, cVal) => {
    if (weight > 0) {
      rScore += weight * rVal;
      sScore += weight * sVal;
      cScore += weight * cVal;
      totalWeight += weight;
    }
  };

  const wordAdequate = Math.max(fuzzySets.wordIdeal, fuzzySets.wordLong);
  const kwGood = Math.max(fuzzySets.kwMedium, fuzzySets.kwHigh);

  addRule(Math.min(fuzzySets.wordShort, fuzzySets.kwLow), 40, 40, 40);
  addRule(Math.min(fuzzySets.wordShort, kwGood), 75, 55, 80);
  addRule(Math.min(wordAdequate, kwGood), 85, 75, 85);
  addRule(Math.min(wordAdequate, fuzzySets.kwLow, fuzzySets.starScore), 70, 90, 75);
  addRule(Math.min(wordAdequate, kwGood, fuzzySets.starScore), 96, 96, 94);
  addRule(totalWeight === 0 ? 1 : 0.2, 60, 60, 60);

  return {
    r: Math.round(rScore / totalWeight),
    s: Math.round(sScore / totalWeight),
    c: Math.round(cScore / totalWeight)
  };
}

// 3. EVALUASI AKHIR TERPADU (SKOR FUZZY-STAR + EVALUASI KOMPETENSI 1 PARAGRAF & POIN)
export async function evaluateInterviewNLP({
  jobTitle,
  jobDescription = '',
  jobKeywords = '',
  matchedJobKeywords = [],
  missingJobKeywords = [],
  hrdIndicators = [],
  starSummary = null,
  qaPairs
}) {
  const ai = getOpenRouterClient();

  let sum = 0;
  const items = qaPairs.map((item) => {
    const fuzzy = fuzzyFuzzification(
      item.nlpMetrics.meaningfulWordCount,
      item.nlpMetrics.matchedKeywords.length,
      item.nlpMetrics.hasActionIndicator,
      item.nlpMetrics.hasResultIndicator
    );
    const { r, s, c } = fuzzyInferencing(fuzzy);
    const qScore = Math.round(0.4 * r + 0.3 * s + 0.3 * c);
    sum += qScore;
    return {
      messageId: item.userMessageId,
      questionScore: qScore,
      relevanceScore: r,
      structureScore: s,
      contextScore: c
    };
  });

  const avg = items.length > 0 ? Math.round(sum / items.length) : 0;
  const fuzzyCategory = getFuzzyLabel(avg);

  const fallbackParagraf = `Selama simulasi wawancara untuk posisi ${jobTitle}, kandidat memperlihatkan fondasi kompetensi dengan tingkat kesiapan kategori ${fuzzyCategory}. Beberapa pemahaman dasar sudah terlihat, namun pendalaman keahlian teknis dan pembuktian pengalaman praktis masih perlu diperkuat agar lebih siap menghadapi tuntutan kerja nyata.`;

  const fallbackPoin = [
    matchedJobKeywords.length > 0
      ? `Menguasai sebagian kompetensi inti posisi ${jobTitle}, terutama pada aspek ${matchedJobKeywords.slice(0, 3).join(', ')}.`
      : `Memiliki pemahaman dasar terhadap ruang lingkup kerja pada posisi ${jobTitle}.`,
    missingJobKeywords.length > 0
      ? `Penguasaan keahlian utama seperti ${missingJobKeywords.slice(0, 3).join(', ')} belum tergali secara mendalam dan perlu diperkuat.`
      : `Kedalaman teknis dan bukti capaian kerja yang terukur dari pengalaman sebelumnya masih perlu ditingkatkan.`,
    `Berpotensi meningkatkan daya saing pada bidang ${jobTitle} melalui pengerjaan proyek nyata dan penguatan portofolio.`,
    `Perlu mengantisipasi persaingan dengan kandidat lain yang sudah memiliki rekam jejak teknis lebih mendalam pada tuntutan posisi terkait.`
  ];

  const buildFallbackEval = () => ({
    totalScore: avg,
    overallFeedback: JSON.stringify({
      kesimpulan: `Kandidat menunjukkan tingkat kesiapan kompetensi kategori ${fuzzyCategory} untuk posisi ${jobTitle}. Penguatan keahlian teknis dan pembuktian pengalaman praktis masih diperlukan agar semakin siap bersaing.`,
      evaluasiParagraf: fallbackParagraf,
      evaluasiPoin: fallbackPoin
    }),
    itemEvaluations: items
  });

  if (!ai || qaPairs.length === 0) return buildFallbackEval();

  const payload = qaPairs.map((item) => ({
    soal: item.question,
    jawabanKandidat: item.userAnswer
  }));

  const objectiveEvidence = {
    keahlianTerdeteksi: matchedJobKeywords,
    keahlianBelumMuncul: missingJobKeywords,
    konsistensiBuktiPengalaman: starSummary
      ? `${starSummary.completeCount} dari ${starSummary.totalAnswers} jawaban memuat tindakan nyata dan hasil terukur`
      : 'Tidak tersedia',
    acuanStandarHRD: hrdIndicators.slice(0, 5)
  };

  const prompt = `
Anda adalah Asesor Kompetensi HRD Profesional yang mengevaluasi kemampuan nyata kandidat untuk posisi "${jobTitle}".
Deskripsi Posisi: "${jobDescription || 'Posisi profesional umum'}"
Kompetensi/Keahlian Utama Posisi: "${jobKeywords || 'Kompetensi umum profesional'}"
Tingkat Kesiapan Kandidat (Skor Sistem): "${fuzzyCategory}" (${avg}/100).
Bukti Objektif Kompetensi dari Hasil Wawancara: ${JSON.stringify(objectiveEvidence)}

ATURAN PENILAIAN WAJIB:
- Fokus 100% pada KEMAMPUAN NYATA KANDIDAT: penguasaan hard skills, soft skills, kedalaman pengalaman kerja/proyek, celah keahlian terhadap standar posisi, potensi pengembangan karier, dan tantangan daya saing kerja.
- Gunakan pendekatan analisis SWOT (kekuatan, kelemahan, peluang, tantangan) secara implisit saat mengevaluasi, TETAPI DILARANG MENULIS kata "SWOT", "Strengths", "Weaknesses", "Opportunities", "Threats", atau label awalan seperti "Kekuatan:", "Kelemahan:", "Peluang:", "Tantangan:" di dalam hasil teks.
- DILARANG menyebut istilah "metode STAR", "skor sistem", "teknik menjawab wawancara", panjang/pendeknya jawaban, kesalahan ketik/transkripsi suara (STT/mikrofon), atau cara menggunakan aplikasi.
- Gunakan bahasa Indonesia yang lugas, objektif, mengalir natural, dan profesional.
- DILARANG menggunakan simbol Markdown seperti *, **, #, _, atau backtick di dalam isi teks.
- Selaraskan objektivitas evaluasi dengan tingkat kesiapan "${fuzzyCategory}" (jangan memuji berlebihan jika kategori Sangat Kurang/Kurang).

TUGAS ANDA:
Buat hasil evaluasi wawancara dalam format JSON murni dengan struktur persis berikut:
{
  "kesimpulan": "Ringkasan profil kemampuan dan tingkat kesiapan kandidat pada posisi ${jobTitle} dalam 2 kalimat padat (maksimal 45 kata).",
  "evaluasiParagraf": "1 paragraf utuh (2 sampai 3 kalimat) yang merangkum hasil evaluasi kemampuan, kesesuaian pengalaman, dan kesiapan kerja kandidat selama simulasi wawancara.",
  "evaluasiPoin": [
    "1 kalimat singkat mengenai keahlian teknis, soft skill, atau pengalaman nyata yang paling menonjol dari kandidat.",
    "1 kalimat singkat mengenai celah keahlian atau area penguasaan bidang yang masih perlu diperdalam kandidat.",
    "1 kalimat singkat mengenai potensi pengembangan kompetensi atau kontribusi karier yang dapat dicapai kandidat.",
    "1 kalimat singkat mengenai tantangan persaingan kerja atau tuntutan industri yang perlu diantisipasi kandidat."
  ]
}

TRANSKRIP WAWANCARA KANDIDAT: ${JSON.stringify(payload)}
KEMBALIKAN HANYA JSON MURNI TANPA TEKS TAMBAHAN.`;

  try {
    const rawText = await fetchWithMultiModel(ai, [{ role: 'user', content: prompt }], 0.25, 'FINAL_EVALUATION');
    const parsed = extractJSON(rawText);

    const kesimpulan = cleanPlainText(
      parsed.kesimpulan ||
      `Kandidat menunjukkan tingkat kesiapan kompetensi kategori ${fuzzyCategory} untuk posisi ${jobTitle}.`
    );

    const evaluasiParagraf = cleanPlainText(parsed.evaluasiParagraf || fallbackParagraf);
    const evaluasiPoin = sanitizeEvaluasiPoints(parsed.evaluasiPoin, fallbackPoin);

    return {
      totalScore: avg,
      overallFeedback: JSON.stringify({
        kesimpulan,
        evaluasiParagraf,
        evaluasiPoin
      }),
      itemEvaluations: items
    };
  } catch (error) {
    return buildFallbackEval();
  }
}