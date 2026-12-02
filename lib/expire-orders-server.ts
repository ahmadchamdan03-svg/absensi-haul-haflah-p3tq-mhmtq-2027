import { supabaseServer } from '@/lib/supabase/server';
import { buildExpireQuotaMessage, sendFonnteServerMessage } from '@/lib/whatsapp';
import { getOrderDeadlineMs } from '@/lib/kuota-config';

export interface ExpireSweepResult {
  ok: boolean;
  skipped?: boolean;
  checkedAt: string;
  expiredCount: number;
  results: Array<{
    id_pesanan: string;
    kode_santri: string;
    waSent: boolean;
    waReason?: string;
  }>;
  error?: string;
}

let lastSweepAt = 0;
let inFlightSweep: Promise<ExpireSweepResult> | null = null;

async function runSweep(): Promise<ExpireSweepResult> {
  const now = new Date();
  const nowMs = now.getTime();
  const nowIso = now.toISOString();

  const { data: candidates, error: queryErr } = await supabaseServer
    .from('pembelian_kuota')
    .select('id, id_pesanan, kode_santri, nama_wali, jumlah_kursi, status, bukti_url, uploaded_at, locked_until, created_at')
    .eq('status', 'MENUNGGU_PEMBAYARAN')
    .is('bukti_url', null)
    .is('uploaded_at', null);

  if (queryErr) {
    return { ok: false, checkedAt: nowIso, expiredCount: 0, results: [], error: queryErr.message };
  }

  const eligibleOrders = (candidates || []).filter((o) => getOrderDeadlineMs(o) <= nowMs);

  // Tidak ada yang kedaluwarsa: tidak menulis apa pun ke DB (tidak memicu event Realtime).
  if (eligibleOrders.length === 0) {
    return { ok: true, checkedAt: nowIso, expiredCount: 0, results: [] };
  }

  const santriCodes = Array.from(new Set(eligibleOrders.map((o) => o.kode_santri).filter(Boolean)));
  const santriMap = new Map<string, { nama: string; nama_wali: string; no_hp: string }>();
  if (santriCodes.length > 0) {
    const { data: santriRows } = await supabaseServer
      .from('peserta_santri')
      .select('kode, nama, nama_wali, no_hp')
      .in('kode', santriCodes);
    for (const s of santriRows || []) {
      if (s.kode) {
        santriMap.set(String(s.kode).toUpperCase(), {
          nama: s.nama || s.kode,
          nama_wali: s.nama_wali || 'Wali Santri',
          no_hp: s.no_hp || '',
        });
      }
    }
  }

  const results: ExpireSweepResult['results'] = [];

  for (const order of eligibleOrders) {
    // Update atomik: hanya satu pemanggil yang menang meski banyak tab membuka web bersamaan.
    const { data: updatedRow, error: updateErr } = await supabaseServer
      .from('pembelian_kuota')
      .update({
        status: 'BATAL / KEDALUWARSA',
        kategori_batal: 'KEDALUWARSA',
        alasan_batal: 'Melewati batas waktu 6 jam tanpa unggahan bukti transfer',
        refund_status: 'TIDAK_PERLU',
        dibatalkan_at: nowIso,
        dibatalkan_oleh: 'SYSTEM_AUTO',
        updated_at: nowIso,
      })
      .eq('id', order.id)
      .eq('status', 'MENUNGGU_PEMBAYARAN')
      .is('bukti_url', null)
      .is('uploaded_at', null)
      .select('id, id_pesanan, status')
      .maybeSingle();

    if (updateErr || !updatedRow) continue;

    const santriInfo = santriMap.get(String(order.kode_santri || '').toUpperCase());
    const idPesananLabel = order.id_pesanan || order.id;
    const namaWali = order.nama_wali || santriInfo?.nama_wali || 'Wali Santri';
    const namaSantri = santriInfo?.nama || order.kode_santri || 'Santri';

    const waRes = await sendFonnteServerMessage({
      target: santriInfo?.no_hp || '',
      message: buildExpireQuotaMessage({ namaWali, namaSantri, idPesanan: idPesananLabel }),
    });

    await supabaseServer.from('audit_log').insert({
      panitia_id: 'SYSTEM_AUTO',
      panitia_role: 'SYSTEM',
      aksi: 'KEDALUWARSA_KUOTA',
      tabel: 'pembelian_kuota',
      kode: order.kode_santri,
      nama: namaSantri,
      field: 'status',
      nilai_lama: 'MENUNGGU_PEMBAYARAN',
      nilai_baru: 'BATAL / KEDALUWARSA',
      detail: {
        id_pesanan: idPesananLabel,
        jumlah_kursi: order.jumlah_kursi,
        nama_wali: namaWali,
        wa_sent: waRes.ok,
        created_at: order.created_at,
        locked_until: order.locked_until,
      },
      catatan: `Pembatalan otomatis pesanan kuota melewati 6 jam tanpa bukti (ID: ${idPesananLabel})`,
      created_at: nowIso,
    });

    results.push({
      id_pesanan: idPesananLabel,
      kode_santri: order.kode_santri,
      waSent: waRes.ok,
      waReason: waRes.reason,
    });
  }

  return { ok: true, checkedAt: nowIso, expiredCount: results.length, results };
}

/**
 * Batalkan pesanan MENUNGGU_PEMBAYARAN yang melewati 6 jam tanpa bukti.
 * Dipicu oleh pengunjung aktif (bukan cron). Dilindungi cooldown dan deduplikasi.
 */
export async function expireStaleOrdersOnServer(
  { force = false, minIntervalMs = 30_000 }: { force?: boolean; minIntervalMs?: number } = {}
): Promise<ExpireSweepResult> {
  const nowMs = Date.now();
  if (inFlightSweep) return inFlightSweep;
  if (!force && nowMs - lastSweepAt < minIntervalMs) {
    return { ok: true, skipped: true, checkedAt: new Date(nowMs).toISOString(), expiredCount: 0, results: [] };
  }

  lastSweepAt = nowMs;
  inFlightSweep = runSweep()
    .catch((err: any) => ({
      ok: false,
      checkedAt: new Date().toISOString(),
      expiredCount: 0,
      results: [],
      error: err?.message || 'Gagal memeriksa pesanan kedaluwarsa',
    }))
    .finally(() => {
      inFlightSweep = null;
    });

  return inFlightSweep;
}
