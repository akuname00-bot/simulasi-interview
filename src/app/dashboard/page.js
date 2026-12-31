// File: src/app/dashboard/page.js
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  History,
  Settings,
  User,
  X,
  Play,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Menu,
  MessageSquare,
  FileCheck,
  Clock,
  Mail,
  MessageCircle,
  Mic,
  ChevronDown,
  ArrowUpRight,
} from 'lucide-react';

import { getMeData, logoutUser, registerUser, loginUser } from '@/actions/authActions';
import { startInterviewSession } from '@/actions/interviewActions';

import HistoryView from './history';
import SettingsView from './settings';
import InterviewSessionView from '@/app/interview/sessionId';
import InterviewResultView from '@/app/interview/result';

function getOrCreateGuestPresenceId() {
  if (typeof window === 'undefined') return '';
  let id = sessionStorage.getItem('interview_guest_presence_id');
  if (!id) {
    id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem('interview_guest_presence_id', id);
  }
  return id;
}

function BrandLogo({ className = 'w-5 h-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5A8.5 8.5 0 0 1 12.5 20a8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.7A8.5 8.5 0 0 1 4 11.5 8.5 8.5 0 0 1 21 11.5Z" />
      <path d="M9.5 10v3" />
      <path d="M12.5 8v7" />
      <path d="M15.5 10v3" />
    </svg>
  );
}

const PANDUAN_STEPS = [
  {
    step: '01',
    title: 'Masuk Akun atau Tamu',
    desc: 'Login atau registrasi agar riwayat tersimpan permanen, atau langsung coba simulasi lewat Mode Tamu.',
  },
  {
    step: '02',
    title: 'Perkenalan Diri',
    desc: 'Sebutkan pendidikan, pengalaman, hard skills, dan kelebihan diri agar posisi kerja terdeteksi otomatis.',
  },
  {
    step: '03',
    title: 'Jawab Teks atau Suara',
    desc: 'Kirim jawaban lewat ketikan atau mikrofon (STT) dengan alur STAR (Situasi, Tugas, Aksi, Hasil).',
  },
  {
    step: '04',
    title: 'Tinjau Evaluasi Akhir',
    desc: 'Lihat kategori hasil, kesimpulan kemampuan, serta rincian evaluasi di akhir sesi dan menu History.',
  },
];

const FAQ_LIST = [
  {
    q: 'Mengapa saya tidak bisa membuka menu History?',
    a: 'Menu History hanya tersedia untuk pengguna yang sudah masuk akun (Login). Pada Mode Tamu, hasil simulasi tidak disimpan secara permanen ke akun.',
  },
  {
    q: 'Bagaimana jika fitur mikrofon (Speech-to-Text) tidak merespons?',
    a: 'Pastikan Anda menggunakan browser berbasis Chromium (Google Chrome atau Microsoft Edge) dan sudah mengizinkan akses mikrofon. Anda juga tetap dapat mengetik atau menyunting teks secara manual.',
  },
  {
    q: 'Apakah sesi wawancara akan hilang jika halaman di-refresh?',
    a: 'Tidak. Identitas sesi aktif disimpan pada parameter URL sehingga Anda tetap kembali ke ruang wawancara yang sedang berlangsung meskipun halaman dimuat ulang.',
  },
];

// Jam berjalan sesuai waktu perangkat pengguna
function LiveClock() {
  const [now, setNow] = useState(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!now) return null;

  return (
    <time dateTime={now.toISOString()} className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-white px-4 py-2.5 text-sm text-[#31446f]">
      <Clock className="w-4 h-4 text-[#1d4ed8]" />
      <span className="font-bold text-[#0b1f4d] tabular-nums">
        {now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short' })}
      </span>
      <span>{now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
    </time>
  );
}

export default function DashboardPage() {
  const router = useRouter();

  // STATE APLIKASI
  const [activeView, setActiveView] = useState('home');
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [pendingEval, setPendingEval] = useState(null);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const [showStartModal, setShowStartModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showGuestConfirmModal, setShowGuestConfirmModal] = useState(false);

  const [user, setUser] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  const [authForm, setAuthForm] = useState({ email: '', username: '', password: '', confirmPassword: '' });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [urlInitialized, setUrlInitialized] = useState(false);

  const activeViewRef = useRef(activeView);
  const activeSessionIdRef = useRef(activeSessionId);

  useEffect(() => {
    activeViewRef.current = activeView;
    activeSessionIdRef.current = activeSessionId;
  }, [activeView, activeSessionId]);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await getMeData();
      if (res.ok && res.user) {
        setUser(res.user);
        setIsGuest(false);
      } else {
        setUser(null);
        setIsGuest(true);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // 1. EFFECT PERTAMA: Baca URL saat Refresh
  useEffect(() => {
    if (typeof window === 'undefined' || urlInitialized) return;

    const params = new URLSearchParams(window.location.search);
    const rawMenu = params.get('menu') || 'home';
    const urlId = params.get('id') || null;

    if (rawMenu === 'support') {
      setActiveView('home');
      setActiveSessionId(null);
      window.history.replaceState({ view: 'home', sessionId: null }, '', '/dashboard#bantuan-support');
      setTimeout(() => {
        document.getElementById('bantuan-support')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 250);
    } else {
      setActiveView(rawMenu);
      setActiveSessionId(urlId);
      window.history.replaceState({ view: rawMenu, sessionId: urlId }, '', window.location.href);
    }

    setUrlInitialized(true);
  }, [urlInitialized]);

  // 2. EFFECT KEDUA: Load data user
  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // 3. EFFECT KETIGA: Navigasi tombol Back/Forward browser
  useEffect(() => {
    if (typeof window === 'undefined' || !urlInitialized) return;

    const handleBrowserBack = (event) => {
      if (showStartModal || showAuthModal || showLogoutModal || showGuestConfirmModal) {
        setShowStartModal(false);
        setShowAuthModal(false);
        setShowLogoutModal(false);
        setShowGuestConfirmModal(false);
        setShowMobileMenu(false);
        window.history.pushState({ view: activeView, sessionId: activeSessionId }, '', window.location.href);
        return;
      }

      if (event.state && event.state.view) {
        setActiveView(event.state.view);
        if (event.state.sessionId !== undefined) setActiveSessionId(event.state.sessionId);
        if (event.state.view === 'home') loadDashboard();
      } else {
        setActiveView('home');
        window.history.pushState({ view: 'home', sessionId: null }, '', '/dashboard');
      }
    };

    window.addEventListener('popstate', handleBrowserBack);
    return () => window.removeEventListener('popstate', handleBrowserBack);
  }, [activeView, activeSessionId, showStartModal, showAuthModal, showLogoutModal, showGuestConfirmModal, loadDashboard, urlInitialized]);

  // 4. EFFECT KEEMPAT: Pelacakan kehadiran Guest real-time (heartbeat 10 detik + leave saat tutup tab / login)
  useEffect(() => {
    if (typeof window === 'undefined' || loading || !urlInitialized) return;

    const sendPresence = (action, useBeacon = false) => {
      const guestId = sessionStorage.getItem('interview_guest_presence_id');
      if (!guestId) return;

      const payload = JSON.stringify({
        guestId,
        action,
        currentView: activeViewRef.current,
        sessionId: activeViewRef.current === 'interview' ? activeSessionIdRef.current : null,
      });

      if (useBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        navigator.sendBeacon('/api/guest-presence', payload);
        return;
      }

      fetch('/api/guest-presence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: action === 'leave',
      }).catch(() => {});
    };

    // Jika sudah login sebagai User/Admin, pastikan segera dihapus dari daftar Guest aktif
    if (user) {
      if (sessionStorage.getItem('interview_guest_presence_id')) {
        sendPresence('leave', false);
        sessionStorage.removeItem('interview_guest_presence_id');
      }
      return;
    }

    // Jika belum login (Guest), kirim heartbeat tiap 10 detik
    getOrCreateGuestPresenceId();
    sendPresence('ping', false);

    const heartbeatTimer = setInterval(() => {
      sendPresence('ping', false);
    }, 10000);

    const handleLeave = () => {
      sendPresence('leave', true);
    };

    window.addEventListener('pagehide', handleLeave);
    window.addEventListener('beforeunload', handleLeave);

    return () => {
      clearInterval(heartbeatTimer);
      window.removeEventListener('pagehide', handleLeave);
      window.removeEventListener('beforeunload', handleLeave);
    };
  }, [loading, urlInitialized, user]);

  // Perbarui info halaman guest (misal saat masuk/keluar ruang simulasi)
  useEffect(() => {
    if (typeof window === 'undefined' || loading || !urlInitialized || user) return;
    const guestId = sessionStorage.getItem('interview_guest_presence_id');
    if (!guestId) return;

    fetch('/api/guest-presence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        guestId,
        action: 'ping',
        currentView: activeView,
        sessionId: activeView === 'interview' ? activeSessionId : null,
      }),
    }).catch(() => {});
  }, [activeView, activeSessionId, loading, urlInitialized, user]);

  const navigateTo = useCallback((viewName, sessionId = null) => {
    setActiveView(viewName);
    if (sessionId !== null) setActiveSessionId(sessionId);
    if (typeof window !== 'undefined') {
      const targetUrl = viewName === 'home' ? '/dashboard' : `/dashboard?menu=${viewName}${sessionId ? `&id=${sessionId}` : ''}`;
      window.history.pushState({ view: viewName, sessionId }, '', targetUrl);
    }
    setShowProfileMenu(false);
    setShowMobileMenu(false);
  }, []);

  const scrollToTopHome = useCallback(() => {
    setShowProfileMenu(false);
    setShowMobileMenu(false);
    if (activeView !== 'home') {
      navigateTo('home');
      setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeView, navigateTo]);

  // Geser layar ke bagian Bantuan & Support tanpa berpindah halaman
  const scrollToSupport = useCallback(() => {
    setShowProfileMenu(false);
    setShowMobileMenu(false);
    if (activeView !== 'home') {
      navigateTo('home');
      setTimeout(() => {
        document.getElementById('bantuan-support')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } else {
      document.getElementById('bantuan-support')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [activeView, navigateTo]);

  const handleEvaluationDone = useCallback(() => {
    setPendingEval(null);
    loadDashboard();
  }, [loadDashboard]);

  const handleForceLogout = useCallback(() => {
    localStorage.removeItem('interview_guest_mode');
    setUser(null);
    setIsGuest(true);
    setShowLogoutModal(false);
    navigateTo('home');
  }, [navigateTo]);

  const handleStartClick = () => {
    if (!user) setShowGuestConfirmModal(true);
    else setShowStartModal(true);
  };

  const proceedAsGuest = () => {
    localStorage.setItem('interview_guest_mode', 'true');
    setIsGuest(true);
    setShowGuestConfirmModal(false);
    setShowStartModal(true);
  };

  const handleConfirmStartInterview = async () => {
    if (starting) return;
    setStarting(true);
    const res = await startInterviewSession();
    setStarting(false);
    if (res.ok && res.sessionId) {
      setShowStartModal(false);
      navigateTo('interview', res.sessionId);
    } else {
      alert(res.error || 'Gagal memulai interview');
    }
  };

  const executeLogout = async () => {
    await logoutUser();
    handleForceLogout();
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    const res = await loginUser({ email: authForm.email, password: authForm.password });
    setAuthLoading(false);

    if (res.error) return setAuthError(res.error);

    setShowAuthModal(false);
    setAuthForm({ email: '', username: '', password: '', confirmPassword: '' });

    await loadDashboard();
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (authForm.password !== authForm.confirmPassword) return setAuthError('Konfirmasi Password tidak cocok!');
    if (authForm.password.length < 6) return setAuthError('Password minimal 6 karakter!');

    setAuthLoading(true);
    const res = await registerUser({ email: authForm.email, username: authForm.username, password: authForm.password });
    setAuthLoading(false);

    if (res.error) return setAuthError(res.error);

    setShowAuthModal(false);
    setAuthForm({ email: '', username: '', password: '', confirmPassword: '' });
    await loadDashboard();
  };

  const openAuthModal = (type) => {
    setAuthForm({ email: '', username: '', password: '', confirmPassword: '' });
    setAuthError('');
    setShowAuthModal(type);
    setShowProfileMenu(false);
    setShowMobileMenu(false);
  };

  const renderAuthModalJSX = () => {
    if (!showAuthModal) return null;
    return (
      <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white border border-black/10 rounded-3xl p-6 sm:p-8 w-full max-w-sm relative shadow-2xl overflow-y-auto max-h-[90dvh]">
          <button
            onClick={() => setShowAuthModal(false)}
            className="absolute top-5 right-5 p-1.5 rounded-full text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="mb-6">
            <h2 className="text-xl font-bold text-neutral-900 tracking-tight">
              {showAuthModal === 'login' ? 'Masuk Akun' : 'Daftar Akun Baru'}
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              {showAuthModal === 'login'
                ? 'Masuk untuk mengakses riwayat, pengaturan, dan evaluasi wawancara.'
                : 'Buat akun agar seluruh hasil simulasi Anda tersimpan.'}
            </p>
          </div>

          {authError && (
            <div className="mb-4 p-3 bg-rose-50 text-rose-700 text-xs font-medium rounded-xl border border-rose-200">
              {authError}
            </div>
          )}

          {showAuthModal === 'login' ? (
            <form className="space-y-4" onSubmit={handleLoginSubmit}>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Username atau Email</label>
                <input
                  type="text"
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  required
                  className="w-full bg-[#f5f5f7] border border-transparent focus:border-neutral-900 focus:bg-white rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none transition"
                  placeholder="budi_s atau email@contoh.com"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Password</label>
                <input
                  type="password"
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  required
                  className="w-full bg-[#f5f5f7] border border-transparent focus:border-neutral-900 focus:bg-white rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none transition"
                  placeholder="••••••••"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-[#141416] text-white text-sm font-semibold rounded-full py-3 hover:bg-neutral-800 disabled:bg-neutral-400 transition shadow-md"
              >
                {authLoading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Login'}
              </button>
              <p className="text-center text-xs text-neutral-500 pt-1">
                Belum punya akun?{' '}
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="text-neutral-900 font-semibold hover:underline"
                >
                  Daftar di sini
                </button>
              </p>
            </form>
          ) : (
            <form className="space-y-3.5" onSubmit={handleRegisterSubmit}>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Alamat Email</label>
                <input
                  type="email"
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  required
                  className="w-full bg-[#f5f5f7] border border-transparent focus:border-neutral-900 focus:bg-white rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none transition"
                  placeholder="email@contoh.com"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Username</label>
                <input
                  type="text"
                  value={authForm.username}
                  onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                  required
                  className="w-full bg-[#f5f5f7] border border-transparent focus:border-neutral-900 focus:bg-white rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none transition"
                  placeholder="budi_keren99"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Password</label>
                <input
                  type="password"
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  required
                  className="w-full bg-[#f5f5f7] border border-transparent focus:border-neutral-900 focus:bg-white rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none transition"
                  placeholder="Minimal 6 karakter"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Konfirmasi Password</label>
                <input
                  type="password"
                  value={authForm.confirmPassword}
                  onChange={(e) => setAuthForm({ ...authForm, confirmPassword: e.target.value })}
                  required
                  className="w-full bg-[#f5f5f7] border border-transparent focus:border-neutral-900 focus:bg-white rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none transition"
                  placeholder="Ulangi password"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-[#141416] text-white text-sm font-semibold rounded-full py-3 hover:bg-neutral-800 disabled:bg-neutral-400 transition shadow-md"
              >
                {authLoading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Registrasi'}
              </button>
              <p className="text-center text-xs text-neutral-500 pt-1">
                Sudah punya akun?{' '}
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="text-neutral-900 font-semibold hover:underline"
                >
                  Login di sini
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    );
  };

  if (loading || !urlInitialized) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] flex flex-col items-center justify-center">
        <Loader2 className="w-7 h-7 text-neutral-900 animate-spin" />
      </div>
    );
  }

  if (activeView === 'interview' && activeSessionId) {
    return (
      <InterviewSessionView
        sessionId={activeSessionId}
        onBack={() => { loadDashboard(); navigateTo('home'); }}
        onFinishResult={(id, durationSeconds) => {
          setPendingEval({ sessionId: id, durationSeconds });
          navigateTo('result', id);
        }}
      />
    );
  }

  if (activeView === 'result' && activeSessionId) {
    return (
      <InterviewResultView
        sessionId={activeSessionId}
        pendingDuration={pendingEval?.sessionId === activeSessionId ? pendingEval.durationSeconds : null}
        onEvaluationDone={handleEvaluationDone}
        onBackHome={() => {
          setPendingEval(null);
          loadDashboard();
          navigateTo('home');
        }}
      />
    );
  }

  if (activeView === 'history') {
    if (isGuest || !user) {
      return (
        <div className="min-h-screen bg-[#f5f5f7] flex flex-col font-sans text-neutral-900">
          <div className="pt-4 px-4">
            <header className="max-w-3xl mx-auto bg-white/95 backdrop-blur-md border border-black/5 rounded-full px-5 py-2.5 flex items-center justify-between shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="text-sm font-bold flex items-center gap-2 text-neutral-900"
              >
                <BrandLogo className="w-4 h-4 text-neutral-900" />
                <span>Simulasi Interview</span>
              </button>
              <button
                onClick={() => navigateTo('home')}
                className="px-4 py-1.5 rounded-full bg-[#141416] text-white text-xs font-semibold hover:bg-neutral-800 transition"
              >
                Kembali
              </button>
            </header>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-12">
            <div className="bg-white border border-black/5 rounded-3xl p-8 sm:p-10 max-w-md w-full shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
                <History className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-neutral-900 mb-2">Akses Terbatas</h2>
              <p className="text-sm text-neutral-500 mb-7 leading-relaxed">
                Anda harus login terlebih dahulu untuk melihat riwayat dan hasil evaluasi simulasi wawancara Anda.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  onClick={() => navigateTo('home')}
                  className="flex-1 px-5 py-2.5 bg-[#f5f5f7] hover:bg-neutral-200/70 rounded-full font-semibold transition text-neutral-700 text-sm"
                >
                  Kembali ke Home
                </button>
                <button
                  onClick={() => openAuthModal('login')}
                  className="flex-1 px-5 py-2.5 bg-[#141416] text-white rounded-full font-semibold hover:bg-neutral-800 transition text-sm shadow-md"
                >
                  Login Sekarang
                </button>
              </div>
            </div>
          </div>
          {renderAuthModalJSX()}
        </div>
      );
    }
    return <HistoryView onBack={() => navigateTo('home')} onOpenDetail={(id) => { setPendingEval(null); navigateTo('result', id); }} />;
  }

  if (activeView === 'settings') {
    if (isGuest || !user) {
      return (
        <div className="min-h-screen bg-[#f5f5f7] flex flex-col font-sans text-neutral-900">
          <div className="pt-4 px-4">
            <header className="max-w-3xl mx-auto bg-white/95 backdrop-blur-md border border-black/5 rounded-full px-5 py-2.5 flex items-center justify-between shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="text-sm font-bold flex items-center gap-2 text-neutral-900"
              >
                <BrandLogo className="w-4 h-4 text-neutral-900" />
                <span>Simulasi Interview</span>
              </button>
              <button
                onClick={() => navigateTo('home')}
                className="px-4 py-1.5 rounded-full bg-[#141416] text-white text-xs font-semibold hover:bg-neutral-800 transition"
              >
                Kembali
              </button>
            </header>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-12">
            <div className="bg-white border border-black/5 rounded-3xl p-8 sm:p-10 max-w-md w-full shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
                <Settings className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-neutral-900 mb-2">Akses Terbatas</h2>
              <p className="text-sm text-neutral-500 mb-7 leading-relaxed">
                Anda harus login terlebih dahulu untuk membuka pengaturan profil dan mengelola sesi aktif akun Anda.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  onClick={() => navigateTo('home')}
                  className="flex-1 px-5 py-2.5 bg-[#f5f5f7] hover:bg-neutral-200/70 rounded-full font-semibold transition text-neutral-700 text-sm"
                >
                  Kembali ke Home
                </button>
                <button
                  onClick={() => openAuthModal('login')}
                  className="flex-1 px-5 py-2.5 bg-[#141416] text-white rounded-full font-semibold hover:bg-neutral-800 transition text-sm shadow-md"
                >
                  Login Sekarang
                </button>
              </div>
            </div>
          </div>
          {renderAuthModalJSX()}
        </div>
      );
    }

    return (
      <SettingsView
        user={user}
        onBack={() => navigateTo('home')}
        onProfileUpdated={loadDashboard}
        onForceLogout={handleForceLogout}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7] font-sans text-neutral-900 flex flex-col">
      {/* FLOATING PILL NAVBAR */}
      <div className="fixed top-3.5 sm:top-5 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
        <header className="pointer-events-auto max-w-4xl mx-auto bg-white/95 backdrop-blur-md border border-black/5 rounded-full pl-4 sm:pl-5 pr-2 sm:pr-2.5 py-2 flex items-center justify-between shadow-[0_10px_30px_rgba(0,0,0,0.08)]">
          {/* Logo Kiri */}
          <button
            type="button"
            onClick={scrollToTopHome}
            className="flex items-center gap-2 text-sm font-bold text-neutral-900 tracking-tight shrink-0"
          >
            <BrandLogo className="w-5 h-5 text-neutral-900" />
            <span>Simulasi Interview</span>
          </button>

          {/* Menu Tengah Desktop */}
          <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-xs font-medium text-neutral-600">
            <button onClick={scrollToTopHome} className="text-neutral-900 font-semibold hover:text-neutral-900 transition">
              Home
            </button>
            <button onClick={() => navigateTo('history')} className="hover:text-neutral-900 transition">
              History
            </button>
            <button onClick={scrollToSupport} className="hover:text-neutral-900 transition">
              Bantuan &amp; Support
            </button>
            <button onClick={() => navigateTo('settings')} className="hover:text-neutral-900 transition">
              Pengaturan
            </button>
          </nav>

          {/* Aksi Kanan */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {!user || isGuest ? (
              <button
                onClick={() => openAuthModal('login')}
                className="px-4 sm:px-5 py-2 bg-[#141416] hover:bg-neutral-800 text-white text-xs font-semibold rounded-full transition shadow-sm"
              >
                Login
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <div className="relative">
                  <button
                    onClick={() => { setShowProfileMenu(!showProfileMenu); setShowMobileMenu(false); }}
                    className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full bg-[#141416] hover:bg-neutral-800 text-white text-xs font-semibold transition shadow-sm"
                    aria-label="Menu Profil"
                  >
                    <span className="w-5 h-5 rounded-full bg-white/15 flex items-center justify-center">
                      <User className="w-3 h-3 text-white" />
                    </span>
                    <span className="hidden sm:inline max-w-[110px] truncate">{user.username}</span>
                  </button>

                  {showProfileMenu && (
                    <div className="absolute right-0 mt-3 w-56 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-xl border border-black/5 p-2 z-50">
                      <div className="px-3 py-2 border-b border-neutral-100 mb-1">
                        <p className="font-bold text-neutral-900 text-sm truncate">{user.username}</p>
                        <p className="text-[11px] text-neutral-500 truncate">{user.email}</p>
                      </div>
                      {user.role === 'ADMIN' && (
                        <button
                          onClick={() => { router.push('/admin/dashboard'); setShowProfileMenu(false); }}
                          className="w-full text-left px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-xl transition"
                        >
                          Panel Admin
                        </button>
                      )}
                      <button
                        onClick={() => navigateTo('settings')}
                        className="w-full text-left px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-[#f5f5f7] rounded-xl transition"
                      >
                        Edit Profil
                      </button>
                      <button
                        onClick={() => { setShowLogoutModal(true); setShowProfileMenu(false); }}
                        className="w-full text-left px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-xl transition"
                      >
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tombol Hamburger Mobile */}
            <button
              onClick={() => { setShowMobileMenu(!showMobileMenu); setShowProfileMenu(false); }}
              className="md:hidden p-2 rounded-full border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 transition"
              aria-label="Menu Navigasi"
            >
              {showMobileMenu ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Dropdown Mobile di bawah Floating Pill */}
        {showMobileMenu && (
          <div className="pointer-events-auto md:hidden max-w-4xl mx-auto mt-2 bg-white/95 backdrop-blur-md border border-black/5 rounded-2xl shadow-xl p-2 flex flex-col gap-1">
            <button
              onClick={scrollToTopHome}
              className="w-full text-left px-4 py-2.5 text-sm font-semibold text-neutral-900 bg-[#f5f5f7] rounded-xl"
            >
              Home
            </button>
            <button
              onClick={() => navigateTo('history')}
              className="w-full text-left px-4 py-2.5 text-sm font-medium text-neutral-600 hover:bg-[#f5f5f7] hover:text-neutral-900 rounded-xl transition"
            >
              History
            </button>
            <button
              onClick={scrollToSupport}
              className="w-full text-left px-4 py-2.5 text-sm font-medium text-neutral-600 hover:bg-[#f5f5f7] hover:text-neutral-900 rounded-xl transition"
            >
              Bantuan &amp; Support
            </button>
            <button
              onClick={() => navigateTo('settings')}
              className="w-full text-left px-4 py-2.5 text-sm font-medium text-neutral-600 hover:bg-[#f5f5f7] hover:text-neutral-900 rounded-xl transition"
            >
              Pengaturan
            </button>
          </div>
        )}
      </div>

      <main className="flex-1 w-full">
        {/* HERO */}
        <section className="bg-[#dbe8ff] pt-28 sm:pt-36 px-4 sm:px-6 overflow-hidden">
          <div className="max-w-5xl mx-auto mb-6">
            <LiveClock />
          </div>
          <div className="max-w-5xl mx-auto grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:gap-12 lg:items-end">
            <h1 className="text-4xl sm:text-6xl font-bold tracking-[-0.04em] leading-[1.02] text-[#0b1f4d] text-balance">
              {user ? `Halo, ${user.username}. Siap latihan wawancara?` : 'Latihan wawancara sebelum hari yang sebenarnya.'}
            </h1>
            <div>
              <p className="text-base leading-relaxed text-[#31446f]">
                Jawab lewat ketikan atau suara, lalu dapatkan evaluasi di akhir sesi.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  onClick={handleStartClick}
                  className="px-7 py-3.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold flex items-center gap-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]"
                >
                  <Play className="w-4 h-4 fill-current" /> Mulai simulasi
                </button>
                <button
                  onClick={user?.role === 'ADMIN' ? () => router.push('/admin/dashboard') : scrollToSupport}
                  className="px-6 py-3.5 rounded-xl bg-white hover:bg-blue-50 text-[#0b1f4d] text-sm font-semibold flex items-center gap-2 transition"
                >
                  {user?.role === 'ADMIN' ? (<><ShieldCheck className="w-4 h-4" /> Panel admin</>) : 'Lihat cara kerja'}
                </button>
              </div>
            </div>
          </div>
          <div className="relative max-w-5xl mx-auto mt-8 h-[200px] sm:h-[340px] md:h-[400px]">
            <Image src="/gambar1.png" alt="Tim profesional" fill priority sizes="(max-width: 1024px) 100vw, 1024px" className="object-contain object-bottom" />
          </div>
        </section>

        {/* FITUR */}
        <section className="px-4 sm:px-6 py-12 sm:py-16">
          <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-8 md:gap-10">
            {[
              [MessageSquare, 'Simulasi interview', 'Pertanyaan disesuaikan dengan bidang pekerjaan yang Anda lamar.'],
              [FileCheck, 'Evaluasi otomatis', 'Terima penilaian dan rangkuman kemampuan setelah sesi selesai.'],
              [Clock, 'Latihan kapan saja', 'Berlatih di laptop atau ponsel sampai rasa gugup berkurang.'],
            ].map(([Icon, title, desc]) => (
              <div key={title} className="flex gap-4">
                <Icon className="w-6 h-6 text-[#1d4ed8] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-[#0b1f4d]">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-neutral-600">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* BANTUAN & SUPPORT */}
        <section id="bantuan-support" className="scroll-mt-24 pb-16 sm:pb-24 px-4 sm:px-6 space-y-6">
          <div className="max-w-5xl mx-auto bg-white rounded-2xl p-6 sm:p-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0b1f4d]">Cara kerja simulasi</h2>
            <ol className="mt-8 grid md:grid-cols-4 gap-6">
              {PANDUAN_STEPS.map((item, i) => (
                <li key={item.step} className="border-t-2 border-blue-200 pt-4">
                  <span className="-mt-8 mb-3 w-8 h-8 rounded-full bg-[#1d4ed8] text-white text-sm font-bold flex items-center justify-center">{i + 1}</span>
                  <h3 className="font-semibold text-[#0b1f4d]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-600">{item.desc}</p>
                </li>
              ))}
            </ol>
            <p className="mt-8 flex gap-3 rounded-xl bg-[#eef4ff] p-4 text-sm text-[#31446f]">
              <Mic className="w-5 h-5 shrink-0" />
              Pakai mikrofon di tempat tenang, cek teks sebelum mengirim, dan ceritakan tindakan serta hasil nyata Anda.
            </p>
          </div>

          {/* Blok Kontak Support & FAQ */}
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
            {/* Kiri: Kontak Support */}
            <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-black/5 shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-5">
              <div>
                <h3 className="text-lg sm:text-xl font-semibold text-neutral-900 tracking-tight">Kontak Support</h3>
                <p className="text-xs sm:text-sm text-neutral-500 mt-1 leading-relaxed">
                  Butuh bantuan teknis terkait akun atau simulasi? Hubungi kami melalui saluran berikut.
                </p>
              </div>

              <div className="space-y-3">
                <a
                  href="mailto:sistemsimulasi@gmail.com"
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#f5f5f7] hover:bg-neutral-200/60 transition group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-white border border-black/5 text-blue-600 flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium text-neutral-500 block">Email Support</span>
                      <span className="text-xs sm:text-sm font-semibold text-neutral-900 break-all">
                        sistemsimulasi@gmail.com
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-neutral-900 shrink-0 transition" />
                </a>

                <a
                  href="https://wa.me/6281913710016"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#f5f5f7] hover:bg-neutral-200/60 transition group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-white border border-black/5 text-emerald-600 flex items-center justify-center shrink-0">
                      <MessageCircle className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium text-neutral-500 block">WhatsApp Support</span>
                      <span className="text-xs sm:text-sm font-semibold text-neutral-900">+62 819-1371-0016</span>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-neutral-900 shrink-0 transition" />
                </a>

                <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#f5f5f7]">
                  <span className="w-10 h-10 rounded-xl bg-white border border-black/5 text-neutral-700 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="text-[11px] font-medium text-neutral-500 block">Jam Operasional</span>
                    <span className="text-xs sm:text-sm font-semibold text-neutral-900">Sabtu – Minggu, 08.00 – 15.00 WIB</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Kanan: FAQ Interaktif */}
            <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-black/5 shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-5">
              <div>
                <h3 className="text-lg sm:text-xl font-semibold text-neutral-900 tracking-tight">
                  Pertanyaan umum
                </h3>
              </div>

              <div className="space-y-2.5">
                {FAQ_LIST.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border border-neutral-200/80 bg-[#f9f9fb] overflow-hidden transition"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                        className="w-full px-4 sm:px-5 py-3.5 text-left flex items-center justify-between gap-3"
                      >
                        <span className="text-xs sm:text-sm font-semibold text-neutral-900">{faq.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-neutral-500 shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-blue-600' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 sm:px-5 pb-4 text-xs sm:text-sm text-neutral-600 leading-relaxed border-t border-neutral-200/60 pt-3">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER GELAP DENGAN WATERMARK BESAR HALUS */}
      <footer className="w-full bg-[#141416] text-white pt-14 sm:pt-16 pb-8 px-4 sm:px-6 overflow-hidden">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10">
            <div className="md:col-span-6 space-y-3">
              <div className="flex items-center gap-2 text-base font-bold text-white">
                <BrandLogo className="w-5 h-5 text-white" />
                <span>Simulasi Interview</span>
              </div>
              <p className="text-xs sm:text-sm text-neutral-400 max-w-md leading-relaxed">
                Platform simulasi wawancara kerja interaktif yang menyesuaikan pertanyaan berdasarkan latar belakang Anda serta menyajikan evaluasi kemampuan secara terstruktur dan terukur.
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h4 className="text-xs font-semibold text-white">Navigasi</h4>
              <ul className="space-y-2 text-xs text-neutral-400">
                <li>
                  <button onClick={scrollToTopHome} className="hover:text-white transition">Home</button>
                </li>
                <li>
                  <button onClick={() => navigateTo('history')} className="hover:text-white transition">History</button>
                </li>
                <li>
                  <button onClick={scrollToSupport} className="hover:text-white transition">Bantuan &amp; Support</button>
                </li>
                <li>
                  <button onClick={() => navigateTo('settings')} className="hover:text-white transition">Pengaturan</button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h4 className="text-xs font-semibold text-white">Bantuan</h4>
              <ul className="space-y-2 text-xs text-neutral-400">
                <li>
                  <a href="mailto:sistemsimulasi@gmail.com" className="hover:text-white transition break-all">
                    sistemsimulasi@gmail.com
                  </a>
                </li>
                <li>
                  <a href="https://wa.me/6281913710016" target="_blank" rel="noopener noreferrer" className="hover:text-white transition">
                    +62 819-1371-0016
                  </a>
                </li>
                <li className="text-neutral-500">Sabtu – Minggu, 08.00 – 15.00 WIB</li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-500">
            <span>Latih kemampuan, siap hadapi wawancara kerja.</span>
          </div>
        </div>
      </footer>

      {/* POP-UP GUEST CONFIRM */}
      {showGuestConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-black/10 rounded-3xl p-6 sm:p-8 w-full max-w-sm relative shadow-2xl text-center max-h-[90dvh] overflow-y-auto">
            <button
              onClick={() => setShowGuestConfirmModal(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 mb-2 mt-1">Mulai Simulasi</h2>
            <p className="text-xs sm:text-sm text-neutral-500 mb-6 leading-relaxed">
              Anda belum login. Riwayat dan hasil akhir tidak akan tersimpan ke akun secara permanen.
            </p>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={proceedAsGuest}
                className="w-full py-3 bg-[#141416] text-white text-sm font-semibold rounded-full hover:bg-neutral-800 transition shadow-md"
              >
                Lanjut sebagai Tamu
              </button>
              <button
                onClick={() => { setShowGuestConfirmModal(false); openAuthModal('login'); }}
                className="w-full py-3 bg-[#f5f5f7] text-neutral-900 text-sm font-semibold rounded-full hover:bg-neutral-200/70 transition"
              >
                Login Sekarang
              </button>
              <button
                onClick={() => setShowGuestConfirmModal(false)}
                className="w-full py-2 text-xs text-neutral-500 font-medium hover:text-neutral-900 transition"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PERSIAPAN WAWANCARA */}
      {showStartModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-black/10 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-neutral-100">
              <h2 className="text-lg sm:text-xl font-bold text-neutral-900">Persiapan Wawancara</h2>
              <button
                onClick={() => setShowStartModal(false)}
                className="p-1.5 rounded-full hover:bg-neutral-100 transition text-neutral-400 hover:text-neutral-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-[#f5f5f7] rounded-2xl p-5 mb-6 text-xs sm:text-sm text-neutral-700">
              <p className="mb-3.5 leading-relaxed text-neutral-600">
                Perkenalkan diri Anda saat simulasi dimulai. Sebutkan poin-poin berikut agar sistem menyesuaikan posisi pekerjaan secara <strong className="text-neutral-900 font-semibold">otomatis</strong>:
              </p>
              <ul className="space-y-2.5 font-medium text-neutral-800">
                <li className="flex gap-2.5 items-start"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" /> <span>Pendidikan Terakhir.</span></li>
                <li className="flex gap-2.5 items-start"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" /> <span>Pengalaman / Organisasi.</span></li>
                <li className="flex gap-2.5 items-start"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" /> <span>Keahlian (Hard Skills).</span></li>
                <li className="flex gap-2.5 items-start"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" /> <span>Kelebihan Diri.</span></li>
              </ul>
            </div>
            <button
              onClick={handleConfirmStartInterview}
              disabled={starting}
              className="w-full py-3.5 bg-[#141416] hover:bg-neutral-800 disabled:bg-neutral-400 text-white text-sm font-semibold rounded-full flex items-center justify-center gap-2 transition shadow-md"
            >
              {starting ? 'Menyiapkan...' : 'Mulai Sekarang'} <Play className="w-4 h-4 fill-current" />
            </button>
          </div>
        </div>
      )}

      {renderAuthModalJSX()}

      {/* MODAL KONFIRMASI LOGOUT */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-black/10 rounded-3xl p-6 sm:p-8 w-full max-w-sm relative shadow-2xl text-center">
            <h2 className="text-lg font-bold text-neutral-900 mb-2">Konfirmasi Keluar</h2>
            <p className="text-xs sm:text-sm text-neutral-500 mb-6">Apakah Anda yakin ingin keluar dari akun ini?</p>
            <div className="flex gap-2.5">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 py-2.5 bg-[#f5f5f7] text-neutral-700 text-sm font-semibold rounded-full hover:bg-neutral-200/70 transition"
              >
                Batal
              </button>
              <button
                onClick={executeLogout}
                className="flex-1 py-2.5 bg-rose-600 text-white text-sm font-semibold rounded-full hover:bg-rose-700 transition shadow-sm"
              >
                Ya, Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}