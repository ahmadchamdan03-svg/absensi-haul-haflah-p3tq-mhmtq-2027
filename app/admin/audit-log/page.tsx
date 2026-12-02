'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  History,
  Search,
  Filter,
  RefreshCw,
  Download,
  Calendar,
  User,
  Shield,
  FileText,
  Eye,
  X,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Layers,
  ArrowRight,
  Clock,
  Tag,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { AuditLogDbRow, AksiAudit } from '@/lib/types';
import AuthGuard from '@/components/AuthGuard';
import * as XLSX from 'xlsx';
import { SkeletonTable } from '@/components/ui/GlassSkeleton';

function isImageProofUrl(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/')) return true;
  if (/^https?:\/\/.+/i.test(trimmed)) {
    const lower = trimmed.split('?')[0].toLowerCase();
    return (
      lower.includes('/bukti-pembayaran/') ||
      /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(lower)
    );
  }
  return false;
}

function formatAuditPreviewValue(val?: string | null, field?: string | null): string {
  if (!val) return '';
  if (field === 'bukti_url' && isImageProofUrl(val)) {
    const cleanPath = val.split('?')[0];
    const parts = cleanPath.split('/');
    return parts[parts.length - 1] || cleanPath;
  }
  return val.length > 40 ? `${val.substring(0, 40)}...` : val;
}

// FIX 5: Komponen Diff Table Key-Value dengan Highlight Kuning & Collapse Field Sistem
function DiffTableViewer({
  field,
  nilaiLama,
  nilaiBaru,
  detail,
}: {
  field?: string | null;
  nilaiLama?: any;
  nilaiBaru?: any;
  detail?: any;
}) {
  const [showSystemFields, setShowSystemFields] = useState(false);
  const [copied, setCopied] = useState(false);

  const parseObj = (val: any) => {
    if (!val) return null;
    if (typeof val === 'object') return val;
    try {
      const parsed = JSON.parse(val);
      if (typeof parsed === 'object' && parsed !== null) return parsed;
    } catch {}
    return null;
  };

  const objLama = parseObj(nilaiLama) || (detail?.sebelum ? parseObj(detail.sebelum) : null);
  const objBaru = parseObj(nilaiBaru) || (detail?.sesudah ? parseObj(detail.sesudah) : null);

  const rawJson = JSON.stringify({ field, nilaiLama, nilaiBaru, detail }, null, 2);

  const handleCopy = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(rawJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (objLama && objBaru && typeof objLama === 'object' && typeof objBaru === 'object') {
    const allKeys = Array.from(new Set([...Object.keys(objLama), ...Object.keys(objBaru)]));
    const systemFields = ['id', 'created_at', 'updated_at'];
    const displayedKeys = showSystemFields ? allKeys : allKeys.filter((k) => !systemFields.includes(k));

    return (
      <div className="p-3.5 bg-white/60 backdrop-blur-xs rounded-2xl border border-white/70 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-2">
          <div>
            <span className="text-[10px] text-stone-400 font-bold uppercase block">
              TABEL PERBANDINGAN PERUBAHAN DATA ({field || 'All Fields'})
            </span>
            <p className="text-[10px] text-stone-500">
              Baris berwarna kuning menandakan nilai data yang mengalami perubahan.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setShowSystemFields(!showSystemFields)}
              className="text-[10px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              {showSystemFields ? 'Sembunyikan Field Sistem' : 'Tampilkan Field Sistem'}
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-[#0F2C59] text-[10px] font-bold border border-stone-300 flex items-center gap-1 cursor-pointer"
              title="Salin JSON Mentah"
            >
              {copied ? <Check className="w-3 h-3 text-blue-600" /> : <Copy className="w-3 h-3 text-[#1D4ED8]" />}
              <span>{copied ? 'Tersalin!' : 'Copy JSON'}</span>
            </button>
          </div>
        </div>

        <div className="border border-stone-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-[#F0F9FF] border-b border-stone-200 text-[#0F2C59] font-bold text-[11px]">
              <tr>
                <th className="py-2 px-3 w-1/4">Field</th>
                <th className="py-2 px-3 w-3/8 text-rose-800">Sebelum</th>
                <th className="py-2 px-3 w-3/8 text-blue-800">Sesudah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-[11px]">
              {displayedKeys.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-3 text-center text-stone-400 italic font-sans text-xs">
                    Semua field identik atau disembunyikan.
                  </td>
                </tr>
              ) : (
                displayedKeys.map((key) => {
                  const valLama = objLama[key] !== undefined ? JSON.stringify(objLama[key]) : '—';
                  const valBaru = objBaru[key] !== undefined ? JSON.stringify(objBaru[key]) : '—';
                  const isChanged = valLama !== valBaru;

                  return (
                    <tr
                      key={key}
                      className={
                        isChanged
                          ? 'bg-sky-100/80 font-bold text-blue-950 border-l-4 border-amber-500'
                          : 'text-stone-400 bg-white'
                      }
                    >
                      <td className="py-1.5 px-3 font-semibold break-all text-[#1E3A8A]">
                        {key}
                        {isChanged && (
                          <span className="ml-1 text-[9px] px-1.5 py-0.2 rounded bg-sky-200 text-blue-950 font-sans font-bold uppercase">
                            Berubah
                          </span>
                        )}
                      </td>
                      <td className={`py-1.5 px-3 break-all ${isChanged ? 'text-rose-800 line-through' : 'text-stone-400'}`}>
                        {valLama}
                      </td>
                      <td className={`py-1.5 px-3 break-all ${isChanged ? 'text-blue-800' : 'text-stone-400'}`}>
                        {valBaru}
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

  const showProofPreview =
    field === 'bukti_url' || isImageProofUrl(nilaiLama) || isImageProofUrl(nilaiBaru);
  const hasOldImage = isImageProofUrl(nilaiLama);
  const hasNewImage = isImageProofUrl(nilaiBaru);

  // Fallback jika bukan JSON objek ganda
  return (
    <div className="p-3.5 bg-white/60 backdrop-blur-xs rounded-2xl border border-white/70 shadow-2xs space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-stone-400 font-bold uppercase">
          PERUBAHAN DATA ({field || 'General'})
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-[#0F2C59] text-[10px] font-bold border border-stone-300 flex items-center gap-1 cursor-pointer"
        >
          {copied ? <Check className="w-3 h-3 text-blue-600" /> : <Copy className="w-3 h-3 text-[#1D4ED8]" />}
          <span>{copied ? 'Tersalin!' : 'Copy JSON'}</span>
        </button>
      </div>

      {showProofPreview && (detail?.id_pesanan || detail?.status_pesanan || detail?.nama_file || detail?.alasan) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-xl bg-sky-50/80 border border-sky-200 text-[11px] text-[#0F2C59]">
          {detail?.id_pesanan && (
            <div>
              <span className="font-bold text-stone-500 uppercase text-[10px] block">ID Pesanan</span>
              <span className="font-mono font-bold">{detail.id_pesanan}</span>
            </div>
          )}
          {detail?.status_pesanan && (
            <div>
              <span className="font-bold text-stone-500 uppercase text-[10px] block">Status Pesanan</span>
              <span className="font-bold">{detail.status_pesanan}</span>
            </div>
          )}
          {detail?.nama_file && (
            <div className="sm:col-span-2">
              <span className="font-bold text-stone-500 uppercase text-[10px] block">Nama File Unduhan</span>
              <span className="font-mono break-all">{detail.nama_file}</span>
            </div>
          )}
          {detail?.alasan && (
            <div className="sm:col-span-2">
              <span className="font-bold text-stone-500 uppercase text-[10px] block">Alasan Pembaruan</span>
              <span>{detail.alasan}</span>
            </div>
          )}
        </div>
      )}

      {showProofPreview && (hasOldImage || hasNewImage) && (
        <div className={`grid grid-cols-1 ${hasOldImage && hasNewImage ? 'sm:grid-cols-2' : ''} gap-3`}>
          {hasOldImage && (
            <div className="p-2.5 rounded-xl bg-rose-50/80 border border-rose-200 space-y-2">
              <div className="text-[10px] font-bold text-rose-700 uppercase">Bukti Sebelum (Lama):</div>
              <div className="rounded-lg bg-black/90 overflow-hidden flex items-center justify-center p-1">
                <img
                  src={String(nilaiLama)}
                  alt="Bukti Lama"
                  className="max-h-56 w-auto object-contain"
                />
              </div>
              <a
                href={String(nilaiLama)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] w-full px-3 py-2 rounded-lg bg-white hover:bg-rose-100 text-rose-800 border border-rose-300 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Buka Bukti Lama</span>
              </a>
            </div>
          )}

          {hasNewImage && (
            <div className="p-2.5 rounded-xl bg-blue-50/80 border border-blue-200 space-y-2">
              <div className="text-[10px] font-bold text-blue-700 uppercase">
                {hasOldImage ? 'Bukti Sesudah (Baru):' : 'Bukti yang Diunduh:'}
              </div>
              <div className="rounded-lg bg-black/90 overflow-hidden flex items-center justify-center p-1">
                <img
                  src={String(nilaiBaru)}
                  alt={hasOldImage ? 'Bukti Baru' : 'Bukti Transfer'}
                  className="max-h-56 w-auto object-contain"
                />
              </div>
              <a
                href={String(nilaiBaru)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] w-full px-3 py-2 rounded-lg bg-white hover:bg-blue-100 text-blue-800 border border-blue-300 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{hasOldImage ? 'Buka Bukti Baru' : 'Buka Bukti'}</span>
              </a>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900">
          <div className="text-[10px] font-bold text-rose-600 uppercase mb-1">Nilai Sebelum:</div>
          <pre className="whitespace-pre-wrap break-words">{String(nilaiLama || '(Kosong)')}</pre>
        </div>
        <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900">
          <div className="text-[10px] font-bold text-blue-600 uppercase mb-1">Nilai Sesudah:</div>
          <pre className="whitespace-pre-wrap break-words">{String(nilaiBaru || '(Kosong)')}</pre>
        </div>
      </div>
    </div>
  );
}

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLogDbRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAksi, setSelectedAksi] = useState<string>('SEMUA');
  const [selectedTabel, setSelectedTabel] = useState<string>('SEMUA');
  const [selectedPanitia, setSelectedPanitia] = useState<string>('SEMUA');
  const [quickFilter, setQuickFilter] = useState<'SEMUA' | 'ABSENSI' | 'KOREKSI' | 'KUOTA' | 'DATA' | 'GAGAL'>('SEMUA');
  const [dateFilter, setDateFilter] = useState<string>(() => {
    // Default: Hari ini dalam format YYYY-MM-DD (Asia/Jakarta)
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  // Antrean Gagal State
  const [failedQueue, setFailedQueue] = useState<any[]>([]);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [retryingId, setRetryingId] = useState<string | number | null>(null);
  const [retrySuccessMsg, setRetrySuccessMsg] = useState<string | null>(null);

  // Modal Detail State
  const [selectedLogDetail, setSelectedLogDetail] = useState<AuditLogDbRow | null>(null);

  const fetchFailedQueue = async () => {
    setLoadingQueue(true);
    try {
      const { data, error } = await supabase
        .from('antrean_presensi_gagal')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (!error && data) {
        setFailedQueue(data);
      } else {
        setFailedQueue([]);
      }
    } catch (err) {
      console.error('Error fetching failed queue:', err);
    } finally {
      setLoadingQueue(false);
    }
  };

  const handleManualRetry = async (item: any) => {
    setRetryingId(item.id);
    setRetrySuccessMsg(null);
    try {
      const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kode_qr: item.kode_qr,
          jalur: item.pintu_masuk,
          panitia_id: item.operator,
          catatan: 'Manual retry via Audit Log oleh admin',
        }),
      });

      const resJson = await res.json();
      if (res.ok && resJson.ok) {
        await supabase
          .from('antrean_presensi_gagal')
          .update({
            status: 'RESOLVED',
            updated_at: new Date().toISOString(),
          })
          .eq('id', item.id);

        setRetrySuccessMsg(`Berhasil memproses presensi untuk kode ${item.kode_qr}!`);
        await fetchFailedQueue();
        await fetchAuditLogs();
      } else {
        alert(`Gagal retry: ${resJson.reason || resJson.pesan || 'Error server'}`);
      }
    } catch (err: any) {
      alert(`Gagal retry: ${err.message || 'Error koneksi'}`);
    } finally {
      setRetryingId(null);
    }
  };

  const fetchAuditLogs = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300);

      const { data, error } = await query;
      if (!error && data) {
        setLogs(data);
      } else {
        console.warn('Failed to fetch audit logs:', error);
        setLogs([]);
      }
    } catch (err) {
      console.error('Error fetching audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
    fetchFailedQueue();
  }, []);

  // Filter list panitia unik untuk dropdown
  const listPanitia = useMemo(() => {
    const setP = new Set<string>();
    logs.forEach((l) => {
      if (l.panitia_id) setP.add(l.panitia_id);
    });
    return Array.from(setP);
  }, [logs]);

  // Filter Data
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // 1. Quick Filter
      if (quickFilter === 'ABSENSI' && log.aksi !== 'TANDAI_HADIR') return false;
      if (quickFilter === 'KOREKSI' && log.aksi !== 'BATALKAN_HADIR') return false;
      if (
        quickFilter === 'KUOTA' &&
        ![
          'VERIFIKASI_KUOTA',
          'TOLAK_KUOTA',
          'REFUND_KUOTA',
          'KEDALUWARSA_KUOTA',
          'TOGGLE_KUOTA_SWITCH',
          'PERBARUI_BUKTI_KUOTA',
          'UNDUH_BUKTI_KUOTA',
          'HAPUS_KUOTA_TAMBAHAN',
          'UBAH_PAGU_KUOTA',
          'BATAL_MANDIRI_KUOTA',
          'BATALKAN_KUOTA',
          'KURANGI_KUOTA_SEBAGIAN',
          'SELESAIKAN_REFUND_KUOTA',
        ].includes(log.aksi)
      )
        return false;
      if (quickFilter === 'DATA' && !['EDIT_PESERTA', 'EDIT_TAMU', 'TAMBAH_PESERTA', 'TAMBAH_TAMU', 'HAPUS_PESERTA', 'HAPUS_TAMU'].includes(log.aksi)) return false;

      // 2. Filter Aksi Specific
      if (selectedAksi !== 'SEMUA' && log.aksi !== selectedAksi) return false;

      // 3. Filter Tabel Specific
      if (selectedTabel !== 'SEMUA' && log.tabel !== selectedTabel) return false;

      // 4. Filter Panitia Specific
      if (selectedPanitia !== 'SEMUA' && log.panitia_id !== selectedPanitia) return false;

      // 5. Filter Tanggal
      if (dateFilter && log.created_at) {
        const logDate = new Date(log.created_at).toISOString().split('T')[0];
        if (logDate !== dateFilter) return false;
      }

      // 6. Filter Search Term (Kode, Nama, Catatan, Field)
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase().trim();
        const matchKode = log.kode?.toLowerCase().includes(term);
        const matchNama = log.nama?.toLowerCase().includes(term);
        const matchCatatan = log.catatan?.toLowerCase().includes(term);
        const matchField = log.field?.toLowerCase().includes(term);
        const matchPanitia = log.panitia_id?.toLowerCase().includes(term);

        if (!matchKode && !matchNama && !matchCatatan && !matchField && !matchPanitia) {
          return false;
        }
      }

      return true;
    });
  }, [logs, quickFilter, selectedAksi, selectedTabel, selectedPanitia, dateFilter, searchTerm]);

  // Ekspor CSV / Excel
  const handleExport = () => {
    if (filteredLogs.length === 0) {
      alert('Tidak ada data audit log untuk diekspor!');
      return;
    }

    const dataToExport = filteredLogs.map((l, idx) => ({
      No: idx + 1,
      Waktu: l.created_at ? new Date(l.created_at).toLocaleString('id-ID') : '',
      'Panitia ID': l.panitia_id || 'SYSTEM',
      Role: l.panitia_role || 'PANITIA',
      Aksi: l.aksi,
      Tabel: l.tabel || '-',
      Kode: l.kode || '-',
      Nama: l.nama || '-',
      Field: l.field || '-',
      'Nilai Lama': l.nilai_lama || '-',
      'Nilai Baru': l.nilai_baru || '-',
      Catatan: l.catatan || '-',
      'User Agent': l.user_agent || '-',
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Audit Log');
    XLSX.writeFile(wb, `Audit_Log_Haflah_2027_${dateFilter || 'all'}.xlsx`);
  };

  // Helper Badge Aksi
  const renderAksiBadge = (aksi: string) => {
    switch (aksi) {
      case 'TANDAI_HADIR':
      case 'VERIFIKASI_KUOTA':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-blue-100 text-blue-900 border border-blue-300">
            <CheckCircle2 className="w-3 h-3 text-blue-700" />
            <span>{aksi}</span>
          </span>
        );
      case 'BATALKAN_HADIR':
      case 'TOLAK_KUOTA':
      case 'REFUND_KUOTA':
      case 'KEDALUWARSA_KUOTA':
      case 'HAPUS_KUOTA_TAMBAHAN':
      case 'BATAL_MANDIRI_KUOTA':
      case 'BATALKAN_KUOTA':
      case 'KURANGI_KUOTA_SEBAGIAN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-100 text-rose-900 border border-rose-300">
            <XCircle className="w-3 h-3 text-rose-700" />
            <span>{aksi}</span>
          </span>
        );
      case 'SELESAIKAN_REFUND_KUOTA':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-blue-100 text-blue-900 border border-blue-300">
            <CheckCircle2 className="w-3 h-3 text-blue-700" />
            <span>{aksi}</span>
          </span>
        );
      case 'UBAH_PAGU_KUOTA':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-purple-100 text-purple-900 border border-purple-300">
            <RefreshCw className="w-3 h-3 text-purple-700" />
            <span>{aksi}</span>
          </span>
        );
      case 'PERBARUI_BUKTI_KUOTA':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
            <RefreshCw className="w-3 h-3 text-amber-700" />
            <span>{aksi}</span>
          </span>
        );
      case 'UNDUH_BUKTI_KUOTA':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-900 border border-indigo-300">
            <Download className="w-3 h-3 text-indigo-700" />
            <span>{aksi}</span>
          </span>
        );
      case 'EDIT_PESERTA':
      case 'EDIT_TAMU':
      case 'EDIT_KUOTA':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-sky-100 text-blue-950 border border-sky-300">
            <Tag className="w-3 h-3 text-amber-700" />
            <span>{aksi}</span>
          </span>
        );
      case 'TAMBAH_PESERTA':
      case 'TAMBAH_TAMU':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-blue-100 text-blue-900 border border-blue-300">
            <Layers className="w-3 h-3 text-blue-700" />
            <span>{aksi}</span>
          </span>
        );
      case 'HAPUS_PESERTA':
      case 'HAPUS_TAMU':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-stone-800 text-rose-300 border border-rose-900">
            <AlertTriangle className="w-3 h-3 text-rose-400" />
            <span>{aksi}</span>
          </span>
        );
      case 'TOGGLE_KUOTA_SWITCH':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-purple-100 text-purple-900 border border-purple-300">
            <RefreshCw className="w-3 h-3 text-purple-700" />
            <span>{aksi}</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-stone-100 text-stone-800 border border-stone-300">
            <span>{aksi}</span>
          </span>
        );
    }
  };

  return (
    <AuthGuard allowedRoles={['ADMIN', 'PIMPINAN']}>
      <div className="min-h-screen bg-transparent text-[#0F2C59] pb-24 font-sans selection:bg-[#1D4ED8]/20 selection:text-[#0F2C59]">
        {/* HEADER HALAMAN AUDIT LOG */}
        <header className="bg-white/40 backdrop-blur-md border-b border-white/50 sticky top-0 z-20 px-4 py-4 shadow-xs">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-100 border border-sky-300 flex items-center justify-center text-[#1D4ED8] shrink-0">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-serif font-bold text-lg md:text-xl text-[#0F2C59] leading-tight">
                  Audit Log &amp; Riwayat Perubahan System
                </h1>
                <p className="text-xs text-stone-500 font-medium">
                  Jejak audit otomatis seluruh aksi perubahan data, presensi, &amp; verifikasi kuota (Read-Only)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={fetchAuditLogs}
                disabled={loading}
                className="px-3.5 py-2 rounded-xl bg-white/50 hover:bg-white/70 backdrop-blur-sm border border-white/60 text-stone-700 text-xs font-bold shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh Data</span>
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#725436] text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ekspor Excel</span>
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 py-6 space-y-5">
          {/* QUICK FILTER BAR (SECTION F) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <span className="text-xs font-bold text-[#1D4ED8] shrink-0 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" />
              <span>Quick Filter:</span>
            </span>
            <button
              type="button"
              onClick={() => setQuickFilter('SEMUA')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                quickFilter === 'SEMUA'
                  ? 'bg-[#0F2C59] text-white shadow-xs'
                  : 'bg-white/50 text-stone-700 border border-white/60 hover:bg-white/70 backdrop-blur-sm'
              }`}
            >
              Semua Log ({logs.length})
            </button>
            <button
              type="button"
              onClick={() => setQuickFilter('ABSENSI')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                quickFilter === 'ABSENSI'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-blue-50 text-blue-900 border border-blue-300 hover:bg-blue-100'
              }`}
            >
              ✓ Absensi (TANDAI_HADIR)
            </button>
            <button
              type="button"
              onClick={() => setQuickFilter('KOREKSI')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                quickFilter === 'KOREKSI'
                  ? 'bg-rose-700 text-white shadow-xs'
                  : 'bg-rose-50 text-rose-900 border border-rose-300 hover:bg-rose-100'
              }`}
            >
              ⚠️ Koreksi (BATALKAN_HADIR)
            </button>
            <button
              type="button"
              onClick={() => setQuickFilter('KUOTA')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                quickFilter === 'KUOTA'
                  ? 'bg-amber-700 text-white shadow-xs'
                  : 'bg-sky-50 text-blue-950 border border-sky-300 hover:bg-sky-100'
              }`}
            >
              🎟️ Pembelian &amp; Verifikasi Kuota
            </button>
            <button
              type="button"
              onClick={() => setQuickFilter('DATA')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                quickFilter === 'DATA'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-blue-50 text-blue-900 border border-blue-300 hover:bg-blue-100'
              }`}
            >
              👤 Perubahan Data Peserta
            </button>
            <button
              type="button"
              onClick={() => {
                setQuickFilter('GAGAL');
                fetchFailedQueue();
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                quickFilter === 'GAGAL'
                  ? 'bg-rose-700 text-white shadow-xs'
                  : 'bg-rose-50 text-rose-900 border border-rose-300 hover:bg-rose-100'
              }`}
            >
              ⚠️ Gagal / Antrean ({failedQueue.filter((q) => q.status === 'PENDING').length})
            </button>
          </div>

          {/* PANEL FILTER FORM DETAIL */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white/40 backdrop-blur-md border border-white/50 shadow-[0_8px_32px_rgba(0,0,0,0.05)] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3.5">
            {/* Search */}
            <div className="md:col-span-2 relative">
              <label className="block text-[11px] font-bold text-stone-600 mb-1">Cari Kode / Nama / Catatan</label>
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Ketik SH0042, UND0117, nama..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-white/60 bg-white/60 backdrop-blur-xs text-xs font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>

            {/* Filter Tanggal */}
            <div>
              <label className="block text-[11px] font-bold text-stone-600 mb-1">Rentang Tanggal</label>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-white/60 bg-white/60 backdrop-blur-xs text-xs font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            {/* Filter Aksi */}
            <div>
              <label className="block text-[11px] font-bold text-stone-600 mb-1">Jenis Aksi</label>
              <select
                value={selectedAksi}
                onChange={(e) => setSelectedAksi(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-white/60 bg-white/60 backdrop-blur-xs text-xs font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                <option value="SEMUA">Semua Jenis Aksi</option>
                <option value="TANDAI_HADIR">TANDAI_HADIR</option>
                <option value="BATALKAN_HADIR">BATALKAN_HADIR</option>
                <option value="EDIT_PESERTA">EDIT_PESERTA</option>
                <option value="EDIT_TAMU">EDIT_TAMU</option>
                <option value="TAMBAH_PESERTA">TAMBAH_PESERTA</option>
                <option value="TAMBAH_TAMU">TAMBAH_TAMU</option>
                <option value="HAPUS_PESERTA">HAPUS_PESERTA</option>
                <option value="HAPUS_TAMU">HAPUS_TAMU</option>
                <option value="VERIFIKASI_KUOTA">VERIFIKASI_KUOTA</option>
                <option value="PERBARUI_BUKTI_KUOTA">PERBARUI_BUKTI_KUOTA</option>
                <option value="UNDUH_BUKTI_KUOTA">UNDUH_BUKTI_KUOTA</option>
                <option value="UBAH_PAGU_KUOTA">UBAH_PAGU_KUOTA</option>
                <option value="BATAL_MANDIRI_KUOTA">BATAL_MANDIRI_KUOTA</option>
                <option value="BATALKAN_KUOTA">BATALKAN_KUOTA</option>
                <option value="KURANGI_KUOTA_SEBAGIAN">KURANGI_KUOTA_SEBAGIAN</option>
                <option value="SELESAIKAN_REFUND_KUOTA">SELESAIKAN_REFUND_KUOTA</option>
                <option value="KEDALUWARSA_KUOTA">KEDALUWARSA_KUOTA</option>
                <option value="HAPUS_KUOTA_TAMBAHAN">HAPUS_KUOTA_TAMBAHAN</option>
                <option value="TOLAK_KUOTA">TOLAK_KUOTA</option>
                <option value="TOGGLE_KUOTA_SWITCH">TOGGLE_KUOTA_SWITCH</option>
              </select>
            </div>

            {/* Filter Panitia */}
            <div>
              <label className="block text-[11px] font-bold text-stone-600 mb-1">Petugas Panitia</label>
              <select
                value={selectedPanitia}
                onChange={(e) => setSelectedPanitia(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-white/60 bg-white/60 backdrop-blur-xs text-xs font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                <option value="SEMUA">Semua Petugas</option>
                {listPanitia.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* TABEL HASIL AUDIT LOG ATAU ANTREAN GAGAL */}
          {quickFilter === 'GAGAL' ? (
            <div className="bg-white/40 backdrop-blur-md border border-white/50 shadow-[0_8px_32px_rgba(0,0,0,0.05)] rounded-2xl overflow-hidden">
              <div className="px-4 py-3 bg-white/60 backdrop-blur-xs border-b border-white/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>Daftar Presensi Gagal / Masuk Antrean Auto-Retry (15 Menit)</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300">
                    {failedQueue.filter((q) => q.status === 'PENDING').length} Menunggu Retry
                  </span>
                </div>
                <button
                  type="button"
                  onClick={fetchFailedQueue}
                  disabled={loadingQueue}
                  className="px-3 py-1.5 rounded-xl bg-white/60 hover:bg-white/80 border border-white/70 text-xs font-bold text-stone-700 flex items-center gap-1 cursor-pointer self-start sm:self-auto"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingQueue ? 'animate-spin' : ''}`} />
                  <span>Refresh Antrean</span>
                </button>
              </div>

              {retrySuccessMsg && (
                <div className="mx-4 my-3 p-3 bg-blue-50 border border-blue-300 rounded-xl text-xs font-bold text-blue-900 flex items-center justify-between animate-in fade-in">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>{retrySuccessMsg}</span>
                  </div>
                  <button type="button" onClick={() => setRetrySuccessMsg(null)} className="text-blue-700 hover:text-blue-900">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {loadingQueue ? (
                <div className="p-4">
                  <SkeletonTable rows={4} cols={6} />
                </div>
              ) : failedQueue.length === 0 ? (
                <div className="py-16 text-center text-stone-500">
                  <CheckCircle2 className="w-10 h-10 text-blue-500 mx-auto mb-2" />
                  <p className="font-bold text-stone-700">Tidak ada antrean presensi gagal</p>
                  <p className="text-xs text-stone-400 mt-1">Semua absensi telah berhasil dicatat atau diselesaikan.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F0F9FF] text-stone-600 font-bold uppercase tracking-wider text-[10px] border-b border-[#E8DFD5]">
                      <tr>
                        <th className="py-3 px-4">Waktu Terjadi</th>
                        <th className="py-3 px-4">Kode QR</th>
                        <th className="py-3 px-4">Pintu Masuk</th>
                        <th className="py-3 px-4">Operator</th>
                        <th className="py-3 px-4">Alasan Gagal / Error</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 font-medium text-stone-800">
                      {failedQueue.map((item) => {
                        const dtStr = item.created_at
                          ? new Date(item.created_at).toLocaleString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                              timeZone: 'Asia/Jakarta',
                            })
                          : '-';

                        const isPending = item.status === 'PENDING';

                        return (
                          <tr key={item.id} className="hover:bg-stone-50/80 transition-colors">
                            <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-stone-500">
                              {dtStr}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className="font-mono font-black text-[#1D4ED8] bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200">
                                {item.kode_qr}
                              </span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap font-semibold text-[#0F2C59]">
                              {item.pintu_masuk || '-'}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-stone-600">
                              {item.operator || '-'}
                            </td>
                            <td className="py-3 px-4 max-w-xs">
                              <span className="font-mono text-[11px] text-rose-700 font-semibold bg-rose-50 px-2 py-1 rounded-md border border-rose-200 block truncate" title={item.alasan_gagal}>
                                {item.alasan_gagal || 'Timeout / Network Error'}
                              </span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {isPending ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                                  <Clock className="w-3 h-3 text-amber-700 animate-spin" />
                                  <span>MENUNGGU RETRY</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-blue-100 text-blue-900 border border-blue-300">
                                  <Check className="w-3 h-3 text-blue-700" />
                                  <span>TERSELESAIKAN</span>
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              {isPending ? (
                                <button
                                  type="button"
                                  onClick={() => handleManualRetry(item)}
                                  disabled={retryingId === item.id}
                                  className="px-3 py-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-[11px] inline-flex items-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:opacity-60"
                                >
                                  <RefreshCw className={`w-3.5 h-3.5 ${retryingId === item.id ? 'animate-spin' : ''}`} />
                                  <span>{retryingId === item.id ? 'Memproses...' : 'Coba Lagi Sekarang'}</span>
                                </button>
                              ) : (
                                <span className="text-[11px] font-semibold text-blue-800 flex items-center justify-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Sudah Berhasil</span>
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white/40 backdrop-blur-md border border-white/50 shadow-[0_8px_32px_rgba(0,0,0,0.05)] rounded-2xl overflow-hidden">
              <div className="px-4 py-3 bg-white/60 backdrop-blur-xs border-b border-white/50 flex items-center justify-between">
                <span className="text-xs font-bold text-[#1E3A8A]">
                  Menampilkan <span className="text-[#1D4ED8] font-extrabold">{filteredLogs.length}</span> catatan audit log
                </span>
                {dateFilter && (
                  <button
                    type="button"
                    onClick={() => setDateFilter('')}
                    className="text-[11px] font-bold text-rose-700 hover:underline cursor-pointer"
                  >
                    Tampilkan Semua Tanggal ✕
                  </button>
                )}
              </div>

              {loading ? (
                <div className="p-4">
                  <SkeletonTable rows={6} cols={7} />
                </div>
              ) : filteredLogs.length === 0 ? (
                <div className="py-20 text-center text-stone-500">
                  <History className="w-10 h-10 text-stone-300 mx-auto mb-2" />
                  <p className="font-bold text-stone-700">Tidak ada audit log yang sesuai filter</p>
                  <p className="text-xs text-stone-400 mt-1">Coba bersihkan kata kunci pencarian atau ubah rentang tanggal.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F0F9FF] text-stone-600 font-bold uppercase tracking-wider text-[10px] border-b border-[#E8DFD5]">
                      <tr>
                        <th className="py-3 px-4">Waktu (WIB)</th>
                        <th className="py-3 px-4">Petugas / Role</th>
                        <th className="py-3 px-4">Jenis Aksi</th>
                        <th className="py-3 px-4">Kode &amp; Nama</th>
                        <th className="py-3 px-4">Rincian (Lama ➔ Baru)</th>
                        <th className="py-3 px-4">Catatan</th>
                        <th className="py-3 px-4 text-center">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 font-medium text-stone-800">
                      {filteredLogs.map((log) => {
                        const dtStr = log.created_at
                          ? new Date(log.created_at).toLocaleString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                              timeZone: 'Asia/Jakarta',
                            })
                          : '-';

                        return (
                          <tr key={log.id} className="hover:bg-stone-50/80 transition-colors">
                            {/* Waktu */}
                            <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-stone-500">
                              {dtStr}
                            </td>

                            {/* Panitia */}
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="font-bold text-[#0F2C59]">{log.panitia_id || 'SYSTEM'}</div>
                              <div className="text-[10px] text-stone-400 uppercase font-semibold">{log.panitia_role || 'PANITIA'}</div>
                            </td>

                            {/* Aksi Badge */}
                            <td className="py-3 px-4 whitespace-nowrap">
                              {renderAksiBadge(String(log.aksi))}
                            </td>

                            {/* Kode & Nama */}
                            <td className="py-3 px-4">
                              {log.kode ? (
                                <div>
                                  <span className="font-mono font-bold text-[#1D4ED8] text-xs">{log.kode}</span>
                                  <div className="font-semibold text-stone-800 line-clamp-1">{log.nama || '-'}</div>
                                </div>
                              ) : (
                                <span className="text-stone-400 italic">-</span>
                              )}
                            </td>

                            {/* Detail Preview (Lama -> Baru) */}
                            <td className="py-3 px-4 max-w-xs truncate">
                              {log.field && <span className="font-bold text-[#1D4ED8] mr-1">{log.field}:</span>}
                              {log.nilai_lama && (
                                <span className="line-through text-rose-600 mr-1 font-mono text-[11px]">
                                  {formatAuditPreviewValue(log.nilai_lama, log.field)}
                                </span>
                              )}
                              {log.nilai_baru && (
                                <span className="font-bold text-blue-700 font-mono text-[11px]">
                                  {formatAuditPreviewValue(log.nilai_baru, log.field)}
                                </span>
                              )}
                              {!log.field && !log.nilai_lama && !log.nilai_baru && (
                                <span className="text-stone-400 italic">Lihat detail JSON</span>
                              )}
                            </td>

                            {/* Catatan */}
                            <td className="py-3 px-4 text-stone-600 max-w-xs truncate italic">
                              {log.catatan || '-'}
                            </td>

                            {/* Aksi Lihat Detail */}
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setSelectedLogDetail(log)}
                                className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-[11px] inline-flex items-center gap-1 transition-all cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 text-[#1D4ED8]" />
                                <span>Lihat</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </main>

        {/* MODAL DETAIL AUDIT LOG */}
        {selectedLogDetail && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl border border-white/80 overflow-hidden">
              <div className="bg-gradient-to-r from-[#0F2C59] to-[#1E3A8A] text-white p-4 sm:p-5 flex items-center justify-between shrink-0 border-b border-[#1D4ED8]">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-sky-400/50 flex items-center justify-center text-amber-300 shrink-0">
                    <History className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif font-black text-sm sm:text-base text-amber-200">
                      Rincian Audit Log #{selectedLogDetail.id}
                    </h3>
                    <p className="text-[10px] sm:text-[11px] text-amber-100/80">
                      Tercatat pada {selectedLogDetail.created_at ? new Date(selectedLogDetail.created_at).toLocaleString('id-ID') : '-'} WIB
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedLogDetail(null)}
                  className="text-amber-200 hover:text-white p-1 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs overflow-y-auto flex-1 bg-white/30 backdrop-blur-xs">
                <div className="grid grid-cols-2 gap-3 p-3.5 bg-white/60 backdrop-blur-xs rounded-2xl border border-white/70 shadow-2xs">
                  <div>
                    <span className="text-[10px] text-stone-400 font-bold uppercase">PETUGAS PANITIA</span>
                    <p className="font-bold text-[#0F2C59] text-sm">{selectedLogDetail.panitia_id || 'SYSTEM'}</p>
                    <span className="text-[10px] text-stone-500 font-semibold">{selectedLogDetail.panitia_role || 'PANITIA'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-stone-400 font-bold uppercase">JENIS AKSI</span>
                    <div className="mt-0.5">{renderAksiBadge(String(selectedLogDetail.aksi))}</div>
                  </div>
                </div>

                {selectedLogDetail.kode && (
                  <div className="p-3.5 bg-white/60 backdrop-blur-xs rounded-2xl border border-white/70 shadow-2xs space-y-1">
                    <span className="text-[10px] text-stone-400 font-bold uppercase">PESERTA TERDAMPAK</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-[#1D4ED8]">{selectedLogDetail.kode}</span>
                      <span className="font-bold text-stone-800">{selectedLogDetail.nama}</span>
                    </div>
                  </div>
                )}

                {/* FIX 5: Render Diff Table Key-Value dengan highlight kuning */}
                <DiffTableViewer
                  field={selectedLogDetail.field}
                  nilaiLama={selectedLogDetail.nilai_lama}
                  nilaiBaru={selectedLogDetail.nilai_baru}
                  detail={selectedLogDetail.detail}
                />

                {selectedLogDetail.catatan && (
                  <div className="p-3.5 bg-white/60 backdrop-blur-xs rounded-2xl border border-white/70 shadow-2xs space-y-1">
                    <span className="text-[10px] text-stone-400 font-bold uppercase">CATATAN AKSI</span>
                    <p className="font-semibold text-stone-700 italic">{selectedLogDetail.catatan}</p>
                  </div>
                )}

                {selectedLogDetail.user_agent && (
                  <div className="p-3 bg-stone-200/60 rounded-xl text-[10px] text-stone-500 font-mono break-all">
                    User-Agent: {selectedLogDetail.user_agent}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AuthGuard>
  );
}
