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
} from 'lucide-react';
import type { PreviewBuktiModalData } from '@/lib/hooks/useVerifikasiData';

export function VerifikasiModals({
  previewBuktiModal,
  setPreviewBuktiModal,
  isUpdatingProof,
  isDownloadingProof,
  handleDownloadBuktiOrder,
  handleUpdateBuktiOrder,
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
    </>
  );
}
