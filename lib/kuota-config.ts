/**
 * Konfigurasi terpusat kuota tambahan: pagu dinamis, status pesanan aktif,
 * dan pemicu pembatalan otomatis 6 jam berbasis pengunjung aktif (tanpa cron).
 */

export const DEFAULT_PAGU_KUOTA = 300;
export const HARGA_KURSI_TAMBAHAN = 75000;
export const EXPIRE_AFTER_MS = 6 * 60 * 60 * 1000;
export const PAGU_CONFIG_KEY = 'kuota_tambahan_pagu';
export const SWITCH_CONFIG_KEY = 'kuota_tambahan_status';

export const ACTIVE_ORDER_STATUSES = [
  'DIVERIFIKASI',
  'DITERIMA',
  'MENUNGGU_VERIFIKASI',
  'MENUNGGU_PEMBAYARAN',
] as const;

export function parsePaguFromConfig(val: unknown): number {
  let num: number = NaN;
  if (val && typeof val === 'object' && 'total' in (val as Record<string, unknown>)) {
    num = Number((val as Record<string, unknown>).total);
  } else if (typeof val === 'number') {
    num = val;
  } else if (typeof val === 'string' && val.trim() !== '') {
    num = Number(val);
  }
  if (!Number.isFinite(num)) return DEFAULT_PAGU_KUOTA;
  return Math.max(0, Math.floor(num));
}

export function parseSwitchFromConfig(val: unknown): boolean {
  if (val && typeof val === 'object') {
    return Boolean((val as Record<string, unknown>).aktif);
  }
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') return val.trim().toLowerCase() === 'true';
  return false;
}

export function getOrderDeadlineMs(order: any): number {
  if (order?.locked_until) {
    const t = new Date(order.locked_until).getTime();
    if (Number.isFinite(t)) return t;
  }
  const created = order?.created_at ? new Date(order.created_at).getTime() : NaN;
  return Number.isFinite(created) ? created + EXPIRE_AFTER_MS : Number.POSITIVE_INFINITY;
}

function hasProof(order: any): boolean {
  return Boolean((order?.bukti_url && String(order.bukti_url).trim() !== '') || order?.uploaded_at);
}

/** Pesanan menunggu yang masih "mengunci" kursi pagu. */
export function isOrderPendingActive(order: any, nowMs: number = Date.now()): boolean {
  const status = String(order?.status || '').toUpperCase();
  if (status === 'MENUNGGU_VERIFIKASI') return true;
  if (status === 'MENUNGGU_PEMBAYARAN') {
    if (hasProof(order)) return true;
    return getOrderDeadlineMs(order) > nowMs;
  }
  return false;
}

export function isOrderVerified(order: any): boolean {
  const status = String(order?.status || '').toUpperCase();
  return status === 'DIVERIFIKASI' || status === 'DITERIMA';
}

export interface PaguStats {
  paguTotal: number;
  terverifikasi: number;
  sedangDikunci: number;
  menungguVerifikasiKursi: number;
  menungguPembayaranKursi: number;
  totalTerisi: number;
  sisaBebas: number;
}

export function computePaguStats(orders: any[], paguTotal: number, nowMs: number = Date.now()): PaguStats {
  let terverifikasi = 0;
  let menungguVerifikasiKursi = 0;
  let menungguPembayaranKursi = 0;

  for (const o of orders || []) {
    const kursi = Number(o?.jumlah_kursi || o?.jumlah || 0);
    if (isOrderVerified(o)) {
      terverifikasi += kursi;
      continue;
    }
    if (!isOrderPendingActive(o, nowMs)) continue;
    if (String(o?.status || '').toUpperCase() === 'MENUNGGU_VERIFIKASI') {
      menungguVerifikasiKursi += kursi;
    } else {
      menungguPembayaranKursi += kursi;
    }
  }

  const sedangDikunci = menungguVerifikasiKursi + menungguPembayaranKursi;
  const totalTerisi = terverifikasi + sedangDikunci;
  return {
    paguTotal,
    terverifikasi,
    sedangDikunci,
    menungguVerifikasiKursi,
    menungguPembayaranKursi,
    totalTerisi,
    sisaBebas: Math.max(0, paguTotal - totalTerisi),
  };
}

let lastClientExpireTriggerAt = 0;
let clientExpireInFlight: Promise<number> | null = null;

/**
 * Pemicu ringan pembatalan otomatis dari browser (wali atau panitia).
 * Dibatasi minimal 60 detik per tab agar tidak membebani server.
 * Tidak pernah melempar error ke UI.
 */
export function triggerClientExpireCheck(options: { force?: boolean } = {}): Promise<number> {
  if (typeof window === 'undefined') return Promise.resolve(0);
  const now = Date.now();
  if (!options.force && now - lastClientExpireTriggerAt < 60_000) {
    return clientExpireInFlight || Promise.resolve(0);
  }
  if (clientExpireInFlight) return clientExpireInFlight;
  lastClientExpireTriggerAt = now;

  clientExpireInFlight = fetch('/api/verifikasi', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'expire_check', force: Boolean(options.force) }),
  })
    .then(async (res) => {
      const json = await res.json().catch(() => null);
      return Number(json?.expiredCount || 0);
    })
    .catch(() => 0)
    .finally(() => {
      clientExpireInFlight = null;
    });

  return clientExpireInFlight;
}
