// File: src/app/admin/layout.js
'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  Briefcase,
  FileQuestion,
  Users,
  Cpu,
  ArrowLeft,
  Loader2,
  ShieldCheck,
  Menu,
  X,
  Calendar,
  Clock,
} from 'lucide-react';
import { getMeData } from '@/actions/authActions';

function LiveAdminClock() {
  const [now, setNow] = useState(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!now) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#f5f5f7] text-xs text-neutral-400">
        <Clock className="w-3.5 h-3.5" />
        <span className="font-mono">--:--:--</span>
      </div>
    );
  }

  const dateText = now.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const timeText = now
    .toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
    .replace(/\./g, ':');

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f5f5f7] text-xs font-semibold text-neutral-700">
        <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        <span>{dateText}</span>
      </div>
      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 text-xs font-bold text-blue-700 font-mono">
        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse shrink-0" />
        <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0 hidden xs:inline" />
        <span>{timeText} WIB</span>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [adminUser, setAdminUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    async function verifyAccess() {
      const res = await getMeData();
      if (!res.ok || !res.user || res.user.role !== 'ADMIN') {
        router.replace('/dashboard');
      } else {
        setAdminUser(res.user);
        setLoading(false);
      }
    }
    verifyAccess();
  }, [router]);

  const handleExitPanel = () => {
    router.push('/dashboard');
  };

  const navLinks = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Manajemen Jobdesk', path: '/admin/jobs', icon: Briefcase },
    { name: 'Manajemen Pertanyaan', path: '/admin/questions', icon: FileQuestion },
    { name: 'Manajemen Pengguna', path: '/admin/users', icon: Users },
    { name: 'Model AI', path: '/admin/ai-models', icon: Cpu },
  ];

  const activeNav = navLinks.find((l) => pathname === l.path) || navLinks[0];

  return (
    <>
      {loading && (
        <div className="fixed inset-0 z-50 bg-[#f5f5f7] flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mb-3">
            <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
          </div>
          <p className="text-xs font-semibold text-neutral-500">Memverifikasi Otoritas Admin...</p>
        </div>
      )}

      <div
        className={`min-h-screen flex bg-[#f5f5f7] text-neutral-900 font-sans ${
          loading ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        {/* BACKDROP MOBILE */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs z-30 lg:hidden"
          />
        )}

        {/* SIDEBAR */}
        <aside
          className={`w-64 bg-white border-r border-black/5 flex flex-col fixed inset-y-0 left-0 z-40 transform transition-transform duration-200 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0`}
        >
          <div className="p-5 sm:p-6 border-b border-neutral-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 bg-[#141416] text-white rounded-2xl flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-blue-400" />
              </div>
              <div className="min-w-0">
                <h1 className="font-bold text-sm tracking-tight text-neutral-900 truncate">HRD Panel</h1>
                <p className="text-[11px] font-medium text-neutral-400 truncate">Simulasi Interview</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-full text-neutral-400 hover:text-neutral-900 hover:bg-[#f5f5f7] transition"
              aria-label="Tutup Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
            {navLinks.map((link) => {
              const isActive = pathname === link.path;
              const Icon = link.icon;
              return (
                <Link
                  key={link.path}
                  href={link.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#141416] text-white shadow-sm'
                      : 'text-neutral-600 hover:bg-[#f5f5f7] hover:text-neutral-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-neutral-400'}`} />
                  <span className="truncate">{link.name}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-neutral-100 space-y-3">
            <div className="px-3.5 py-2.5 rounded-2xl bg-[#f5f5f7]">
              <p className="text-xs font-bold text-neutral-900 truncate">{adminUser?.username}</p>
              <p className="text-[11px] font-medium text-neutral-500 truncate">{adminUser?.email}</p>
            </div>
            <button
              onClick={handleExitPanel}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-[#f5f5f7] text-neutral-700 border border-neutral-200 rounded-full text-xs font-semibold transition"
            >
              <ArrowLeft className="w-4 h-4" /> Keluar ke Dashboard
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT WRAPPER */}
        <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
          {/* NAVBAR HRD PANEL (Desktop & Mobile + Jam Tanggal Aktif) */}
          <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-black/5 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-full bg-[#f5f5f7] hover:bg-neutral-200/70 transition shrink-0"
                aria-label="Buka Menu Admin"
              >
                <Menu className="w-5 h-5 text-neutral-800" />
              </button>
              <div className="flex items-center gap-2 min-w-0">
                <div className="lg:hidden w-7 h-7 bg-[#141416] text-white rounded-xl flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-blue-400" />
                </div>
                <div className="min-w-0">
                  <span className="font-bold text-sm tracking-tight text-neutral-900 block truncate">
                    {activeNav.name}
                  </span>
                  <span className="hidden lg:block text-[11px] text-neutral-400">
                    Panel Administrator HRD
                  </span>
                </div>
              </div>
            </div>

            {/* Sisi Kanan Navbar: Jam & Tanggal Aktif + Tombol Keluar (Mobile) */}
            <div className="flex items-center gap-2 shrink-0">
              <LiveAdminClock />
              <button
                onClick={handleExitPanel}
                className="lg:hidden p-2 bg-[#f5f5f7] hover:bg-neutral-200/70 text-neutral-700 rounded-full transition"
                title="Keluar ke Dashboard"
                aria-label="Keluar ke Dashboard"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 md:p-8 lg:p-10 overflow-y-auto">
            <div className="max-w-5xl mx-auto">{children}</div>
          </main>
        </div>
      </div>
    </>
  );
}