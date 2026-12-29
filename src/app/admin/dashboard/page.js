// File: src/app/admin/dashboard/page.js
'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Users,
  Activity,
  UserRound,
  PlayCircle,
  BarChart3,
  RefreshCw,
  Loader2,
  AlertCircle,
  ArrowUpRight,
} from 'lucide-react';
import { getAdminDashboardStats } from '@/actions/adminDashboardActions';
import DailyBarChart from '../_components/DailyBarChart';

const RANGE_OPTIONS = [
  { label: '7 Hari', value: 7 },
  { label: '14 Hari', value: 14 },
  { label: '30 Hari', value: 30 },
];

export default function AdminDashboardPage() {
  const [rangeDays, setRangeDays] = useState(7);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadStats = useCallback(async (days = rangeDays, isSilent = false) => {
    if (isSilent) setRefreshing(true);
    else setLoading(true);
    setErrorMsg('');

    const res = await getAdminDashboardStats(days);

    if (res.ok) {
      setData(res);
    } else {
      setErrorMsg(res.error || 'Gagal memuat data dashboard.');
    }

    setLoading(false);
    setRefreshing(false);
  }, [rangeDays]);

  useEffect(() => {
    loadStats(rangeDays, false);
  }, [rangeDays, loadStats]);

  // Pembaruan otomatis setiap 10 detik agar indikator guest & user aktif langsung sinkron
  useEffect(() => {
    const interval = setInterval(() => {
      loadStats(rangeDays, true);
    }, 10000);
    return () => clearInterval(interval);
  }, [rangeDays, loadStats]);

  const summary = data?.summary || {
    totalUsers: 0,
    totalCandidates: 0,
    totalAdmins: 0,
    activeUsersNow: 0,
    activeLoggedInUsers: 0,
    activeLoginDevices: 0,
    activeUserInterviewsNow: 0,
    activeGuestsNow: 0,
    activeGuestsInInterview: 0,
    totalGuestSimulations: 0,
    todayGuestSimulations: 0,
    completedGuestSimulations: 0,
    todayActiveUsers: 0,
  };

  const hasActiveGuest = summary.activeGuestsNow > 0;

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-600 block mb-1">
            Ringkasan Sistem
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight">
            Dashboard HRD
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Pantau pengguna terdaftar, aktivitas akun aktif, indikator guest aktif, dan tren harian sistem.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadStats(rangeDays, true)}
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
          {/* 4 KARTU RINGKASAN UTAMA (2x2 Responsif) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            {/* Kartu 1: Jumlah Pengguna Terdaftar */}
            <Link
              href="/admin/users"
              className="group bg-white border border-black/5 rounded-3xl p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] hover:border-blue-200 transition flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#f5f5f7] text-neutral-800 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-neutral-300 group-hover:text-blue-600 transition" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 block mb-1">
                  Jumlah Pengguna
                </span>
                <p className="text-3xl font-bold text-neutral-900 tracking-tight">
                  {summary.totalUsers}
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  {summary.totalCandidates} kandidat · {summary.totalAdmins} admin terdaftar
                </p>
              </div>
            </Link>

            {/* Kartu 2: User Terdaftar Sedang Aktif */}
            <div className="bg-[#141416] text-white border border-white/10 rounded-3xl p-6 shadow-md flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                  <Activity className="w-5 h-5" />
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live
                </span>
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 block mb-1">
                  User Sedang Aktif
                </span>
                <p className="text-3xl font-bold text-white tracking-tight">
                  {summary.activeUsersNow}
                </p>
                <p className="text-xs text-neutral-400 mt-1">
                  {summary.activeLoginDevices} sesi login aktif · {summary.activeUserInterviewsNow} simulasi akun berlangsung
                </p>
              </div>
            </div>

            {/* Kartu 3: Indikator Guest Sedang Aktif (Real-time) */}
            <div className="bg-white border border-black/5 rounded-3xl p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    hasActiveGuest
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'bg-[#f5f5f7] text-neutral-500'
                  }`}
                >
                  <UserRound className="w-5 h-5" />
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    hasActiveGuest
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                      : 'bg-[#f5f5f7] text-neutral-500'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      hasActiveGuest ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-400'
                    }`}
                  />
                  {hasActiveGuest ? 'Guest Aktif' : 'Standby'}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 block mb-1">
                  Guest Sedang Aktif
                </span>
                <p className="text-3xl font-bold text-neutral-900 tracking-tight">
                  {summary.activeGuestsNow}
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  {hasActiveGuest
                    ? `${summary.activeGuestsNow} tamu aktif di sistem · ${summary.activeGuestsInInterview} di ruang simulasi`
                    : 'Tidak ada tamu yang sedang membuka sistem saat ini'}
                </p>
              </div>
            </div>

            {/* Kartu 4: Jumlah Guest Mulai Simulasi Wawancara */}
            <div className="bg-white border border-black/5 rounded-3xl p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <PlayCircle className="w-5 h-5" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-wider">
                  +{summary.todayGuestSimulations} Hari Ini
                </span>
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 block mb-1">
                  Guest Mulai Simulasi
                </span>
                <p className="text-3xl font-bold text-neutral-900 tracking-tight">
                  {summary.totalGuestSimulations}
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  Total tamu membuka tahap mulai wawancara · {summary.completedGuestSimulations} sesi selesai
                </p>
              </div>
            </div>
          </div>

          {/* DIAGRAM CHART: PENGGUNA HARIAN */}
          <section className="bg-white border border-black/5 rounded-3xl p-5 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-neutral-900">
                    Pengguna Harian Sistem
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Jumlah pengguna unik (akun terdaftar &amp; guest) yang menggunakan sistem di setiap harinya.
                  </p>
                </div>
              </div>

              {/* Filter Rentang Hari */}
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
              data={data?.dailyUsersChart || []}
              unitLabel="pengguna"
              emptyText="Belum ada aktivitas pengguna yang tercatat pada rentang hari ini."
            />
          </section>
        </>
      )}
    </div>
  );
}