// File: src/app/admin/ai-models/page.js
'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Cpu,
  Send,
  CheckCircle2,
  XCircle,
  BarChart3,
  RefreshCw,
  Loader2,
  AlertCircle,
  Server,
  Gauge,
  Layers,
  Clock,
} from 'lucide-react';
import { getAdminAiStats } from '@/actions/adminDashboardActions';
import DailyBarChart from '../_components/DailyBarChart';

const RANGE_OPTIONS = [
  { label: '7 Hari', value: 7 },
  { label: '14 Hari', value: 14 },
  { label: '30 Hari', value: 30 },
];

function formatTaskLabel(taskType) {
  if (taskType === 'INTERVIEW_TURN') return 'Pertanyaan Wawancara';
  if (taskType === 'SESSION_CLOSING') return 'Penutup Sesi';
  if (taskType === 'FINAL_EVALUATION') return 'Evaluasi Akhir';
  return taskType || 'Umum';
}

function formatTimeStamp(dateString) {
  if (!dateString) return '-';
  return new Date(dateString)
    .toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    .replace(',', '');
}

export default function AdminAiModelsPage() {
  const [rangeDays, setRangeDays] = useState(7);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadAiStats = useCallback(async (days = rangeDays, isSilent = false) => {
    if (isSilent) setRefreshing(true);
    else setLoading(true);
    setErrorMsg('');

    const res = await getAdminAiStats(days);

    if (res.ok) {
      setData(res);
    } else {
      setErrorMsg(res.error || 'Gagal memuat data Model AI.');
    }

    setLoading(false);
    setRefreshing(false);
  }, [rangeDays]);

  useEffect(() => {
    loadAiStats(rangeDays, false);
  }, [rangeDays, loadAiStats]);

  // Auto-refresh tiap 30 detik agar jumlah perintah & chart harian selalu terbarui
  useEffect(() => {
    const interval = setInterval(() => {
      loadAiStats(rangeDays, true);
    }, 30000);
    return () => clearInterval(interval);
  }, [rangeDays, loadAiStats]);

  const apiConfig = data?.apiConfig;
  const summary = data?.summary || {
    totalCommands: 0,
    todayCommands: 0,
    successCommands: 0,
    failedCommands: 0,
    successRate: 100,
    avgLatencyMs: 0,
    taskBreakdown: { INTERVIEW_TURN: 0, SESSION_CLOSING: 0, FINAL_EVALUATION: 0 },
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-600 block mb-1">
            Monitoring Layanan AI
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight">
            Model AI & Aktivitas API
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Pantau API AI yang sedang digunakan, jumlah perintah terkirim, dan tren penggunaan harian.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadAiStats(rangeDays, true)}
          disabled={loading || refreshing}
          className="w-full sm:w-auto justify-center px-5 py-2.5 bg-white hover:bg-neutral-50 border border-black/5 text-neutral-800 text-xs font-semibold rounded-full transition shadow-xs flex items-center gap-2"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
          Muat Ulang Data
        </button>
      </header>

      {errorMsg && (
        <div className="p-4 bg-rose-50 text-rose-700 text-xs sm:text-sm font-medium rounded-2xl border border-rose-200 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="py-24 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-neutral-400" />
        </div>
      ) : (
        <>
          {/* KARTU UTAMA: API AI SEDANG DIGUNAKAN */}
          <section className="bg-[#141416] text-white rounded-3xl p-6 sm:p-8 border border-white/10 shadow-lg space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                  <Server className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400 block">
                    API AI Sedang Digunakan
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-white mt-0.5">
                    {apiConfig?.provider || 'OpenRouter API'}
                  </h2>
                  <p className="text-xs text-neutral-400 font-mono truncate mt-0.5">
                    {apiConfig?.baseUrl}
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold self-start sm:self-center shrink-0 ${
                  apiConfig?.isApiKeyConfigured
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    apiConfig?.isApiKeyConfigured ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
                  }`}
                />
                {apiConfig?.isApiKeyConfigured ? 'API Key Aktif' : 'API Key Belum Diset'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2 border-t border-white/10">
              <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                  Model Aktif Saat Ini
                </span>
                <p className="text-xs sm:text-sm font-mono font-semibold text-blue-300 break-all">
                  {apiConfig?.activeModelNow}
                </p>
              </div>
              <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                  Kunci API & Aktivitas Terakhir
                </span>
                <p className="text-xs sm:text-sm font-mono text-neutral-200">
                  {apiConfig?.maskedApiKey}
                </p>
                <p className="text-[11px] text-neutral-400 mt-1">
                  Respons sukses terakhir: {formatTimeStamp(apiConfig?.lastActiveAt)}
                </p>
              </div>
            </div>
          </section>

          {/* 3 KARTU METRIK PERINTAH AI */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            <div className="bg-white border border-black/5 rounded-3xl p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 block mb-1">
                  Total Perintah Dikirim
                </span>
                <p className="text-3xl font-bold text-neutral-900 tracking-tight">
                  {summary.totalCommands}
                </p>
                <p className="text-xs text-blue-600 font-semibold mt-1">
                  +{summary.todayCommands} perintah hari ini
                </p>
              </div>
            </div>

            <div className="bg-white border border-black/5 rounded-3xl p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 block mb-1">
                  Tingkat Keberhasilan
                </span>
                <p className="text-3xl font-bold text-neutral-900 tracking-tight">
                  {summary.successRate}%
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  {summary.successCommands} sukses · {summary.failedCommands} gagal/fallback
                </p>
              </div>
            </div>

            <div className="bg-white border border-black/5 rounded-3xl p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#f5f5f7] text-neutral-700 flex items-center justify-center">
                <Gauge className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 block mb-1">
                  Rata-rata Respons
                </span>
                <p className="text-3xl font-bold text-neutral-900 tracking-tight">
                  {summary.avgLatencyMs > 0 ? `${(summary.avgLatencyMs / 1000).toFixed(2)}s` : '0s'}
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  {summary.avgLatencyMs} ms rata-rata panggilan sukses
                </p>
              </div>
            </div>
          </div>

          {/* DIAGRAM CHART HARIAN PERINTAH AI */}
          <section className="bg-white border border-black/5 rounded-3xl p-5 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-neutral-900">
                    Grafik Perintah AI Harian
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Jumlah perintah (prompt) yang dikirimkan ke API AI dan diperbarui otomatis setiap hari.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 bg-[#f5f5f7] rounded-full p-1 shrink-0 self-start sm:self-auto">
                {RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRangeDays(opt.value)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                      rangeDays === opt.value
                        ? 'bg-[#141416] text-white shadow-xs'
                        : 'text-neutral-500 hover:text-neutral-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <DailyBarChart
              data={data?.dailyCommandsChart || []}
              unitLabel="perintah"
              emptyText="Belum ada perintah yang dikirim ke API AI pada rentang waktu ini."
            />

            {/* Rincian Jenis Perintah */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-neutral-100">
              <div className="bg-[#f5f5f7] rounded-2xl p-4 flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-600">Pertanyaan Wawancara</span>
                <span className="text-sm font-bold text-neutral-900">
                  {summary.taskBreakdown?.INTERVIEW_TURN || 0}
                </span>
              </div>
              <div className="bg-[#f5f5f7] rounded-2xl p-4 flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-600">Penutup Sesi</span>
                <span className="text-sm font-bold text-neutral-900">
                  {summary.taskBreakdown?.SESSION_CLOSING || 0}
                </span>
              </div>
              <div className="bg-[#f5f5f7] rounded-2xl p-4 flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-600">Evaluasi Akhir</span>
                <span className="text-sm font-bold text-neutral-900">
                  {summary.taskBreakdown?.FINAL_EVALUATION || 0}
                </span>
              </div>
            </div>
          </section>

          {/* DAFTAR MODEL FALLBACK & LOG TERBARU */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Urutan Model OpenRouter */}
            <section className="lg:col-span-6 bg-white border border-black/5 rounded-3xl p-5 sm:p-7 shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100">
                <Layers className="w-5 h-5 text-blue-600 shrink-0" />
                <div>
                  <h3 className="text-base font-bold text-neutral-900">Urutan Model (Fallback)</h3>
                  <p className="text-xs text-neutral-500">Daftar model OpenRouter yang terdaftar di sistem.</p>
                </div>
              </div>

              <div className="space-y-3">
                {(data?.modelsSummary || []).map((m) => {
                  const isCurrentActive = apiConfig?.activeModelNow === m.modelName;
                  return (
                    <div
                      key={m.modelName}
                      className={`p-4 rounded-2xl border space-y-2 ${
                        isCurrentActive
                          ? 'bg-blue-50/50 border-blue-200/80'
                          : 'bg-[#f5f5f7] border-transparent'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                          <Cpu className="w-3.5 h-3.5 text-blue-600" />
                          {m.isPrimary ? 'Model Utama (#1)' : `Cadangan #${m.priority}`}
                        </span>
                        {isCurrentActive && (
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                            Aktif
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-mono font-semibold text-neutral-900 break-all">
                        {m.modelName}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-neutral-500">
                        <span>{m.totalRequests} perintah</span>
                        <span>·</span>
                        <span className="text-emerald-600 font-medium">{m.successRequests} sukses</span>
                        {m.failedRequests > 0 && (
                          <>
                            <span>·</span>
                            <span className="text-rose-600 font-medium">{m.failedRequests} gagal</span>
                          </>
                        )}
                        {m.avgLatencyMs && (
                          <>
                            <span>·</span>
                            <span>{m.avgLatencyMs} ms</span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Log Perintah Terbaru */}
            <section className="lg:col-span-6 bg-white border border-black/5 rounded-3xl p-5 sm:p-7 shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100">
                <Clock className="w-5 h-5 text-blue-600 shrink-0" />
                <div>
                  <h3 className="text-base font-bold text-neutral-900">Riwayat Perintah Terbaru</h3>
                  <p className="text-xs text-neutral-500">10 panggilan API AI terakhir yang tercatat.</p>
                </div>
              </div>

              {(data?.recentLogs || []).length === 0 ? (
                <div className="bg-[#f5f5f7] rounded-2xl p-8 text-center text-xs text-neutral-500">
                  Belum ada perintah AI yang terekam. Jalankan satu sesi simulasi wawancara untuk mulai mencatat aktivitas.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {data.recentLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-2xl bg-[#f5f5f7] flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-neutral-900">
                            {formatTaskLabel(log.taskType)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              log.status === 'SUCCESS'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {log.status === 'SUCCESS' ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <XCircle className="w-3 h-3" />
                            )}
                            {log.status === 'SUCCESS' ? 'Sukses' : 'Gagal'}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-neutral-500 truncate">
                          {log.modelName}
                        </p>
                        <p className="text-[10px] text-neutral-400">
                          {formatTimeStamp(log.createdAt)}
                        </p>
                      </div>

                      {typeof log.latencyMs === 'number' && (
                        <span className="px-2.5 py-1 rounded-full bg-white border border-black/5 text-[10px] font-mono font-semibold text-neutral-600 shrink-0">
                          {log.latencyMs} ms
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}