'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { calculateKuotaDasarSantri } from '@/lib/types';
import { normalizePortalToken, getAmbiguousKodeVariants } from '@/lib/utils';
import PortalBackground from '@/components/PortalBackground';
import { fileToBase64, buildBeliKuotaWaUrl } from '@/components/public/beli/types';
import BeliKuotaHeaderAndInfo from '@/components/public/beli/BeliKuotaHeaderAndInfo';
import BeliActiveOrderCard from '@/components/public/beli/BeliActiveOrderCard';
import {
  ACTIVE_ORDER_STATUSES,
  DEFAULT_PAGU_KUOTA,
  PAGU_CONFIG_KEY,
  SWITCH_CONFIG_KEY,
  computePaguStats,
  isOrderPendingActive,
  parsePaguFromConfig,
  parseSwitchFromConfig,
  triggerClientExpireCheck,
} from '@/lib/kuota-config';
import {
  BeliClosedNotice,
  BeliPaguHabisNotice,
  BeliOrderForm,
  BeliVerifiedHistory,
  BeliCancelledHistory,
  BeliFooter,
  BeliFullImageModal,
  BeliOrderLockedModal,
  type BeliLockedOrderInfo,
} from '@/components/public/beli/BeliOrderFormAndHistory';

export default function BeliKuotaPage() {
  const params = useParams();
  const token = (params?.token as string) || '';
  const kodeSantri = normalizePortalToken(token) || 'SH0001';

  // State Data Santri & Sistem
  const [santri, setSantri] = useState<any | null>(null);
  const [loadingSantri, setLoadingSantri] = useState(true);

  const [kuotaSwitchAktif, setKuotaSwitchAktif] = useState<boolean>(true);
  const [paguTotal, setPaguTotal] = useState<number>(DEFAULT_PAGU_KUOTA);
  const [totalTerisiGlobal, setTotalTerisiGlobal] = useState<number>(0);
  const [loadingControl, setLoadingControl] = useState<boolean>(true);

  // Fitur A: Transaksi list per santri
  const [allOrders, setAllOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState<boolean>(true);

  // Form State
  const [jumlahBeli, setJumlahBeli] = useState(1);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);

  // Upload State (Fitur B: Ganti Bukti)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [showFullImageModal, setShowFullImageModal] = useState(false);
  const [isChangingProof, setIsChangingProof] = useState(false);

  const [statusMsg, setStatusMsg] = useState<{ tipe: 'success' | 'error'; text: string } | null>(null);
  const [lockedOrderModal, setLockedOrderModal] = useState<BeliLockedOrderInfo | null>(null);
  const [copiedRekening, setCopiedRekening] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const expiredOrderIdsRef = useRef<Set<string>>(new Set());

  // 1. Fetch Data Santri dari Supabase peserta_santri (loading full screen hanya saat initial mount)
  const fetchSantri = useCallback(
    async (isInitial = false) => {
      try {
        if (isInitial) {
          setLoadingSantri(true);
        }
        let { data, error } = await supabase
          .from('peserta_santri')
          .select('*')
          .eq('kode', kodeSantri)
          .maybeSingle();

        // Fallback: toleransi ambiguitas 0/O dan 1/I pada kode acak (mis. SH80X7 -> SH8OX7)
        if (!data && !error) {
          const variants = getAmbiguousKodeVariants(kodeSantri);
          if (variants.length > 1) {
            const fallback = await supabase
              .from('peserta_santri')
              .select('*')
              .in('kode', variants)
              .limit(1)
              .maybeSingle();
            data = fallback.data;
            error = fallback.error;
          }
        }

        if (data && !error) {
          setSantri(data);
        } else if (isInitial) {
          setSantri(null);
        }
      } catch (e) {
        console.warn('Error fetching peserta_santri:', e);
        if (isInitial) setSantri(null);
      } finally {
        if (isInitial) {
          setLoadingSantri(false);
        }
      }
    },
    [kodeSantri]
  );

  useEffect(() => {
    void fetchSantri(true);
  }, [fetchSantri]);

  // 2. Fetch Control Status (Switch, Pagu Dinamis, & Sisa Bebas Global)
  const fetchControl = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) {
        setLoadingControl(true);
      }
      const { data: configRows } = await supabase
        .from('konfigurasi_sistem')
        .select('key, value')
        .in('key', [SWITCH_CONFIG_KEY, PAGU_CONFIG_KEY]);

      const switchRow = (configRows || []).find((r: any) => r.key === SWITCH_CONFIG_KEY);
      const paguRow = (configRows || []).find((r: any) => r.key === PAGU_CONFIG_KEY);

      const nextAktif = switchRow ? parseSwitchFromConfig(switchRow.value) : false;
      const nextPagu = paguRow ? parsePaguFromConfig(paguRow.value) : DEFAULT_PAGU_KUOTA;
      setKuotaSwitchAktif(nextAktif);
      setPaguTotal(nextPagu);

      const { data: pembelianData } = await supabase
        .from('pembelian_kuota')
        .select('jumlah_kursi, status, bukti_url, uploaded_at, locked_until, created_at')
        .in('status', [...ACTIVE_ORDER_STATUSES]);

      if (pembelianData) {
        const stats = computePaguStats(pembelianData, nextPagu);
        setTotalTerisiGlobal(stats.totalTerisi);
      }
    } catch (e) {
      console.warn('Error fetching control status:', e);
    } finally {
      if (isInitial) {
        setLoadingControl(false);
      }
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;
    let controlTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleControl = () => {
      if (controlTimer) clearTimeout(controlTimer);
      controlTimer = setTimeout(() => {
        if (!isCancelled) void fetchControl(false);
      }, 350);
    };

    void fetchControl(true);
    // Pemicu on-demand sekali saat halaman dibuka (cooldown 60 detik, bukan di callback Realtime)
    void triggerClientExpireCheck();

    const channel = supabase
      .channel(`beli_kuota_control_${kodeSantri}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'konfigurasi_sistem' }, () => {
        scheduleControl();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pembelian_kuota' }, () => {
        scheduleControl();
      })
      .subscribe();

    return () => {
      isCancelled = true;
      if (controlTimer) clearTimeout(controlTimer);
      supabase.removeChannel(channel);
    };
  }, [kodeSantri, fetchControl]);

  // 3. Fetch All Orders untuk Santri Ini (Fitur A)
  const kodeAktif: string = santri?.kode || kodeSantri;
  const fetchAllOrders = useCallback(
    async (isInitial = false) => {
      try {
        if (isInitial) {
          setLoadingOrders(true);
        }
        const { data, error } = await supabase
          .from('pembelian_kuota')
          .select('*')
          .eq('kode_santri', kodeAktif)
          .order('created_at', { ascending: false });

        if (data && !error) {
          setAllOrders(data);
        } else if (isInitial) {
          setAllOrders([]);
        }
      } catch (e) {
        console.warn('Error fetching all orders for santri:', e);
      } finally {
        if (isInitial) {
          setLoadingOrders(false);
        }
      }
    },
    [kodeAktif]
  );

  useEffect(() => {
    let isCancelled = false;
    let ordersTimer: ReturnType<typeof setTimeout> | null = null;
    let santriTimer: ReturnType<typeof setTimeout> | null = null;
    let lastVisibleAt = 0;

    const scheduleOrdersRefresh = () => {
      if (ordersTimer) clearTimeout(ordersTimer);
      ordersTimer = setTimeout(() => {
        if (!isCancelled) {
          void fetchAllOrders(false);
          void fetchSantri(false);
        }
      }, 350);
    };

    const scheduleSantriRefresh = () => {
      if (santriTimer) clearTimeout(santriTimer);
      santriTimer = setTimeout(() => {
        if (!isCancelled) void fetchSantri(false);
      }, 350);
    };

    void fetchAllOrders(true);

    const channel = supabase
      .channel(`all_orders_realtime_${kodeAktif}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'pembelian_kuota', filter: `kode_santri=eq.${kodeAktif}` },
        () => {
          scheduleOrdersRefresh();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'peserta_santri', filter: `kode=eq.${kodeAktif}` },
        () => {
          scheduleSantriRefresh();
        }
      )
      .subscribe();

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastVisibleAt < 5000) return;
      lastVisibleAt = now;
      void fetchAllOrders(false);
      void fetchSantri(false);
      void fetchControl(false);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      isCancelled = true;
      if (ordersTimer) clearTimeout(ordersTimer);
      if (santriTimer) clearTimeout(santriTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      supabase.removeChannel(channel);
    };
  }, [kodeAktif, fetchAllOrders, fetchSantri, fetchControl]);

  // Refresh All Data handler
  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    try {
      await triggerClientExpireCheck({ force: true });
      await Promise.all([fetchSantri(false), fetchControl(false), fetchAllOrders(false)]);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Perhitungan Fitur A: Total Kuota & Deteksi Order Aktif Pending
  const totalVerifiedExtraSeats = Number(santri?.kuota_tambahan || 0);
  const verifiedOrders = allOrders.filter((o) => o.status === 'DIVERIFIKASI' || o.status === 'DITERIMA');
  const cancelledOrders = allOrders.filter((o) => {
    const s = String(o.status || '').toUpperCase();
    return (
      s.startsWith('BATAL') ||
      s === 'DITOLAK' ||
      s === 'KEDALUWARSA' ||
      s === 'REFUND' ||
      s === 'DIHAPUS' ||
      (s === 'MENUNGGU_PEMBAYARAN' && !isOrderPendingActive(o))
    );
  });
  const totalVerifiedTxCount = verifiedOrders.length;

  const kuotaDasar = santri ? calculateKuotaDasarSantri(santri.kategori_utama, santri.sub_kategori) : 2;
  const totalKuotaAkhir = kuotaDasar + totalVerifiedExtraSeats;

  // Active Pending Order yang masih berlaku (bila > 6 jam tanpa bukti, tidak lagi memblokir)
  const activePendingOrder = allOrders.find((o) => isOrderPendingActive(o));

  const sisaPaguGlobal = Math.max(0, paguTotal - totalTerisiGlobal);

  // Auto-penyesuaian pilihan jika sisa kuota tiba-tiba turun di bawah pilihan wali saat ini
  useEffect(() => {
    if (sisaPaguGlobal > 0 && jumlahBeli > sisaPaguGlobal) {
      setJumlahBeli(sisaPaguGlobal);
      setStatusMsg({
        tipe: 'error',
        text: `Sisa kuota baru saja berkurang menjadi ${sisaPaguGlobal} kursi. Jumlah pilihan Anda disesuaikan otomatis.`,
      });
    }
  }, [sisaPaguGlobal, jumlahBeli]);

  // Handler saat timer 6 jam tepat habis (dijamin terpicu maksimal 1x per ID pesanan)
  const handleTimerExpire = useCallback(
    async (orderId: string) => {
      if (!orderId || expiredOrderIdsRef.current.has(orderId)) return;
      expiredOrderIdsRef.current.add(orderId);
      await triggerClientExpireCheck({ force: true });
      await Promise.all([fetchAllOrders(false), fetchControl(false)]);
    },
    [fetchAllOrders, fetchControl]
  );

  // Handler Batal Mandiri oleh Wali sebelum unggah bukti transfer
  const handleCancelOwnOrder = async () => {
    if (!activePendingOrder || !santri) return;
    const orderId = String(activePendingOrder.id_pesanan || activePendingOrder.id || '');
    setIsCancellingOrder(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/verifikasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'cancel_public',
          id_pesanan: orderId,
          kode_santri: kodeAktif,
        }),
      });
      const resJson = await res.json();
      if (!res.ok || !resJson.ok) {
        setStatusMsg({
          tipe: 'error',
          text: resJson.error || 'Pesanan tidak dapat dibatalkan.',
        });
        await Promise.all([fetchAllOrders(false), fetchControl(false)]);
        return;
      }

      setStatusMsg({
        tipe: 'success',
        text: `Pesanan ${orderId} telah dibatalkan. Silakan buat pesanan baru jika masih membutuhkan kuota tambahan.`,
      });
      await Promise.all([fetchAllOrders(false), fetchControl(false)]);
    } catch (e: any) {
      setStatusMsg({
        tipe: 'error',
        text: `Gagal membatalkan pesanan: ${e?.message || e}`,
      });
    } finally {
      setIsCancellingOrder(false);
    }
  };



  // Handler Salin Nomor Rekening
  const handleCopyRekening = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText('320701010266508');
      setCopiedRekening(true);
      setTimeout(() => setCopiedRekening(false), 3000);
    }
  };

  // Handler Pilih Gambar Bukti Transfer (Fitur B)
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setStatusMsg({ tipe: 'error', text: 'Format file tidak didukung! Harap unggah foto/gambar bukti transfer (JPG/PNG/WebP).' });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setStatusMsg({ tipe: 'error', text: 'Ukuran file terlalu besar (maksimal 10MB).' });
      return;
    }

    setSelectedFile(file);
    setSelectedFileName(file.name);
    try {
      const base64 = await fileToBase64(file);
      setSelectedImage(base64);
      setStatusMsg(null);
    } catch (err) {
      console.warn('Error reading image file:', err);
    }
  };

  // Handler Kunci Pesanan Kuota Baru (Fitur A: Pembelian Berulang)
  const handleKunciPesanan = async () => {
    if (!santri) return;
    if (activePendingOrder) {
      setStatusMsg({
        tipe: 'error',
        text: `Anda masih memiliki pesanan (${activePendingOrder.id_pesanan}) yang sedang diproses. Selesaikan dulu atau tunggu verifikasi panitia.`,
      });
      return;
    }

    setIsSubmittingOrder(true);
    setStatusMsg(null);

    try {
      const now = new Date();
      const lockedUntil = new Date(now.getTime() + 6 * 60 * 60 * 1000);
      const randomDigits = Math.floor(10000 + Math.random() * 90000);
      const orderId = `KT-${randomDigits}`;
      const totalBayar = jumlahBeli * 75000;
      const namaWali = santri.nama_wali || santri.nama_wali_santri || santri.nama || 'Wali Santri';

      const newOrder = {
        id: orderId,
        id_pesanan: orderId,
        kode_santri: santri.kode,
        nama_wali: namaWali,
        jumlah_kursi: jumlahBeli,
        total_bayar: totalBayar,
        status: 'MENUNGGU_PEMBAYARAN',
        metode: 'TRANSFER_BRI',
        locked_until: lockedUntil.toISOString(),
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      };

      const res = await fetch('/api/verifikasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'order_public',
          newOrder,
        }),
      });
      const resJson = await res.json();

      if (!res.ok || !resJson.ok) {
        if (resJson?.reason === 'MELEBIHI_SISA' && Number(resJson.sisa) > 0) {
          setJumlahBeli(Number(resJson.sisa));
        }
        setStatusMsg({
          tipe: 'error',
          text: resJson?.error || 'Gagal mengunci pesanan. Silakan coba lagi.',
        });
        await Promise.all([fetchControl(false), fetchAllOrders(false)]);
        return;
      }

      const finalOrder = resJson.data || newOrder;
      await Promise.all([fetchAllOrders(false), fetchControl(false)]);
      setLockedOrderModal({
        idPesanan: finalOrder.id_pesanan || orderId,
        jumlahKursi: Number(finalOrder.jumlah_kursi || jumlahBeli),
        totalBayar: Number(finalOrder.total_bayar || totalBayar),
        lockedUntil: finalOrder.locked_until || lockedUntil.toISOString(),
      });
    } catch (e: any) {
      console.error('Exception creating order:', e);
      setStatusMsg({ tipe: 'error', text: `Terjadi kesalahan: ${e.message || e}` });
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // Handler Upload / Ganti Bukti Transfer (Fitur B) -> One-Click Direct WA Redirect
  const handleUploadProof = async () => {
    if (!selectedFile && !selectedImage) {
      setStatusMsg({ tipe: 'error', text: 'Silakan pilih foto atau file bukti transfer terlebih dahulu.' });
      return;
    }
    if (!activePendingOrder) return;

    setIsUploadingProof(true);
    setStatusMsg(null);

    try {
      let publicUrl = '';

      if (selectedFile) {
        const fileExt = selectedFile.name.split('.').pop() || 'jpg';
        const fileName = `bukti_${activePendingOrder.id_pesanan}_${Date.now()}.${fileExt}`;

        const { data: uploadData, error: uploadErr } = await supabase.storage
          .from('bukti-pembayaran')
          .upload(fileName, selectedFile, {
            upsert: false,
            contentType: selectedFile.type || 'image/jpeg',
          });

        if (uploadErr || !uploadData) {
          console.error('Error uploading to Supabase Storage:', uploadErr);
          setStatusMsg({
            tipe: 'error',
            text: `Gagal mengunggah file ke penyimpanan: ${uploadErr?.message || 'Storage error'}`,
          });
          return;
        }

        const { data: urlData } = supabase.storage
          .from('bukti-pembayaran')
          .getPublicUrl(fileName);
        publicUrl = urlData.publicUrl;
      } else if (selectedImage) {
        publicUrl = selectedImage;
      }

      const resProof = await fetch('/api/verifikasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'upload_proof',
          id_pesanan: activePendingOrder.id_pesanan,
          bukti_url: publicUrl,
        }),
      });
      const proofJson = await resProof.json();

      if (!resProof.ok || !proofJson.ok) {
        console.error('Error updating status in Supabase:', proofJson.error);
        setStatusMsg({ tipe: 'error', text: `Gagal memperbarui database: ${proofJson.error || 'Server error'}` });
        return;
      }

      const waUrl = buildBeliKuotaWaUrl({
        namaSantri: santri?.nama || '-',
        kodePesanan: activePendingOrder.id_pesanan || activePendingOrder.id || '-',
        jumlahKursi: Number(activePendingOrder.jumlah_kursi || 0),
        totalBayar: Number(activePendingOrder.total_bayar || 0),
      });

      setSelectedFile(null);
      setSelectedImage(null);
      setSelectedFileName('');
      setIsChangingProof(false);
      void fetchAllOrders(false);

      const isMobile =
        typeof navigator !== 'undefined' &&
        /Android|iPhone|iPad|iPod|Opera Mini|IEMobile/i.test(navigator.userAgent);
      if (isMobile) {
        window.location.href = waUrl;
      } else {
        const waPopup = window.open(waUrl, '_blank');
        if (!waPopup) {
          window.location.href = waUrl;
        }
      }
    } catch (e: any) {
      console.error('Exception uploading proof:', e);
      setStatusMsg({ tipe: 'error', text: `Terjadi kesalahan: ${e.message || e}` });
    } finally {
      setIsUploadingProof(false);
    }
  };

  // Loading state di-handle pada masing-masing section di bawah

  // ---------------------------------------------------------------------------
  // STATE LOADING / ERROR VIEW
  // ---------------------------------------------------------------------------
  if (loadingSantri || loadingControl || loadingOrders) {
    return (
      <div className="min-h-screen bg-transparent text-[#0F2C59] flex flex-col items-center justify-center p-6">
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-8 border border-white/70 shadow-xl text-center space-y-4 max-w-sm w-full">
          <Loader2 className="w-10 h-10 animate-spin text-[#1D4ED8] mx-auto" />
          <p className="font-serif font-bold text-sm text-[#0F2C59]">
            Memuat Data Pembelian Kuota...
          </p>
        </div>
      </div>
    );
  }

  if (!santri) {
    return (
      <div className="min-h-screen bg-transparent text-[#0F2C59] flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-8 border border-rose-300/80 shadow-xl text-center space-y-5 max-w-md w-full">
          <div className="w-14 h-14 rounded-2xl bg-rose-50/80 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h1 className="font-serif font-black text-xl text-[#322116]">Data Tidak Ditemukan</h1>
            <p className="text-xs text-stone-600 leading-relaxed">
              Kode santri <strong>{kodeSantri}</strong> tidak terdaftar dalam sistem database panitia.
            </p>
          </div>
          <Link
            href="/"
            className="w-full py-3 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center justify-center space-x-2 transition-all shadow-md cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda Portal</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-[#0F2C59] selection:bg-[#1D4ED8]/20 py-8 px-4 sm:px-6 relative overflow-x-hidden">
      <PortalBackground />
      <div className="max-w-xl mx-auto space-y-6 relative z-10">
        <BeliKuotaHeaderAndInfo
          santri={santri}
          isRefreshing={isRefreshing}
          onRefreshAll={handleRefreshAll}
          totalVerifiedExtraSeats={totalVerifiedExtraSeats}
          totalVerifiedTxCount={totalVerifiedTxCount}
          totalKuotaAkhir={totalKuotaAkhir}
          kuotaDasar={kuotaDasar}
          statusMsg={statusMsg}
          activePendingOrder={activePendingOrder}
        />

        {!kuotaSwitchAktif && !activePendingOrder ? (
          <BeliClosedNotice />
        ) : sisaPaguGlobal <= 0 && !activePendingOrder ? (
          <BeliPaguHabisNotice />
        ) : activePendingOrder ? (
          <BeliActiveOrderCard
            santri={santri}
            activePendingOrder={activePendingOrder}
            onTimerExpire={handleTimerExpire}
            onCancelOrder={handleCancelOwnOrder}
            isCancellingOrder={isCancellingOrder}
            copiedRekening={copiedRekening}
            onCopyRekening={handleCopyRekening}
            isChangingProof={isChangingProof}
            setIsChangingProof={setIsChangingProof}
            selectedFile={selectedFile}
            setSelectedFile={setSelectedFile}
            selectedImage={selectedImage}
            setSelectedImage={setSelectedImage}
            selectedFileName={selectedFileName}
            fileInputRef={fileInputRef}
            onFileChange={handleFileChange}
            setShowFullImageModal={setShowFullImageModal}
            onUploadProof={handleUploadProof}
            isUploadingProof={isUploadingProof}
          />
        ) : (
          <BeliOrderForm
            jumlahBeli={jumlahBeli}
            setJumlahBeli={setJumlahBeli}
            sisaPaguGlobal={sisaPaguGlobal}
            isSubmittingOrder={isSubmittingOrder}
            onKunciPesanan={handleKunciPesanan}
          />
        )}

        <BeliVerifiedHistory verifiedOrders={verifiedOrders} />

        <BeliCancelledHistory cancelledOrders={cancelledOrders} />

        <BeliFooter />
      </div>

      {showFullImageModal && (selectedImage || activePendingOrder?.bukti_url) && (
        <BeliFullImageModal
          src={selectedImage || activePendingOrder?.bukti_url}
          onClose={() => setShowFullImageModal(false)}
        />
      )}

      {lockedOrderModal && (
        <BeliOrderLockedModal
          order={lockedOrderModal}
          copiedRekening={copiedRekening}
          onCopyRekening={handleCopyRekening}
          onClose={() => {
            setLockedOrderModal(null);
            setTimeout(() => {
              document.getElementById('upload-bukti-section')?.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
              });
            }, 120);
          }}
        />
      )}
    </div>
  );
}
