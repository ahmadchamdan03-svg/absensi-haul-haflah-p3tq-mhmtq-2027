'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Check,
  CreditCard,
  Plus,
  Search,
  Banknote,
  Loader2,
  ExternalLink,
  Download,
  Upload,
  SlidersHorizontal,
  Ban,
  HandCoins,
  XCircle,
} from 'lucide-react';
import type { PreviewBuktiModalData } from '@/lib/hooks/useVerifikasiData';
import { HARGA_KURSI_TAMBAHAN } from '@/lib/kuota-config';

export function VerifikasiModals({
  previewBuktiModal,
  setPreviewBuktiModal,
  isUpdatingProof,
  isDownloadingProof,
  handleDownloadBuktiOrder,
  handleUpdateBuktiOrder,
  showPaguModal,
  setShowPaguModal,
  paguTotal,
  paguTerjual,
  paguDikunci,
  isSavingPagu,
  handleUpdatePaguGlobal,
  rejectTargetOrder,
  setRejectTargetOrder,
  isProcessing,
  handleTolakOrder,
  cancelVerifiedTargetOrder,
  setCancelVerifiedTargetOrder,
  isCancellingVerified,
  handleCancelVerifiedOrder,
  completeRefundTargetOrder,
  setCompleteRefundTargetOrder,
  isCompletingRefund,
  handleCompleteRefundOrder,
  showAddManualModal,
  setShowAddManualModal,
  handleSubmitTambahManual,
  searchSantriText,
  setSearchSantriText,
  selectedSantriKode,
  setSelectedSantriKode,
  filteredSantriList,
  selectedSantri,
  manualJumlah,
  setManualJumlah,
  manualMetode,
  setManualMetode,
  manualLangsungVerifikasi,
  setManualLangsungVerifikasi,
  manualKirimWa,
  setManualKirimWa,
  isSubmittingManual,
}: {
  previewBuktiModal: PreviewBuktiModalData | null;
  setPreviewBuktiModal: (val: PreviewBuktiModalData | null) => void;
  isUpdatingProof: boolean;
  isDownloadingProof: boolean;
  handleDownloadBuktiOrder: (data: PreviewBuktiModalData) => void;
  handleUpdateBuktiOrder: (
    data: PreviewBuktiModalData,
    file: File,
    catatan?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  showPaguModal: boolean;
  setShowPaguModal: (val: boolean) => void;
  paguTotal: number;
  paguTerjual: number;
  paguDikunci: number;
  isSavingPagu: boolean;
  handleUpdatePaguGlobal: (newPagu: number) => Promise<{ ok: boolean; error?: string }>;
  rejectTargetOrder: any | null;
  setRejectTargetOrder: (val: any | null) => void;
  isProcessing: boolean;
  handleTolakOrder: (item: any, alasan?: string) => Promise<{ ok: boolean; error?: string }>;
  cancelVerifiedTargetOrder: any | null;
  setCancelVerifiedTargetOrder: (val: any | null) => void;
  isCancellingVerified: boolean;
  handleCancelVerifiedOrder: (params: {
    order: any;
    jumlahBatal: number;
    kategoriBatal: 'REFUND_WALI' | 'KOREKSI_DUPLIKAT';
    alasan: string;
    kirimWa: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  completeRefundTargetOrder: any | null;
  setCompleteRefundTargetOrder: (val: any | null) => void;
  isCompletingRefund: boolean;
  handleCompleteRefundOrder: (params: {
    order: any;
    refundCatatan: string;
    refundBuktiFile: File | null;
    kirimWa: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  showAddManualModal: boolean;
  setShowAddManualModal: (val: boolean) => void;
  handleSubmitTambahManual: (e: React.FormEvent) => void;
  searchSantriText: string;
  setSearchSantriText: (val: string) => void;
  selectedSantriKode: string;
  setSelectedSantriKode: (val: string) => void;
  filteredSantriList: any[];
  selectedSantri: any;
  manualJumlah: number;
  setManualJumlah: (val: number) => void;
  manualMetode: 'TUNAI' | 'TRANSFER';
  setManualMetode: (val: 'TUNAI' | 'TRANSFER') => void;
  manualLangsungVerifikasi: boolean;
  setManualLangsungVerifikasi: (val: boolean) => void;
  manualKirimWa: boolean;
  setManualKirimWa: (val: boolean) => void;
  isSubmittingManual: boolean;
}) {
  const [isReplacingProof, setIsReplacingProof] = useState(false);
  const [replacementFile, setReplacementFile] = useState<File | null>(null);
  const [replacementPreviewUrl, setReplacementPreviewUrl] = useState<string | null>(null);
  const [replacementNote, setReplacementNote] = useState('');
  const [replacementError, setReplacementError] = useState<string | null>(null);
  const [replacementSuccess, setReplacementSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // State Modal Pagu
  const [paguInput, setPaguInput] = useState<string>(String(paguTotal));
  const [paguError, setPaguError] = useState<string | null>(null);

  // State Modal Tolak
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);

  // State Modal Batalkan Terverifikasi
  const [cancelJumlah, setCancelJumlah] = useState(1);
  const [cancelKategori, setCancelKategori] = useState<'REFUND_WALI' | 'KOREKSI_DUPLIKAT'>('REFUND_WALI');
  const [cancelAlasan, setCancelAlasan] = useState('');
  const [cancelKirimWa, setCancelKirimWa] = useState(true);
  const [cancelError, setCancelError] = useState<string | null>(null);

  // State Modal Selesaikan Refund Hari-H
  const [refundCatatan, setRefundCatatan] = useState('');
  const [refundBuktiFile, setRefundBuktiFile] = useState<File | null>(null);
  const [refundBuktiPreviewUrl, setRefundBuktiPreviewUrl] = useState<string | null>(null);
  const [refundKirimWa, setRefundKirimWa] = useState(true);
  const [refundError, setRefundError] = useState<string | null>(null);

  useEffect(() => {
    if (showPaguModal) {
      setPaguInput(String(paguTotal));
      setPaguError(null);
    }
  }, [showPaguModal, paguTotal]);

  useEffect(() => {
    if (rejectTargetOrder) {
      setRejectReason('');
      setRejectError(null);
    }
  }, [rejectTargetOrder]);

  useEffect(() => {
    if (cancelVerifiedTargetOrder) {
      const totalKursi = Number(cancelVerifiedTargetOrder.jumlah_kursi || 1);
      setCancelJumlah(totalKursi);
      setCancelKategori('REFUND_WALI');
      setCancelAlasan('');
      setCancelKirimWa(true);
      setCancelError(null);
    }
  }, [cancelVerifiedTargetOrder]);

  useEffect(() => {
    if (completeRefundTargetOrder) {
      setRefundCatatan('');
      setRefundBuktiFile(null);
      setRefundBuktiPreviewUrl(null);
      setRefundKirimWa(true);
      setRefundError(null);
    }
  }, [completeRefundTargetOrder]);

  useEffect(() => {
    return () => {
      if (refundBuktiPreviewUrl) {
        URL.revokeObjectURL(refundBuktiPreviewUrl);
      }
    };
  }, [refundBuktiPreviewUrl]);

  const resetReplacementForm = () => {
    setIsReplacingProof(false);
    setReplacementFile(null);
    setReplacementPreviewUrl(null);
    setReplacementNote('');
    setReplacementError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    resetReplacementForm();
    setReplacementSuccess(null);
  }, [previewBuktiModal?.orderId]);

  useEffect(() => {
    return () => {
      if (replacementPreviewUrl) {
        URL.revokeObjectURL(replacementPreviewUrl);
      }
    };
  }, [replacementPreviewUrl]);

  useEffect(() => {
    if (!previewBuktiModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isUpdatingProof) {
        setPreviewBuktiModal(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewBuktiModal, isUpdatingProof, setPreviewBuktiModal]);

  const handleSelectReplacementFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setReplacementError(null);
    setReplacementSuccess(null);
    if (!file) {
      setReplacementFile(null);
      setReplacementPreviewUrl(null);
      return;
    }
    if (!file.type.startsWith('image/')) {
      setReplacementError('Format file tidak didukung. Harap pilih gambar (JPG, PNG, atau WebP).');
      e.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setReplacementError('Ukuran file terlalu besar (maksimal 10 MB).');
      e.target.value = '';
      return;
    }
    if (replacementPreviewUrl) {
      URL.revokeObjectURL(replacementPreviewUrl);
    }
    setReplacementFile(file);
    setReplacementPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmitReplacement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewBuktiModal || !replacementFile) return;
    setReplacementError(null);
    setReplacementSuccess(null);

    const res = await handleUpdateBuktiOrder(previewBuktiModal, replacementFile, replacementNote);
    if (!res.ok) {
      setReplacementError(res.error || 'Gagal memperbarui bukti transfer.');
      return;
    }

    resetReplacementForm();
    setReplacementSuccess('Bukti transfer berhasil diperbarui dan dicatat di Audit Log.');
  };

  return (
    <>
      {/* MODAL PREVIEW BUKTI TRANSFER */}
      {previewBuktiModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in"
          onClick={() => {
            if (!isUpdatingProof) setPreviewBuktiModal(null);
          }}
        >
          <div
            className="relative max-w-2xl w-full max-h-[92dvh] overflow-y-auto bg-stone-900 rounded-3xl p-4 border border-stone-700 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 text-white border-b border-stone-800 pb-3 px-1">
              <div className="min-w-0">
                <h3 className="font-serif font-bold text-sm truncate">{previewBuktiModal.title}</h3>
                <p className="text-[11px] text-stone-400 truncate mt-0.5">
                  Kode: {previewBuktiModal.kodeSantri || '-'} · Santri: {previewBuktiModal.namaSantri} · Status:{' '}
                  {previewBuktiModal.status || '-'}
                </p>
              </div>
              <button
                type="button"
                disabled={isUpdatingProof}
                onClick={() => setPreviewBuktiModal(null)}
                aria-label="Tutup pratinjau bukti"
                className="w-9 h-9 shrink-0 rounded-full bg-stone-800 hover:bg-stone-700 disabled:opacity-50 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl bg-black flex items-center justify-center max-h-[60vh]">
              <img
                src={previewBuktiModal.url}
                alt="Bukti Transfer"
                className="max-h-[60vh] w-auto object-contain mx-auto"
              />
            </div>

            {replacementSuccess && (
              <div className="p-3 rounded-xl bg-blue-950/80 border border-blue-700 text-blue-100 text-xs font-semibold flex items-center gap-2">
                <Check className="w-4 h-4 text-blue-300 shrink-0" />
                <span>{replacementSuccess}</span>
              </div>
            )}

            {isReplacingProof && (
              <form
                onSubmit={handleSubmitReplacement}
                className="p-3.5 rounded-2xl bg-stone-800/90 border border-stone-700 space-y-3 text-xs text-stone-100"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-amber-200">Unggah Bukti Transfer Pengganti</span>
                  <span className="text-[11px] text-stone-400">JPG / PNG / WebP (Maks 10 MB)</span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleSelectReplacementFile}
                  disabled={isUpdatingProof}
                  className="block w-full text-xs text-stone-200 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-600 file:text-white hover:file:bg-amber-500 file:cursor-pointer cursor-pointer"
                />

                {replacementPreviewUrl && (
                  <div className="rounded-xl bg-black/70 border border-stone-700 p-2 flex items-center justify-center max-h-40 overflow-hidden">
                    <img
                      src={replacementPreviewUrl}
                      alt="Pratinjau bukti baru"
                      className="max-h-36 w-auto object-contain"
                    />
                  </div>
                )}

                <input
                  type="text"
                  value={replacementNote}
                  onChange={(e) => setReplacementNote(e.target.value)}
                  disabled={isUpdatingProof}
                  placeholder="Alasan penggantian bukti, mis. wali salah unggah (opsional)"
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-900 border border-stone-700 text-stone-100 placeholder:text-stone-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />

                <p className="text-[11px] text-stone-400">
                  Bukti lama tetap tersimpan di Audit Log dan status pesanan ({previewBuktiModal.status || '-'}) tidak berubah.
                </p>

                {replacementError && (
                  <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-700 text-rose-200 text-xs font-semibold">
                    {replacementError}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={isUpdatingProof}
                    onClick={resetReplacementForm}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-stone-700 hover:bg-stone-600 disabled:opacity-50 text-stone-100 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={!replacementFile || isUpdatingProof}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center space-x-1.5 transition-colors cursor-pointer"
                  >
                    {isUpdatingProof ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Simpan Bukti Baru</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isUpdatingProof}
                onClick={() => {
                  setReplacementError(null);
                  setReplacementSuccess(null);
                  setIsReplacingProof((prev) => !prev);
                }}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                  isReplacingProof
                    ? 'bg-stone-700 hover:bg-stone-600 text-white'
                    : 'bg-amber-600 hover:bg-amber-500 text-white'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>Perbarui Bukti</span>
              </button>

              <button
                type="button"
                disabled={isDownloadingProof || isUpdatingProof}
                onClick={() => handleDownloadBuktiOrder(previewBuktiModal)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 disabled:opacity-50 text-white border border-stone-600 text-xs font-bold inline-flex items-center space-x-1.5 transition-colors cursor-pointer"
              >
                {isDownloadingProof ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mengunduh...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Download</span>
                  </>
                )}
              </button>

              <a
                href={previewBuktiModal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center space-x-1.5 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Buka Gambar Ukuran Penuh</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH MANUAL PANITIA (KASIR) */}
      {showAddManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white/80 backdrop-blur-xl rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-white/80 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-9 h-9 rounded-xl bg-sky-100 border border-sky-300 text-blue-950 flex items-center justify-center">
                  <Plus className="w-5 h-5 text-blue-900" />
                </div>
                <div>
                  <h4 className="font-serif font-black text-base text-[#0F2C59]">
                    Tambah Kuota Manual (Kasir)
                  </h4>
                  <p className="text-xs text-stone-500">Entri kuota kas tunai atau transfer panitia</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddManualModal(false)}
                className="w-8 h-8 rounded-full hover:bg-stone-100 text-stone-500 hover:text-stone-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitTambahManual} className="space-y-4 text-xs">
              {/* Cari Santri */}
              <div className="space-y-1.5">
                <label className="font-bold text-[#0F2C59] block">Cari &amp; Pilih Santri:</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchSantriText}
                    onChange={(e) => {
                      setSearchSantriText(e.target.value);
                      setSelectedSantriKode('');
                    }}
                    placeholder="Ketik nama santri, wali, atau kode SHxxxx..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] focus:bg-white text-stone-800 focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                </div>

                {/* Dropdown hasil cari santri */}
                {filteredSantriList.length > 0 && !selectedSantriKode && (
                  <div className="max-h-44 overflow-y-auto border border-white/60 rounded-xl bg-white/95 backdrop-blur-md shadow-lg divide-y divide-stone-100/60">
                    {filteredSantriList.map((s) => (
                      <button
                        key={s.id || s.kode}
                        type="button"
                        onClick={() => {
                          setSelectedSantriKode(s.kode);
                          setSearchSantriText(`${s.nama} (${s.kode})`);
                        }}
                        className="w-full text-left p-2.5 hover:bg-sky-100/60 transition-colors flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <div className="font-bold text-[#0F2C59]">{s.nama}</div>
                          <div className="text-[10px] text-stone-500">
                            Wali: {s.nama_wali || s.nama} · Kelas {s.kelas || '-'}
                          </div>
                        </div>
                        <span className="font-mono text-[10px] bg-sky-100 text-blue-950 px-2 py-0.5 rounded border border-sky-300">
                          {s.kode}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {selectedSantri && (
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-300 text-blue-950 font-medium flex items-center justify-between">
                    <div>
                      <span className="font-bold block">{selectedSantri.nama}</span>
                      <span className="text-[10px] text-blue-800">
                        Wali: {selectedSantri.nama_wali} · Sisa Tambahan Aktif: +{selectedSantri.kuota_tambahan || 0}
                      </span>
                    </div>
                    <Check className="w-4 h-4 text-blue-600 shrink-0" />
                  </div>
                )}
              </div>

              {/* Stepper Jumlah Kursi */}
              <div className="space-y-1.5">
                <label className="font-bold text-[#0F2C59] block">Jumlah Kuota Tambahan:</label>
                <div className="flex items-center space-x-3 p-3 bg-white/50 backdrop-blur-xs rounded-xl border border-white/60">
                  <button
                    type="button"
                    onClick={() => setManualJumlah(Math.max(1, manualJumlah - 1))}
                    className="w-9 h-9 rounded-lg bg-white/70 backdrop-blur-xs border border-white/80 font-black text-sm cursor-pointer hover:bg-white active:scale-95"
                  >
                    −
                  </button>
                  <span className="font-serif font-black text-lg text-[#0F2C59] w-8 text-center">
                    {manualJumlah}
                  </span>
                  <button
                    type="button"
                    onClick={() => setManualJumlah(manualJumlah + 1)}
                    className="w-9 h-9 rounded-lg bg-[#1D4ED8] text-white font-black text-sm cursor-pointer hover:bg-[#1E40AF] active:scale-95"
                  >
                    +
                  </button>
                  <div className="flex-1 text-right text-xs">
                    <span className="text-stone-500">Total:</span>{' '}
                    <strong className="text-blue-700 font-serif font-black text-sm">
                      Rp {(manualJumlah * 75000).toLocaleString('id-ID')}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Metode Pembayaran */}
              <div className="space-y-1.5">
                <label className="font-bold text-[#0F2C59] block">Metode Pembayaran:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setManualMetode('TUNAI')}
                    className={`py-2.5 px-3 rounded-xl border font-bold text-xs flex items-center justify-center space-x-1.5 cursor-pointer ${
                      manualMetode === 'TUNAI'
                        ? 'bg-blue-700 text-white border-blue-800 shadow-sm'
                        : 'bg-[#F0F9FF] text-stone-700 border-[#BAE6FD]'
                    }`}
                  >
                    <Banknote className="w-4 h-4" />
                    <span>Kas Tunai</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualMetode('TRANSFER')}
                    className={`py-2.5 px-3 rounded-xl border font-bold text-xs flex items-center justify-center space-x-1.5 cursor-pointer ${
                      manualMetode === 'TRANSFER'
                        ? 'bg-blue-700 text-white border-blue-800 shadow-sm'
                        : 'bg-[#F0F9FF] text-stone-700 border-[#BAE6FD]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Transfer BRI</span>
                  </button>
                </div>
              </div>

              {/* Checkboxes Options */}
              <div className="space-y-2 pt-1">
                <label className="flex items-center space-x-2 cursor-pointer text-xs font-semibold text-[#0F2C59]">
                  <input
                    type="checkbox"
                    checked={manualLangsungVerifikasi}
                    onChange={(e) => setManualLangsungVerifikasi(e.target.checked)}
                    className="rounded border-[#BAE6FD] text-[#1D4ED8] focus:ring-[#1D4ED8] w-4 h-4"
                  />
                  <span>Langsung Verifikasi &amp; Aktifkan Kuota Santri</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer text-xs font-semibold text-[#0F2C59]">
                  <input
                    type="checkbox"
                    checked={manualKirimWa}
                    onChange={(e) => setManualKirimWa(e.target.checked)}
                    className="rounded border-[#BAE6FD] text-[#1D4ED8] focus:ring-[#1D4ED8] w-4 h-4"
                  />
                  <span>Kirim Notifikasi WhatsApp Konfirmasi ke Wali Santri</span>
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddManualModal(false)}
                  className="flex-1 py-3 rounded-2xl border border-[#BAE6FD] text-stone-600 hover:bg-[#F0F9FF] font-bold cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingManual || !selectedSantriKode}
                  className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#3B82F6] hover:brightness-105 disabled:opacity-50 text-white font-bold transition-all shadow-md flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  {isSubmittingManual ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-200" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 text-amber-200" />
                      <span>Simpan Transaksi</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ATUR PAGU KUOTA TAMBAHAN */}
      {showPaguModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in"
          onClick={() => {
            if (!isSavingPagu) setShowPaguModal(false);
          }}
        >
          <div
            className="bg-white/95 backdrop-blur-xl rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-white/80 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-9 h-9 rounded-xl bg-sky-100 border border-sky-300 text-[#0F2C59] flex items-center justify-center">
                  <SlidersHorizontal className="w-4 h-4 text-[#1D4ED8]" />
                </div>
                <div>
                  <h4 className="font-serif font-black text-base text-[#0F2C59]">
                    Atur Batas Pagu Kuota Tambahan
                  </h4>
                  <p className="text-[11px] text-stone-500">
                    Saat ini terverifikasi {paguTerjual} kursi &amp; dikunci {paguDikunci} kursi
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSavingPagu}
                onClick={() => setShowPaguModal(false)}
                aria-label="Tutup modal pagu"
                className="w-9 h-9 rounded-full hover:bg-stone-100 text-stone-500 hover:text-stone-800 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setPaguError(null);
                const parsed = Number(paguInput);
                if (!Number.isInteger(parsed) || parsed < 0 || parsed > 5000) {
                  setPaguError('Masukkan angka bulat antara 0 sampai 5000.');
                  return;
                }
                const res = await handleUpdatePaguGlobal(parsed);
                if (!res.ok) {
                  setPaguError(res.error || 'Gagal memperbarui pagu.');
                  return;
                }
                setShowPaguModal(false);
              }}
              className="space-y-4 text-xs"
            >
              <div className="space-y-1.5">
                <label className="font-bold text-[#0F2C59] block">Jumlah Pagu Total (Kursi):</label>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step={1}
                  value={paguInput}
                  onChange={(e) => setPaguInput(e.target.value)}
                  disabled={isSavingPagu}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] focus:bg-white text-base font-mono font-bold text-[#0F2C59] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-stone-500 block">Pilihan Cepat:</span>
                <div className="grid grid-cols-4 gap-2">
                  {[100, 300, 400, 500].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={isSavingPagu}
                      onClick={() => setPaguInput(String(preset))}
                      className={`min-h-[44px] rounded-xl border font-mono font-bold text-xs cursor-pointer transition-colors ${
                        Number(paguInput) === preset
                          ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                          : 'bg-white hover:bg-[#F0F9FF] text-[#0F2C59] border-[#BAE6FD]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {Number.isFinite(Number(paguInput)) && Number(paguInput) < paguTerjual + paguDikunci && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold">
                  Perhatian: Nilai ({Number(paguInput)}) lebih kecil dari kursi terisi saat ini ({paguTerjual + paguDikunci}).
                  Pesanan yang sudah ada tidak terhapus, tetapi pembelian baru otomatis ditutup (Kuota Habis).
                </div>
              )}

              {paguError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                  {paguError}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSavingPagu}
                  onClick={() => setShowPaguModal(false)}
                  className="min-h-[44px] flex-1 py-2.5 rounded-2xl border border-[#BAE6FD] text-stone-600 hover:bg-[#F0F9FF] font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingPagu}
                  className="min-h-[44px] flex-1 py-2.5 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 text-white font-bold inline-flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  {isSavingPagu ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Simpan Pagu</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TOLAK PESANAN (DENGAN ALASAN) */}
      {rejectTargetOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in"
          onClick={() => {
            if (!isProcessing) setRejectTargetOrder(null);
          }}
        >
          <div
            className="bg-white/95 backdrop-blur-xl rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-white/80 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-9 h-9 rounded-xl bg-rose-100 border border-rose-200 text-rose-700 flex items-center justify-center">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-serif font-black text-base text-[#0F2C59]">
                    Tolak Pesanan {rejectTargetOrder.id_pesanan || rejectTargetOrder.id}
                  </h4>
                  <p className="text-[11px] text-stone-500">
                    {rejectTargetOrder.nama_wali || 'Wali Santri'} ({rejectTargetOrder.jumlah_kursi} kursi)
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setRejectTargetOrder(null)}
                aria-label="Tutup modal penolakan"
                className="w-9 h-9 rounded-full hover:bg-stone-100 text-stone-500 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setRejectError(null);
                const res = await handleTolakOrder(rejectTargetOrder, rejectReason);
                if (!res.ok) {
                  setRejectError(res.error || 'Gagal menolak pesanan.');
                  return;
                }
                setRejectTargetOrder(null);
              }}
              className="space-y-3 text-xs"
            >
              <div className="space-y-1.5">
                <span className="font-bold text-stone-600 block">Alasan Cepat:</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Bukti transfer tidak terbaca / buram',
                    'Nominal transfer tidak sesuai tagihan',
                    'Bukti transfer duplikat dengan pesanan lain',
                    'Gambar yang diunggah bukan bukti transfer',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRejectReason(preset)}
                      className="px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-rose-50 text-stone-700 hover:text-rose-800 border border-stone-200 text-[11px] font-semibold cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#0F2C59] block">Alasan Penolakan (dikirim ke WA wali):</label>
                <textarea
                  rows={2}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  disabled={isProcessing}
                  placeholder="Tulis alasan penolakan (opsional)..."
                  className="w-full px-3 py-2 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] focus:bg-white text-stone-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              {rejectError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                  {rejectError}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setRejectTargetOrder(null)}
                  className="min-h-[44px] flex-1 py-2.5 rounded-2xl border border-stone-300 text-stone-700 hover:bg-stone-100 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="min-h-[44px] flex-1 py-2.5 rounded-2xl bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white font-bold inline-flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <span>Tolak &amp; Kirim WA</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL BATALKAN / KURANGI SEBAGIAN KUOTA TERVERIFIKASI */}
      {cancelVerifiedTargetOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in"
          onClick={() => {
            if (!isCancellingVerified) setCancelVerifiedTargetOrder(null);
          }}
        >
          <div
            className="bg-white/95 backdrop-blur-xl rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-white/80 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-9 h-9 rounded-xl bg-rose-100 border border-rose-200 text-rose-700 flex items-center justify-center">
                  <Ban className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-serif font-black text-base text-[#0F2C59]">
                    Batalkan / Kurangi Kuota
                  </h4>
                  <p className="text-[11px] text-stone-500">
                    {cancelVerifiedTargetOrder.id_pesanan || cancelVerifiedTargetOrder.id} ·{' '}
                    {cancelVerifiedTargetOrder.nama_wali || 'Wali Santri'} ({cancelVerifiedTargetOrder.jumlah_kursi} kursi)
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isCancellingVerified}
                onClick={() => setCancelVerifiedTargetOrder(null)}
                aria-label="Tutup modal pembatalan kuota"
                className="w-9 h-9 rounded-full hover:bg-stone-100 text-stone-500 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setCancelError(null);
                if (!cancelAlasan.trim()) {
                  setCancelError('Alasan pembatalan wajib diisi.');
                  return;
                }
                const res = await handleCancelVerifiedOrder({
                  order: cancelVerifiedTargetOrder,
                  jumlahBatal: cancelJumlah,
                  kategoriBatal: cancelKategori,
                  alasan: cancelAlasan.trim(),
                  kirimWa: cancelKirimWa,
                });
                if (!res.ok) {
                  setCancelError(res.error || 'Gagal memproses pembatalan.');
                  return;
                }
                setCancelVerifiedTargetOrder(null);
              }}
              className="space-y-3.5 text-xs"
            >
              {Number(cancelVerifiedTargetOrder.jumlah_kursi || 1) > 1 && (
                <div className="p-3 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] space-y-2">
                  <span className="font-bold text-[#0F2C59] block">Jumlah Kursi yang Dibatalkan:</span>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        disabled={cancelJumlah <= 1 || isCancellingVerified}
                        onClick={() => setCancelJumlah((v) => Math.max(1, v - 1))}
                        className="w-10 h-10 rounded-xl bg-white border border-[#BAE6FD] font-bold cursor-pointer disabled:opacity-40"
                      >
                        −
                      </button>
                      <span className="font-mono font-black text-base w-8 text-center text-[#0F2C59]">
                        {cancelJumlah}
                      </span>
                      <button
                        type="button"
                        disabled={
                          cancelJumlah >= Number(cancelVerifiedTargetOrder.jumlah_kursi || 1) ||
                          isCancellingVerified
                        }
                        onClick={() =>
                          setCancelJumlah((v) =>
                            Math.min(Number(cancelVerifiedTargetOrder.jumlah_kursi || 1), v + 1)
                          )
                        }
                        className="w-10 h-10 rounded-xl bg-[#1D4ED8] text-white font-bold cursor-pointer disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-[11px] font-semibold text-stone-600">
                      {cancelJumlah < Number(cancelVerifiedTargetOrder.jumlah_kursi || 1)
                        ? `Batal sebagian (sisa ${
                            Number(cancelVerifiedTargetOrder.jumlah_kursi || 1) - cancelJumlah
                          } kursi tetap aktif)`
                        : 'Batalkan seluruh pesanan'}
                    </span>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="font-bold text-[#0F2C59] block">Kategori Pembatalan:</label>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    disabled={isCancellingVerified}
                    onClick={() => setCancelKategori('REFUND_WALI')}
                    className={`min-h-[44px] p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      cancelKategori === 'REFUND_WALI'
                        ? 'bg-amber-50 border-amber-500 text-amber-950 font-bold'
                        : 'bg-white border-stone-200 text-stone-700'
                    }`}
                  >
                    <div>Permintaan Wali (Perlu Refund Hari-H)</div>
                    <div className="text-[11px] font-normal text-stone-600 mt-0.5">
                      Masuk antrean Refund Hari-H: Rp{' '}
                      {(cancelJumlah * HARGA_KURSI_TAMBAHAN).toLocaleString('id-ID')}
                    </div>
                  </button>
                  <button
                    type="button"
                    disabled={isCancellingVerified}
                    onClick={() => setCancelKategori('KOREKSI_DUPLIKAT')}
                    className={`min-h-[44px] p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      cancelKategori === 'KOREKSI_DUPLIKAT'
                        ? 'bg-rose-50 border-rose-500 text-rose-950 font-bold'
                        : 'bg-white border-stone-200 text-stone-700'
                    }`}
                  >
                    <div>Koreksi Panitia / Bukti Duplikat (Tanpa Refund)</div>
                    <div className="text-[11px] font-normal text-stone-600 mt-0.5">
                      Kuota ditarik tanpa pencairan dana (Rp 0)
                    </div>
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#0F2C59] block">Alasan Pembatalan (Wajib):</label>
                <textarea
                  rows={2}
                  value={cancelAlasan}
                  onChange={(e) => setCancelAlasan(e.target.value)}
                  disabled={isCancellingVerified}
                  placeholder="Contoh: Wali membatalkan 1 kursi, refund diambil di Hari-H"
                  className="w-full px-3 py-2 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] focus:bg-white text-stone-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <label className="flex items-center space-x-2 cursor-pointer font-semibold text-[#0F2C59]">
                <input
                  type="checkbox"
                  checked={cancelKirimWa}
                  onChange={(e) => setCancelKirimWa(e.target.checked)}
                  className="rounded border-[#BAE6FD] text-[#1D4ED8] w-4 h-4"
                />
                <span>Kirim notifikasi WhatsApp ke Wali Santri</span>
              </label>

              {cancelError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                  {cancelError}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={isCancellingVerified}
                  onClick={() => setCancelVerifiedTargetOrder(null)}
                  className="min-h-[44px] flex-1 py-2.5 rounded-2xl border border-stone-300 text-stone-700 hover:bg-stone-100 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isCancellingVerified}
                  className="min-h-[44px] flex-1 py-2.5 rounded-2xl bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white font-bold inline-flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  {isCancellingVerified ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <span>Proses Pembatalan</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL SELESAIKAN REFUND HARI-H */}
      {completeRefundTargetOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in"
          onClick={() => {
            if (!isCompletingRefund) setCompleteRefundTargetOrder(null);
          }}
        >
          <div
            className="bg-white/95 backdrop-blur-xl rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-white/80 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-300 text-amber-800 flex items-center justify-center">
                  <HandCoins className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-serif font-black text-base text-[#0F2C59]">
                    Selesaikan Refund Hari-H
                  </h4>
                  <p className="text-[11px] text-stone-500">
                    {completeRefundTargetOrder.id_pesanan || completeRefundTargetOrder.id} ·{' '}
                    {completeRefundTargetOrder.nama_wali || 'Wali Santri'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isCompletingRefund}
                onClick={() => setCompleteRefundTargetOrder(null)}
                aria-label="Tutup modal selesaikan refund"
                className="w-9 h-9 rounded-full hover:bg-stone-100 text-stone-500 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setRefundError(null);
                const res = await handleCompleteRefundOrder({
                  order: completeRefundTargetOrder,
                  refundCatatan,
                  refundBuktiFile,
                  kirimWa: refundKirimWa,
                });
                if (!res.ok) {
                  setRefundError(res.error || 'Gagal menandai refund selesai.');
                  return;
                }
                setCompleteRefundTargetOrder(null);
              }}
              className="space-y-3.5 text-xs"
            >
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between">
                <span className="font-bold text-amber-950">Nominal Refund Hari-H:</span>
                <span className="font-serif font-black text-base text-amber-900">
                  Rp{' '}
                  {Number(
                    completeRefundTargetOrder.refund_nominal ??
                      completeRefundTargetOrder.total_bayar ??
                      Number(completeRefundTargetOrder.jumlah_kursi || 1) * HARGA_KURSI_TAMBAHAN
                  ).toLocaleString('id-ID')}
                </span>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#0F2C59] block">Catatan Penyerahan / Nama Penerima:</label>
                <input
                  type="text"
                  value={refundCatatan}
                  onChange={(e) => setRefundCatatan(e.target.value)}
                  disabled={isCompletingRefund}
                  placeholder="Contoh: Diserahkan tunai di Sekretariat kepada wali"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] focus:bg-white text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-[#0F2C59] block">Foto Bukti Serah Terima / Transfer (Opsional):</label>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isCompletingRefund}
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    if (refundBuktiPreviewUrl) URL.revokeObjectURL(refundBuktiPreviewUrl);
                    setRefundBuktiFile(f);
                    setRefundBuktiPreviewUrl(f ? URL.createObjectURL(f) : null);
                  }}
                  className="block w-full text-xs text-stone-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-600 file:text-white hover:file:bg-amber-500 cursor-pointer"
                />
                {refundBuktiPreviewUrl && (
                  <div className="rounded-xl bg-black/85 p-2 flex items-center justify-center max-h-36 overflow-hidden">
                    <img
                      src={refundBuktiPreviewUrl}
                      alt="Pratinjau bukti refund"
                      className="max-h-32 w-auto object-contain"
                    />
                  </div>
                )}
              </div>

              <label className="flex items-center space-x-2 cursor-pointer font-semibold text-[#0F2C59]">
                <input
                  type="checkbox"
                  checked={refundKirimWa}
                  onChange={(e) => setRefundKirimWa(e.target.checked)}
                  className="rounded border-[#BAE6FD] text-[#1D4ED8] w-4 h-4"
                />
                <span>Kirim notifikasi WA bahwa refund sudah diserahkan</span>
              </label>

              {refundError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                  {refundError}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={isCompletingRefund}
                  onClick={() => setCompleteRefundTargetOrder(null)}
                  className="min-h-[44px] flex-1 py-2.5 rounded-2xl border border-stone-300 text-stone-700 hover:bg-stone-100 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isCompletingRefund}
                  className="min-h-[44px] flex-1 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold inline-flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  {isCompletingRefund ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Tandai Refund Selesai</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
