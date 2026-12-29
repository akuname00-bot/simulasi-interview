// File: src/actions/adminActions.js
'use server';

import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET || 'secret-ai-key-123';

// Helper: Verifikasi Token & Role Admin
async function verifyAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;
  if (!token) return { isAuth: false, error: 'Tidak terotentikasi' };

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'ADMIN') return { isAuth: false, error: 'Akses ditolak. Bukan Admin.' };
    return { isAuth: true, userId: decoded.userId };
  } catch {
    return { isAuth: false, error: 'Token tidak valid' };
  }
}

// ==========================================
// MANAJEMEN JOB POSITION (POSISI / JOBDESK)
// ==========================================

export async function getAllJobPositions() {
  const auth = await verifyAdmin();
  if (!auth.isAuth) return { error: auth.error };

  try {
    const jobs = await prisma.jobPosition.findMany({
      include: {
        _count: {
          select: { questions: true, sessions: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    return { ok: true, jobs };
  } catch (error) {
    return { error: 'Gagal mengambil data posisi.' };
  }
}

export async function createJobPosition(data) {
  const auth = await verifyAdmin();
  if (!auth.isAuth) return { error: auth.error };

  try {
    const { title, description, keywords } = data;
    if (!title || !description) return { error: 'Judul dan Deskripsi wajib diisi.' };

    const job = await prisma.jobPosition.create({
      data: { title, description, keywords }
    });
    return { ok: true, job };
  } catch (error) {
    if (error.code === 'P2002') return { error: 'Posisi dengan nama tersebut sudah ada.' };
    return { error: 'Gagal membuat posisi baru.' };
  }
}

export async function updateJobPosition(data) {
  const auth = await verifyAdmin();
  if (!auth.isAuth) return { error: auth.error };

  try {
    const { id, title, description, keywords } = data;
    const job = await prisma.jobPosition.update({
      where: { id: parseInt(id) },
      data: { title, description, keywords }
    });
    return { ok: true, job };
  } catch (error) {
    return { error: 'Gagal mengupdate posisi.' };
  }
}

export async function deleteJobPosition(id) {
  const auth = await verifyAdmin();
  if (!auth.isAuth) return { error: auth.error };

  try {
    // Proteksi: Jangan hapus General Interview
    const job = await prisma.jobPosition.findUnique({ where: { id: parseInt(id) } });
    if (job?.title.toLowerCase().includes('general')) {
      return { error: 'Posisi General Interview tidak boleh dihapus.' };
    }

    await prisma.jobPosition.delete({ where: { id: parseInt(id) } });
    return { ok: true };
  } catch (error) {
    return { error: 'Gagal menghapus posisi.' };
  }
}

// ==========================================
// MANAJEMEN QUESTION BANK (BANK PERTANYAAN)
// ==========================================

export async function getQuestionsByJob(jobId) {
  const auth = await verifyAdmin();
  if (!auth.isAuth) return { error: auth.error };

  try {
    const questions = await prisma.questionBank.findMany({
      where: { jobPositionId: parseInt(jobId) },
      orderBy: { orderNumber: 'asc' }
    });
    return { ok: true, questions };
  } catch (error) {
    return { error: 'Gagal mengambil pertanyaan.' };
  }
}

export async function createQuestion(data) {
  const auth = await verifyAdmin();
  if (!auth.isAuth) return { error: auth.error };

  try {
    const { jobPositionId, questionText, hrdIndicator, orderNumber } = data;
    if (!jobPositionId || !questionText || !hrdIndicator) {
      return { error: 'Semua kolom wajib diisi.' };
    }

    const q = await prisma.questionBank.create({
      data: {
        jobPositionId: parseInt(jobPositionId),
        questionText,
        hrdIndicator,
        orderNumber: parseInt(orderNumber) || 1
      }
    });
    return { ok: true, question: q };
  } catch (error) {
    return { error: 'Gagal menambahkan pertanyaan.' };
  }
}

export async function updateQuestion(data) {
  const auth = await verifyAdmin();
  if (!auth.isAuth) return { error: auth.error };

  try {
    const { id, questionText, hrdIndicator, orderNumber } = data;
    const q = await prisma.questionBank.update({
      where: { id: parseInt(id) },
      data: {
        questionText,
        hrdIndicator,
        orderNumber: parseInt(orderNumber)
      }
    });
    return { ok: true, question: q };
  } catch (error) {
    return { error: 'Gagal mengupdate pertanyaan.' };
  }
}

export async function deleteQuestion(id) {
  const auth = await verifyAdmin();
  if (!auth.isAuth) return { error: auth.error };

  try {
    await prisma.questionBank.delete({ where: { id: parseInt(id) } });
    return { ok: true };
  } catch (error) {
    return { error: 'Gagal menghapus pertanyaan.' };
  }
}