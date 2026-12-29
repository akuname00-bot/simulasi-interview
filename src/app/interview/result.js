// File: src/app/interview/result.js
'use client';
import { useState, useEffect, useCallback } from 'react';
import { Award, Clock, ArrowLeft, Loader2, Briefcase, CheckCircle2, FileText } from 'lucide-react';
import { getEvaluationResult, evaluateInterviewSession } from '@/actions/interviewActions';

// Mencegah pemanggilan evaluasi ganda pada sessionId yang sama
const activeEvalPromises = new Map();

function runEvaluationOnce(sessionId, durationSeconds) {
  if (!activeEvalPromises.has(sessionId)) {
    const promise = evaluateInterviewSession({ sessionId, durationSeconds }).finally(() => {
      activeEvalPromises.delete(sessionId);
    });
    activeEvalPromises.set(sessionId, promise);
  }
  return activeEvalPromises.get(sessionId);
}

function cleanPlainText(text = '') {
  return String(text)
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/[*#_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function simplifySummary(text = '', maxSentences = 2) {
  const cleaned = cleanPlainText(text).replace(/^KESIMPULAN:\s*/i, '');
  if (!cleaned) return '';
  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean);
  return sentences.length <= maxSentences ? cleaned : sentences.slice(0, maxSentences).join(' ');
}

function cleanPointList(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) =>
      cleanPlainText(item)
        .replace(/^(?:strengths?|weaknesses?|opportunities|threats?|kekuatan|kelemahan|peluang|tantangan)\s*:\s*/i, '')
        .trim()
    )
    .filter(Boolean);
}

function parseOverallFeedback(rawFeedback = '') {
  const raw = String(rawFeedback || '').trim();
  if (!raw) return { kesimpulan: '', evaluasiParagraf: '', evaluasiPoin: [] };

  try {
    const parsed = JSON.parse(raw);
    const kesimpulan = simplifySummary(parsed.kesimpulan || '', 2);
    const evaluasiParagraf = cleanPlainText(parsed.evaluasiParagraf || '');

    let evaluasiPoin = cleanPointList(parsed.evaluasiPoin);
    if (evaluasiPoin.length === 0 && parsed.swot && typeof parsed.swot === 'object') {
      evaluasiPoin = cleanPointList([
        ...(parsed.swot.strengths || []),
        ...(parsed.swot.weaknesses || []),
        ...(parsed.swot.opportunities || []),
        ...(parsed.swot.threats || []),
      ]);
    }

    return { kesimpulan, evaluasiParagraf, evaluasiPoin };
  } catch {
    return {
      kesimpulan: simplifySummary(raw, 2),
      evaluasiParagraf: '',
      evaluasiPoin: [],
    };
  }
}

function getFuzzyLinguisticMeta(score) {
  if (score < 50) return { label: 'Sangat Kurang', textClass: 'text-rose-600', iconWrap: 'bg-rose-50 text-rose-600' };
  if (score < 65) return { label: 'Kurang', textClass: 'text-amber-600', iconWrap: 'bg-amber-50 text-amber-600' };
  if (score < 75) return { label: 'Standar', textClass: 'text-blue-600', iconWrap: 'bg-blue-50 text-blue-600' };
  if (score < 85) return { label: 'Bagus', textClass: 'text-teal-600', iconWrap: 'bg-teal-50 text-teal-600' };
  return { label: 'Sangat Bagus', textClass: 'text-emerald-600', iconWrap: 'bg-emerald-50 text-emerald-600' };
}

export default function InterviewResultView({
  sessionId,
  onBackHome,
  pendingDuration = null,
  onEvaluationDone,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(pendingDuration !== null);
  const [errorMsg, setErrorMsg] = useState('');

  const loadOrEvaluate = useCallback(async () => {
    setErrorMsg('');
    setLoading(true);

    try {
      if (pendingDuration !== null) {
        setEvaluating(true);
        const evalRes = await runEvaluationOnce(sessionId, pendingDuration);
        if (!evalRes?.ok) {
          setErrorMsg(evalRes?.error || 'Gagal memproses evaluasi wawancara.');
          setEvaluating(false);
          setLoading(false);
          return;
        }
        onEvaluationDone?.();
        setEvaluating(false);
      }

      const res = await getEvaluationResult({ sessionId });

      if (res.ok && res.session && !res.session.overallFeedback) {
        setEvaluating(true);
        const evalRes = await runEvaluationOnce(sessionId, res.session.durationSeconds || 0);
        setEvaluating(false);
        if (!evalRes?.ok) {
          setErrorMsg(evalRes?.error || 'Gagal memproses evaluasi wawancara.');
          setLoading(false);
          return;
        }
        const refreshed = await getEvaluationResult({ sessionId });
        if (refreshed.ok) setData(refreshed);
        else setErrorMsg(refreshed.error || 'Gagal memuat hasil evaluasi.');
      } else if (res.ok) {
        setData(res);
      } else {
        setErrorMsg(res.error || 'Data evaluasi tidak ditemukan.');
      }
    } catch (error) {
      console.error(error);
      setErrorMsg('Terjadi kesalahan saat memproses hasil evaluasi.');
    } finally {
      setEvaluating(false);
      setLoading(false);
    }
  }, [sessionId, pendingDuration, onEvaluationDone]);

  useEffect(() => {
    loadOrEvaluate();
  }, [loadOrEvaluate]);

  if (loading || evaluating) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] text-neutral-900 flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="bg-white border border-black/5 rounded-3xl p-8 sm:p-10 max-w-md w-full shadow-[0_8px_30px_rgba(0,0,0,0.06)] flex flex-col items-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center">
            <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base sm:text-lg font-bold text-neutral-900">
              {evaluating ? 'Menganalisis Hasil Wawancara...' : 'Memuat Hasil Evaluasi...'}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed">
              {evaluating
                ? 'Sistem sedang menghitung skor dan menyusun kesimpulan serta evaluasi kemampuan Anda. Mohon tunggu sebentar.'
                : 'Sedang mengambil data evaluasi wawancara Anda.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] text-neutral-900 flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="bg-white border border-black/5 rounded-3xl p-8 max-w-md w-full shadow-[0_8px_30px_rgba(0,0,0,0.06)] space-y-5">
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-neutral-900">Evaluasi Belum Dapat Dimuat</h2>
            <p className="text-xs sm:text-sm text-neutral-500">{errorMsg || 'Data tidak ditemukan.'}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            <button
              onClick={onBackHome}
              className="px-5 py-2.5 bg-[#f5f5f7] rounded-full text-xs sm:text-sm font-semibold text-neutral-700 hover:bg-neutral-200/70 transition"
            >
              Ke Halaman Utama
            </button>
            <button
              onClick={loadOrEvaluate}
              className="px-5 py-2.5 bg-[#141416] text-white rounded-full text-xs sm:text-sm font-semibold hover:bg-neutral-800 transition shadow-sm"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { session } = data;
  const { kesimpulan, evaluasiParagraf, evaluasiPoin } = parseOverallFeedback(session.overallFeedback);
  const fuzzyMeta = getFuzzyLinguisticMeta(session.totalScore);
  const jobTitle = session.jobPosition?.title || 'General Interview';
  const hasEvaluasi = Boolean(evaluasiParagraf) || evaluasiPoin.length > 0;

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-neutral-900 py-5 sm:py-8 px-4 sm:px-6 font-sans">
      <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
        {/* Top Bar Melayang Ringkas */}
        <header className="bg-white/95 backdrop-blur-md border border-black/5 rounded-full px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.05)]">
          <button
            onClick={onBackHome}
            className="px-3.5 py-1.5 bg-[#f5f5f7] hover:bg-neutral-200/70 rounded-full text-xs sm:text-sm font-semibold text-neutral-800 flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Ke Halaman Utama
          </button>

          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-50 rounded-full text-xs font-semibold text-blue-700 max-w-full">
            <Briefcase className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="truncate">Posisi: {jobTitle}</span>
          </div>
        </header>

        {/* Score Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white border border-black/5 rounded-3xl p-6 sm:p-8 flex flex-col justify-center items-center text-center shadow-[0_4px_24px_rgba(0,0,0,0.03)]">
            <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center mb-3.5 ${fuzzyMeta.iconWrap}`}>
              <Award className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-widest mb-1">
              Hasil
            </span>
            <p className={`text-2xl sm:text-4xl font-bold tracking-tight break-words ${fuzzyMeta.textClass}`}>
              {fuzzyMeta.label}
            </p>
          </div>

          <div className="bg-white border border-black/5 rounded-3xl p-6 sm:p-8 flex flex-col justify-center items-center text-center shadow-[0_4px_24px_rgba(0,0,0,0.03)]">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3.5">
              <Clock className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-widest mb-1">
              Total Waktu Wawancara
            </span>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
              {Math.floor(session.durationSeconds / 60)}m {session.durationSeconds % 60}d
            </p>
          </div>
        </div>

        {/* BLOK KESIMPULAN DAN EVALUASI AKHIR */}
        <div className="bg-white border border-black/5 rounded-3xl p-5 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-5">
          <h2 className="text-lg sm:text-xl font-bold text-neutral-900 flex items-center gap-2.5 border-b border-neutral-100 pb-4 tracking-tight">
            <span className="w-9 h-9 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </span>
            Kesimpulan dan Evaluasi Akhir
          </h2>

          {/* Kolom 1: Kesimpulan Kemampuan */}
          <div className="bg-blue-50/60 p-4 sm:p-6 rounded-2xl border border-blue-100">
            <span className="text-[10px] font-bold uppercase tracking-widest text-blue-600 block mb-2">
              Kesimpulan Kemampuan
            </span>
            <p className="text-xs sm:text-sm text-neutral-800 leading-relaxed break-words">
              {kesimpulan || 'Belum ada kesimpulan kemampuan.'}
            </p>
          </div>

          {/* Kolom 2: Evaluasi (1 Paragraf + Poin) */}
          <div className="bg-[#f5f5f7] p-4 sm:p-6 rounded-2xl space-y-4">
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 block">
              Evaluasi
            </span>

            {hasEvaluasi ? (
              <div className="space-y-4">
                {evaluasiParagraf && (
                  <p className="text-xs sm:text-sm text-neutral-800 leading-relaxed break-words">
                    {evaluasiParagraf}
                  </p>
                )}

                {evaluasiPoin.length > 0 && (
                  <ul className="space-y-2.5 pt-4 border-t border-neutral-200/80 text-xs sm:text-sm text-neutral-700 leading-relaxed">
                    {evaluasiPoin.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 break-words">
                        <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed">
                Belum ada rincian evaluasi untuk sesi ini. Jalankan sesi simulasi wawancara baru untuk menampilkan evaluasi lengkap.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}