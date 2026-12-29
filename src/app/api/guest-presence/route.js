// File: src/app/api/guest-presence/route.js
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

const STALE_CLEANUP_MS = 2 * 60 * 1000; // Hapus record usang > 2 menit

export async function POST(request) {
  try {
    const rawText = await request.text();
    if (!rawText) {
      return NextResponse.json({ ok: false, error: 'Payload kosong' }, { status: 400 });
    }

    const body = JSON.parse(rawText);
    const guestId = typeof body.guestId === 'string' ? body.guestId.trim().slice(0, 100) : '';
    const action = body.action === 'leave' ? 'leave' : 'ping';
    const currentView = typeof body.currentView === 'string' ? body.currentView.slice(0, 50) : 'home';
    const sessionId =
      typeof body.sessionId === 'string' && body.sessionId.trim()
        ? body.sessionId.trim().slice(0, 100)
        : null;

    if (!guestId) {
      return NextResponse.json({ ok: false, error: 'guestId wajib diisi' }, { status: 400 });
    }

    if (action === 'leave') {
      await prisma.guestPresence.deleteMany({
        where: { id: guestId },
      });
      return NextResponse.json({ ok: true, status: 'left' });
    }

    const now = new Date();
    await prisma.guestPresence.upsert({
      where: { id: guestId },
      update: {
        currentView,
        sessionId,
        lastSeenAt: now,
      },
      create: {
        id: guestId,
        currentView,
        sessionId,
        lastSeenAt: now,
      },
    });

    await prisma.guestPresence.deleteMany({
      where: {
        lastSeenAt: { lt: new Date(now.getTime() - STALE_CLEANUP_MS) },
      },
    });

    return NextResponse.json({ ok: true, status: 'active' });
  } catch (error) {
    console.error('Error /api/guest-presence:', error);
    return NextResponse.json({ ok: false, error: 'Gagal memproses presence guest' }, { status: 500 });
  }
}