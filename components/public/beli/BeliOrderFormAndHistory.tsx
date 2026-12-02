'use client';

import React, { useEffect } from 'react';
import {
  ShoppingBag,
  Info,
  X,
  Loader2,
  Plus,
  Minus,
  History,
  CheckCircle2,
  CreditCard,
  Copy,
  Check,
} from 'lucide-react';
import QuotaSoldOutCardContent from '@/components/public/QuotaSoldOutCardContent';
import PaymentCountdownTimer from './BeliPaymentCountdownTimer';
import { formatTanggalIndo, formatRupiahRibuan } from './types';

/* ===================================================================== */
/* SKENARIO A: FITUR DITUTUP PANITIA / KUOTA HABIS                       */
/* ===================================================================== */
export function BeliClosedNotice() {
  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-stone-300 shadow-md text-center space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-stone-100 text-stone-600 border border-stone-300 flex items-center justify-center mx-auto">
        <Info className="w-6 h-6" />
      </div>
      <div className="space-y-1">
        <h3 className="font-serif font-black text-base text-[#0F2C59]">
          Pembelian Kuota Tambahan Sedang Ditutup
        </h3>
        <p className="text-xs text-stone-600 leading-relaxed">
          Panitia belum membuka atau sedang menutup akses pembelian kuota tambahan kursi saat ini. Silakan berkonsultasi dengan panitia atau menunggu info resmi berikutnya.
        </p>
      </div>
    </div>
  );
}

export function BeliPaguHabisNotice() {
  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-[#E8DFD5] shadow-md">
      <QuotaSoldOutCardContent />
    </div>
  );
}

/* ===================================================================== */
/* SKENARIO C: FORM INPUT PEMBELIAN KUOTA BARU (FITUR A)                 */
/* ===================================================================== */
interface BeliOrderFormProps {
  jumlahBeli: number;
  setJumlahBeli: (v: number) => void;
  sisaPaguGlobal: number;
  isSubmittingOrder: boolean;
  onKunciPesanan: () => void;
}

export function BeliOrderForm({
  jumlahBeli,
  setJumlahBeli,
  sisaPaguGlobal,
  isSubmittingOrder,
  onKunciPesanan,
}: BeliOrderFormProps) {
  if (sisaPaguGlobal <= 0) {
    return <BeliPaguHabisNotice />;
  }

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-[#E8DFD5] shadow-sm space-y-6">
      <div className="space-y-1">
        <h3 className="font-serif font-black text-lg text-[#0F2C59]">
          Formulir Pemesanan Kuota Kursi Tambahan
        </h3>
        <p className="text-xs text-stone-600">
          Pembelian kuota tambahan tersedia selama masa pemesanan aktif dan kuota masih tersedia.
        </p>
      </div>

      {/* STEPPER INPUT JUMLAH KURSI */}
      <div className="p-4 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#BAE6FD]/70 text-xs">
          <span className="font-semibold text-stone-600">Sisa kuota tersedia saat ini:</span>
          <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-[#0F2C59] font-extrabold border border-blue-200">
            {sisaPaguGlobal} Kursi
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-[#0F2C59]">Jumlah Kuota Tambahan:</div>
            <div className="text-[10px] text-stone-500">Harga Rp 75.000 / kursi</div>
          </div>
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => setJumlahBeli(Math.max(1, jumlahBeli - 1))}
              disabled={jumlahBeli <= 1}
              aria-label="Kurangi jumlah kursi"
              className="w-11 h-11 rounded-xl bg-white border border-[#BAE6FD] text-[#0F2C59] font-black text-base flex items-center justify-center hover:bg-stone-100 disabled:opacity-40 cursor-pointer active:scale-95"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="font-mono font-black text-xl w-6 text-center text-[#0F2C59]">
              {jumlahBeli}
            </span>
            <button
              type="button"
              onClick={() => setJumlahBeli(Math.min(sisaPaguGlobal, jumlahBeli + 1))}
              disabled={jumlahBeli >= sisaPaguGlobal}
              aria-label="Tambah jumlah kursi"
              className="w-11 h-11 rounded-xl bg-[#1D4ED8] text-white font-black text-base flex items-center justify-center hover:bg-[#1E40AF] disabled:opacity-40 cursor-pointer active:scale-95 shadow-xs"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {sisaPaguGlobal === 1 && (
          <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            Maksimal sesuai sisa kuota tersedia (1 kursi).
          </p>
        )}

        {/* Rincian Total Tagihan */}
        <div className="pt-3 border-t border-[#BAE6FD] flex items-center justify-between text-xs">
          <span className="text-stone-600 font-semibold">Total Pembayaran:</span>
          <span className="font-serif font-black text-lg text-blue-700">
            Rp {(jumlahBeli * 75000).toLocaleString('id-ID')}
          </span>
        </div>
      </div>

      {/* TOMBOL KUNCI PESANAN */}
      <button
        type="button"
        onClick={onKunciPesanan}
        disabled={isSubmittingOrder || sisaPaguGlobal <= 0}
        className="w-full min-h-[44px] py-3.5 rounded-2xl bg-gradient-to-r from-[#1D4ED8] via-[#3B82F6] to-[#1D4ED8] hover:brightness-105 disabled:opacity-50 text-white font-serif font-black text-xs sm:text-sm tracking-wide shadow-lg transition-all transform hover:scale-[1.01] active:scale-[0.99] cursor-pointer flex items-center justify-center space-x-2 border border-sky-200/40"
      >
        {isSubmittingOrder ? (
          <>
            <Loader2 className="w-4.5 h-4.5 animate-spin text-amber-200" />
            <span>Mengunci Pesanan di Database...</span>
          </>
        ) : (
          <>
            <ShoppingBag className="w-4.5 h-4.5 text-amber-200" />
            <span>Kunci Pesanan &amp; Lanjut Bayar</span>
          </>
        )}
      </button>

      <p className="text-[11px] text-stone-500 leading-relaxed text-center">
        Pesanan yang belum dibayar otomatis batal setelah 6 jam (atau dapat dibatalkan mandiri sebelum transfer).
        Pengembalian dana (refund) kuota yang sudah diverifikasi hanya dilayani pada Hari-H acara di Sekretariat Panitia.
      </p>
    </div>
  );
}

/* FITUR A: RIWAYAT SEMUA PEMBELIAN KUOTA SANTRI (Hanya DIVERIFIKASI / DITERIMA) */
export function BeliVerifiedHistory({ verifiedOrders }: { verifiedOrders: any[] }) {
  if (verifiedOrders.length === 0) return null;
  return (
    <div className="bg-white rounded-3xl p-6 border-2 border-[#E8DFD5] shadow-xs space-y-4">
      <div className="flex items-center space-x-2 border-b border-stone-100 pb-3">
        <History className="w-4 h-4 text-[#1D4ED8]" />
        <h3 className="font-serif font-bold text-sm text-[#0F2C59]">
          Riwayat Transaksi Kuota Tambahan Disetujui ({verifiedOrders.length})
        </h3>
      </div>

      <div className="space-y-2.5">
        {verifiedOrders.map((order) => {
          return (
            <div
              key={order.id_pesanan || order.id}
              className="p-3.5 rounded-2xl bg-[#F0F9FF] border border-[#E8DFD5] flex items-center justify-between text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-mono font-bold text-[#322116]">
                    {order.id_pesanan || order.id}
                  </span>
                  <span className="text-stone-400">•</span>
                  <span className="font-semibold text-stone-700">
                    +{order.jumlah_kursi} Kursi
                  </span>
                </div>
                <div className="text-[10px] text-stone-500">
                  {formatTanggalIndo(order.created_at)}
                </div>
              </div>

              <div className="text-right space-y-1">
                <div className="font-bold text-[#0F2C59]">
                  Rp {Number(order.total_bayar || 0).toLocaleString('id-ID')}
                </div>
                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-300">
                  Terverifikasi
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* RIWAYAT PEMBATALAN & REFUND HARI-H */
export function BeliCancelledHistory({ cancelledOrders }: { cancelledOrders: any[] }) {
  if (!cancelledOrders || cancelledOrders.length === 0) return null;

  return (
    <div className="bg-white rounded-3xl p-6 border-2 border-[#E8DFD5] shadow-xs space-y-4">
      <div className="flex items-center space-x-2 border-b border-stone-100 pb-3">
        <History className="w-4 h-4 text-rose-600" />
        <h3 className="font-serif font-bold text-sm text-[#0F2C59]">
          Riwayat Pembatalan &amp; Refund ({cancelledOrders.length})
        </h3>
      </div>

      <div className="space-y-2.5">
        {cancelledOrders.map((order) => {
          const orderId = order.id_pesanan || order.id;
          const refundStatus = String(order.refund_status || '').toUpperCase();
          const refundNominal = Number(
            order.refund_nominal ?? order.total_bayar ?? Number(order.jumlah_kursi || 1) * 75000
          );

          return (
            <div
              key={orderId}
              className="p-3.5 rounded-2xl bg-rose-50/50 border border-rose-200/80 space-y-2 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono font-bold text-[#322116]">{orderId}</span>
                    <span className="text-stone-400">·</span>
                    <span className="font-semibold text-stone-700">{order.jumlah_kursi} Kursi</span>
                  </div>
                  <div className="text-[10px] text-stone-500">
                    {formatTanggalIndo(order.dibatalkan_at || order.updated_at || order.created_at)}
                  </div>
                </div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-900 border border-rose-300 shrink-0">
                  {order.status || 'Dibatalkan'}
                </span>
              </div>

              {order.alasan_batal && (
                <p className="text-[11px] text-stone-600">
                  Keterangan: <span className="font-medium text-stone-800">{order.alasan_batal}</span>
                </p>
              )}

              {refundStatus === 'MENUNGGU_REFUND_HARI_H' && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-[11px] font-semibold">
                  Refund sebesar <strong>Rp {refundNominal.toLocaleString('id-ID')}</strong> dapat diambil pada saat Hari-H acara di Meja Sekretariat Panitia.
                </div>
              )}

              {refundStatus === 'SUDAH_REFUND' && (
                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-[11px] font-semibold">
                  Refund sebesar <strong>Rp {refundNominal.toLocaleString('id-ID')}</strong> telah selesai diserahkan.
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* FOOTER INFORMASI BANTUAN */
export function BeliFooter() {
  return (
    <div
      data-testid="beli-footer-card"
      className="bg-white/80 backdrop-blur-md border border-white/60 rounded-2xl p-4 sm:p-6 shadow-lg max-w-2xl mx-auto text-center !mt-8 mb-8 space-y-1.5"
    >
      <p className="font-serif font-bold text-xs sm:text-sm text-[#0F2C59]">
        Pondok Pesantren Putri Tahfizhil Qur-an &amp; MHMTQ Lirboyo
      </p>
      <p className="text-[11px] sm:text-xs text-slate-600 leading-relaxed">
        Jika membutuhkan bantuan, silakan hubungi Sekretariat Haflah di{' '}
        <a
          href="https://wa.me/6285181805377?text=Assalamu%27alaikum%20Sekretariat%20Haflah%2C%20saya%20membutuhkan%20bantuan."
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-700 hover:text-blue-800 font-bold hover:underline cursor-pointer"
        >
          0851-8180-5377
        </a>
      </p>
    </div>
  );
}

/* MODAL FULL PREVIEW IMAGE */
export function BeliFullImageModal({ src, onClose }: { src: string; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in"
      onClick={onClose}
    >
      <div className="relative max-w-3xl w-full bg-stone-900 rounded-3xl p-3 border border-stone-700 overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        <img
          src={src}
          alt="Bukti Transfer Full"
          className="w-full max-h-[85vh] object-contain rounded-2xl mx-auto"
        />
      </div>
    </div>
  );
}

/* POP-UP INSTRUKSI TRANSFER SETELAH PESANAN DIKUNCI (TANPA WA CHECKOUT) */
export interface BeliLockedOrderInfo {
  idPesanan: string;
  jumlahKursi: number;
  totalBayar: number;
  lockedUntil: string;
}

export function BeliOrderLockedModal({
  order,
  copiedRekening,
  onCopyRekening,
  onClose,
}: {
  order: BeliLockedOrderInfo;
  copiedRekening: boolean;
  onCopyRekening: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="locked-order-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2C59]/60 backdrop-blur-md animate-in fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="relative max-w-md w-full bg-white/90 backdrop-blur-xl rounded-3xl border-2 border-white/80 shadow-2xl p-6 sm:p-7 space-y-5 text-[#0F2C59]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pop-up instruksi transfer"
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/80 hover:bg-white text-stone-500 hover:text-[#0F2C59] border border-[#BAE6FD] flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center space-y-2 pt-1">
          <div className="w-12 h-12 rounded-2xl bg-blue-100 text-[#1D4ED8] border border-blue-200 flex items-center justify-center mx-auto shadow-xs">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3
            id="locked-order-modal-title"
            className="font-serif font-black text-xl text-[#0F2C59]"
          >
            Pesanan Berhasil Dikunci!
          </h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            Silakan lakukan transfer ke rekening berikut dalam batas waktu 6 jam.
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#F0F9FF]/90 border border-[#BAE6FD] space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-stone-600">ID Pesanan:</span>
            <strong className="font-mono text-[#0F2C59]">{order.idPesanan}</strong>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-stone-600">Jumlah Kuota:</span>
            <strong className="text-[#0F2C59]">{order.jumlahKursi} Kursi</strong>
          </div>
          <div className="flex items-center justify-between pt-1.5 border-t border-[#BAE6FD] text-sm font-bold">
            <span className="text-[#0F2C59]">Total Transfer:</span>
            <span className="font-serif font-black text-[#1D4ED8]">
              Rp {formatRupiahRibuan(order.totalBayar)}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#FAF0E6]/90 to-[#F0F9FF]/90 border-2 border-[#BAE6FD] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] flex items-center space-x-1.5">
              <CreditCard className="w-4 h-4 text-[#1D4ED8]" />
              <span>Rekening Resmi Panitia (BRI)</span>
            </span>
            <span className="text-[10px] font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded-full border border-blue-300">
              Bank BRI
            </span>
          </div>

          <div className="p-3 bg-white/95 rounded-xl border border-[#BAE6FD] flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] text-stone-500 uppercase font-bold">Nomor Rekening:</div>
              <div className="font-mono font-black text-base sm:text-lg text-[#322116] tracking-wider">
                320701010266508
              </div>
              <div className="text-[11px] font-semibold text-[#1D4ED8]">
                a.n. Ahmad Chamdan Yuwafin
              </div>
            </div>
            <button
              type="button"
              onClick={onCopyRekening}
              className="px-3 py-2 rounded-xl bg-[#F0F9FF] hover:bg-[#E0F2FE] text-[#1E3A8A] text-xs font-bold border border-[#BAE6FD] flex items-center space-x-1 transition-colors cursor-pointer shrink-0"
            >
              {copiedRekening ? (
                <>
                  <Check className="w-4 h-4 text-blue-600" />
                  <span className="text-blue-700">Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#1D4ED8]" />
                  <span>Salin</span>
                </>
              )}
            </button>
          </div>
        </div>

        <PaymentCountdownTimer lockedUntil={order.lockedUntil} onExpire={onClose} />

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#1D4ED8] via-[#3B82F6] to-[#1D4ED8] hover:brightness-105 text-white font-serif font-black text-xs sm:text-sm shadow-lg transition-all active:scale-[0.99] cursor-pointer"
        >
          Mengerti / Tutup
        </button>
      </div>
    </div>
  );
}
