// File: src/actions/adminDashboardActions.js
'use server';

import prisma from '@/lib/prisma';
import { getMeData } from '@/actions/authActions';
import { AI_PROVIDER_CONFIG } from '@/lib/openrouter';

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

async function requireAdmin() {
  const auth = await getMeData();
  if (!auth.ok || !auth.user || auth.user.role !== 'ADMIN') {
    return { ok: false, error: 'Akses ditolak. Khusus Administrator.' };
  }
  return { ok: true, user: auth.user };
}

function toWibDateKey(dateInput) {
  const d = new Date(dateInput);
  const wibTime = new Date(d.getTime() + WIB_OFFSET_MS);
  return wibTime.toISOString().slice(0, 10); // YYYY-MM-DD
}

function buildRecentWibDateKeys(days = 7) {
  const safeDays = [7, 14, 30].includes(Number(days)) ? Number(days) : 7;
  const wibMidnight = new Date(Date.now() + WIB_OFFSET_MS);
  wibMidnight.setUTCHours(0, 0, 0, 0);

  const keys = [];
  for (let i = safeDays - 1; i >= 0; i--) {
    const target = new Date(wibMidnight.getTime() - i * 24 * 60 * 60 * 1000);
    keys.push(target.toISOString().slice(0, 10));
  }
  return keys;
}

function formatShortDateLabel(dateKey) {
  const [, month, day] = dateKey.split('-').map(Number);
  return `${String(day).padStart(2, '0')} ${SHORT_MONTHS[month - 1]}`;
}

function formatFullDateLabel(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return `${String(day).padStart(2, '0')} ${SHORT_MONTHS[month - 1]} ${year}`;
}

function getQueryStartDate(days) {
  return new Date(Date.now() - (days + 1) * 24 * 60 * 60 * 1000);
}

// 1. DATA DASHBOARD HRD (Pengguna, User Aktif, Guest Aktif Real-Time, Guest Mulai Simulasi, & Grafik Harian)
export async function getAdminDashboardStats(rangeDays = 7) {
  const guard = await requireAdmin();
  if (!guard.ok) return { ok: false, error: guard.error };

  try {
    const days = [7, 14, 30].includes(Number(rangeDays)) ? Number(rangeDays) : 7;
    const now = new Date();
    const activeWindow = new Date(now.getTime() - 15 * 60 * 1000); // akun login aktif <= 15 menit
    const activeInterviewWindow = new Date(now.getTime() - 30 * 60 * 1000); // sesi wawancara akun terdaftar <= 30 menit
    const guestActiveWindow = new Date(now.getTime() - 30 * 1000); // heartbeat guest aktif <= 30 detik terakhir
    const startDate = getQueryStartDate(days);

    // Bersihkan presence guest yang sudah kedaluwarsa (> 30 detik tidak aktif)
    await prisma.guestPresence.deleteMany({
      where: {
        lastSeenAt: { lt: guestActiveWindow },
      },
    });

    const [
      totalUsers,
      totalAdmins,
      activeAuthSessions,
      activeRegisteredInterviews,
      activeGuestPresences,
      totalGuestSimulations,
      completedGuestSimulations,
      recentAuthSessions,
      recentInterviews,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'ADMIN' } }),
      prisma.authSession.findMany({
        where: {
          expiresAt: { gt: now },
        },
        select: {
          userId: true,
          lastActiveAt: true,
        },
      }),
      prisma.interviewSession.findMany({
        where: {
          userId: { not: null },
          status: 'IN_PROGRESS',
          OR: [
            { updatedAt: { gte: activeInterviewWindow } },
            { messages: { some: { createdAt: { gte: activeInterviewWindow } } } },
          ],
        },
        select: {
          id: true,
          userId: true,
        },
      }),
      prisma.guestPresence.findMany({
        where: {
          lastSeenAt: { gte: guestActiveWindow },
        },
        select: {
          id: true,
          currentView: true,
          sessionId: true,
        },
      }),
      prisma.interviewSession.count({
        where: { userId: null },
      }),
      prisma.interviewSession.count({
        where: { userId: null, status: 'COMPLETED' },
      }),
      prisma.authSession.findMany({
        where: {
          OR: [
            { createdAt: { gte: startDate } },
            { lastActiveAt: { gte: startDate } },
          ],
        },
        select: {
          userId: true,
          createdAt: true,
          lastActiveAt: true,
        },
      }),
      prisma.interviewSession.findMany({
        where: {
          createdAt: { gte: startDate },
        },
        select: {
          id: true,
          userId: true,
          createdAt: true,
        },
      }),
    ]);

    // Hitung user terdaftar yang sedang aktif saat ini
    const activeRegisteredUserIds = new Set();
    const activeLoggedInUserIds = new Set();

    activeAuthSessions.forEach((s) => {
      activeLoggedInUserIds.add(s.userId);
      if (new Date(s.lastActiveAt) >= activeWindow) {
        activeRegisteredUserIds.add(s.userId);
      }
    });

    activeRegisteredInterviews.forEach((iv) => {
      if (iv.userId) activeRegisteredUserIds.add(iv.userId);
    });

    const activeUsersNow = activeRegisteredUserIds.size;
    const activeUserInterviewsNow = activeRegisteredInterviews.length;

    // Hitung guest aktif secara akurat dari heartbeat real-time (GuestPresence)
    const activeGuestsNow = activeGuestPresences.length;
    const activeGuestsInInterview = activeGuestPresences.filter(
      (g) => g.currentView === 'interview'
    ).length;

    // Susun grafik jumlah user unik (terdaftar & guest) yang menggunakan sistem setiap harinya
    const dateKeys = buildRecentWibDateKeys(days);
    const todayKey = dateKeys[dateKeys.length - 1];
    const dailyUserSets = new Map();
    const dailySessionCounts = new Map();
    const dailyGuestStartCounts = new Map();

    dateKeys.forEach((key) => {
      dailyUserSets.set(key, new Set());
      dailySessionCounts.set(key, 0);
      dailyGuestStartCounts.set(key, 0);
    });

    recentAuthSessions.forEach((s) => {
      const createdKey = toWibDateKey(s.createdAt);
      const lastKey = toWibDateKey(s.lastActiveAt);
      if (dailyUserSets.has(createdKey)) {
        dailyUserSets.get(createdKey).add(`user:${s.userId}`);
      }
      if (dailyUserSets.has(lastKey)) {
        dailyUserSets.get(lastKey).add(`user:${s.userId}`);
      }
    });

    recentInterviews.forEach((iv) => {
      const key = toWibDateKey(iv.createdAt);
      if (dailyUserSets.has(key)) {
        const actorKey = iv.userId ? `user:${iv.userId}` : `guest:${iv.id}`;
        dailyUserSets.get(key).add(actorKey);
        dailySessionCounts.set(key, (dailySessionCounts.get(key) || 0) + 1);
        if (!iv.userId) {
          dailyGuestStartCounts.set(key, (dailyGuestStartCounts.get(key) || 0) + 1);
        }
      }
    });

    const dailyUsersChart = dateKeys.map((key) => {
      const count = dailyUserSets.get(key)?.size || 0;
      const interviews = dailySessionCounts.get(key) || 0;
      const guestStarts = dailyGuestStartCounts.get(key) || 0;
      return {
        dateKey: key,
        label: formatShortDateLabel(key),
        fullDate: formatFullDateLabel(key),
        value: count,
        isToday: key === todayKey,
        meta: `${interviews} sesi simulasi · ${guestStarts} guest`,
      };
    });

    return {
      ok: true,
      summary: {
        totalUsers,
        totalCandidates: totalUsers - totalAdmins,
        totalAdmins,
        activeUsersNow,
        activeLoggedInUsers: activeLoggedInUserIds.size,
        activeLoginDevices: activeAuthSessions.length,
        activeUserInterviewsNow,
        activeGuestsNow,
        activeGuestsInInterview,
        totalGuestSimulations,
        todayGuestSimulations: dailyGuestStartCounts.get(todayKey) || 0,
        completedGuestSimulations,
        todayActiveUsers: dailyUserSets.get(todayKey)?.size || 0,
      },
      dailyUsersChart,
      updatedAt: now.toISOString(),
    };
  } catch (error) {
    console.error('Error getAdminDashboardStats:', error);
    return { ok: false, error: 'Gagal memuat statistik dashboard admin.' };
  }
}

// 2. DATA MONITORING MODEL AI (API Aktif, Total Perintah, Grafik Harian, & Log Terbaru)
export async function getAdminAiStats(rangeDays = 7) {
  const guard = await requireAdmin();
  if (!guard.ok) return { ok: false, error: guard.error };

  try {
    const days = [7, 14, 30].includes(Number(rangeDays)) ? Number(rangeDays) : 7;
    const now = new Date();
    const startDate = getQueryStartDate(days);
    const dateKeys = buildRecentWibDateKeys(days);
    const todayKey = dateKeys[dateKeys.length - 1];

    const [
      totalCommands,
      successCommands,
      failedCommands,
      avgLatencyAgg,
      recentRangeLogs,
      modelGroupStats,
      taskGroupStats,
      latestSuccessLog,
      recentLogs,
    ] = await Promise.all([
      prisma.aiUsageLog.count(),
      prisma.aiUsageLog.count({ where: { status: 'SUCCESS' } }),
      prisma.aiUsageLog.count({ where: { status: 'FAILED' } }),
      prisma.aiUsageLog.aggregate({
        where: { status: 'SUCCESS', latencyMs: { not: null } },
        _avg: { latencyMs: true },
      }),
      prisma.aiUsageLog.findMany({
        where: { createdAt: { gte: startDate } },
        select: {
          status: true,
          createdAt: true,
        },
      }),
      prisma.aiUsageLog.groupBy({
        by: ['modelName', 'status'],
        _count: { _all: true },
        _avg: { latencyMs: true },
      }),
      prisma.aiUsageLog.groupBy({
        by: ['taskType'],
        _count: { _all: true },
      }),
      prisma.aiUsageLog.findFirst({
        where: { status: 'SUCCESS' },
        orderBy: { createdAt: 'desc' },
        select: {
          modelName: true,
          latencyMs: true,
          createdAt: true,
        },
      }),
      prisma.aiUsageLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          provider: true,
          modelName: true,
          taskType: true,
          status: true,
          latencyMs: true,
          createdAt: true,
        },
      }),
    ]);

    const dailyMap = new Map();
    dateKeys.forEach((key) => {
      dailyMap.set(key, { total: 0, success: 0, failed: 0 });
    });

    recentRangeLogs.forEach((log) => {
      const key = toWibDateKey(log.createdAt);
      if (dailyMap.has(key)) {
        const entry = dailyMap.get(key);
        entry.total += 1;
        if (log.status === 'SUCCESS') entry.success += 1;
        else entry.failed += 1;
      }
    });

    const dailyCommandsChart = dateKeys.map((key) => {
      const entry = dailyMap.get(key) || { total: 0, success: 0, failed: 0 };
      return {
        dateKey: key,
        label: formatShortDateLabel(key),
        fullDate: formatFullDateLabel(key),
        value: entry.total,
        success: entry.success,
        failed: entry.failed,
        isToday: key === todayKey,
        meta: `${entry.success} sukses · ${entry.failed} gagal`,
      };
    });

    const perModelMap = new Map();
    AI_PROVIDER_CONFIG.fallbackModels.forEach((modelName, index) => {
      perModelMap.set(modelName, {
        modelName,
        priority: index + 1,
        isPrimary: index === 0,
        totalRequests: 0,
        successRequests: 0,
        failedRequests: 0,
        avgLatencyMs: null,
      });
    });

    modelGroupStats.forEach((row) => {
      if (!perModelMap.has(row.modelName)) {
        perModelMap.set(row.modelName, {
          modelName: row.modelName,
          priority: 99,
          isPrimary: false,
          totalRequests: 0,
          successRequests: 0,
          failedRequests: 0,
          avgLatencyMs: null,
        });
      }
      const item = perModelMap.get(row.modelName);
      item.totalRequests += row._count._all;
      if (row.status === 'SUCCESS') {
        item.successRequests += row._count._all;
        item.avgLatencyMs = row._avg.latencyMs ? Math.round(row._avg.latencyMs) : null;
      } else {
        item.failedRequests += row._count._all;
      }
    });

    const modelsSummary = Array.from(perModelMap.values()).sort((a, b) => a.priority - b.priority);

    const taskBreakdown = {
      INTERVIEW_TURN: 0,
      SESSION_CLOSING: 0,
      FINAL_EVALUATION: 0,
    };
    taskGroupStats.forEach((t) => {
      taskBreakdown[t.taskType] = t._count._all;
    });

    const rawKey = process.env.OPENROUTER_API_KEY || '';
    const isApiKeyConfigured = Boolean(rawKey.trim());
    const maskedApiKey = isApiKeyConfigured
      ? `${rawKey.slice(0, 6)}••••••${rawKey.slice(-4)}`
      : 'Belum dikonfigurasi';

    const successRate =
      totalCommands > 0 ? Math.round((successCommands / totalCommands) * 100) : 100;

    return {
      ok: true,
      apiConfig: {
        provider: AI_PROVIDER_CONFIG.provider,
        baseUrl: AI_PROVIDER_CONFIG.baseUrl,
        isApiKeyConfigured,
        maskedApiKey,
        primaryModel: AI_PROVIDER_CONFIG.primaryModel,
        activeModelNow: latestSuccessLog?.modelName || AI_PROVIDER_CONFIG.primaryModel,
        lastActiveAt: latestSuccessLog?.createdAt ? latestSuccessLog.createdAt.toISOString() : null,
      },
      summary: {
        totalCommands,
        todayCommands: dailyMap.get(todayKey)?.total || 0,
        successCommands,
        failedCommands,
        successRate,
        avgLatencyMs: avgLatencyAgg._avg.latencyMs ? Math.round(avgLatencyAgg._avg.latencyMs) : 0,
        taskBreakdown,
      },
      modelsSummary,
      dailyCommandsChart,
      recentLogs: recentLogs.map((l) => ({
        ...l,
        createdAt: l.createdAt.toISOString(),
      })),
      updatedAt: now.toISOString(),
    };
  } catch (error) {
    console.error('Error getAdminAiStats:', error);
    return { ok: false, error: 'Gagal memuat statistik Model AI.' };
  }
}