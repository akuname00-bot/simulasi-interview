// File: src/actions/interviewActions.js
'use server';

import prisma from '@/lib/prisma';
import { preprocessTextNLP, detectJobRoleFromText } from '@/lib/nlp';
import {
  generateAdaptiveInterviewerTurn,
  evaluateInterviewNLP,
  MANDATORY_OPENING_QUESTION,
  MIN_INTERVIEW_QUESTIONS,
  MAX_INTERVIEW_QUESTIONS
} from '@/lib/openrouter';
import { getMeData } from './authActions';

// HELPER INTERNAL: Ambil bank soal sesuai posisi atau fallback General
async function getQuestionBankForPosition(jobPosition, availableJobs) {
  if (jobPosition?.id) {
    return prisma.questionBank.findMany({
      where: { jobPositionId: jobPosition.id },
      orderBy: { orderNumber: 'asc' }
    });
  }
  const generalJob = availableJobs.find((j) => j.title.toLowerCase().includes('general'));
  if (!generalJob) return [];
  return prisma.questionBank.findMany({
    where: { jobPositionId: generalJob.id },
    orderBy: { orderNumber: 'asc' }
  });
}

// HELPER INTERNAL: Bangun teks referensi indikator & kata kunci untuk pencocokan NLP
function buildReferenceText(jobPosition, questionBank = []) {
  const parts = [];
  if (jobPosition?.keywords) parts.push(jobPosition.keywords);
  questionBank.forEach((q) => {
    if (q.hrdIndicator) parts.push(q.hrdIndicator);
  });
  return parts.join(' ');
}

// HELPER INTERNAL: Ringkas bukti kata kunci posisi & standar HRD untuk Evaluasi Akhir
function buildCompetencyEvidence(jobPosition, questionBank, qaPairs) {
  const allAnswersNormalized = qaPairs
    .map((p) => p.nlpMetrics?.cleanedText || '')
    .join(' ');
  const allAnswerTokens = new Set(
    qaPairs.flatMap((p) => p.nlpMetrics?.tokens || [])
  );

  const rawKeywords = String(jobPosition?.keywords || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

  const matchedJobKeywords = [];
  const missingJobKeywords = [];

  rawKeywords.forEach((kw) => {
    const cleanKw = kw.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleanKw) return;
    const isMatched = cleanKw.includes(' ')
      ? allAnswersNormalized.includes(cleanKw)
      : allAnswerTokens.has(cleanKw) ||
        Array.from(allAnswerTokens).some(
          (t) => t.length >= 4 && cleanKw.length >= 4 && (t.includes(cleanKw) || cleanKw.includes(t))
        );

    if (isMatched) matchedJobKeywords.push(kw);
    else missingJobKeywords.push(kw);
  });

  const hrdIndicators = questionBank
    .map((q) => {
      const full = q.hrdIndicator || '';
      const stdMatch = full.match(/\[STANDAR LULUS HRD\](.*?)(?=\[RED FLAG\]|\[PANDUAN PROBING\]|$)/s);
      const rfMatch = full.match(/\[RED FLAG\](.*?)(?=\[PANDUAN PROBING\]|$)/s);
      const parts = [];
      if (stdMatch?.[1]?.trim()) parts.push(`Standar: ${stdMatch[1].trim()}`);
      if (rfMatch?.[1]?.trim()) parts.push(`Red Flag: ${rfMatch[1].trim()}`);
      return parts.join(' | ');
    })
    .filter(Boolean);

  const starSummary = {
    totalAnswers: qaPairs.length,
    actionCount: qaPairs.filter((p) => p.nlpMetrics?.hasActionIndicator).length,
    resultCount: qaPairs.filter((p) => p.nlpMetrics?.hasResultIndicator).length,
    completeCount: qaPairs.filter(
      (p) => p.nlpMetrics?.hasActionIndicator && p.nlpMetrics?.hasResultIndicator
    ).length
  };

  return { matchedJobKeywords, missingJobKeywords, hrdIndicators, starSummary };
}

// 1. INISIALISASI SESI WAWANCARA
export async function startInterviewSession() {
  try {
    const auth = await getMeData();
    const userId = auth?.user?.id || null;

    const newSession = await prisma.interviewSession.create({
      data: {
        userId: userId,
        status: 'IN_PROGRESS',
      }
    });

    await prisma.message.create({
      data: {
        sessionId: newSession.id,
        sender: 'AI',
        messageText: MANDATORY_OPENING_QUESTION,
      }
    });

    return { ok: true, sessionId: newSession.id };
  } catch (error) {
    console.error('Error startInterviewSession:', error);
    return { ok: false, error: 'Gagal memulai sesi wawancara.' };
  }
}

// 2. MENGAMBIL DATA SESI
export async function getInterviewSessionData(sessionId) {
  try {
    const session = await prisma.interviewSession.findUnique({
      where: { id: sessionId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        jobPosition: true
      }
    });

    if (!session) return { ok: false, error: 'Sesi tidak ditemukan.' };

    const userAnswerCount = session.messages.filter((m) => m.sender === 'USER').length;
    const isAllAnswered =
      userAnswerCount >= MAX_INTERVIEW_QUESTIONS ||
      (userAnswerCount >= MIN_INTERVIEW_QUESTIONS && session.status === 'COMPLETED');

    return {
      ok: true,
      session,
      userAnswerCount,
      minQuestions: MIN_INTERVIEW_QUESTIONS,
      totalQuestions: MAX_INTERVIEW_QUESTIONS,
      isAllAnswered
    };
  } catch (error) {
    console.error('Error getInterviewSessionData:', error);
    return { ok: false, error: 'Gagal memuat data sesi.' };
  }
}

// 3. MENGIRIM JAWABAN & MENGHASILKAN BALASAN AI (DATA-DRIVEN MURNI)
export async function sendInterviewAnswer({ sessionId, messageText }) {
  try {
    let session = await prisma.interviewSession.findUnique({
      where: { id: sessionId },
      include: { messages: { orderBy: { createdAt: 'asc' } }, jobPosition: true }
    });

    if (!session) return { ok: false, error: 'Sesi tidak valid.' };
    const userAnswerCount = session.messages.filter((m) => m.sender === 'USER').length;

    // A. DETEKSI POSISI PEKERJAAN (Hanya pada jawaban pertama)
    let roleDetection = null;
    let currentJobPosition = session.jobPosition;
    const availableJobs = await prisma.jobPosition.findMany();

    if (userAnswerCount === 0) {
      roleDetection = detectJobRoleFromText(messageText, availableJobs);
      if (roleDetection.detectedJobId) {
        session = await prisma.interviewSession.update({
          where: { id: sessionId },
          data: { jobPositionId: roleDetection.detectedJobId },
          include: { messages: { orderBy: { createdAt: 'asc' } }, jobPosition: true }
        });
        currentJobPosition = session.jobPosition;
      }
    }

    // B. TARIK BANK SOAL DARI DATABASE SESUAI POSISI
    const questionBank = await getQuestionBankForPosition(currentJobPosition, availableJobs);

    // C. PROSES NLP DENGAN REFERENSI KEYWORDS & INDIKATOR HRD
    const referenceText = buildReferenceText(currentJobPosition, questionBank);
    const lastNlpAnalysis = preprocessTextNLP(messageText, referenceText, availableJobs);

    const userMessage = await prisma.message.create({
      data: { sessionId, sender: 'USER', messageText }
    });
    session.messages.push(userMessage);

    // D. KEPUTUSAN AI (FORWARD CHAINING)
    const aiResponse = await generateAdaptiveInterviewerTurn({
      jobTitle: currentJobPosition?.title || 'General Interview',
      questionBank: questionBank,
      conversationHistory: session.messages,
      lastNlpAnalysis,
      roleDetection,
      answeredCount: userAnswerCount + 1
    });

    // E. SIMPAN BALASAN AI
    const aiMessage = await prisma.message.create({
      data: { sessionId, sender: 'AI', messageText: aiResponse.replyText }
    });

    if (aiResponse.isFinished) {
      await prisma.interviewSession.update({
        where: { id: sessionId },
        data: { status: 'COMPLETED' }
      });
    }

    return {
      ok: true,
      userMessage,
      aiMessage,
      userAnswerCount: userAnswerCount + 1,
      minQuestions: MIN_INTERVIEW_QUESTIONS,
      totalQuestions: MAX_INTERVIEW_QUESTIONS,
      isAllAnswered: aiResponse.isFinished,
      forwardChainingRule: aiResponse.forwardChainingRule,
      detectedJobTitle: currentJobPosition?.title
    };
  } catch (error) {
    console.error('Error sendInterviewAnswer:', error);
    return { ok: false, error: 'Terjadi kesalahan sistem saat memproses jawaban.' };
  }
}

// 4. EVALUASI AKHIR WAWANCARA (FUZZY LOGIC-STAR + EVALUASI KOMPETENSI)
export async function evaluateInterviewSession({ sessionId, durationSeconds }) {
  try {
    const session = await prisma.interviewSession.findUnique({
      where: { id: sessionId },
      include: { messages: { orderBy: { createdAt: 'asc' } }, jobPosition: true }
    });

    if (!session) return { ok: false, error: 'Sesi tidak ditemukan.' };

    const availableJobs = await prisma.jobPosition.findMany();
    const questionBank = await getQuestionBankForPosition(session.jobPosition, availableJobs);
    const referenceText = buildReferenceText(session.jobPosition, questionBank);

    const qaPairs = [];
    const messages = session.messages;

    // Pasangkan Pertanyaan AI dengan Jawaban Kandidat
    for (let i = 0; i < messages.length; i++) {
      if (messages[i].sender === 'USER') {
        let aiQuestion = '';
        for (let j = i - 1; j >= 0; j--) {
          if (messages[j].sender === 'AI') {
            aiQuestion = messages[j].messageText;
            break;
          }
        }
        const nlp = preprocessTextNLP(messages[i].messageText, referenceText, availableJobs);
        qaPairs.push({
          userMessageId: messages[i].id,
          question: aiQuestion,
          userAnswer: messages[i].messageText,
          nlpMetrics: nlp
        });
      }
    }

    const { matchedJobKeywords, missingJobKeywords, hrdIndicators, starSummary } =
      buildCompetencyEvidence(session.jobPosition, questionBank, qaPairs);

    // Panggil Logika Fuzzy-STAR & AI Asesor Kompetensi
    const evalResult = await evaluateInterviewNLP({
      jobTitle: session.jobPosition?.title || 'General Interview',
      jobDescription: session.jobPosition?.description || '',
      jobKeywords: session.jobPosition?.keywords || '',
      matchedJobKeywords,
      missingJobKeywords,
      hrdIndicators,
      starSummary,
      qaPairs
    });

    // Update Database: Nilai Per Pesan
    for (const item of evalResult.itemEvaluations) {
      await prisma.message.update({
        where: { id: item.messageId },
        data: {
          questionScore: item.questionScore,
          relevanceScore: item.relevanceScore,
          structureScore: item.structureScore,
          contextScore: item.contextScore
        }
      });
    }

    // Update Database: Kesimpulan & Evaluasi Global
    await prisma.interviewSession.update({
      where: { id: sessionId },
      data: {
        totalScore: evalResult.totalScore,
        overallFeedback: evalResult.overallFeedback,
        durationSeconds: durationSeconds || session.durationSeconds,
        status: 'COMPLETED'
      }
    });

    return { ok: true };
  } catch (error) {
    console.error('Error evaluateInterviewSession:', error);
    return { ok: false, error: 'Gagal memproses evaluasi wawancara.' };
  }
}

// 5. MENGAMBIL HASIL EVALUASI AKHIR (UNTUK HALAMAN RESULT)
export async function getEvaluationResult({ sessionId }) {
  try {
    const session = await prisma.interviewSession.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        totalScore: true,
        durationSeconds: true,
        overallFeedback: true,
        status: true,
        createdAt: true,
        jobPosition: {
          select: {
            title: true
          }
        }
      }
    });

    if (!session) return { ok: false, error: 'Data evaluasi tidak ditemukan.' };

    return {
      ok: true,
      session
    };
  } catch (error) {
    console.error('Error getEvaluationResult:', error);
    return { ok: false, error: 'Gagal memuat hasil evaluasi.' };
  }
}

// 6. MENGAMBIL RIWAYAT WAWANCARA (UNTUK DASHBOARD/HISTORY)
export async function getUserHistories() {
  try {
    const auth = await getMeData();
    const userId = auth?.user?.id || null;

    if (!userId) {
      return { ok: false, error: 'Pengguna belum login.' };
    }

    const histories = await prisma.interviewSession.findMany({
      where: {
        userId: userId,
        status: 'COMPLETED'
      },
      select: {
        id: true,
        totalScore: true,
        durationSeconds: true,
        overallFeedback: true,
        createdAt: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return { ok: true, histories };
  } catch (error) {
    console.error('Error getUserHistories:', error);
    return { ok: false, error: 'Gagal memuat riwayat wawancara.' };
  }
}