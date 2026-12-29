// File: src/app/dashboard/settings.js
'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Settings,
  User,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Monitor,
  Smartphone,
  Tablet,
  Globe,
  Clock,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import {
  updateProfileData,
  getActiveSessions,
  revokeActiveSession,
  revokeOtherActiveSessions,
} from '@/actions/authActions';

function normalizeGender(gender) {
  if (!gender) return '';
  if (gender === 'L' || gender === 'Laki-laki') return 'Laki-laki';
  if (gender === 'P' || gender === 'Perempuan') return 'Perempuan';
  return '';
}

function formatDateTime(dateString) {
  if (!dateString) return '-';
  return new Date(dateString)
    .toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    .replace(',', '');
}

function renderDeviceIcon(deviceType) {
  if (deviceType === 'mobile') return <Smartphone className="w-5 h-5" />;
  if (deviceType === 'tablet') return <Tablet className="w-5 h-5" />;
  return <Monitor className="w-5 h-5" />;
}

export default function SettingsView({ user, onBack, onProfileUpdated, onForceLogout }) {
  // STATE PROFIL
  const [profileForm, setProfileForm] = useState({
    gender: normalizeGender(user?.gender),
    phoneNumber: user?.phoneNumber || '',
    password: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState({ type: '', message: '' });

  // STATE SESI AKTIF
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [sessionStatus, setSessionStatus] = useState({ type: '', message: '' });
  const [revokingId, setRevokingId] = useState(null);
  const [revokingOthers, setRevokingOthers] = useState(false);

  // MODAL KONFIRMASI AKHIRI SESI
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'single' | 'others', session?: object }

  useEffect(() => {
    if (user) {
      setProfileForm({
        gender: normalizeGender(user.gender),
        phoneNumber: user.phoneNumber || '',
        password: '',
      });
    }
  }, [user]);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    setSessionStatus({ type: '', message: '' });
    const res = await getActiveSessions();
    setLoadingSessions(false);

    if (res.unauthenticated) {
      onForceLogout?.();
      return;
    }

    if (res.ok) {
      setSessions(res.sessions || []);
    } else {
      setSessionStatus({
        type: 'error',
        message: res.error || 'Gagal memuat daftar sesi aktif.',
      });
    }
  }, [onForceLogout]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileStatus({ type: '', message: '' });

    const res = await updateProfileData(profileForm);
    setSavingProfile(false);

    if (res.ok) {
      setProfileStatus({
        type: 'success',
        message: 'Profil Anda berhasil diperbarui.',
      });
      await onProfileUpdated?.();
    } else {
      setProfileStatus({
        type: 'error',
        message: res.error || 'Gagal memperbarui profil.',
      });
    }
  };

  const executeRevokeConfirm = async () => {
    if (!confirmAction) return;

    if (confirmAction.type === 'single' && confirmAction.session) {
      const target = confirmAction.session;
      setRevokingId(target.id);
      setSessionStatus({ type: '', message: '' });

      const res = await revokeActiveSession(target.id);
      setRevokingId(null);
      setConfirmAction(null);

      if (res.unauthenticated || res.loggedOutCurrent) {
        onForceLogout?.();
        return;
      }

      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.id !== target.id));
        setSessionStatus({
          type: 'success',
          message: `Sesi pada ${target.browser} (${target.os}) berhasil diakhiri.`,
        });
      } else {
        setSessionStatus({
          type: 'error',
          message: res.error || 'Gagal mengakhiri sesi tersebut.',
        });
      }
      return;
    }

    if (confirmAction.type === 'others') {
      setRevokingOthers(true);
      setSessionStatus({ type: '', message: '' });

      const res = await revokeOtherActiveSessions();
      setRevokingOthers(false);
      setConfirmAction(null);

      if (res.unauthenticated) {
        onForceLogout?.();
        return;
      }

      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.isCurrent));
        setSessionStatus({
          type: 'success',
          message: 'Seluruh sesi pada perangkat lain berhasil diakhiri.',
        });
      } else {
        setSessionStatus({
          type: 'error',
          message: res.error || 'Gagal mengakhiri sesi lainnya.',
        });
      }
    }
  };

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-neutral-900 py-5 sm:py-8 px-4 sm:px-6 font-sans">
      <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
        {/* Top Bar Melayang Ringkas */}
        <header className="bg-white/95 backdrop-blur-md border border-black/5 rounded-full px-3 sm:px-4 py-2 flex items-center justify-between gap-4 shadow-[0_8px_24px_rgba(0,0,0,0.05)]">
          <button
            onClick={onBack}
            className="px-3.5 py-1.5 bg-[#f5f5f7] hover:bg-neutral-200/70 rounded-full text-xs sm:text-sm font-semibold text-neutral-700 flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Menu Utama
          </button>
          <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold">
            Pengaturan Akun
          </span>
        </header>

        {/* Judul Halaman */}
        <div className="flex items-start gap-3.5 px-1">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 tracking-tight">
              Pengaturan
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
              Kelola informasi profil akun Anda dan pantau perangkat yang sedang masuk.
            </p>
          </div>
        </div>

        {/* BAGIAN 1: EDIT PROFIL LENGKAP */}
        <section className="bg-white border border-black/5 rounded-3xl p-5 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-neutral-100">
            <div className="w-10 h-10 rounded-2xl bg-[#f5f5f7] text-neutral-700 flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-neutral-900">
                Edit Profil Lengkap
              </h2>
              <p className="text-xs text-neutral-500">
                Perbarui informasi kontak dan data diri pada akun Anda.
              </p>
            </div>
          </div>

          {profileStatus.message && (
            <div
              className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-medium flex items-center gap-2.5 ${
                profileStatus.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {profileStatus.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{profileStatus.message}</span>
            </div>
          )}

          <form className="space-y-4 sm:space-y-5" onSubmit={handleProfileSubmit}>
            {/* Ikon Avatar + Ringkasan Akun */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#f5f5f7]">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border border-neutral-200 bg-white flex items-center justify-center shrink-0">
                <User className="w-7 h-7 sm:w-8 sm:h-8 text-neutral-400" />
              </div>
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-bold text-neutral-900 truncate">
                  {user?.username || '-'}
                </p>
                <p className="text-xs text-neutral-500 truncate">{user?.email || '-'}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Alamat Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  disabled
                  value={user?.email || ''}
                  className="w-full bg-[#f5f5f7] border border-transparent text-neutral-500 rounded-xl px-4 py-2.5 text-sm cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Username <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  disabled
                  value={user?.username || ''}
                  className="w-full bg-[#f5f5f7] border border-transparent text-neutral-500 rounded-xl px-4 py-2.5 text-sm cursor-not-allowed"
                />
              </div>
            </div>

            <p className="text-[11px] text-neutral-400 -mt-2">
              Email dan Username digunakan untuk login dan tidak dapat diubah.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Jenis Kelamin
                </label>
                <select
                  value={profileForm.gender}
                  onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                  className="w-full bg-white border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none focus:border-blue-500 cursor-pointer transition"
                >
                  <option value="">Pilih</option>
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Nomor Telepon
                </label>
                <input
                  type="text"
                  value={profileForm.phoneNumber}
                  onChange={(e) => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
                  placeholder="Contoh: 081234567890"
                  className="w-full bg-white border border-neutral-200 rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none focus:border-blue-500 transition"
                />
              </div>
            </div>

            <div className="pt-4 flex justify-end border-t border-neutral-100">
              <button
                type="submit"
                disabled={savingProfile}
                className="w-full sm:w-auto px-7 py-2.5 bg-[#141416] text-white text-sm font-semibold rounded-full hover:bg-neutral-800 disabled:bg-neutral-400 transition shadow-sm flex items-center justify-center gap-2"
              >
                {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Simpan Profil'}
              </button>
            </div>
          </form>
        </section>

        {/* BAGIAN 2: SESI AKTIF */}
        <section className="bg-white border border-black/5 rounded-3xl p-5 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-neutral-900">Sesi Aktif</h2>
                <p className="text-xs text-neutral-500 mt-0.5 leading-relaxed">
                  Periksa tempat Anda masuk dan akhiri sesi yang tidak Anda kenali.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={loadSessions}
                disabled={loadingSessions}
                className="p-2.5 rounded-full bg-[#f5f5f7] hover:bg-neutral-200/70 text-neutral-600 transition"
                title="Muat Ulang Sesi"
                aria-label="Muat Ulang Sesi"
              >
                <RefreshCw className={`w-4 h-4 ${loadingSessions ? 'animate-spin' : ''}`} />
              </button>

              {otherSessionsCount > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: 'others' })}
                  disabled={revokingOthers}
                  className="px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200/80 text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" /> Akhiri Semua Sesi Lain
                </button>
              )}
            </div>
          </div>

          {sessionStatus.message && (
            <div
              className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-medium flex items-center gap-2.5 ${
                sessionStatus.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {sessionStatus.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{sessionStatus.message}</span>
            </div>
          )}

          {loadingSessions ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-6 h-6 text-neutral-400 animate-spin" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="bg-[#f5f5f7] rounded-2xl p-6 text-center text-xs sm:text-sm text-neutral-500">
              Tidak ada data sesi aktif yang ditemukan.
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className={`rounded-2xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
                    session.isCurrent
                      ? 'bg-blue-50/40 border-blue-200/80'
                      : 'bg-[#f5f5f7] border-transparent hover:border-neutral-200'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        session.isCurrent
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-neutral-600 border border-black/5'
                      }`}
                    >
                      {renderDeviceIcon(session.deviceType)}
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-neutral-900 break-words">
                          {session.browser} di {session.os}
                        </p>
                        {session.isCurrent && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold uppercase tracking-wider">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-600" /> Perangkat Ini
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] sm:text-xs text-neutral-500">
                        <span className="inline-flex items-center gap-1">
                          <Globe className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                          IP: {session.ipAddress}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                          Masuk: {formatDateTime(session.createdAt)}
                        </span>
                        <span className="text-neutral-400">
                          Aktif terakhir: {formatDateTime(session.lastActiveAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-black/5">
                    {session.isCurrent ? (
                      <button
                        type="button"
                        onClick={() => setConfirmAction({ type: 'single', session })}
                        disabled={revokingId === session.id}
                        className="w-full sm:w-auto px-4 py-2 rounded-full bg-white hover:bg-rose-50 text-neutral-600 hover:text-rose-600 border border-neutral-200 hover:border-rose-200 text-xs font-semibold transition flex items-center justify-center gap-1.5"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Keluar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmAction({ type: 'single', session })}
                        disabled={revokingId === session.id}
                        className="w-full sm:w-auto px-4 py-2 rounded-full bg-white hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 text-xs font-semibold transition flex items-center justify-center gap-1.5"
                      >
                        {revokingId === session.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <LogOut className="w-3.5 h-3.5" /> Akhiri Sesi
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {otherSessionsCount === 0 && (
                <p className="text-xs text-neutral-400 pt-1 pl-1">
                  Hanya perangkat ini yang sedang masuk ke akun Anda.
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* MODAL KONFIRMASI AKHIRI SESI */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-black/10 rounded-3xl p-6 sm:p-8 w-full max-w-sm shadow-2xl text-center space-y-5">
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-neutral-900">
                {confirmAction.type === 'others'
                  ? 'Akhiri Semua Sesi Lain?'
                  : confirmAction.session?.isCurrent
                    ? 'Keluar dari Perangkat Ini?'
                    : 'Akhiri Sesi Ini?'}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed">
                {confirmAction.type === 'others'
                  ? `Semua perangkat lain (${otherSessionsCount} sesi) akan langsung dikeluarkan dan perlu login ulang.`
                  : confirmAction.session?.isCurrent
                    ? 'Anda akan langsung keluar dari akun pada perangkat ini.'
                    : `Perangkat ${confirmAction.session?.browser} di ${confirmAction.session?.os} akan langsung dikeluarkan dari akun Anda.`}
              </p>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                disabled={Boolean(revokingId) || revokingOthers}
                className="flex-1 py-2.5 bg-[#f5f5f7] text-neutral-700 text-sm font-semibold rounded-full hover:bg-neutral-200/70 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeRevokeConfirm}
                disabled={Boolean(revokingId) || revokingOthers}
                className="flex-1 py-2.5 bg-rose-600 text-white text-sm font-semibold rounded-full hover:bg-rose-700 disabled:bg-rose-400 transition flex items-center justify-center"
              >
                {Boolean(revokingId) || revokingOthers ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Ya, Akhiri'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}