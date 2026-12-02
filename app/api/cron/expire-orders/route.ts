import { NextRequest, NextResponse } from 'next/server';
import { getSessionRole } from '@/lib/auth-server';
import { expireStaleOrdersOnServer } from '@/lib/expire-orders-server';

export const dynamic = 'force-dynamic';

function isAuthorizedRequest(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return true;
  const authHeader = req.headers.get('authorization') || '';
  if (authHeader === `Bearer ${cronSecret}`) return true;
  return getSessionRole(req) === 'ADMIN';
}

/**
 * Endpoint manual/cadangan. Pembatalan utama berjalan on-demand saat web dibuka
 * (lihat action `expire_check` di /api/verifikasi), tanpa Vercel Cron.
 */
async function handle(req: NextRequest) {
  if (!isAuthorizedRequest(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
  }
  const result = await expireStaleOrdersOnServer({ force: false, minIntervalMs: 15_000 });
  return NextResponse.json(result, { status: result.ok ? 200 : 500 });
}

export async function GET(req: NextRequest) {
  return handle(req);
}

export async function POST(req: NextRequest) {
  return handle(req);
}
