'use client';

import React from 'react';
import {
  ShieldCheck,
  Check,
  X,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Search,
  MessageSquare,
  Phone,
  Clock,
  Banknote,
  Eye,
  SlidersHorizontal,
  Ban,
  HandCoins,
} from 'lucide-react';
import { SkeletonTableRow } from '@/components/ui/GlassSkeleton';
import type { PreviewBuktiModalData } from '@/lib/hooks/useVerifikasiData';
import { HARGA_KURSI_TAMBAHAN } from '@/lib/kuota-config';

export function VerifikasiHeaderAndStats({
  setShowAddManualModal,
  onOpenPaguModal,
  paguTotal,
  paguTerjual,
  paguDikunci,
  sisaPagu,
  countMenungguVerifikasi,
  kursiMenungguVerifikasi,
  countMenungguPembayaran,
  kursiMenungguPembayaran,
  countMenungguRefundHariH,
  totalNominalRefundHariH,
  onQuickOpenRefundHariH,
  errorMessage,
  fetchData,
  statusMsg,
  setStatusMsg,
}: {
  setShowAddManualModal: (val: boolean) => void;
  onOpenPaguModal: () => void;
  paguTotal: number;
  paguTerjual: number;
  paguDikunci: number;
  sisaPagu: number;
  countMenungguVerifikasi: number;
  kursiMenungguVerifikasi: number;
  countMenungguPembayaran: number;
  kursiMenungguPembayaran: number;
  countMenungguRefundHariH: number;
  totalNominalRefundHariH: number;
  onQuickOpenRefundHariH: () => void;
  errorMessage: string | null;
  fetchData: () => void;
  statusMsg: { tipe: 'success' | 'error'; text: string } | null;
  setStatusMsg: (val: { tipe: 'success' | 'error'; text: string } | null) => void;
}) {
  const safePagu = Math.max(1, paguTotal);
  const pctVerified = Math.min(100, (paguTerjual / safePagu) * 100);
  const pctLocked = Math.min(100 - pctVerified, (paguDikunci / safePagu) * 100);

  return (
    <>
      {/* HEADER LOGO & JUDUL HALAMAN */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#F0F9FF]/85 backdrop-blur-md border border-[#BAE6FD]/80 shadow-[0_8px_32px_rgba(15,44,89,0.08)] rounded-3xl p-6">
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-xs font-bold text-[#1D4ED8] uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" />
            <span>Panel Verifikasi Panitia</span>
          </div>
          <h1 className="font-serif font-black text-2xl text-[#0F2C59]" style={{ textShadow: '0 1px 2px rgba(255,255,255,0.8)' }}>
            Verifikasi Mutasi &amp; Kuota Tambahan
          </h1>
          <p className="text-xs text-stone-700 font-medium">
            Kelola verifikasi pembayaran bukti transfer, entri manual kasir, pagu dinamis, pembatalan, dan refund Hari-H.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPaguModal}
            className="min-h-[44px] py-2.5 px-4 rounded-2xl bg-white hover:bg-sky-50 text-[#0F2C59] border border-[#BAE6FD] font-bold text-xs shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer active:scale-95"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#1D4ED8]" />
            <span>Atur Pagu ({paguTotal})</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddManualModal(true)}
            className="min-h-[44px] py-2.5 px-5 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#3B82F6] hover:brightness-105 text-white font-bold text-xs shadow-md transition-all flex items-center space-x-2 cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4 text-amber-200" />
            <span>Tambah Transaksi Manual (Kasir)</span>
          </button>
        </div>
      </div>

      {/* RINGKASAN STATISTIK PAGU KUOTA RINCI UNTUK PANITIA */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#F0F9FF]/85 backdrop-blur-md border border-[#BAE6FD]/80 shadow-md rounded-3xl p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-[#0F2C59] font-bold uppercase tracking-wider">
              TERISI (VERIFIKASI + DIKUNCI)
            </span>
            <button
              type="button"
              onClick={onOpenPaguModal}
              className="text-[11px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Ubah Pagu
            </button>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="font-serif font-black text-3xl text-blue-800">{paguTerjual + paguDikunci}</span>
            <span className="text-xs text-stone-600 font-bold">/ {paguTotal} unit</span>
          </div>
          <div className="w-full bg-blue-100 rounded-full h-2.5 overflow-hidden border border-blue-200 flex">
            <div
              className="bg-blue-600 h-full transition-all duration-500"
              style={{ width: `${pctVerified}%` }}
              title={`Terverifikasi: ${paguTerjual} kursi`}
            />
            <div
              className="bg-amber-400 h-full transition-all duration-500"
              style={{ width: `${pctLocked}%` }}
              title={`Sedang Dikunci: ${paguDikunci} kursi`}
            />
          </div>
          <p className="text-[11px] text-stone-700 font-semibold">
            Terverifikasi: <strong className="text-blue-800">{paguTerjual}</strong> · Dikunci: <strong className="text-amber-700">{paguDikunci}</strong>
          </p>
        </div>

        <div className="bg-[#F0F9FF]/85 backdrop-blur-md border border-[#BAE6FD]/80 shadow-md rounded-3xl p-5 space-y-2">
          <span className="text-[10px] text-[#0F2C59] font-bold uppercase tracking-wider block">
            SISA BEBAS TERSEDIA
          </span>
          <div className="flex items-baseline space-x-2">
            <span className="font-serif font-black text-3xl text-[#0F2C59]">{sisaPagu}</span>
            <span className="text-xs text-stone-600 font-bold">unit bebas</span>
          </div>
          <p className="text-[11px] text-stone-600 font-semibold">
            Dari kapasitas {paguTotal} kursi (termasuk {paguDikunci} kursi sedang dikunci)
          </p>
        </div>

        <div className="bg-[#F0F9FF]/85 backdrop-blur-md border border-[#BAE6FD]/80 shadow-md rounded-3xl p-5 space-y-2">
          <span className="text-[10px] text-[#0F2C59] font-bold uppercase tracking-wider block">
            MENUNGGU VERIFIKASI
          </span>
          <div className="flex items-baseline space-x-2">
            <span className="font-serif font-black text-3xl text-sky-800">
              {countMenungguVerifikasi}
            </span>
            <span className="text-xs text-stone-600 font-bold">pesanan ({kursiMenungguVerifikasi} kursi)</span>
          </div>
          <p className="text-[11px] text-sky-800 font-semibold">Bukti transfer sudah diunggah</p>
        </div>

        <div className="bg-[#F0F9FF]/85 backdrop-blur-md border border-[#BAE6FD]/80 shadow-md rounded-3xl p-5 space-y-2">
          <span className="text-[10px] text-[#0F2C59] font-bold uppercase tracking-wider block">
            MENUNGGU BAYAR &amp; REFUND HARI-H
          </span>
          <div className="flex items-baseline space-x-2">
            <span className="font-serif font-black text-3xl text-amber-800">
              {countMenungguPembayaran}
            </span>
            <span className="text-xs text-stone-600 font-bold">bayar ({kursiMenungguPembayaran} kursi)</span>
          </div>
          {countMenungguRefundHariH > 0 ? (
            <button
              type="button"
              onClick={onQuickOpenRefundHariH}
              className="w-full text-left px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-[11px] font-bold transition-colors cursor-pointer"
            >
              Antrean Refund Hari-H: {countMenungguRefundHariH} (Rp {totalNominalRefundHariH.toLocaleString('id-ID')})
            </button>
          ) : (
            <p className="text-[11px] text-amber-800 font-semibold">Belum ada antrean refund Hari-H</p>
          )}
        </div>
      </div>

      {/* ERROR MESSAGE NOTIFICATION BANNER */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-900 text-xs font-bold flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={fetchData}
            className="px-3 py-1 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* ALERT STATUS HASIL OPERASI */}
      {statusMsg && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold border flex items-center justify-between shadow-xs animate-in fade-in ${
            statusMsg.tipe === 'success'
              ? 'bg-blue-50 text-blue-950 border-blue-300'
              : 'bg-rose-50 text-rose-950 border-rose-300'
          }`}
        >
          <div className="flex items-center space-x-2">
            <CheckCircle2
              className={`w-5 h-5 shrink-0 ${
                statusMsg.tipe === 'success' ? 'text-blue-600' : 'text-rose-600'
              }`}
            />
            <span>{statusMsg.text}</span>
          </div>
          <button
            onClick={() => setStatusMsg(null)}
            className="text-stone-400 hover:text-stone-600 font-bold px-2 py-1 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}

export function VerifikasiOrdersTable({
  filterStatus,
  setFilterStatus,
  onlyPendingRefundHariH,
  setOnlyPendingRefundHariH,
  countMenungguRefundHariH,
  totalNominalRefundHariH,
  pembelianListLength,
  countMenungguVerifikasi,
  countMenungguPembayaran,
  countDiverifikasi,
  countBatal,
  searchQuery,
  setSearchQuery,
  loadingData,
  filteredOrders,
  santriMap,
  setPreviewBuktiModal,
  isProcessing,
  handleVerifikasiOrder,
  onOpenRejectModal,
  onOpenCancelVerifiedModal,
  onOpenCompleteRefundModal,
}: {
  filterStatus: 'SEMUA' | 'MENUNGGU' | 'DIVERIFIKASI' | 'BATAL';
  setFilterStatus: (val: 'SEMUA' | 'MENUNGGU' | 'DIVERIFIKASI' | 'BATAL') => void;
  onlyPendingRefundHariH: boolean;
  setOnlyPendingRefundHariH: (val: boolean) => void;
  countMenungguRefundHariH: number;
  totalNominalRefundHariH: number;
  pembelianListLength: number;
  countMenungguVerifikasi: number;
  countMenungguPembayaran: number;
  countDiverifikasi: number;
  countBatal: number;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  loadingData: boolean;
  filteredOrders: any[];
  santriMap: Map<string, any>;
  setPreviewBuktiModal: (val: PreviewBuktiModalData | null) => void;
  isProcessing: boolean;
  handleVerifikasiOrder: (order: any) => void;
  onOpenRejectModal: (order: any) => void;
  onOpenCancelVerifiedModal: (order: any) => void;
  onOpenCompleteRefundModal: (order: any) => void;
}) {
  return (
    <div className="bg-[#F0F9FF]/85 backdrop-blur-md border border-[#BAE6FD]/80 shadow-[0_8px_32px_rgba(15,44,89,0.08)] rounded-3xl p-3.5 sm:p-4 space-y-3.5">
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Tab Filter Pills */}
        <div className="flex items-center gap-2 text-xs font-bold overflow-x-auto pb-2 md:pb-0 whitespace-nowrap no-scrollbar">
          <button
            onClick={() => {
              setFilterStatus('SEMUA');
              setOnlyPendingRefundHariH(false);
            }}
            className={`px-4 py-2.5 rounded-2xl transition-all shrink-0 cursor-pointer ${
              filterStatus === 'SEMUA'
                ? 'bg-[#1D4ED8] text-white shadow-md'
                : 'bg-white/80 hover:bg-white backdrop-blur-sm text-[#0F2C59] border border-blue-200/60 shadow-xs'
            }`}
          >
            Semua Transaksi ({pembelianListLength})
          </button>
          <button
            onClick={() => {
              setFilterStatus('MENUNGGU');
              setOnlyPendingRefundHariH(false);
            }}
            className={`px-4 py-2.5 rounded-2xl flex items-center space-x-1.5 transition-all shrink-0 cursor-pointer ${
              filterStatus === 'MENUNGGU'
                ? 'bg-sky-700 text-white shadow-md'
                : 'bg-sky-100/70 hover:bg-sky-100 backdrop-blur-sm text-sky-950 border border-sky-300/80 shadow-xs'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Menunggu ({countMenungguVerifikasi + countMenungguPembayaran})</span>
          </button>
          <button
            onClick={() => {
              setFilterStatus('DIVERIFIKASI');
              setOnlyPendingRefundHariH(false);
            }}
            className={`px-4 py-2.5 rounded-2xl flex items-center space-x-1.5 transition-all shrink-0 cursor-pointer ${
              filterStatus === 'DIVERIFIKASI'
                ? 'bg-blue-700 text-white shadow-md'
                : 'bg-blue-100/70 hover:bg-blue-100 backdrop-blur-sm text-blue-950 border border-blue-300/80 shadow-xs'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>Diverifikasi ({countDiverifikasi})</span>
          </button>
          <button
            onClick={() => {
              setFilterStatus('BATAL');
              setOnlyPendingRefundHariH(false);
            }}
            className={`px-4 py-2.5 rounded-2xl flex items-center space-x-1.5 transition-all shrink-0 cursor-pointer ${
              filterStatus === 'BATAL' && !onlyPendingRefundHariH
                ? 'bg-rose-700 text-white shadow-md'
                : 'bg-rose-100/70 hover:bg-rose-100 backdrop-blur-sm text-rose-950 border border-rose-300/80 shadow-xs'
            }`}
          >
            <X className="w-3.5 h-3.5" />
            <span>Refund / Batal ({countBatal})</span>
          </button>
          {(filterStatus === 'BATAL' || countMenungguRefundHariH > 0) && (
            <button
              onClick={() => {
                setFilterStatus('BATAL');
                setOnlyPendingRefundHariH(!onlyPendingRefundHariH);
              }}
              className={`px-4 py-2.5 rounded-2xl flex items-center space-x-1.5 transition-all shrink-0 cursor-pointer ${
                filterStatus === 'BATAL' && onlyPendingRefundHariH
                  ? 'bg-amber-600 text-white shadow-md'
                  : 'bg-amber-100/80 hover:bg-amber-100 text-amber-950 border border-amber-300 shadow-xs'
              }`}
              title={`Total antrean refund Hari-H: Rp ${totalNominalRefundHariH.toLocaleString('id-ID')}`}
            >
              <HandCoins className="w-3.5 h-3.5" />
              <span>Antrean Refund Hari-H ({countMenungguRefundHariH})</span>
            </button>
          )}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#0F2C59]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ID pesanan, santri, wali..."
            className="w-full pl-9 pr-8 py-2.5 text-xs rounded-2xl border border-blue-200/80 bg-white/90 backdrop-blur-xs focus:bg-white text-[#0F2C59] font-medium focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 text-xs"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* TABEL TRANSAKSI KUOTA TAMBAHAN */}
      <div className="w-full overflow-x-auto rounded-2xl border border-[#BAE6FD]/80 bg-white/90 backdrop-blur-sm shadow-xs">
        <table className="w-full text-xs text-left">
          <thead className="bg-blue-100/70 backdrop-blur-xs text-[#0F2C59] font-serif font-bold border-b border-[#BAE6FD] uppercase tracking-wider text-[11px]">
            <tr>
              <th className="py-2.5 px-2 whitespace-nowrap">ID PESANAN</th>
              <th className="py-2.5 px-2">WALI &amp; SANTRI</th>
              <th className="py-2.5 px-2 whitespace-nowrap">KATEGORI</th>
              <th className="py-2.5 px-2 whitespace-nowrap">JUMLAH</th>
              <th className="py-2.5 px-2 whitespace-nowrap">TOTAL</th>
              <th className="py-2.5 px-2 whitespace-nowrap">BUKTI / METODE</th>
              <th className="py-2.5 px-2 whitespace-nowrap">STATUS</th>
              <th className="py-2.5 px-2 text-right whitespace-nowrap">AKSI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 text-xs">
            {loadingData ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <SkeletonTableRow key={idx} cols={8} />
              ))
            ) : filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-500">
                  Tidak ada transaksi kuota tambahan yang cocok dengan filter.
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => {
                const santri = santriMap.get((order.kode_santri || '').toUpperCase());
                const orderId = order.id_pesanan || order.id || 'KT-0000';
                const numKursi = Number(order.jumlah_kursi || order.jumlah || 1);
                const totalBayar = Number(order.total_bayar || order.totalBayar || numKursi * 75000);
                const isMenunggu = order.status === 'MENUNGGU_VERIFIKASI' || order.status === 'MENUNGGU_PEMBAYARAN';

                return (
                  <tr key={orderId} className="hover:bg-[#F0F9FF]/70 transition-colors">
                    {/* ID PESANAN */}
                    <td className="py-2 px-2 font-mono whitespace-nowrap">
                      <span className="font-bold text-[#322116] block text-xs leading-tight">{orderId}</span>
                      <span className="text-[10px] text-slate-500 block pt-0.5 leading-tight">
                        {order.created_at
                          ? new Date(order.created_at).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '-'}
                      </span>
                    </td>

                    {/* WALI & SANTRI */}
                    <td className="py-2 px-2 max-w-[205px] leading-tight">
                      <div className="font-bold text-[#0F2C59] text-xs leading-snug">
                        {order.nama_wali || santri?.nama_wali || 'Wali Santri'}
                      </div>
                      <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-x-1 mt-0.5">
                        <span className="font-semibold text-[#1D4ED8]">
                          {santri?.nama || order.kode_santri}
                        </span>
                        <span className="text-slate-500">
                          ({santri?.kelas ? `Kls ${santri.kelas}` : order.kode_santri})
                        </span>
                      </div>
                      {(santri?.no_hp || order.no_hp) && (
                        <div className="text-[10px] text-slate-500 font-mono flex items-center space-x-1 mt-0.5">
                          <Phone className="w-2.5 h-2.5 text-blue-600 shrink-0" />
                          <span>{santri?.no_hp || order.no_hp}</span>
                        </div>
                      )}
                    </td>

                    {/* KATEGORI */}
                    <td className="py-2 px-2 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF0E6] text-[#1D4ED8] border border-[#BAE6FD] whitespace-nowrap">
                        {santri?.sub_kategori || santri?.kategori_utama || 'Santri'}
                      </span>
                    </td>

                    {/* JUMLAH KURSI */}
                    <td className="py-2 px-2 font-bold text-stone-800 whitespace-nowrap">
                      <span className="text-sm font-serif font-black text-[#0F2C59]">
                        {numKursi}
                      </span>{' '}
                      Kursi
                    </td>

                    {/* TOTAL BAYAR */}
                    <td className="py-2 px-2 whitespace-nowrap">
                      <div className="font-serif font-black text-[#322116] text-xs">
                        Rp {totalBayar.toLocaleString('id-ID')}
                      </div>
                      <div className="text-[10px] text-slate-500">@ Rp 75.000</div>
                    </td>

                    {/* BUKTI / METODE */}
                    <td className="py-2 px-2 whitespace-nowrap">
                      {order.bukti_url || order.buktiUrl ? (
                        <div className="space-y-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewBuktiModal({
                                url: order.bukti_url || order.buktiUrl,
                                title: `Bukti Transfer - ${orderId} (${order.nama_wali || santri?.nama_wali || 'Wali'})`,
                                orderId,
                                kodeSantri: order.kode_santri || '',
                                namaSantri: santri?.nama || order.kode_santri || 'Santri',
                                namaWali: order.nama_wali || santri?.nama_wali || 'Wali Santri',
                                status: order.status || '',
                              })
                            }
                            className="inline-flex items-center space-x-1 px-2 py-1 rounded-xl bg-sky-50 text-sky-800 hover:bg-sky-100 font-bold text-[11px] border border-sky-300 transition-colors shadow-xs cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-sky-600" />
                            <span>Lihat Bukti</span>
                          </button>
                          <div className="text-[10px] text-slate-500 font-medium">
                            {order.uploaded_at
                              ? `Diperbarui: ${new Date(order.uploaded_at).toLocaleTimeString('id-ID', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })} WIB`
                              : 'Diunggah awal'}
                          </div>
                        </div>
                      ) : order.metode === 'TUNAI' ? (
                        <span className="inline-flex items-center space-x-1 text-blue-800 font-bold text-[11px] bg-blue-50 px-2 py-1 rounded-xl border border-blue-300">
                          <Banknote className="w-3.5 h-3.5 text-blue-600" />
                          <span>Kas Tunai</span>
                        </span>
                      ) : (
                        <span className="text-slate-500 italic text-[11px]">Belum diunggah</span>
                      )}
                    </td>

                    {/* STATUS BADGE & REFUND HARI-H */}
                    <td className="py-2 px-2 whitespace-nowrap">
                      <div className="space-y-1">
                        {order.status === 'DIVERIFIKASI' || order.status === 'DITERIMA' ? (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-300 font-bold text-[11px] whitespace-nowrap">
                            <Check className="w-3 h-3 text-blue-700" />
                            <span>Diverifikasi</span>
                          </span>
                        ) : order.status === 'MENUNGGU_VERIFIKASI' ? (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 border border-sky-300 font-bold text-[11px] whitespace-nowrap">
                            <Clock className="w-3 h-3 text-sky-700 animate-pulse" />
                            <span>Menunggu Verifikasi</span>
                          </span>
                        ) : order.status === 'MENUNGGU_PEMBAYARAN' ? (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-sky-100 text-blue-950 border border-sky-300 font-bold text-[11px] whitespace-nowrap">
                            <Clock className="w-3 h-3 text-amber-700" />
                            <span>Menunggu Bayar</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-900 border border-rose-300 font-bold text-[11px] whitespace-nowrap">
                            <X className="w-3 h-3 text-rose-700" />
                            <span>{order.status || 'Batal'}</span>
                          </span>
                        )}

                        {order.refund_status === 'MENUNGGU_REFUND_HARI_H' && (
                          <div className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300 font-bold text-[10px]">
                            Refund Hari-H: Rp{' '}
                            {Number(
                              order.refund_nominal ?? totalBayar ?? numKursi * HARGA_KURSI_TAMBAHAN
                            ).toLocaleString('id-ID')}
                          </div>
                        )}

                        {order.refund_status === 'SUDAH_REFUND' && (
                          <div className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[10px]">
                            Refund Selesai
                          </div>
                        )}

                        {order.alasan_batal && (
                          <div className="text-[10px] text-slate-600 max-w-[180px] truncate" title={order.alasan_batal}>
                            {order.alasan_batal}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* AKSI VERIFIKASI, PEMBATALAN, REFUND, & WA */}
                    <td className="py-2 px-2 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        {/* Tombol Verifikasi & Tolak untuk Pesanan Menunggu */}
                        {isMenunggu && (
                          <>
                            <button
                              type="button"
                              disabled={isProcessing}
                              onClick={() => handleVerifikasiOrder(order)}
                              className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-bold text-[11px] inline-flex items-center space-x-1 shadow-sm transition-all active:scale-95 cursor-pointer"
                              title="Verifikasi dan tambahkan kuota ke QR santri"
                            >
                              <Check className="w-3 h-3 stroke-[3]" />
                              <span>Verifikasi</span>
                            </button>

                            <button
                              type="button"
                              disabled={isProcessing}
                              onClick={() => onOpenRejectModal(order)}
                              className="min-h-[36px] min-w-[36px] p-1.5 rounded-xl bg-stone-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700 border border-stone-200 transition-colors cursor-pointer flex items-center justify-center"
                              title="Tolak Pesanan"
                              aria-label="Tolak Pesanan"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}

                        {/* Tombol Batalkan / Kurangi untuk Pesanan Diverifikasi */}
                        {(order.status === 'DIVERIFIKASI' || order.status === 'DITERIMA') && (
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => onOpenCancelVerifiedModal(order)}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-800 border border-rose-200 font-bold text-[11px] inline-flex items-center space-x-1 transition-colors cursor-pointer"
                            title="Batalkan atau kurangi sebagian kursi terverifikasi"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Batalkan</span>
                          </button>
                        )}

                        {/* Tombol Serahkan Refund Hari-H */}
                        {order.refund_status === 'MENUNGGU_REFUND_HARI_H' && (
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => onOpenCompleteRefundModal(order)}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-[11px] inline-flex items-center space-x-1 shadow-xs transition-colors cursor-pointer"
                            title="Catat penyerahan dana refund pada Hari-H acara"
                          >
                            <HandCoins className="w-3.5 h-3.5" />
                            <span>Serahkan Refund</span>
                          </button>
                        )}

                        {/* Tombol Lihat Bukti Refund jika tersedia */}
                        {order.refund_bukti_url && (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewBuktiModal({
                                url: order.refund_bukti_url,
                                title: `Bukti Refund Hari-H - ${orderId} (${order.nama_wali || santri?.nama_wali || 'Wali'})`,
                                orderId,
                                kodeSantri: order.kode_santri || '',
                                namaSantri: santri?.nama || order.kode_santri || 'Santri',
                                namaWali: order.nama_wali || santri?.nama_wali || 'Wali Santri',
                                status: order.refund_status || order.status || '',
                              })
                            }
                            className="min-h-[36px] px-2 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[10px] font-bold inline-flex items-center space-x-1 cursor-pointer"
                            title="Lihat bukti penyerahan refund"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Bukti Refund</span>
                          </button>
                        )}

                        {/* Tombol WA Wali */}
                        {(santri?.no_hp || order.no_hp) && (
                          <a
                            href={`https://wa.me/${(santri?.no_hp || order.no_hp).replace(/[^0-9]/g, '')}?text=Assalamu%27alaikum%20Bpk%2FIbu%20Wali%20Santri%2C%20mengenai%20pesanan%20kuota%20tambahan%20${orderId}...`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 transition-colors cursor-pointer"
                            title="Hubungi Wali via WhatsApp"
                            aria-label="Hubungi Wali via WhatsApp"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
