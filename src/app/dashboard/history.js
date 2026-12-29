// File: src/app/dashboard/history.js
'use client';
import { useState, useEffect } from 'react';
import { History, ArrowLeft, Clock, Calendar, ArrowUpRight, Loader2 } from 'lucide-react';
import { getUserHistories } from '@/actions/interviewActions';

function cleanPlainText(text = '') {
  return String(text)
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/[*#_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getFuzzyLinguisticMeta(score) {
  if (score < 50) return { label: 'Sangat Kurang', badge: 'bg-rose-50 text-rose-700 border-rose-200/80' };
  if (score < 65) return { label: 'Kurang', badge: 'bg-amber-50 text-amber-700 border-amber-200/80' };
  if (score < 75) return { label: 'Standar', badge: 'bg-blue-50 text-blue-700 border-blue-200/80' };
  if (score < 85) return { label: 'Bagus', badge: 'bg-teal-50 text-teal-700 border-teal-200/80' };
  return { label: 'Sangat Bagus', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80' };
}

export default function HistoryView({ onBack, onOpenDetail }) {
  const [histories, setHistories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const res = await getUserHistories();
      if (res.ok) setHistories(res.histories);
      setLoading(false);
    }
    load();
  }, []);

  const formatDate = (dateString) => {
    const d = new Date(dateString);
    return d
      .toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
      .replace(',', '');
  };

  const extractKesimpulan = (rawFeedback) => {
    if (!rawFeedback) return 'Tidak ada kesimpulan.';
    const trimmed = String(rawFeedback).trim();

    try {
      const parsed = JSON.parse(trimmed);
      if (parsed.kesimpulan) return cleanPlainText(parsed.kesimpulan).replace(/^KESIMPULAN:\s*/i, '');
    } catch {}

    const cleaned = cleanPlainText(trimmed).replace(/^KESIMPULAN:\s*/i, '');
    return cleaned.length > 160 ? `${cleaned.substring(0, 160)}...` : cleaned;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-neutral-900 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-neutral-900 py-5 sm:py-8 px-4 sm:px-6 font-sans">
      <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
        {/* Top Bar Melayang Ringkas */}
        <header className="bg-white/95 backdrop-blur-md border border-black/5 rounded-full px-3 sm:px-4 py-2 flex items-center justify-between gap-3 shadow-[0_8px_24px_rgba(0,0,0,0.05)]">
          <button
            onClick={onBack}
            className="px-3.5 py-1.5 bg-[#f5f5f7] hover:bg-neutral-200/70 rounded-full text-xs sm:text-sm font-semibold text-neutral-800 flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Menu Utama
          </button>
          <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold">
            {histories.length} Sesi Selesai
          </span>
        </header>

        {/* Judul */}
        <div className="flex items-start gap-3.5 px-1">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 tracking-tight">
              Riwayat Interview
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
              Tinjau kembali perkembangan hasil dan evaluasi simulasi wawancara Anda sebelumnya.
            </p>
          </div>
        </div>

        {/* Daftar Riwayat */}
        {histories.length === 0 ? (
          <div className="bg-white border border-black/5 rounded-3xl p-10 sm:p-14 text-center shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#f5f5f7] text-neutral-400 flex items-center justify-center mx-auto">
              <History className="w-6 h-6" />
            </div>
            <p className="text-sm text-neutral-600 font-semibold">
              Belum ada riwayat interview yang diselesaikan.
            </p>
            <p className="text-xs text-neutral-400">
              Mulai simulasi pertama Anda dari halaman utama untuk melihat catatan evaluasi di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {histories.map((session) => {
              const meta = getFuzzyLinguisticMeta(session.totalScore);
              return (
                <div
                  key={session.id}
                  className="bg-white border border-black/5 rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row gap-4 sm:gap-6 justify-between hover:border-blue-200 hover:shadow-[0_8px_28px_rgba(0,0,0,0.06)] transition-all shadow-[0_4px_24px_rgba(0,0,0,0.03)]"
                >
                  {/* Kiri: Info Waktu & Kesimpulan */}
                  <div className="flex-1 space-y-3 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f5f5f7] text-neutral-600">
                        <Calendar className="w-3.5 h-3.5 shrink-0 text-blue-600" /> {formatDate(session.createdAt)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f5f5f7] text-neutral-600">
                        <Clock className="w-3.5 h-3.5 shrink-0 text-neutral-400" /> {Math.floor(session.durationSeconds / 60)}m {session.durationSeconds % 60}d
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed line-clamp-3 sm:line-clamp-2 break-words">
                      <strong className="font-semibold text-neutral-900">Kesimpulan: </strong>
                      {extractKesimpulan(session.overallFeedback)}
                    </p>
                  </div>

                  {/* Kanan: Hasil Fuzzy & Tombol Detail */}
                  <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end justify-between gap-3 shrink-0 pt-3.5 md:pt-0 border-t md:border-t-0 border-neutral-100">
                    <div className={`px-4 py-2 rounded-2xl border flex sm:block items-center justify-between sm:text-center md:min-w-[132px] ${meta.badge}`}>
                      <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70 sm:block">
                        Hasil
                      </span>
                      <span className="text-sm sm:text-base font-bold">{meta.label}</span>
                    </div>
                    <button
                      onClick={() => onOpenDetail(session.id)}
                      className="w-full sm:w-auto px-5 py-2.5 bg-[#141416] hover:bg-neutral-800 text-white text-xs font-semibold rounded-full flex items-center justify-center gap-1.5 transition shadow-sm"
                    >
                      Evaluasi Lengkap <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}