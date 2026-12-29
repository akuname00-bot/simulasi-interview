// File: src/actions/authActions.js
'use server';

import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies, headers } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET || 'secret-ai-key-123';
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari
const SESSION_MAX_AGE_SEC = 7 * 24 * 60 * 60;

function parseUserAgent(ua = '') {
  const raw = String(ua || '');

  // Deteksi Sistem Operasi
  let os = 'OS Tidak Dikenal';
  if (/windows nt/i.test(raw)) os = 'Windows';
  else if (/android/i.test(raw)) os = 'Android';
  else if (/iphone/i.test(raw)) os = 'iOS';
  else if (/ipad/i.test(raw)) os = 'iPadOS';
  else if (/mac os x|macintosh/i.test(raw)) os = 'macOS';
  else if (/linux/i.test(raw)) os = 'Linux';

  // Deteksi Browser
  let browser = 'Browser Tidak Dikenal';
  if (/edg\//i.test(raw)) browser = 'Microsoft Edge';
  else if (/opr\/|opera/i.test(raw)) browser = 'Opera';
  else if (/firefox|fxios/i.test(raw)) browser = 'Firefox';
  else if (/chrome|crios/i.test(raw) && !/edg\//i.test(raw)) browser = 'Google Chrome';
  else if (/safari/i.test(raw) && !/chrome|crios/i.test(raw)) browser = 'Safari';

  // Deteksi Tipe Perangkat
  let deviceType = 'desktop';
  let deviceLabel = 'Desktop';
  if (/ipad|tablet/i.test(raw)) {
    deviceType = 'tablet';
    deviceLabel = 'Tablet';
  } else if (/mobile|iphone|android/i.test(raw)) {
    deviceType = 'mobile';
    deviceLabel = 'Smartphone';
  }

  return {
    os,
    browser,
    deviceType,
    deviceName: `${deviceLabel} (${os})`,
  };
}

async function getRequestClientInfo() {
  try {
    const headerStore = await headers();
    const userAgent = headerStore.get('user-agent') || '';
    const forwardedFor = headerStore.get('x-forwarded-for');
    const realIp = headerStore.get('x-real-ip');
    const rawIp = forwardedFor ? forwardedFor.split(',')[0].trim() : realIp || 'Lokal';
    const ipAddress = rawIp === '::1' ? '127.0.0.1' : rawIp;
    const parsed = parseUserAgent(userAgent);
    return { ...parsed, userAgent, ipAddress };
  } catch {
    return {
      os: 'OS Tidak Dikenal',
      browser: 'Browser Tidak Dikenal',
      deviceType: 'desktop',
      deviceName: 'Perangkat Web',
      userAgent: '',
      ipAddress: 'Lokal',
    };
  }
}

async function issueAuthSessionAndCookie(user) {
  const clientInfo = await getRequestClientInfo();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  const authSession = await prisma.authSession.create({
    data: {
      userId: user.id,
      deviceName: clientInfo.deviceName,
      deviceType: clientInfo.deviceType,
      browser: clientInfo.browser,
      os: clientInfo.os,
      userAgent: clientInfo.userAgent || null,
      ipAddress: clientInfo.ipAddress || null,
      expiresAt,
    },
  });

  const token = jwt.sign(
    { userId: user.id, role: user.role, sessionId: authSession.id },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  try {
    const cookieStore = await cookies();
    cookieStore.set('auth_token', token, {
      httpOnly: true,
      path: '/',
      maxAge: SESSION_MAX_AGE_SEC,
      sameSite: 'lax',
    });
  } catch {}

  return authSession;
}

async function verifyCurrentAuth() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;
  if (!token) return { ok: false, error: 'Tidak terotentikasi' };

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user) return { ok: false, error: 'User tidak ditemukan' };

    let currentSessionId = decoded.sessionId || null;

    if (currentSessionId) {
      const existingSession = await prisma.authSession.findUnique({
        where: { id: currentSessionId },
      });

      const isExpired = existingSession && existingSession.expiresAt < new Date();
      if (!existingSession || existingSession.userId !== user.id || isExpired) {
        if (existingSession && isExpired) {
          await prisma.authSession.deleteMany({ where: { id: existingSession.id } });
        }
        try {
          cookieStore.delete('auth_token');
        } catch {}
        return { ok: false, error: 'Sesi Anda telah berakhir atau diakhiri dari perangkat lain.' };
      }

      // Perbarui waktu aktif terakhir jika selisih lebih dari 2 menit
      if (Date.now() - new Date(existingSession.lastActiveAt).getTime() > 2 * 60 * 1000) {
        await prisma.authSession.update({
          where: { id: existingSession.id },
          data: { lastActiveAt: new Date() },
        });
      }
    } else {
      // Migrasi otomatis bagi cookie lama yang belum memiliki sessionId
      const newSession = await issueAuthSessionAndCookie(user);
      currentSessionId = newSession.id;
    }

    return { ok: true, user, sessionId: currentSessionId };
  } catch {
    return { ok: false, error: 'Sesi tidak valid' };
  }
}

export async function registerUser(data) {
  try {
    const { email, username, password } = data;
    if (!email || !username || !password) return { error: 'Semua kolom harus diisi' };

    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email: email }, { username: username }] },
    });

    if (existingUser) return { error: 'Email atau Username sudah digunakan' };

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        email: email,
        username: username,
        password: hashedPassword,
        role: 'USER',
      },
    });

    await issueAuthSessionAndCookie(user);

    return { ok: true, user: { id: user.id, username: user.username, role: user.role } };
  } catch (error) {
    console.error(error);
    return { error: 'Gagal melakukan registrasi' };
  }
}

export async function loginUser(data) {
  try {
    const { email, password } = data;
    if (!email || !password) return { error: 'Email/Username dan password wajib diisi' };

    const user = await prisma.user.findFirst({
      where: { OR: [{ email: email }, { username: email }] },
    });

    if (!user) return { error: 'Email/Username atau password salah' };

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return { error: 'Email/Username atau password salah' };

    await issueAuthSessionAndCookie(user);

    return {
      ok: true,
      user: { id: user.id, username: user.username, email: user.email, role: user.role },
      redirectTo: null,
    };
  } catch (error) {
    console.error(error);
    return { error: 'Gagal melakukan login' };
  }
}

export async function logoutUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;

  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      if (decoded?.sessionId) {
        await prisma.authSession.deleteMany({
          where: { id: decoded.sessionId, userId: decoded.userId },
        });
      }
    } catch {}
  }

  cookieStore.delete('auth_token');
  return { ok: true };
}

export async function getMeData() {
  const auth = await verifyCurrentAuth();
  if (!auth.ok) return { ok: false, error: auth.error };

  const { user } = auth;
  return {
    ok: true,
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      gender: user.gender,
      phoneNumber: user.phoneNumber,
      role: user.role,
    },
  };
}

export async function updateProfileData(data) {
  const auth = await verifyCurrentAuth();
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    const { gender, phoneNumber, password } = data;
    const updateData = { gender: gender || null, phoneNumber };

    if (password && password.trim() !== '') {
      updateData.password = await bcrypt.hash(password, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { id: auth.user.id },
      data: updateData,
    });

    return {
      ok: true,
      user: { gender: updatedUser.gender, phoneNumber: updatedUser.phoneNumber },
    };
  } catch (error) {
    console.error(error);
    return { ok: false, error: 'Gagal mengupdate profil' };
  }
}

export async function getActiveSessions() {
  const auth = await verifyCurrentAuth();
  if (!auth.ok) return { ok: false, error: auth.error, unauthenticated: true };

  try {
    // Bersihkan sesi yang sudah kedaluwarsa milik pengguna ini
    await prisma.authSession.deleteMany({
      where: {
        userId: auth.user.id,
        expiresAt: { lt: new Date() },
      },
    });

    const rows = await prisma.authSession.findMany({
      where: { userId: auth.user.id },
      orderBy: { lastActiveAt: 'desc' },
    });

    const sessions = rows
      .map((s) => ({
        id: s.id,
        deviceName: s.deviceName,
        deviceType: s.deviceType,
        browser: s.browser,
        os: s.os,
        ipAddress: s.ipAddress || 'Tidak diketahui',
        lastActiveAt: s.lastActiveAt.toISOString(),
        createdAt: s.createdAt.toISOString(),
        isCurrent: s.id === auth.sessionId,
      }))
      .sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent));

    return { ok: true, sessions };
  } catch (error) {
    console.error('Error getActiveSessions:', error);
    return { ok: false, error: 'Gagal memuat daftar sesi aktif.' };
  }
}

export async function revokeActiveSession(targetSessionId) {
  const auth = await verifyCurrentAuth();
  if (!auth.ok) return { ok: false, error: auth.error, unauthenticated: true };

  if (!targetSessionId) return { ok: false, error: 'ID sesi tidak valid.' };

  try {
    await prisma.authSession.deleteMany({
      where: {
        id: targetSessionId,
        userId: auth.user.id,
      },
    });

    const loggedOutCurrent = targetSessionId === auth.sessionId;
    if (loggedOutCurrent) {
      const cookieStore = await cookies();
      cookieStore.delete('auth_token');
    }

    return { ok: true, loggedOutCurrent };
  } catch (error) {
    console.error('Error revokeActiveSession:', error);
    return { ok: false, error: 'Gagal mengakhiri sesi.' };
  }
}

export async function revokeOtherActiveSessions() {
  const auth = await verifyCurrentAuth();
  if (!auth.ok) return { ok: false, error: auth.error, unauthenticated: true };

  try {
    const result = await prisma.authSession.deleteMany({
      where: {
        userId: auth.user.id,
        id: { not: auth.sessionId },
      },
    });

    return { ok: true, revokedCount: result.count };
  } catch (error) {
    console.error('Error revokeOtherActiveSessions:', error);
    return { ok: false, error: 'Gagal mengakhiri sesi lainnya.' };
  }
}