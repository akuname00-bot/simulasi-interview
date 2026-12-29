// File: src/actions/adminUserActions.js
'use server';

import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { getMeData } from './authActions';

async function verifyAdminAccess() {
  const auth = await getMeData();
  if (!auth?.ok || !auth?.user || auth.user.role !== 'ADMIN') {
    return { ok: false, error: 'Akses ditolak. Khusus Administrator.' };
  }
  return { ok: true, admin: auth.user };
}

// 1. AMBIL SEMUA DATA PENGGUNA
export async function getAllUsers() {
  try {
    const check = await verifyAdminAccess();
    if (!check.ok) return { ok: false, error: check.error };

    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        gender: true,
        phoneNumber: true,
        createdAt: true,
        _count: {
          select: { sessions: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { ok: true, users, currentAdminId: check.admin.id };
  } catch (error) {
    console.error('Error getAllUsers:', error);
    return { ok: false, error: 'Gagal memuat data pengguna.' };
  }
}

// 2. TAMBAH PENGGUNA BARU OLEH ADMIN
export async function createUserByAdmin({ email, username, password, role, gender, phoneNumber }) {
  try {
    const check = await verifyAdminAccess();
    if (!check.ok) return { ok: false, error: check.error };

    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanUsername = String(username || '').trim();
    const cleanRole = role === 'ADMIN' ? 'ADMIN' : 'USER';

    if (!cleanEmail || !cleanUsername) {
      return { ok: false, error: 'Email dan Username wajib diisi.' };
    }
    if (!password || password.length < 6) {
      return { ok: false, error: 'Password minimal terdiri dari 6 karakter.' };
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: cleanEmail }, { username: cleanUsername }],
      },
    });

    if (existing) {
      return { ok: false, error: 'Email atau Username sudah terdaftar.' };
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        email: cleanEmail,
        username: cleanUsername,
        password: hashedPassword,
        role: cleanRole,
        gender: gender || null,
        phoneNumber: phoneNumber?.trim() || null,
      },
    });

    return { ok: true };
  } catch (error) {
    console.error('Error createUserByAdmin:', error);
    return { ok: false, error: 'Gagal menambahkan pengguna baru.' };
  }
}

// 3. PERBARUI DATA PENGGUNA OLEH ADMIN
export async function updateUserByAdmin({ id, email, username, password, role, gender, phoneNumber }) {
  try {
    const check = await verifyAdminAccess();
    if (!check.ok) return { ok: false, error: check.error };

    if (!id) return { ok: false, error: 'ID pengguna tidak valid.' };

    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanUsername = String(username || '').trim();
    const cleanRole = role === 'ADMIN' ? 'ADMIN' : 'USER';

    if (!cleanEmail || !cleanUsername) {
      return { ok: false, error: 'Email dan Username wajib diisi.' };
    }

    if (id === check.admin.id && cleanRole !== 'ADMIN') {
      return { ok: false, error: 'Anda tidak dapat menurunkan peran akun Admin yang sedang digunakan.' };
    }

    const duplicate = await prisma.user.findFirst({
      where: {
        AND: [
          { NOT: { id } },
          { OR: [{ email: cleanEmail }, { username: cleanUsername }] },
        ],
      },
    });

    if (duplicate) {
      return { ok: false, error: 'Email atau Username sudah digunakan oleh akun lain.' };
    }

    const updateData = {
      email: cleanEmail,
      username: cleanUsername,
      role: cleanRole,
      gender: gender || null,
      phoneNumber: phoneNumber?.trim() || null,
    };

    if (password && password.trim().length > 0) {
      if (password.trim().length < 6) {
        return { ok: false, error: 'Password baru minimal terdiri dari 6 karakter.' };
      }
      updateData.password = await bcrypt.hash(password.trim(), 10);
    }

    await prisma.user.update({
      where: { id },
      data: updateData,
    });

    return { ok: true };
  } catch (error) {
    console.error('Error updateUserByAdmin:', error);
    return { ok: false, error: 'Gagal memperbarui data pengguna.' };
  }
}

// 4. HAPUS PENGGUNA OLEH ADMIN
export async function deleteUserByAdmin(id) {
  try {
    const check = await verifyAdminAccess();
    if (!check.ok) return { ok: false, error: check.error };

    if (!id) return { ok: false, error: 'ID pengguna tidak valid.' };
    if (id === check.admin.id) {
      return { ok: false, error: 'Anda tidak dapat menghapus akun Admin yang sedang aktif.' };
    }

    const userSessions = await prisma.interviewSession.findMany({
      where: { userId: id },
      select: { id: true },
    });
    const sessionIds = userSessions.map((s) => s.id);

    const operations = [];
    if (sessionIds.length > 0) {
      operations.push(prisma.message.deleteMany({ where: { sessionId: { in: sessionIds } } }));
      operations.push(prisma.interviewSession.deleteMany({ where: { userId: id } }));
    }
    operations.push(prisma.user.delete({ where: { id } }));

    await prisma.$transaction(operations);

    return { ok: true };
  } catch (error) {
    console.error('Error deleteUserByAdmin:', error);
    return { ok: false, error: 'Gagal menghapus pengguna.' };
  }
}