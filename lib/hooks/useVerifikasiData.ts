'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase/client';
import { logAudit } from '@/lib/audit-log';
import {
  DEFAULT_PAGU_KUOTA,
  HARGA_KURSI_TAMBAHAN,
  PAGU_CONFIG_KEY,
  computePaguStats,
  parsePaguFromConfig,
  triggerClientExpireCheck,
} from '@/lib/kuota-config';

export const getLiveBaseUrl = () => {
  if (
    typeof window !== 'undefined' &&
    !window.location.hostname.includes('localhost') &&
    !window.location.hostname.includes('127.0.0.1')
  ) {
    return window.location.origin;
  }
  return process.env.NEXT_PUBLIC_BASE_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://haflahp3tq.site';
};

const isBatalStatus = (status?: string | null): boolean => {
  const s = String(status || '').toUpperCase().trim();
  return s.startsWith('BATAL') || s === 'DITOLAK' || s === 'REFUND' || s === 'KEDALUWARSA' || s === 'DIHAPUS';
};

export interface PreviewBuktiModalData {
  url: string;
  title: string;
  orderId: string;
  kodeSantri: string;
  namaSantri: string;
  namaWali: string;
  status: string;
}

function buildDownloadFilename(data: PreviewBuktiModalData, blobType?: string): string {
  const sanitizePart = (val: string, fallback: string) => {
    const cleaned = (val || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    return cleaned || fallback;
  };

  const safeKode = sanitizePart(data.kodeSantri, 'SANTRI');
  const safeNama = sanitizePart(data.namaSantri, 'BUKTI');
  const safeOrder = sanitizePart(data.orderId, 'ORDER');

  let ext = '';
  const urlPath = (data.url || '').split('?')[0];
  const dotIdx = urlPath.lastIndexOf('.');
  if (dotIdx !== -1) {
    const candidate = urlPath.slice(dotIdx + 1).toLowerCase();
    if (/^[a-z0-9]{2,5}$/.test(candidate)) {
      ext = candidate;
    }
  }
  if (!ext && blobType) {
    if (blobType.includes('png')) ext = 'png';
    else if (blobType.includes('webp')) ext = 'webp';
    else if (blobType.includes('jpeg') || blobType.includes('jpg')) ext = 'jpg';
  }

  return `${safeKode}__${safeNama}__${safeOrder}.${ext || 'jpg'}`;
}

export function useVerifikasiData() {
  // State Data dari Supabase
  const [pembelianList, setPembelianList] = useState<any[]>([]);
  const [dbSantriList, setDbSantriList] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [statusMsg, setStatusMsg] = useState<{ tipe: 'success' | 'error'; text: string } | null>(null);
  const [previewBuktiModal, setPreviewBuktiModal] = useState<PreviewBuktiModalData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUpdatingProof, setIsUpdatingProof] = useState(false);
  const [isDownloadingProof, setIsDownloadingProof] = useState(false);

  // Pagu Dinamis & Modal Pengelolaan Pembatalan / Refund
  const [paguTotal, setPaguTotal] = useState<number>(DEFAULT_PAGU_KUOTA);
  const [showPaguModal, setShowPaguModal] = useState(false);
  const [isSavingPagu, setIsSavingPagu] = useState(false);
  const [rejectTargetOrder, setRejectTargetOrder] = useState<any | null>(null);
  const [cancelVerifiedTargetOrder, setCancelVerifiedTargetOrder] = useState<any | null>(null);
  const [isCancellingVerified, setIsCancellingVerified] = useState(false);
  const [completeRefundTargetOrder, setCompleteRefundTargetOrder] = useState<any | null>(null);
  const [isCompletingRefund, setIsCompletingRefund] = useState(false);

  // Filter & Search State
  const [filterStatus, setFilterStatus] = useState<'SEMUA' | 'MENUNGGU' | 'DIVERIFIKASI' | 'BATAL'>('MENUNGGU');
  const [onlyPendingRefundHariH, setOnlyPendingRefundHariH] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal Tambah Manual State
  const [showAddManualModal, setShowAddManualModal] = useState(false);
  const [searchSantriText, setSearchSantriText] = useState('');
  const [selectedSantriKode, setSelectedSantriKode] = useState('');
  const [manualJumlah, setManualJumlah] = useState(1);
  const [manualMetode, setManualMetode] = useState<'TUNAI' | 'TRANSFER'>('TUNAI');
  const [manualLangsungVerifikasi, setManualLangsungVerifikasi] = useState(true);
  const [manualCatatan, setManualCatatan] = useState('');
  const [manualKirimWa, setManualKirimWa] = useState(true);
  const [isSubmittingManual, setIsSubmittingManual] = useState(false);

  // 1. Fetch Data dari Supabase ('pembelian_kuota', 'peserta_santri', & 'kuota_tambahan_pagu')
  const fetchData = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoadingData(true);
      }
      setErrorMessage(null);

      const [{ data: pData, error: pErr }, { data: sData, error: sErr }, { data: paguCfg }] = await Promise.all([
        supabase.from('pembelian_kuota').select('*').order('created_at', { ascending: false }),
        supabase.from('peserta_santri').select('*').order('nama', { ascending: true }),
        supabase.from('konfigurasi_sistem').select('value').eq('key', PAGU_CONFIG_KEY).maybeSingle(),
      ]);

      if (pErr) {
        console.error('Error fetching data from pembelian_kuota:', pErr);
        setErrorMessage(`Gagal memuat data transaksi: ${pErr.message}`);
        if (!silent) setPembelianList([]);
      } else {
        setPembelianList(pData || []);
      }

      if (sErr) {
        console.error('Error fetching data from peserta_santri:', sErr);
      } else if (sData) {
        setDbSantriList(sData);
      }

      if (paguCfg) {
        setPaguTotal(parsePaguFromConfig(paguCfg.value));
      }
    } catch (err: any) {
      console.error('Exception in fetchData verifikasi:', err);
      setErrorMessage(`Terjadi kesalahan sistem: ${err.message || err}`);
    } finally {
      if (!silent) {
        setLoadingData(false);
      }
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleSilentRefresh = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (!isCancelled) void fetchData(true);
      }, 350);
    };

    void fetchData(false);
    // Pemicu on-demand pembatalan > 6 jam tanpa Vercel Cron (tidak dipanggil di callback Realtime)
    void triggerClientExpireCheck();

    const expireInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void triggerClientExpireCheck();
      }
    }, 3 * 60 * 1000);

    const channel = supabase
      .channel('admin_verifikasi_realtime_channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pembelian_kuota' }, scheduleSilentRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'peserta_santri' }, scheduleSilentRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'konfigurasi_sistem' }, scheduleSilentRefresh)
      .subscribe();

    return () => {
      isCancelled = true;
      if (debounceTimer) clearTimeout(debounceTimer);
      clearInterval(expireInterval);
      supabase.removeChannel(channel);
    };
  }, [fetchData]);

  // Map Santri by Kode
  const santriMap = useMemo(() => {
    const map = new Map<string, any>();
    dbSantriList.forEach((s) => {
      if (s.kode) map.set(s.kode.toUpperCase(), s);
    });
    return map;
  }, [dbSantriList]);

  // Hitung Statistik Pagu Lengkap untuk Panitia (Terverifikasi, Sedang Dikunci, Sisa Bebas)
  const paguStats = useMemo(() => {
    return computePaguStats(pembelianList, paguTotal);
  }, [pembelianList, paguTotal]);

  const paguTerjual = paguStats.terverifikasi;
  const paguDikunci = paguStats.sedangDikunci;
  const kursiMenungguVerifikasi = paguStats.menungguVerifikasiKursi;
  const kursiMenungguPembayaran = paguStats.menungguPembayaranKursi;
  const sisaPagu = paguStats.sisaBebas;

  const countMenungguVerifikasi = useMemo(() => {
    return pembelianList.filter((p) => p.status === 'MENUNGGU_VERIFIKASI').length;
  }, [pembelianList]);

  const countMenungguPembayaran = useMemo(() => {
    return pembelianList.filter((p) => p.status === 'MENUNGGU_PEMBAYARAN').length;
  }, [pembelianList]);

  const countDiverifikasi = useMemo(() => {
    return pembelianList.filter((p) => p.status === 'DIVERIFIKASI' || p.status === 'DITERIMA').length;
  }, [pembelianList]);

  const countBatal = useMemo(() => {
    return pembelianList.filter((p) => isBatalStatus(p.status)).length;
  }, [pembelianList]);

  const { countMenungguRefundHariH, totalNominalRefundHariH } = useMemo(() => {
    const pendingRefunds = pembelianList.filter((p) => p.refund_status === 'MENUNGGU_REFUND_HARI_H');
    const nominal = pendingRefunds.reduce(
      (sum, p) => sum + Number(p.refund_nominal ?? p.total_bayar ?? Number(p.jumlah_kursi || 1) * HARGA_KURSI_TAMBAHAN),
      0
    );
    return {
      countMenungguRefundHariH: pendingRefunds.length,
      totalNominalRefundHariH: nominal,
    };
  }, [pembelianList]);

  // Filter & Search List Transaksi
  const filteredOrders = useMemo(() => {
    return pembelianList.filter((order) => {
      const status = order.status || '';

      // Filter status tab
      if (filterStatus === 'MENUNGGU') {
        if (status !== 'MENUNGGU_VERIFIKASI' && status !== 'MENUNGGU_PEMBAYARAN' && status !== 'DIPESAN') return false;
      } else if (filterStatus === 'DIVERIFIKASI') {
        if (status !== 'DIVERIFIKASI' && status !== 'DITERIMA') return false;
      } else if (filterStatus === 'BATAL') {
        if (!isBatalStatus(status)) return false;
        if (onlyPendingRefundHariH && order.refund_status !== 'MENUNGGU_REFUND_HARI_H') return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const santri = santriMap.get((order.kode_santri || '').toUpperCase());
        const idPesanan = (order.id_pesanan || order.id || '').toLowerCase();
        const namaWali = (order.nama_wali || '').toLowerCase();
        const kodeSantri = (order.kode_santri || '').toLowerCase();
        const namaSantri = (santri?.nama || '').toLowerCase();

        return (
          idPesanan.includes(q) ||
          namaWali.includes(q) ||
          kodeSantri.includes(q) ||
          namaSantri.includes(q)
        );
      }

      return true;
    });
  }, [pembelianList, filterStatus, onlyPendingRefundHariH, searchQuery, santriMap]);

  // Filter santri untuk modal tambah manual
  const filteredSantriList = useMemo(() => {
    if (!searchSantriText.trim()) return [];
    const q = searchSantriText.toLowerCase().trim();
    return dbSantriList
      .filter((s) => {
        const nama = (s.nama || '').toLowerCase();
        const wali = (s.nama_wali || '').toLowerCase();
        const kelas = (s.kelas || '').toLowerCase();
        const kode = (s.kode || '').toLowerCase();
        return nama.includes(q) || wali.includes(q) || kelas.includes(q) || kode.includes(q);
      })
      .slice(0, 30);
  }, [dbSantriList, searchSantriText]);

  const selectedSantri = useMemo(() => {
    if (!selectedSantriKode) return null;
    return dbSantriList.find((s) => s.kode === selectedSantriKode) || null;
  }, [dbSantriList, selectedSantriKode]);

  // 2. Handler Verifikasi Transaksi (Setujui)
  const handleVerifikasiOrder = async (item: any) => {
    setIsProcessing(true);
    setStatusMsg(null);

    try {
      const nowIso = new Date().toISOString();
      const targetId = item.id_pesanan || item.id;
      const targetKode = item.kode_santri || item.kode;

      // 1. Verifikasi via Server API Route (Bypass RLS)
      const res = await fetch('/api/verifikasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify',
          targetId,
          targetKode,
        }),
      });
      const resJson = await res.json();

      if (!res.ok || !resJson.ok) {
        console.error('Error updating status pembelian_kuota:', resJson.error);
        setStatusMsg({ tipe: 'error', text: `Gagal memverifikasi pesanan: ${resJson.error || 'Server error'}` });
        return;
      }

      const { data: currentSantri } = await supabase
        .from('peserta_santri')
        .select('kuota_tambahan, no_hp, nama_wali, nama')
        .eq('kode', targetKode)
        .maybeSingle();

      const numKursi = Number(item.jumlah_kursi || item.jumlah || 1);

      // 3. Kirim Otomatis Pesan WA ke Wali Santri
      const targetHp = currentSantri?.no_hp || item.no_hp || '';
      if (targetHp && targetHp.length >= 9) {
        const origin = getLiveBaseUrl();
        const pesanWa =
          `Assalamu'alaikum Bpk/Ibu *${item.nama_wali || currentSantri?.nama_wali || 'Wali Santri'}*,\n\n` +
          `Pembayaran kuota tambahan (ID: *${targetId}*) sebanyak *${numKursi} Kursi* telah *BERHASIL DIVERIFIKASI* dan kini *Aktif pada QR Code Santri*.\n\n` +
          `*Mohon Konfirmasi Ulang Kedatangan*\n` +
          `Guna persiapan kursi dan penginapan, silakan buka link di bawah, scroll ke bagian Konfirmasi Kehadiran, dan isi:\n\n` +
          `- Jumlah wali santri putra & putri\n\n` +
          `Akses Kartu Presensi & QR Code:\n` +
          `🔗 *${origin}/u/${targetKode}*\n\n` +
          `Terima kasih atas kerja samanya.\n` +
          `*Panitia Haul & Haflah P3TQ - MHMTQ 2027*`;

        fetch('/api/whatsapp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            target: targetHp,
            message: pesanWa,
          }),
        }).catch((e) => console.warn('WA send error:', e));
      }

      await logAudit({
        panitia_id: 'ADMIN_VERIFIKASI',
        panitia_role: 'ADMIN',
        aksi: 'VERIFIKASI_KUOTA',
        tabel: 'pembelian_kuota',
        kode: targetKode,
        nama: item.nama_wali || currentSantri?.nama_wali || 'Wali Santri',
        field: 'status',
        nilai_lama: item.status,
        nilai_baru: 'DIVERIFIKASI',
        detail: { id_pesanan: targetId, jumlah_kursi: numKursi, total_bayar: item.total_bayar },
        catatan: `Verifikasi Pembelian Kuota Tambahan (+${numKursi} Kursi)`,
      });

      setStatusMsg({
        tipe: 'success',
        text: `Pesanan ${targetId} (${item.nama_wali}) BERHASIL DIVERIFIKASI! Kuota santri bertambah +${numKursi} kursi.`,
      });

      void fetchData(true);
    } catch (err: any) {
      console.error('Exception during verification:', err);
      setStatusMsg({ tipe: 'error', text: `Terjadi kesalahan: ${err.message || err}` });
    } finally {
      setIsProcessing(false);
    }
  };

  // 3. Handler Tolak Transaksi (dengan alasan penolakan)
  const handleTolakOrder = async (item: any, alasan = ''): Promise<{ ok: boolean; error?: string }> => {
    const targetId = item.id_pesanan || item.id;
    setIsProcessing(true);
    setStatusMsg(null);

    try {
      const res = await fetch('/api/verifikasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reject',
          targetId,
          alasan,
        }),
      });
      const resJson = await res.json();

      if (!res.ok || !resJson.ok) {
        const errMsg = `Gagal menolak pesanan: ${resJson.error || 'Server error'}`;
        setStatusMsg({ tipe: 'error', text: errMsg });
        return { ok: false, error: errMsg };
      } else {
        const nextStatus = resJson.status || 'DITOLAK';
        await logAudit({
          panitia_id: 'ADMIN_VERIFIKASI',
          panitia_role: 'ADMIN',
          aksi: 'TOLAK_KUOTA',
          tabel: 'pembelian_kuota',
          kode: item.kode_santri || item.kode,
          nama: item.nama_wali || item.nama_santri,
          field: 'status',
          nilai_lama: item.status,
          nilai_baru: nextStatus,
          detail: {
            id_pesanan: targetId,
            jumlah_kursi: item.jumlah_kursi,
            alasan: alasan.trim() || null,
            wa_sent: Boolean(resJson.waSent),
          },
          catatan: alasan.trim()
            ? `Penolakan Pembelian Kuota (ID: ${targetId}): ${alasan.trim()}`
            : `Penolakan Pembelian Kuota Tambahan (ID: ${targetId})`,
        });

        const waInfo = resJson.waSent
          ? 'Notifikasi WA penolakan terkirim ke wali santri.'
          : `WA tidak terkirim (${resJson.waReason || 'nomor HP belum tersedia'}).`;

        setStatusMsg({
          tipe: 'success',
          text: `Pesanan ${targetId} DITOLAK (${nextStatus}). ${waInfo}`,
        });
        void fetchData(true);
        return { ok: true };
      }
    } catch (err: any) {
      const errMsg = `Terjadi kesalahan: ${err.message || err}`;
      setStatusMsg({ tipe: 'error', text: errMsg });
      return { ok: false, error: errMsg };
    } finally {
      setIsProcessing(false);
    }
  };

  // 4. Handler Tambah Manual Panitia
  const handleSubmitTambahManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSantriKode || !selectedSantri) {
      alert('Pilih santri terlebih dahulu dari hasil pencarian!');
      return;
    }
    if (manualJumlah <= 0) {
      alert('Jumlah kuota minimal 1 kursi!');
      return;
    }
    if (manualJumlah > sisaPagu) {
      alert(`Sisa kuota pagu saat ini hanya ${sisaPagu} unit!`);
      return;
    }

    setIsSubmittingManual(true);
    setStatusMsg(null);

    try {
      const now = new Date();
      const orderId = `KT-M${Math.floor(10000 + Math.random() * 90000)}`;
      const statusAwal = manualLangsungVerifikasi ? 'DIVERIFIKASI' : 'MENUNGGU_VERIFIKASI';
      const totalBayar = manualJumlah * 75000;
      const namaWali = selectedSantri.nama_wali || selectedSantri.nama;

      const newOrder = {
        id: orderId,
        id_pesanan: orderId,
        kode_santri: selectedSantri.kode,
        nama_wali: namaWali,
        jumlah_kursi: manualJumlah,
        total_bayar: totalBayar,
        status: statusAwal,
        metode: manualMetode,
        verified_at: manualLangsungVerifikasi ? now.toISOString() : null,
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      };

      const res = await fetch('/api/verifikasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_manual',
          newOrder,
          langsungVerifikasi: manualLangsungVerifikasi,
          kodeSantri: selectedSantri.kode,
          jumlahKursi: manualJumlah,
        }),
      });
      const resJson = await res.json();

      if (!res.ok || !resJson.ok) {
        console.error('Error inserting manual order:', resJson.error);
        setStatusMsg({ tipe: 'error', text: `Gagal membuat transaksi manual: ${resJson.error || 'Server error'}` });
        setIsSubmittingManual(false);
        return;
      }

      // Kirim WA Notifikasi ke Wali jika dicentang
      if (manualKirimWa && selectedSantri.no_hp && selectedSantri.no_hp !== '-' && selectedSantri.no_hp.length >= 9) {
        const origin = getLiveBaseUrl();
        const pesanWa = manualLangsungVerifikasi
          ? `Assalamu'alaikum Wr. Wb.\n\n` +
            `Kepada Yth. Bapak/Ibu *${selectedSantri.nama_wali}*,\n` +
            `Panitia Haul & Haflah P3TQ - MHMTQ telah menambahkan *${manualJumlah} Kuota Tambahan* secara langsung untuk santri *${selectedSantri.nama}* (${selectedSantri.kelas || '-'}).\n\n` +
            `📋 *Rincian Status*:\n` +
            `• ID Pesanan: ${orderId}\n` +
            `• Metode: ${manualMetode === 'TUNAI' ? 'Kas Tunai di Sekretariat' : 'Transfer Rekening BRI'}\n` +
            `• Jumlah: +${manualJumlah} Kursi\n` +
            `• Status: *DIVERIFIKASI LANGSUNG (Aktif)*\n\n` +
            `*Konfirmasi Kehadiran Anda (RSVP)*\n` +
            `Bantu panitia menyiapkan kursi dan penginapan dengan memperbarui konfirmasi kehadiran (jumlah wali santri putra & putri) pada E-Undangan:\n\n` +
            `Akses E-Undangan & QR Presensi:\n` +
            `🔗 ${origin}/u/${selectedSantri.kode}\n\n` +
            `_Panitia Haul & Haflah P3TQ - MHMTQ_`
          : `Assalamu'alaikum Wr. Wb.\n\n` +
            `Kepada Yth. Bapak/Ibu *${selectedSantri.nama_wali}*,\n` +
            `Pesanan *${manualJumlah} Kuota Tambahan* (ID: ${orderId}) untuk santri *${selectedSantri.nama}* telah dicatat oleh Panitia.\n` +
            `Total Tagihan: Rp ${totalBayar.toLocaleString('id-ID')}.\n` +
            `Mohon lakukan pelunasan agar kuota segera diaktifkan pada QR Code.\n\n` +
            `_Panitia Haul & Haflah P3TQ - MHMTQ_`;

        fetch('/api/whatsapp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            target: selectedSantri.no_hp,
            message: pesanWa,
          }),
        }).catch((errW) => console.error('Gagal kirim WA ke wali:', errW));
      }

      setStatusMsg({
        tipe: 'success',
        text: `Berhasil menambahkan +${manualJumlah} kuota tambahan untuk ${selectedSantri.nama} (${selectedSantri.kode})!`,
      });

      setShowAddManualModal(false);
      setSelectedSantriKode('');
      setSearchSantriText('');
      setManualJumlah(1);
      setManualCatatan('');
      void fetchData(true);
    } catch (err: any) {
      setStatusMsg({ tipe: 'error', text: err.message || 'Terjadi kesalahan sistem' });
    } finally {
      setIsSubmittingManual(false);
    }
  };

  // 5. Handler Unduh Bukti Transfer + Catat ke Audit Log
  const handleDownloadBuktiOrder = async (data: PreviewBuktiModalData) => {
    if (!data?.url) return;
    setIsDownloadingProof(true);
    let filename = buildDownloadFilename(data);

    try {
      const response = await fetch(data.url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      filename = buildDownloadFilename(data, blob.type);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (err) {
      console.warn('Direct blob download failed, falling back to storage download URL:', err);
      const fallbackUrl = `${data.url}${data.url.includes('?') ? '&' : '?'}download=${encodeURIComponent(filename)}`;
      window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setIsDownloadingProof(false);
    }

    fetch('/api/verifikasi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'log_download_proof',
        targetId: data.orderId,
        bukti_url: data.url,
        kodeSantri: data.kodeSantri,
        namaSantri: data.namaSantri,
        namaWali: data.namaWali,
        statusPesanan: data.status,
        namaFile: filename,
      }),
    }).catch((err) => console.warn('Gagal mencatat audit unduh bukti:', err));
  };

  // 6. Handler Perbarui Bukti Transfer oleh Panitia (Tanpa Mengubah Status/Kuota)
  const handleUpdateBuktiOrder = async (
    data: PreviewBuktiModalData,
    file: File,
    catatan?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!data?.orderId) {
      return { ok: false, error: 'ID pesanan tidak ditemukan.' };
    }
    if (!file || !file.type.startsWith('image/')) {
      return { ok: false, error: 'Format file tidak didukung. Harap pilih gambar (JPG/PNG/WebP).' };
    }
    if (file.size > 10 * 1024 * 1024) {
      return { ok: false, error: 'Ukuran file maksimal 10 MB.' };
    }

    setIsUpdatingProof(true);
    try {
      const rawExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const fileExt = /^[a-z0-9]{2,5}$/.test(rawExt) ? rawExt : 'jpg';
      const fileName = `bukti_${data.orderId}_${Date.now()}.${fileExt}`;

      // Upload sebagai file baru (upsert: false) agar bukti lama di Storage tetap utuh untuk jejak audit
      const { data: uploadData, error: uploadErr } = await supabase.storage
        .from('bukti-pembayaran')
        .upload(fileName, file, {
          upsert: false,
          contentType: file.type || 'image/jpeg',
        });

      if (uploadErr || !uploadData) {
        return {
          ok: false,
          error: `Gagal mengunggah file baru: ${uploadErr?.message || 'Storage error'}`,
        };
      }

      const { data: urlData } = supabase.storage.from('bukti-pembayaran').getPublicUrl(fileName);
      const publicUrl = urlData.publicUrl;

      const res = await fetch('/api/verifikasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_proof_admin',
          targetId: data.orderId,
          bukti_url: publicUrl,
          namaSantri: data.namaSantri,
          catatan: catatan || '',
        }),
      });
      const resJson = await res.json();

      if (!res.ok || !resJson.ok) {
        return {
          ok: false,
          error: resJson.error || 'Gagal menyimpan pembaruan bukti transfer.',
        };
      }

      const nextUploadedAt = resJson.uploaded_at || new Date().toISOString();

      setPreviewBuktiModal((prev) =>
        prev && prev.orderId === data.orderId ? { ...prev, url: publicUrl } : prev
      );

      setPembelianList((prev) =>
        prev.map((row) =>
          (row.id_pesanan || row.id) === data.orderId
            ? { ...row, bukti_url: publicUrl, uploaded_at: nextUploadedAt, updated_at: nextUploadedAt }
            : row
        )
      );

      setStatusMsg({
        tipe: 'success',
        text: `Bukti transfer ${data.orderId} (${data.namaSantri}) berhasil diperbarui dan dicatat di Audit Log.`,
      });

      return { ok: true };
    } catch (err: any) {
      return {
        ok: false,
        error: err?.message || 'Terjadi kesalahan saat memperbarui bukti transfer.',
      };
    } finally {
      setIsUpdatingProof(false);
    }
  };

  // 7. Handler Ubah Pagu Global Kuota Tambahan
  const handleUpdatePaguGlobal = async (newPagu: number): Promise<{ ok: boolean; error?: string }> => {
    setIsSavingPagu(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/verifikasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_pagu_global',
          paguTotal: newPagu,
        }),
      });
      const resJson = await res.json();
      if (!res.ok || !resJson.ok) {
        return { ok: false, error: resJson.error || 'Gagal menyimpan pagu kuota.' };
      }
      setPaguTotal(newPagu);
      setStatusMsg({
        tipe: 'success',
        text: resJson.pesan || `Pagu kuota tambahan diperbarui menjadi ${newPagu} kursi.`,
      });
      void fetchData(true);
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Terjadi kesalahan saat menyimpan pagu.' };
    } finally {
      setIsSavingPagu(false);
    }
  };

  // 8. Handler Batalkan / Kurangi Sebagian Kuota Terverifikasi
  const handleCancelVerifiedOrder = async (params: {
    order: any;
    jumlahBatal: number;
    kategoriBatal: 'REFUND_WALI' | 'KOREKSI_DUPLIKAT';
    alasan: string;
    kirimWa: boolean;
  }): Promise<{ ok: boolean; error?: string }> => {
    const targetId = params.order?.id_pesanan || params.order?.id;
    if (!targetId) return { ok: false, error: 'ID pesanan tidak valid.' };

    setIsCancellingVerified(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/verifikasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'cancel_verified',
          targetId,
          jumlahBatal: params.jumlahBatal,
          kategoriBatal: params.kategoriBatal,
          alasan: params.alasan,
          kirimWa: params.kirimWa,
        }),
      });
      const resJson = await res.json();
      if (!res.ok || !resJson.ok) {
        return { ok: false, error: resJson.error || 'Gagal membatalkan pesanan.' };
      }

      const extraRsvp = resJson.rsvpPerluUpdate
        ? ' Perhatian: perkiraan hadir (RSVP) wali melebihi kuota baru dan telah diimbau lewat WA.'
        : '';
      const waInfo =
        params.kirimWa && resJson.waSent
          ? ' Notifikasi WA terkirim.'
          : params.kirimWa
            ? ` WA tidak terkirim (${resJson.waReason || 'cek nomor HP'}).`
            : '';

      setStatusMsg({
        tipe: 'success',
        text: `${resJson.pesan}${extraRsvp}${waInfo}`,
      });
      void fetchData(true);
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Terjadi kesalahan sistem saat pembatalan.' };
    } finally {
      setIsCancellingVerified(false);
    }
  };

  // 9. Handler Selesaikan Refund Hari-H Acara
  const handleCompleteRefundOrder = async (params: {
    order: any;
    refundCatatan: string;
    refundBuktiFile: File | null;
    kirimWa: boolean;
  }): Promise<{ ok: boolean; error?: string }> => {
    const targetId = params.order?.id_pesanan || params.order?.id;
    if (!targetId) return { ok: false, error: 'ID pesanan tidak valid.' };

    setIsCompletingRefund(true);
    setStatusMsg(null);
    try {
      let refundBuktiUrl: string | null = null;
      if (params.refundBuktiFile) {
        const file = params.refundBuktiFile;
        if (!file.type.startsWith('image/')) {
          return { ok: false, error: 'Format bukti refund harus gambar (JPG/PNG/WebP).' };
        }
        if (file.size > 10 * 1024 * 1024) {
          return { ok: false, error: 'Ukuran bukti maksimal 10 MB.' };
        }
        const rawExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
        const fileExt = /^[a-z0-9]{2,5}$/.test(rawExt) ? rawExt : 'jpg';
        const fileName = `refund_${targetId}_${Date.now()}.${fileExt}`;
        const { data: uploadData, error: uploadErr } = await supabase.storage
          .from('bukti-pembayaran')
          .upload(fileName, file, {
            upsert: false,
            contentType: file.type || 'image/jpeg',
          });
        if (uploadErr || !uploadData) {
          return {
            ok: false,
            error: `Gagal mengunggah bukti refund: ${uploadErr?.message || 'Storage error'}`,
          };
        }
        const { data: urlData } = supabase.storage.from('bukti-pembayaran').getPublicUrl(fileName);
        refundBuktiUrl = urlData.publicUrl;
      }

      const res = await fetch('/api/verifikasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'complete_refund',
          targetId,
          refundCatatan: params.refundCatatan,
          refundBuktiUrl,
          kirimWa: params.kirimWa,
        }),
      });
      const resJson = await res.json();
      if (!res.ok || !resJson.ok) {
        return { ok: false, error: resJson.error || 'Gagal menandai refund selesai.' };
      }

      setStatusMsg({
        tipe: 'success',
        text: resJson.pesan || `Refund Hari-H untuk ${targetId} selesai.`,
      });
      void fetchData(true);
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Terjadi kesalahan sistem saat menyelesaikan refund.' };
    } finally {
      setIsCompletingRefund(false);
    }
  };

  return {
    pembelianList,
    loadingData,
    errorMessage,
    statusMsg,
    setStatusMsg,
    previewBuktiModal,
    setPreviewBuktiModal,
    isProcessing,
    isUpdatingProof,
    isDownloadingProof,
    paguTotal,
    showPaguModal,
    setShowPaguModal,
    isSavingPagu,
    rejectTargetOrder,
    setRejectTargetOrder,
    cancelVerifiedTargetOrder,
    setCancelVerifiedTargetOrder,
    isCancellingVerified,
    completeRefundTargetOrder,
    setCompleteRefundTargetOrder,
    isCompletingRefund,
    filterStatus,
    setFilterStatus,
    onlyPendingRefundHariH,
    setOnlyPendingRefundHariH,
    searchQuery,
    setSearchQuery,
    showAddManualModal,
    setShowAddManualModal,
    searchSantriText,
    setSearchSantriText,
    selectedSantriKode,
    setSelectedSantriKode,
    manualJumlah,
    setManualJumlah,
    manualMetode,
    setManualMetode,
    manualLangsungVerifikasi,
    setManualLangsungVerifikasi,
    manualCatatan,
    setManualCatatan,
    manualKirimWa,
    setManualKirimWa,
    isSubmittingManual,
    loading: loadingData,
    error: errorMessage,
    fetchData,
    refetch: () => fetchData(true),
    santriMap,
    paguTerjual,
    paguDikunci,
    kursiMenungguVerifikasi,
    kursiMenungguPembayaran,
    sisaPagu,
    countMenungguVerifikasi,
    countMenungguPembayaran,
    countDiverifikasi,
    countBatal,
    countMenungguRefundHariH,
    totalNominalRefundHariH,
    filteredOrders,
    filteredSantriList,
    selectedSantri,
    handleVerifikasiOrder,
    handleTolakOrder,
    handleSubmitTambahManual,
    handleDownloadBuktiOrder,
    handleUpdateBuktiOrder,
    handleUpdatePaguGlobal,
    handleCancelVerifiedOrder,
    handleCompleteRefundOrder,
  };
}
