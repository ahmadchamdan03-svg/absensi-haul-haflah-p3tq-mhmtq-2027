import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { getSessionRole } from '@/lib/auth-server';
import {
  buildCancelVerifiedQuotaMessage,
  buildRefundCompletedMessage,
  buildRejectQuotaMessage,
  sendFonnteServerMessage,
} from '@/lib/whatsapp';
import { expireStaleOrdersOnServer } from '@/lib/expire-orders-server';
import {
  HARGA_KURSI_TAMBAHAN,
  PAGU_CONFIG_KEY,
  parsePaguFromConfig,
} from '@/lib/kuota-config';
import { calculateKuotaDasarSantri } from '@/lib/types';

async function recalculateSantriExtraQuota(kodeSantri: string, nowIso: string): Promise<number> {
  const cleanKode = String(kodeSantri || '').toUpperCase().trim();
  const { data: verifiedRows } = await supabaseServer
    .from('pembelian_kuota')
    .select('jumlah_kursi')
    .eq('kode_santri', cleanKode)
    .in('status', ['DIVERIFIKASI', 'DITERIMA']);

  const newTambah = (verifiedRows || []).reduce((sum, r) => sum + Number(r.jumlah_kursi || 0), 0);

  const { error: updateSantriErr } = await supabaseServer
    .from('peserta_santri')
    .update({
      kuota_tambahan: newTambah,
      updated_at: nowIso,
    })
    .eq('kode', cleanKode);

  if (updateSantriErr) {
    throw new Error(`Gagal update kuota santri: ${updateSantriErr.message}`);
  }

  return newTambah;
}

async function findOrderByTargetId(targetId: string, columns: string) {
  let { data: orderRow, error: orderFetchErr } = await supabaseServer
    .from('pembelian_kuota')
    .select(columns)
    .eq('id_pesanan', targetId)
    .maybeSingle();

  if (!orderRow && !orderFetchErr) {
    const fallbackRes = await supabaseServer
      .from('pembelian_kuota')
      .select(columns)
      .eq('id', targetId)
      .maybeSingle();
    orderRow = fallbackRes.data;
    orderFetchErr = fallbackRes.error;
  }

  return { orderRow: orderRow as Record<string, any> | null, orderFetchErr };
}

function generateOrderId(): string {
  return `KT-${Math.floor(10000 + Math.random() * 90000)}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action || 'verify';

    // 0. PUBLIC/ADMIN ON-DEMAND EXPIRE CHECK (Pembatalan otomatis > 6 jam tanpa Vercel Cron)
    if (action === 'expire_check') {
      const result = await expireStaleOrdersOnServer({
        force: Boolean(body.force),
        minIntervalMs: 30_000,
      });
      return NextResponse.json(result, { status: result.ok ? 200 : 500 });
    }

    // 1. PUBLIC ORDER ATOMIK (Wali memesan kuota tambahan via /beli/[token])
    if (action === 'order_public') {
      const { newOrder } = body;
      const kodeSantri = String(newOrder?.kode_santri || '').toUpperCase().trim();
      const jumlahKursi = Number(newOrder?.jumlah_kursi || newOrder?.jumlah || 0);
      const namaWali = String(newOrder?.nama_wali || 'Wali Santri').trim();

      if (!kodeSantri || !Number.isInteger(jumlahKursi) || jumlahKursi <= 0) {
        return NextResponse.json(
          { ok: false, error: 'Data pesanan tidak valid atau kode santri kosong.' },
          { status: 400 }
        );
      }

      // Bersihkan dulu order > 6 jam yang belum upload bukti agar pagu akurat sebelum cek slot
      await expireStaleOrdersOnServer({ force: true, minIntervalMs: 0 });

      let orderId = String(newOrder?.id_pesanan || newOrder?.id || generateOrderId()).trim();
      let rpcData: any = null;
      let rpcErr: any = null;

      for (let attempt = 0; attempt < 2; attempt++) {
        const res = await supabaseServer.rpc('lock_kuota_order_atomic', {
          p_id: orderId,
          p_kode_santri: kodeSantri,
          p_nama_wali: namaWali,
          p_jumlah: jumlahKursi,
          p_harga: HARGA_KURSI_TAMBAHAN,
        });
        rpcData = res.data;
        rpcErr = res.error;
        if (!rpcErr || rpcErr.code !== '23505') break;
        orderId = generateOrderId();
      }

      if (rpcErr) {
        console.error('[API Verifikasi] Error RPC lock_kuota_order_atomic:', rpcErr);
        return NextResponse.json(
          { ok: false, error: `Gagal mengunci pesanan: ${rpcErr.message}` },
          { status: 500 }
        );
      }

      if (!rpcData?.ok) {
        const reason = String(rpcData?.reason || 'GAGAL');
        const sisa = Number(rpcData?.sisa ?? 0);
        const pagu = Number(rpcData?.pagu ?? 300);
        let errMsg = 'Pesanan tidak dapat diproses saat ini.';
        if (reason === 'SWITCH_TUTUP') {
          errMsg = 'Pembelian kuota tambahan sedang ditutup oleh panitia.';
        } else if (reason === 'MASIH_ADA_PENDING') {
          errMsg = `Anda masih memiliki pesanan aktif (${rpcData?.existingId || 'pending'}). Selesaikan terlebih dahulu.`;
        } else if (reason === 'KUOTA_HABIS') {
          errMsg = 'Mohon maaf, kuota tambahan sudah habis.';
        } else if (reason === 'MELEBIHI_SISA') {
          errMsg = `Sisa kuota saat ini tinggal ${sisa} kursi. Silakan sesuaikan jumlah pesanan Anda.`;
        }
        return NextResponse.json(
          { ok: false, reason, sisa, pagu, existingId: rpcData?.existingId || null, error: errMsg },
          { status: 409 }
        );
      }

      return NextResponse.json({
        ok: true,
        data: rpcData.data,
        sisa: rpcData.sisa,
        pagu: rpcData.pagu,
      });
    }

    // 2. PUBLIC UPLOAD PROOF (Wali mengunggah bukti bayar)
    if (action === 'upload_proof') {
      const { id_pesanan, bukti_url } = body;
      if (!id_pesanan) {
        return NextResponse.json(
          { ok: false, error: 'ID pesanan wajib disertakan.' },
          { status: 400 }
        );
      }
      const nowIso = new Date().toISOString();
      const { error } = await supabaseServer
        .from('pembelian_kuota')
        .update({
          status: 'MENUNGGU_VERIFIKASI',
          bukti_url: bukti_url || null,
          uploaded_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id_pesanan', id_pesanan);

      if (error) {
        console.error('[API Verifikasi] Error updating proof:', error);
        return NextResponse.json(
          { ok: false, error: `Gagal memperbarui bukti bayar: ${error.message}` },
          { status: 500 }
        );
      }

      return NextResponse.json({ ok: true, pesan: 'Bukti bayar berhasil diunggah.' });
    }

    // 3. PUBLIC CANCEL MANDIRI (Wali membatalkan sendiri pesanan MENUNGGU_PEMBAYARAN sebelum upload bukti)
    if (action === 'cancel_public') {
      const { id_pesanan, kode_santri } = body;
      const cleanKode = String(kode_santri || '').toUpperCase().trim();
      const cleanOrderId = String(id_pesanan || '').trim();
      if (!cleanOrderId || !cleanKode) {
        return NextResponse.json(
          { ok: false, error: 'ID pesanan dan kode santri wajib disertakan.' },
          { status: 400 }
        );
      }

      const nowIso = new Date().toISOString();
      const { data: cancelledRow, error: cancelErr } = await supabaseServer
        .from('pembelian_kuota')
        .update({
          status: 'BATAL / MANDIRI',
          kategori_batal: 'MANDIRI',
          alasan_batal: 'Dibatalkan mandiri oleh wali santri sebelum unggah bukti transfer',
          refund_status: 'TIDAK_PERLU',
          dibatalkan_at: nowIso,
          dibatalkan_oleh: 'WALI_SANTRI',
          updated_at: nowIso,
        })
        .eq('id_pesanan', cleanOrderId)
        .eq('kode_santri', cleanKode)
        .eq('status', 'MENUNGGU_PEMBAYARAN')
        .is('bukti_url', null)
        .is('uploaded_at', null)
        .select('id, id_pesanan, kode_santri, nama_wali, jumlah_kursi')
        .maybeSingle();

      if (cancelErr) {
        return NextResponse.json(
          { ok: false, error: `Gagal membatalkan pesanan: ${cancelErr.message}` },
          { status: 500 }
        );
      }

      if (!cancelledRow) {
        return NextResponse.json(
          { ok: false, error: 'Pesanan tidak ditemukan, sudah dibatalkan, atau bukti sudah diunggah.' },
          { status: 409 }
        );
      }

      await supabaseServer.from('audit_log').insert({
        panitia_id: 'WALI_SANTRI',
        panitia_role: 'PUBLIC',
        aksi: 'BATAL_MANDIRI_KUOTA',
        tabel: 'pembelian_kuota',
        kode: cleanKode,
        nama: cancelledRow.nama_wali || cleanKode,
        field: 'status',
        nilai_lama: 'MENUNGGU_PEMBAYARAN',
        nilai_baru: 'BATAL / MANDIRI',
        detail: {
          id_pesanan: cleanOrderId,
          jumlah_kursi: cancelledRow.jumlah_kursi,
        },
        catatan: `Pembatalan mandiri oleh wali santri sebelum unggah bukti (ID: ${cleanOrderId})`,
        user_agent: req.headers.get('user-agent') || null,
        created_at: nowIso,
      });

      return NextResponse.json({
        ok: true,
        pesan: `Pesanan ${cleanOrderId} berhasil dibatalkan. Anda dapat membuat pesanan baru sekarang.`,
      });
    }

    // 4. ADMIN ACTIONS: Wajib memiliki sesi panitia yang sah
    const role = getSessionRole(req);
    if (!role) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized: Sesi panitia tidak valid atau belum login.' },
        { status: 401 }
      );
    }

    const nowIso = new Date().toISOString();

    // ACTION: UPDATE PAGU GLOBAL (Mengubah batas total kuota tambahan dari 300 ke angka dinamis)
    if (action === 'update_pagu_global') {
      const nextPagu = Number(body.paguTotal);
      if (!Number.isInteger(nextPagu) || nextPagu < 0 || nextPagu > 5000) {
        return NextResponse.json(
          { ok: false, error: 'Nilai pagu kuota tambahan harus bilangan bulat antara 0 sampai 5000.' },
          { status: 400 }
        );
      }

      const { data: existingCfg } = await supabaseServer
        .from('konfigurasi_sistem')
        .select('value')
        .eq('key', PAGU_CONFIG_KEY)
        .maybeSingle();

      const oldPagu = parsePaguFromConfig(existingCfg?.value);

      const { error: upsertErr } = await supabaseServer
        .from('konfigurasi_sistem')
        .upsert(
          {
            key: PAGU_CONFIG_KEY,
            value: { total: nextPagu },
            updated_at: nowIso,
          },
          { onConflict: 'key' }
        );

      if (upsertErr) {
        return NextResponse.json(
          { ok: false, error: `Gagal memperbarui pagu kuota: ${upsertErr.message}` },
          { status: 500 }
        );
      }

      await supabaseServer.from('audit_log').insert({
        panitia_id: 'ADMIN_VERIFIKASI',
        panitia_role: role,
        aksi: 'UBAH_PAGU_KUOTA',
        tabel: 'konfigurasi_sistem',
        kode: PAGU_CONFIG_KEY,
        nama: 'Pagu Kuota Tambahan',
        field: 'total',
        nilai_lama: String(oldPagu),
        nilai_baru: String(nextPagu),
        detail: { old_pagu: oldPagu, new_pagu: nextPagu },
        catatan: `Ubah batas pagu kuota tambahan dari ${oldPagu} menjadi ${nextPagu} kursi`,
        user_agent: req.headers.get('user-agent') || null,
        created_at: nowIso,
      });

      return NextResponse.json({
        ok: true,
        oldPagu,
        paguTotal: nextPagu,
        pesan: `Pagu kuota tambahan berhasil diperbarui dari ${oldPagu} menjadi ${nextPagu} kursi.`,
      });
    }

    // ACTION: VERIFY
    if (action === 'verify') {
      const { targetId, targetKode } = body;
      if (!targetId || !targetKode) {
        return NextResponse.json(
          { ok: false, error: 'ID pesanan dan kode santri wajib disertakan.' },
          { status: 400 }
        );
      }

      const { error: updateOrderErr } = await supabaseServer
        .from('pembelian_kuota')
        .update({
          status: 'DIVERIFIKASI',
          verified_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id_pesanan', targetId);

      if (updateOrderErr) {
        return NextResponse.json(
          { ok: false, error: `Gagal verifikasi pembelian: ${updateOrderErr.message}` },
          { status: 500 }
        );
      }

      const newTambah = await recalculateSantriExtraQuota(targetKode, nowIso);

      return NextResponse.json({
        ok: true,
        newTambah,
        pesan: `Pesanan ${targetId} berhasil diverifikasi. Kuota tambahan menjadi +${newTambah}.`,
      });
    }

    // ACTION: REJECT (Penolakan sebelum verifikasi, status DITOLAK tanpa refund uang)
    if (action === 'reject') {
      const { targetId, noHpOverride, alasan } = body;
      if (!targetId) {
        return NextResponse.json(
          { ok: false, error: 'ID pesanan wajib disertakan.' },
          { status: 400 }
        );
      }

      const { orderRow, orderFetchErr } = await findOrderByTargetId(
        targetId,
        'id, id_pesanan, kode_santri, nama_wali, status'
      );

      if (orderFetchErr) {
        return NextResponse.json(
          { ok: false, error: `Gagal memuat pesanan: ${orderFetchErr.message}` },
          { status: 500 }
        );
      }

      if (!orderRow) {
        return NextResponse.json(
          { ok: false, error: `Pesanan ${targetId} tidak ditemukan.` },
          { status: 404 }
        );
      }

      const cleanAlasan = typeof alasan === 'string' ? alasan.trim() : '';
      const nextStatus = 'DITOLAK';
      const { error: updateErr } = await supabaseServer
        .from('pembelian_kuota')
        .update({
          status: nextStatus,
          kategori_batal: 'DITOLAK',
          alasan_batal: cleanAlasan || 'Ditolak saat verifikasi panitia',
          refund_status: 'TIDAK_PERLU',
          dibatalkan_at: nowIso,
          dibatalkan_oleh: 'ADMIN_VERIFIKASI',
          updated_at: nowIso,
        })
        .eq('id', orderRow.id);

      if (updateErr) {
        return NextResponse.json(
          { ok: false, error: `Gagal menolak pesanan: ${updateErr.message}` },
          { status: 500 }
        );
      }

      if (orderRow.kode_santri && (orderRow.status === 'DIVERIFIKASI' || orderRow.status === 'DITERIMA')) {
        await recalculateSantriExtraQuota(orderRow.kode_santri, nowIso);
      }

      const { data: santriRow } = orderRow.kode_santri
        ? await supabaseServer
            .from('peserta_santri')
            .select('nama, nama_wali, no_hp')
            .eq('kode', orderRow.kode_santri)
            .maybeSingle()
        : { data: null };

      const idPesananLabel = orderRow.id_pesanan || orderRow.id || targetId;
      const namaWali = orderRow.nama_wali || santriRow?.nama_wali || 'Wali Santri';
      const namaSantri = santriRow?.nama || orderRow.kode_santri || 'Santri';
      const targetHp = noHpOverride || santriRow?.no_hp || '';

      const pesanPenolakan = buildRejectQuotaMessage({
        namaWali,
        namaSantri,
        idPesanan: idPesananLabel,
        alasan: cleanAlasan,
      });

      const waResult = await sendFonnteServerMessage({
        target: targetHp,
        message: pesanPenolakan,
      });

      return NextResponse.json({
        ok: true,
        status: nextStatus,
        waSent: waResult.ok,
        waTarget: waResult.target || null,
        waReason: waResult.reason || null,
        pesan: `Pesanan ${idPesananLabel} telah DITOLAK.`,
      });
    }

    // ACTION: CREATE MANUAL (Selalu recalculate agar sinkron dengan pembelian_kuota)
    if (action === 'create_manual') {
      const { newOrder, langsungVerifikasi, kodeSantri } = body;
      if (!newOrder) {
        return NextResponse.json(
          { ok: false, error: 'Data pesanan manual wajib disertakan.' },
          { status: 400 }
        );
      }

      const { data, error: insertErr } = await supabaseServer
        .from('pembelian_kuota')
        .insert([newOrder])
        .select()
        .single();

      if (insertErr) {
        return NextResponse.json(
          { ok: false, error: `Gagal membuat transaksi manual: ${insertErr.message}` },
          { status: 500 }
        );
      }

      if (langsungVerifikasi && kodeSantri) {
        await recalculateSantriExtraQuota(kodeSantri, nowIso);
      }

      return NextResponse.json({
        ok: true,
        data,
        pesan: 'Transaksi manual berhasil dibuat.',
      });
    }

    // ACTION: CANCEL VERIFIED (Batal penuh / batal sebagian + alur Refund Hari-H)
    if (action === 'cancel_verified') {
      const { targetId, jumlahBatal: rawJumlahBatal, kategoriBatal, alasan, kirimWa } = body;
      const cleanAlasan = typeof alasan === 'string' ? alasan.trim() : '';

      if (!targetId) {
        return NextResponse.json({ ok: false, error: 'ID pesanan wajib disertakan.' }, { status: 400 });
      }
      if (!cleanAlasan) {
        return NextResponse.json({ ok: false, error: 'Alasan pembatalan wajib diisi.' }, { status: 400 });
      }

      const { orderRow, orderFetchErr } = await findOrderByTargetId(
        targetId,
        'id, id_pesanan, kode_santri, nama_wali, jumlah_kursi, total_bayar, status, bukti_url, metode'
      );

      if (orderFetchErr) {
        return NextResponse.json(
          { ok: false, error: `Gagal memuat pesanan: ${orderFetchErr.message}` },
          { status: 500 }
        );
      }
      if (!orderRow) {
        return NextResponse.json({ ok: false, error: `Pesanan ${targetId} tidak ditemukan.` }, { status: 404 });
      }
      if (orderRow.status !== 'DIVERIFIKASI' && orderRow.status !== 'DITERIMA') {
        return NextResponse.json(
          { ok: false, error: `Pesanan berstatus ${orderRow.status}, bukan DIVERIFIKASI.` },
          { status: 409 }
        );
      }

      const currentKursi = Number(orderRow.jumlah_kursi || 0);
      const jumlahBatal = Number(rawJumlahBatal || currentKursi);
      if (!Number.isInteger(jumlahBatal) || jumlahBatal < 1 || jumlahBatal > currentKursi) {
        return NextResponse.json(
          { ok: false, error: `Jumlah kursi yang dibatalkan harus antara 1 sampai ${currentKursi}.` },
          { status: 400 }
        );
      }

      const cleanKode = String(orderRow.kode_santri || '').toUpperCase().trim();
      const { data: santriRow } = cleanKode
        ? await supabaseServer
            .from('peserta_santri')
            .select(
              'kode, nama, nama_wali, no_hp, kategori_utama, sub_kategori, kuota_dasar, kuota_tambahan, kuota_terpakai, status_konfirmasi, perkiraan_l, perkiraan_p'
            )
            .eq('kode', cleanKode)
            .maybeSingle()
        : { data: null };

      const calculatedDasar = santriRow
        ? calculateKuotaDasarSantri(santriRow.kategori_utama, santriRow.sub_kategori)
        : 2;
      const kuotaDasar = santriRow
        ? Number(santriRow.kuota_dasar && santriRow.kuota_dasar >= calculatedDasar ? santriRow.kuota_dasar : calculatedDasar)
        : 2;
      const kuotaTambahanSaatIni = Number(santriRow?.kuota_tambahan || 0);
      const kuotaTambahanBaruEstimasi = Math.max(0, kuotaTambahanSaatIni - jumlahBatal);
      const totalKuotaBaruEstimasi = kuotaDasar + kuotaTambahanBaruEstimasi;
      const kuotaTerpakai = Number(santriRow?.kuota_terpakai || 0);

      // Guardrail: cegah pembatalan jika kursi tersebut sudah terpakai check-in di gerbang
      if (kuotaTerpakai > totalKuotaBaruEstimasi) {
        return NextResponse.json(
          {
            ok: false,
            error: `Tidak dapat membatalkan ${jumlahBatal} kursi karena peserta sudah check-in sebanyak ${kuotaTerpakai} orang (sisa batas kuota baru hanya ${totalKuotaBaruEstimasi}). Koreksi presensi di Meja Rekonsiliasi terlebih dahulu.`,
          },
          { status: 409 }
        );
      }

      const isRefund = kategoriBatal === 'REFUND_WALI';
      const cancelStatus = isRefund ? 'BATAL / REFUND' : 'BATAL / KOREKSI';
      const refundStatus = isRefund ? 'MENUNGGU_REFUND_HARI_H' : 'TIDAK_PERLU';
      const refundNominal = isRefund ? jumlahBatal * HARGA_KURSI_TAMBAHAN : 0;
      const parentId = orderRow.id_pesanan || orderRow.id;
      const isPartial = jumlahBatal < currentKursi;
      let affectedOrderId = parentId;
      let sisaKursiOrder = 0;

      if (!isPartial) {
        const { error: updateErr } = await supabaseServer
          .from('pembelian_kuota')
          .update({
            status: cancelStatus,
            kategori_batal: isRefund ? 'REFUND_WALI' : 'KOREKSI_DUPLIKAT',
            alasan_batal: cleanAlasan,
            refund_status: refundStatus,
            refund_nominal: refundNominal,
            dibatalkan_at: nowIso,
            dibatalkan_oleh: 'ADMIN_VERIFIKASI',
            updated_at: nowIso,
          })
          .eq('id', orderRow.id);

        if (updateErr) {
          return NextResponse.json(
            { ok: false, error: `Gagal membatalkan pesanan: ${updateErr.message}` },
            { status: 500 }
          );
        }
      } else {
        // Batal sebagian: kurangi order induk agar tetap aktif, buat baris turunan untuk kursi batal
        sisaKursiOrder = currentKursi - jumlahBatal;
        const { error: updateParentErr } = await supabaseServer
          .from('pembelian_kuota')
          .update({
            jumlah_kursi: sisaKursiOrder,
            total_bayar: sisaKursiOrder * HARGA_KURSI_TAMBAHAN,
            updated_at: nowIso,
          })
          .eq('id', orderRow.id);

        if (updateParentErr) {
          return NextResponse.json(
            { ok: false, error: `Gagal memperbarui sisa kursi pesanan: ${updateParentErr.message}` },
            { status: 500 }
          );
        }

        const { data: existingChildren } = await supabaseServer
          .from('pembelian_kuota')
          .select('id_pesanan')
          .or(`parent_id_pesanan.eq.${parentId},id_pesanan.like.${parentId}-B%`);

        const usedIds = new Set((existingChildren || []).map((c: any) => c.id_pesanan));
        let seq = usedIds.size + 1;
        while (usedIds.has(`${parentId}-B${seq}`)) seq += 1;
        const childId = `${parentId}-B${seq}`;
        affectedOrderId = childId;

        const { error: insertChildErr } = await supabaseServer
          .from('pembelian_kuota')
          .insert({
            id: childId,
            id_pesanan: childId,
            kode_santri: cleanKode,
            nama_wali: orderRow.nama_wali || santriRow?.nama_wali || 'Wali Santri',
            jumlah_kursi: jumlahBatal,
            total_bayar: jumlahBatal * HARGA_KURSI_TAMBAHAN,
            status: cancelStatus,
            bukti_url: orderRow.bukti_url || null,
            metode: orderRow.metode || 'TRANSFER_BRI',
            kategori_batal: isRefund ? 'REFUND_WALI' : 'KOREKSI_DUPLIKAT',
            alasan_batal: cleanAlasan,
            refund_status: refundStatus,
            refund_nominal: refundNominal,
            dibatalkan_at: nowIso,
            dibatalkan_oleh: 'ADMIN_VERIFIKASI',
            parent_id_pesanan: parentId,
            created_at: nowIso,
            updated_at: nowIso,
          });

        if (insertChildErr) {
          // Rollback induk bila pembuatan baris anak gagal
          await supabaseServer
            .from('pembelian_kuota')
            .update({
              jumlah_kursi: currentKursi,
              total_bayar: orderRow.total_bayar || currentKursi * HARGA_KURSI_TAMBAHAN,
              updated_at: nowIso,
            })
            .eq('id', orderRow.id);

          return NextResponse.json(
            { ok: false, error: `Gagal membuat catatan pembatalan sebagian: ${insertChildErr.message}` },
            { status: 500 }
          );
        }
      }

      const newTambah = await recalculateSantriExtraQuota(cleanKode, nowIso);
      const totalKuotaBaru = kuotaDasar + newTambah;
      const totalRsvp = Number(santriRow?.perkiraan_l || 0) + Number(santriRow?.perkiraan_p || 0);
      const rsvpPerluUpdate = santriRow?.status_konfirmasi === 'SUDAH' && totalRsvp > totalKuotaBaru;

      const namaSantri = santriRow?.nama || cleanKode || 'Santri';
      const namaWali = orderRow.nama_wali || santriRow?.nama_wali || 'Wali Santri';

      await supabaseServer.from('audit_log').insert({
        panitia_id: 'ADMIN_VERIFIKASI',
        panitia_role: role,
        aksi: isPartial ? 'KURANGI_KUOTA_SEBAGIAN' : 'BATALKAN_KUOTA',
        tabel: 'pembelian_kuota',
        kode: cleanKode,
        nama: namaSantri,
        field: isPartial ? 'jumlah_kursi' : 'status',
        nilai_lama: isPartial ? `${currentKursi} Kursi (${parentId})` : 'DIVERIFIKASI',
        nilai_baru: isPartial ? `${sisaKursiOrder} Kursi (${affectedOrderId})` : cancelStatus,
        detail: {
          id_pesanan: parentId,
          child_id_pesanan: isPartial ? affectedOrderId : null,
          jumlah_batal: jumlahBatal,
          sisa_kursi_order: sisaKursiOrder,
          kuota_tambahan_baru: newTambah,
          kategori_batal: isRefund ? 'REFUND_WALI' : 'KOREKSI_DUPLIKAT',
          refund_status: refundStatus,
          refund_nominal: refundNominal,
          alasan: cleanAlasan,
          rsvp_perlu_update: rsvpPerluUpdate,
        },
        catatan: isPartial
          ? `Kurangi sebagian ${parentId} (-${jumlahBatal} kursi, jadi ${sisaKursiOrder} kursi) [${cancelStatus}]: ${cleanAlasan}`
          : `Batalkan pesanan ${parentId} (-${jumlahBatal} kursi) [${cancelStatus}]: ${cleanAlasan}`,
        user_agent: req.headers.get('user-agent') || null,
        created_at: nowIso,
      });

      let waSent = false;
      let waReason: string | null = null;
      if (kirimWa !== false && santriRow?.no_hp) {
        const waRes = await sendFonnteServerMessage({
          target: santriRow.no_hp,
          message: buildCancelVerifiedQuotaMessage({
            namaWali,
            namaSantri,
            idPesanan: parentId,
            jumlahBatal,
            sisaKursiOrder: isPartial ? sisaKursiOrder : undefined,
            totalKuotaBaru,
            isRefund,
            refundNominal,
            alasan: cleanAlasan,
            rsvpPerluUpdate,
          }),
        });
        waSent = waRes.ok;
        waReason = waRes.reason || null;
      }

      return NextResponse.json({
        ok: true,
        isPartial,
        affectedOrderId,
        newTambah,
        totalKuotaBaru,
        refundStatus,
        refundNominal,
        rsvpPerluUpdate,
        waSent,
        waReason,
        pesan: isPartial
          ? `Pesanan ${parentId} dikurangi ${jumlahBatal} kursi (tersisa ${sisaKursiOrder} kursi aktif).`
          : `Pesanan ${parentId} (${jumlahBatal} kursi) berhasil dibatalkan.`,
      });
    }

    // ACTION: COMPLETE REFUND (Penyerahan dana refund saat Hari-H acara)
    if (action === 'complete_refund') {
      const { targetId, refundCatatan, refundBuktiUrl, kirimWa } = body;
      if (!targetId) {
        return NextResponse.json({ ok: false, error: 'ID pesanan wajib disertakan.' }, { status: 400 });
      }

      const { orderRow, orderFetchErr } = await findOrderByTargetId(
        targetId,
        'id, id_pesanan, kode_santri, nama_wali, jumlah_kursi, total_bayar, refund_status, refund_nominal'
      );

      if (orderFetchErr) {
        return NextResponse.json(
          { ok: false, error: `Gagal memuat data refund: ${orderFetchErr.message}` },
          { status: 500 }
        );
      }
      if (!orderRow) {
        return NextResponse.json({ ok: false, error: `Pesanan ${targetId} tidak ditemukan.` }, { status: 404 });
      }
      if (orderRow.refund_status !== 'MENUNGGU_REFUND_HARI_H') {
        return NextResponse.json(
          { ok: false, error: `Status refund saat ini adalah ${orderRow.refund_status || 'TIDAK_PERLU'}.` },
          { status: 409 }
        );
      }

      const cleanCatatan = typeof refundCatatan === 'string' ? refundCatatan.trim() : '';
      const cleanBukti = typeof refundBuktiUrl === 'string' && refundBuktiUrl.trim() ? refundBuktiUrl.trim() : null;
      const refundNominal = Number(
        orderRow.refund_nominal ?? orderRow.total_bayar ?? Number(orderRow.jumlah_kursi || 1) * HARGA_KURSI_TAMBAHAN
      );

      const { error: updateErr } = await supabaseServer
        .from('pembelian_kuota')
        .update({
          refund_status: 'SUDAH_REFUND',
          refund_nominal: refundNominal,
          refund_catatan: cleanCatatan || 'Refund diserahkan di Sekretariat pada Hari-H',
          refund_bukti_url: cleanBukti,
          refund_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id', orderRow.id);

      if (updateErr) {
        return NextResponse.json(
          { ok: false, error: `Gagal menyelesaikan status refund: ${updateErr.message}` },
          { status: 500 }
        );
      }

      const cleanKode = String(orderRow.kode_santri || '').toUpperCase().trim();
      const { data: santriRow } = cleanKode
        ? await supabaseServer
            .from('peserta_santri')
            .select('nama, nama_wali, no_hp')
            .eq('kode', cleanKode)
            .maybeSingle()
        : { data: null };

      const idPesananLabel = orderRow.id_pesanan || orderRow.id || targetId;
      const namaSantri = santriRow?.nama || cleanKode || 'Santri';
      const namaWali = orderRow.nama_wali || santriRow?.nama_wali || 'Wali Santri';

      await supabaseServer.from('audit_log').insert({
        panitia_id: 'ADMIN_VERIFIKASI',
        panitia_role: role,
        aksi: 'SELESAIKAN_REFUND_KUOTA',
        tabel: 'pembelian_kuota',
        kode: cleanKode || null,
        nama: namaSantri,
        field: cleanBukti ? 'bukti_url' : 'refund_status',
        nilai_lama: 'MENUNGGU_REFUND_HARI_H',
        nilai_baru: cleanBukti || 'SUDAH_REFUND',
        detail: {
          id_pesanan: idPesananLabel,
          kode_santri: cleanKode || null,
          nama_wali: namaWali,
          refund_nominal: refundNominal,
          refund_catatan: cleanCatatan || null,
          refund_bukti_url: cleanBukti,
        },
        catatan: cleanCatatan
          ? `Refund Hari-H selesai untuk ${idPesananLabel} (Rp ${refundNominal.toLocaleString('id-ID')}): ${cleanCatatan}`
          : `Refund Hari-H selesai untuk ${idPesananLabel} (Rp ${refundNominal.toLocaleString('id-ID')})`,
        user_agent: req.headers.get('user-agent') || null,
        created_at: nowIso,
      });

      let waSent = false;
      if (kirimWa === true && santriRow?.no_hp) {
        const waRes = await sendFonnteServerMessage({
          target: santriRow.no_hp,
          message: buildRefundCompletedMessage({
            namaWali,
            namaSantri,
            idPesanan: idPesananLabel,
            refundNominal,
            catatan: cleanCatatan,
          }),
        });
        waSent = waRes.ok;
      }

      return NextResponse.json({
        ok: true,
        refundStatus: 'SUDAH_REFUND',
        waSent,
        pesan: `Refund Hari-H untuk pesanan ${idPesananLabel} berhasil ditandai SELESAI.`,
      });
    }

    // ACTION: SYNC REKON REDUCTION (Sinkronisasi pengurangan kuota dari Meja Rekonsiliasi secara aman & parsial)
    if (action === 'sync_rekon_reduction') {
      const cleanKode = String(body.kodeSantri || '').toUpperCase().trim();
      const pengurangan = Number(body.pengurangan || 0);
      if (!cleanKode || !Number.isInteger(pengurangan) || pengurangan <= 0) {
        return NextResponse.json(
          { ok: false, error: 'Kode santri dan jumlah pengurangan yang valid wajib disertakan.' },
          { status: 400 }
        );
      }

      const { data: activePurchases, error: fetchErr } = await supabaseServer
        .from('pembelian_kuota')
        .select('id, id_pesanan, kode_santri, nama_wali, jumlah_kursi, status, bukti_url, metode')
        .eq('kode_santri', cleanKode)
        .in('status', ['DIVERIFIKASI', 'DITERIMA'])
        .order('created_at', { ascending: false });

      if (fetchErr) {
        return NextResponse.json(
          { ok: false, error: `Gagal memuat transaksi santri: ${fetchErr.message}` },
          { status: 500 }
        );
      }

      let sisaKurang = pengurangan;
      for (const purchase of activePurchases || []) {
        if (sisaKurang <= 0) break;
        const jKursi = Number(purchase.jumlah_kursi || 0);
        const pId = purchase.id_pesanan || purchase.id;
        if (jKursi <= 0) continue;

        if (jKursi <= sisaKurang) {
          await supabaseServer
            .from('pembelian_kuota')
            .update({
              status: 'DIHAPUS',
              kategori_batal: 'KOREKSI_DUPLIKAT',
              alasan_batal: 'Pengurangan kuota tambahan via Meja Rekonsiliasi',
              refund_status: 'TIDAK_PERLU',
              dibatalkan_at: nowIso,
              dibatalkan_oleh: 'PANITIA_REKONSILIASI',
              updated_at: nowIso,
            })
            .eq('id', purchase.id);

          await supabaseServer.from('audit_log').insert({
            panitia_id: 'PANITIA_REKONSILIASI',
            panitia_role: role,
            aksi: 'HAPUS_KUOTA_TAMBAHAN',
            tabel: 'pembelian_kuota',
            kode: cleanKode,
            nama: purchase.nama_wali || cleanKode,
            field: 'status',
            nilai_lama: purchase.status,
            nilai_baru: 'DIHAPUS',
            catatan: `Pengurangan kuota tambahan via Rekonsiliasi (Order: ${pId}, -${jKursi} kursi)`,
            user_agent: req.headers.get('user-agent') || null,
            created_at: nowIso,
          });

          sisaKurang -= jKursi;
        } else {
          // Kurangi sebagian kursi pada order agar sisa tetap aktif dan sinkron
          const sisaKursi = jKursi - sisaKurang;
          await supabaseServer
            .from('pembelian_kuota')
            .update({
              jumlah_kursi: sisaKursi,
              total_bayar: sisaKursi * HARGA_KURSI_TAMBAHAN,
              updated_at: nowIso,
            })
            .eq('id', purchase.id);

          await supabaseServer.from('audit_log').insert({
            panitia_id: 'PANITIA_REKONSILIASI',
            panitia_role: role,
            aksi: 'KURANGI_KUOTA_SEBAGIAN',
            tabel: 'pembelian_kuota',
            kode: cleanKode,
            nama: purchase.nama_wali || cleanKode,
            field: 'jumlah_kursi',
            nilai_lama: `${jKursi} Kursi`,
            nilai_baru: `${sisaKursi} Kursi`,
            catatan: `Pengurangan sebagian kuota via Rekonsiliasi (Order: ${pId}, -${sisaKurang} kursi, sisa ${sisaKursi})`,
            user_agent: req.headers.get('user-agent') || null,
            created_at: nowIso,
          });

          sisaKurang = 0;
        }
      }

      const newTambah = await recalculateSantriExtraQuota(cleanKode, nowIso);
      return NextResponse.json({ ok: true, newTambah });
    }

    // ACTION: UPDATE PROOF ADMIN (Panitia memperbarui bukti transfer tanpa mengubah status/kuota)
    if (action === 'update_proof_admin') {
      const { targetId, bukti_url, namaSantri, catatan } = body;
      if (!targetId || !bukti_url) {
        return NextResponse.json(
          { ok: false, error: 'ID pesanan dan URL bukti baru wajib disertakan.' },
          { status: 400 }
        );
      }

      const { orderRow, orderFetchErr } = await findOrderByTargetId(
        targetId,
        'id, id_pesanan, kode_santri, nama_wali, status, bukti_url'
      );

      if (orderFetchErr) {
        return NextResponse.json(
          { ok: false, error: `Gagal memuat pesanan: ${orderFetchErr.message}` },
          { status: 500 }
        );
      }

      if (!orderRow) {
        return NextResponse.json(
          { ok: false, error: `Pesanan ${targetId} tidak ditemukan.` },
          { status: 404 }
        );
      }

      const oldBuktiUrl = orderRow.bukti_url || null;

      // Hanya perbarui bukti_url, uploaded_at, dan updated_at; status, verified_at, dan kuota tidak disentuh
      const { error: updateErr } = await supabaseServer
        .from('pembelian_kuota')
        .update({
          bukti_url,
          uploaded_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id', orderRow.id);

      if (updateErr) {
        return NextResponse.json(
          { ok: false, error: `Gagal memperbarui bukti transfer: ${updateErr.message}` },
          { status: 500 }
        );
      }

      let resolvedNamaSantri = typeof namaSantri === 'string' ? namaSantri.trim() : '';
      if (!resolvedNamaSantri && orderRow.kode_santri) {
        const { data: santriRow } = await supabaseServer
          .from('peserta_santri')
          .select('nama')
          .eq('kode', orderRow.kode_santri)
          .maybeSingle();
        resolvedNamaSantri = santriRow?.nama || '';
      }

      const idPesananLabel = orderRow.id_pesanan || orderRow.id || targetId;
      const cleanCatatan = typeof catatan === 'string' ? catatan.trim() : '';
      const { error: auditErr } = await supabaseServer.from('audit_log').insert({
        panitia_id: 'ADMIN_VERIFIKASI',
        panitia_role: role,
        aksi: 'PERBARUI_BUKTI_KUOTA',
        tabel: 'pembelian_kuota',
        kode: orderRow.kode_santri || null,
        nama: resolvedNamaSantri || orderRow.nama_wali || orderRow.kode_santri || null,
        field: 'bukti_url',
        nilai_lama: oldBuktiUrl,
        nilai_baru: bukti_url,
        detail: {
          id_pesanan: idPesananLabel,
          kode_santri: orderRow.kode_santri || null,
          nama_santri: resolvedNamaSantri || null,
          nama_wali: orderRow.nama_wali || null,
          status_pesanan: orderRow.status || null,
          bukti_lama: oldBuktiUrl,
          bukti_baru: bukti_url,
          alasan: cleanCatatan || null,
        },
        catatan: cleanCatatan
          ? `Perbarui bukti transfer ${idPesananLabel} (${orderRow.status}): ${cleanCatatan}`
          : `Perbarui bukti transfer ${idPesananLabel} oleh panitia (status tetap ${orderRow.status})`,
        user_agent: req.headers.get('user-agent') || null,
        created_at: nowIso,
      });
      if (auditErr) {
        console.error('[API Verifikasi] Gagal mencatat audit PERBARUI_BUKTI_KUOTA:', auditErr);
      }

      return NextResponse.json({
        ok: true,
        id_pesanan: idPesananLabel,
        bukti_lama: oldBuktiUrl,
        bukti_baru: bukti_url,
        uploaded_at: nowIso,
        pesan: `Bukti transfer pesanan ${idPesananLabel} berhasil diperbarui.`,
      });
    }

    // ACTION: LOG DOWNLOAD PROOF (Mencatat unduhan bukti transfer ke Audit Log)
    if (action === 'log_download_proof') {
      const { targetId, bukti_url, kodeSantri, namaSantri, namaWali, statusPesanan, namaFile } = body;
      if (!targetId || !bukti_url) {
        return NextResponse.json(
          { ok: false, error: 'ID pesanan dan URL bukti wajib disertakan.' },
          { status: 400 }
        );
      }

      const { error: auditErr } = await supabaseServer.from('audit_log').insert({
        panitia_id: 'ADMIN_VERIFIKASI',
        panitia_role: role,
        aksi: 'UNDUH_BUKTI_KUOTA',
        tabel: 'pembelian_kuota',
        kode: kodeSantri || null,
        nama: namaSantri || namaWali || kodeSantri || null,
        field: 'bukti_url',
        nilai_lama: null,
        nilai_baru: bukti_url,
        detail: {
          id_pesanan: targetId,
          kode_santri: kodeSantri || null,
          nama_santri: namaSantri || null,
          nama_wali: namaWali || null,
          status_pesanan: statusPesanan || null,
          nama_file: namaFile || null,
          bukti_url,
        },
        catatan: namaFile ? `Unduh bukti transfer ${targetId} (${namaFile})` : `Unduh bukti transfer ${targetId}`,
        user_agent: req.headers.get('user-agent') || null,
        created_at: nowIso,
      });

      if (auditErr) {
        console.error('[API Verifikasi] Gagal mencatat audit UNDUH_BUKTI_KUOTA:', auditErr);
      }

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: 'Action tidak dikenal.' }, { status: 400 });
  } catch (err: any) {
    console.error('[API Verifikasi] Fatal error:', err);
    return NextResponse.json(
      { ok: false, error: err.message || 'Terjadi kesalahan sistem saat memproses verifikasi.' },
      { status: 500 }
    );
  }
}
