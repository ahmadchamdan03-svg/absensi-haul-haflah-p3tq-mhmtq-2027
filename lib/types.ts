// =====================================================================
// DEFINISI TIPE DATA: HAUL & HAFLAH P3TQ - MHMTQ v4.2
// =====================================================================

export type KategoriKode = 'BIL_GHOIB' | 'BIN_NADZOR' | 'TAMATAN';

export const BAGIAN_TAMATAN_LIST = ['A.01', 'A.02', 'A.03', 'A.04', 'B.01', 'B.02', 'B.03'] as const;

export const KELAS_BIN_NADZOR_LIST = [
  '2 Tsanawiyah',
  '3 Tsanawiyah',
  '1 Aliyah',
  '2 Aliyah',
  '3 Aliyah',
  'Mutakhorijat',
  'Pondok Timur',
] as const;

export type KelasBinNadzor = (typeof KELAS_BIN_NADZOR_LIST)[number];

export const KATEGORI_UMUM_LIST = [
  'PENGUJI AL QUR-AN',
  'MUSTAHIQ TAMATAN ALIYAH',
  'MUSTAHIQ TAMATAN NON PURNA',
  "MUSTAHIQOH PURNA IBTIDA'IYAH",
  'ASATIDZ PURNA BAKTI',
  'ASATIDZ MHMTQ SEKALIAN',
  'ASATIDZAH MHMTQ NDUDUK RUMAH',
  'PENGAJAR EKSTRAKURIKULER PONDOK (MUTAKHORIJIN)',
  'PERWAKILAN PONDOK',
  'Lainnya (Ketik Sendiri...)',
] as const;

export type KategoriUmum = (typeof KATEGORI_UMUM_LIST)[number];
export const OPSI_UNDANGAN_UMUM = [...KATEGORI_UMUM_LIST];

export function extractBagianTamatan(text?: string): string {
  if (!text) return '';
  const match = text.match(/[AB]\.0[1-4]/i);
  return match ? match[0].toUpperCase() : '';
}

/**
 * Membersihkan format sub-kategori bagian seperti (A.01), (B.02), dll khusus pada kata "Tamatan"
 * Contoh: "Tamatan (A.01) & Bil Ghoib" -> "Tamatan & Bil Ghoib"
 *         "Tamatan (A.02)" -> "Tamatan"
 */
export function cleanKategoriTamatan(kategori?: string): string {
  if (!kategori) return '';
  const trimmed = kategori.trim();
  if (/^[AB]\.0[1-4]$/i.test(trimmed)) return 'Tamatan';
  return trimmed.replace(/Tamatan\s*\([^)]*\)/gi, 'Tamatan');
}

export type WarnaTiket = 'Cream' | 'Biru' | 'Hijau' | 'Kuning' | 'Merah muda' | 'Putih' | 'Emas' | 'Hitam Gold' | 'Merah Gold' | '';

/**
 * Menggabungkan dua string sub_kategori tanpa duplikasi kata kunci.
 * Contoh: "Tamatan (A.01)" + "Bil Ghoib" -> "Tamatan (A.01) & Bil Ghoib"
 *         "Bin Nadzori" + "Tamatan (A.04)" -> "Tamatan (A.04) & Bin Nadzori"
 */
export function mergeSubKategori(existingSub?: string, incomingSub?: string): string {
  const ex = (existingSub || '').trim();
  const inc = (incomingSub || '').trim();

  if (!ex) return inc;
  if (!inc) return ex;

  const exLower = ex.toLowerCase();
  const incLower = inc.toLowerCase();

  // Format bila hanya berupa kode Tamatan seperti "A.01" atau "B.02"
  let formattedEx = ex;
  if (/^[AB]\.0[1-4]$/i.test(formattedEx)) {
    formattedEx = `Tamatan (${formattedEx.toUpperCase()})`;
  }
  let formattedInc = inc;
  if (/^[AB]\.0[1-4]$/i.test(formattedInc)) {
    formattedInc = `Tamatan (${formattedInc.toUpperCase()})`;
  }

  // Jika persis sama
  if (formattedEx.toLowerCase() === formattedInc.toLowerCase()) {
    return formattedEx;
  }

  // Periksa apakah incoming sudah tercakup dalam existing
  const isBilGhoib = incLower.includes('bil ghoib') || incLower.includes('ghoib');
  const isBinNadzor = incLower.includes('bin nadzor') || incLower.includes('nadzor');
  const isTamatan = incLower.includes('tamatan');

  if (isBilGhoib && (exLower.includes('bil ghoib') || exLower.includes('ghoib'))) {
    return formattedEx;
  }
  if (isBinNadzor && (exLower.includes('bin nadzor') || exLower.includes('nadzor'))) {
    return formattedEx;
  }
  if (isTamatan && exLower.includes('tamatan')) {
    return formattedEx;
  }

  // Standarisasi urutan: Dahulukan Tamatan bila ada (contoh: "Tamatan (A.04) & Bin Nadzori")
  const parts = [formattedEx, formattedInc];
  const tamatanPart = parts.find((p) => p.toLowerCase().includes('tamatan'));
  const otherPart = parts.find((p) => !p.toLowerCase().includes('tamatan'));
  if (tamatanPart && otherPart) {
    return `${tamatanPart} & ${otherPart}`;
  }

  return `${formattedEx} & ${formattedInc}`;
}

/**
 * Normalisasi string nama / teks santri untuk pembersihan spasi ganda, trailing space, dan case.
 */
export function normalizePesertaString(str?: string | null): string {
  if (!str) return '';
  return str.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Normalisasi nama wali untuk mendeteksi kesamaan nama wali dengan toleransi
 * penulisan gelar/panggilan (Bpk, Bkp, Bapak, Ibu, Ny, Hj, H) dan spasi ganda.
 */
export function normalizeWaliString(str?: string | null): string {
  if (!str) return '';
  const cleaned = str.trim().replace(/\s+/g, ' ').toLowerCase();
  return cleaned
    .replace(/\b(bkp|bapak)\b\.?/gi, 'bpk')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Membersihkan gelar / titel depan dari nama wali untuk membandingkan nama inti.
 */
export function extractCoreWaliName(wali?: string | null): string {
  if (!wali) return '';
  const norm = normalizeWaliString(wali);
  return norm.replace(/^(bpk|bkp|bapak|ibu|ny|hj|h)\.?\s+/i, '').trim();
}

/**
 * Mengecek apakah dua santri memiliki nama dan wali yang sama (duplikat).
 * Membandingkan string nama santri yang dinormalisasi dan nama wali (lengkap atau stripped title).
 */
export function isDuplicateSantri(
  nama1?: string | null,
  wali1?: string | null,
  nama2?: string | null,
  wali2?: string | null
): boolean {
  const n1 = normalizePesertaString(nama1);
  const n2 = normalizePesertaString(nama2);
  if (!n1 || !n2 || n1 !== n2) return false;

  const w1 = normalizeWaliString(wali1);
  const w2 = normalizeWaliString(wali2);
  if (!w1 || !w2 || w1 === '-' || w2 === '-') return false;

  if (w1 === w2) return true;

  const core1 = extractCoreWaliName(w1);
  const core2 = extractCoreWaliName(w2);
  return core1.length >= 3 && core1 === core2;
}

/**
 * Menyelesaikan Kategori Utama berdasarkan hierarki prioritas tertinggi:
 * 1. BIL_GHOIB (Kuota 4, Cream)
 * 2. BIN_NADZOR (Kuota 2, Biru)
 * 3. TAMATAN (Kuota 2, Biru)
 */
export function resolvePriorityKategoriUtama(
  ...kats: (string | undefined | null)[]
): 'BIL_GHOIB' | 'BIN_NADZOR' | 'TAMATAN' {
  const allStr = kats.map((k) => (k || '').toUpperCase()).join(' ');
  if (allStr.includes('BIL_GHOIB') || allStr.includes('BIL GHOIB') || allStr.includes('GHOIB')) {
    return 'BIL_GHOIB';
  }
  if (allStr.includes('BIN_NADZOR') || allStr.includes('BIN NADZOR') || allStr.includes('NADZOR')) {
    return 'BIN_NADZOR';
  }
  return 'TAMATAN';
}

export function getWarnaTiketSantri(kategoriUtama?: string, subKategori?: string): string {
  const kat = (kategoriUtama || '').toUpperCase();
  const sub = (subKategori || '').toLowerCase();
  if (
    kat.includes('BIL_GHOIB') ||
    kat.includes('GHOIB') ||
    sub.includes('bil ghoib') ||
    sub.includes('ghoib')
  ) {
    return 'Cream';
  }
  return 'Biru';
}

/**
 * Aturan Kuota Dasar Santri Multi-Kategori:
 * 1. Bil Ghoib (jika santri terdaftar Bil Ghoib, termasuk bersama kategori lain) -> kuota_dasar = 4 kursi.
 * 2. Bin Nadzori -> 2 kursi.
 * 3. Tamatan -> 2 kursi.
 */
export function calculateKuotaDasarSantri(kategoriUtama?: string, subKategori?: string): number {
  const kat = (kategoriUtama || '').toUpperCase();
  const sub = (subKategori || '').toUpperCase();
  if (kat.includes('BIL_GHOIB') || kat.includes('GHOIB') || sub.includes('BIL GHOIB') || sub.includes('GHOIB')) {
    return 4;
  }
  return 2;
}

export function getWarnaTiketUndangan(golongan?: string, kategori?: string): string {
  const gol = (golongan || '').toUpperCase();
  const kat = (kategori || '').toLowerCase();

  if (gol === 'UMUM' || gol === 'UNDANGAN_UMUM') {
    return 'Biru';
  }

  if (gol === 'ISTIMEWA' || gol === 'UNDANGAN_ISTIMEWA') {
    return 'Cream';
  }

  if (gol === 'KEHORMATAN' || gol === 'UNDANGAN_KEHORMATAN') {
    return '';
  }

  if (
    kat.includes('vvip') ||
    kat.includes('marzuqi') ||
    kat.includes('qomariyah') ||
    kat.includes('mahrus') ||
    kat.includes('zainab') ||
    kat.includes('salamah') ||
    kat.includes('aisyah') ||
    kat.includes('bandar') ||
    kat.includes('kunir') ||
    kat.includes('blitar') ||
    kat.includes('ids')
  ) {
    return 'Cream';
  }

  if (kat.includes('kehormatan')) {
    return '';
  }

  return 'Biru';
}

export type GolonganUndangan = 'ISTIMEWA' | 'KEHORMATAN' | 'UMUM';

export function getGolonganUndangan(u: any): GolonganUndangan {
  if (!u) return 'UMUM';
  const rawGol = String(u.golongan || u.sub_kategori || u.subKategori || '').toUpperCase().trim();
  if (rawGol === 'KEHORMATAN' || rawGol === 'UNDANGAN_KEHORMATAN') return 'KEHORMATAN';
  if (rawGol === 'ISTIMEWA' || rawGol === 'UNDANGAN_ISTIMEWA') return 'ISTIMEWA';
  if (rawGol === 'UMUM' || rawGol === 'UNDANGAN_UMUM') return 'UMUM';

  const text = `${u.kategori || ''} ${u.sub_kategori || ''} ${u.subKategori || ''} ${u.nama || ''} ${u.instansi || ''} ${u.alamat || ''}`.toLowerCase();

  if (
    text.includes('kehormatan') ||
    text.includes('masyayikh') ||
    text.includes('masyaikh') ||
    text.includes('habaib') ||
    text.includes('pejabat') ||
    text.includes('forkopimda') ||
    text.includes('pengasuh') ||
    text.includes('tokoh')
  ) {
    return 'KEHORMATAN';
  }

  if (
    text.includes('istimewa') ||
    text.includes('vvip') ||
    text.includes('vip') ||
    text.includes('bani') ||
    text.includes('bandar') ||
    text.includes('kunir')
  ) {
    return 'ISTIMEWA';
  }

  return 'UMUM';
}

export type JalurPemeriksaan = 'BARAT' | 'TIMUR' | 'REKONSILIASI';

export type StatusHadirEstimasi = 'BELUM' | 'HADIR' | 'RAGU' | 'BERHALANGAN';

export type StatusPembelian =
  | 'DIPESAN'
  | 'MENUNGGU_VERIFIKASI'
  | 'DIVERIFIKASI'
  | 'DITOLAK'
  | 'KEDALUWARSA'
  | 'DIBATALKAN_REFUND';

export type StatusPesanWA = 'BELUM' | 'TERKIRIM' | 'NOMOR_BERMASALAH' | 'DILEWATI';

export interface EventConfig {
  id: string;
  nama: string;
  slug: string; // misal 'HFL27'
  waktuMulai: string; // ISO string '2027-01-02T06:30:00+07:00'
  tempat: string;
  kunciHmac: string;
  linkGrupWa: string;
  kebijakanKuota: {
    lintasKategori: 'MAX';
    hangusMenit: number; // 300 menit (5 jam)
    bonusSaudara: null;
  };
  status: 'DRAFT' | 'AKTIF' | 'SELESAI' | 'ARSIP';
}

export interface KategoriKuota {
  id: string;
  eventId: string;
  kode: KategoriKode;
  subKategori: string;
  kuotaDefault: number;
  tiketPanggung: number; // 1 untuk Bil Ghoib, 0 lainnya
  warnaTiket: WarnaTiket;
  urutan: number;
}

export interface Santri {
  id: string;
  keluargaId: string;
  nis: string;
  nama: string;
  kelas: string;
  kategoriUtama: KategoriKode;
  kategoriSekunder?: KategoriKode[];
  subKategori: string;
  kamar?: string;
}

export interface Keluarga {
  id: string;
  kode: string; // 'SH0042'
  namaWali: string;
  noHp: string;
  alamat: string;
  santri?: Santri[];
}

export interface Kuota {
  id: string;
  eventId: string;
  pemilikTipe: 'KELUARGA' | 'UNDANGAN';
  pemilikId: string;
  kodeQr: string; // 'SH0042' atau 'UND0117'
  kuotaDasar: number;
  kuotaTambahan: number;
  terpakai: number;
  tiketPanggungJatah: number;
  tiketPanggungDiberi: number;
  hangus: boolean;
  hangusAt?: string | null;
}

export type WaSantriStatusColumn = 'status_wa_undangan' | 'status_wa_kuota' | 'status_wa_penginapan';

export function getWaStatusColumnByGelombang(gelombang: 1 | 2 | 3): WaSantriStatusColumn {
  if (gelombang === 2) return 'status_wa_kuota';
  if (gelombang === 3) return 'status_wa_penginapan';
  return 'status_wa_undangan';
}

export interface PesertaSantriDbRow {
  id?: string | number;
  kode: string;
  nama: string;
  kategori_utama: string;
  kategori_sekunder?: string | null;
  sub_kategori: string;
  kelas?: string | null;
  kamar?: string | null;
  nama_wali: string;
  no_hp?: string | null;
  alamat?: string | null;
  kuota_dasar: number;
  kuota_tambahan: number;
  kuota_terpakai: number;
  warna_tiket: string;
  status_wa?: string | null;
  status_wa_undangan?: string | null;
  status_wa_kuota?: string | null;
  status_wa_penginapan?: string | null;
  hari_konfirmasi?: string | null;
  jam_konfirmasi?: string | null;
  wa_reminder_sent_at?: string | null;
  created_at?: string;
}

export interface TamuUndanganDbRow {
  id?: string | number;
  kode: string;
  nama: string;
  nama_putra?: string | null;
  nama_putri?: string | null;
  kategori: string;
  sub_kategori: string;
  instansi?: string | null;
  alamat?: string | null;
  no_hp?: string | null;
  kuota_dasar?: number;
  kuota_tambahan?: number;
  kuota_terpakai: number;
  warna_tiket: string;
  status_konfirmasi?: string | null;
  status_wa?: string | null;
  jalur_masuk?: string | null;
  hari_konfirmasi?: string | null;
  jam_konfirmasi?: string | null;
  created_at?: string;
}

export interface AkunOtoritasDbRow {
  id?: string;
  peran: string;
  password: string;
  hak_akses?: string | null;
  created_at?: string;
}

export interface VDasborPimpinan {
  total_santri: number;
  total_tamu: number;
  total_kuota_wali: number;
  total_kuota_tamu: number;
  total_hadir_wali: number;
  total_hadir_tamu: number;
  total_l_wali: number;
  total_p_wali: number;
  total_l_tamu: number;
  total_p_tamu: number;
}

export interface VRekapSohibulHajat {
  kategori_utama: string;
  sub_kategori: string;
  jumlah_santri: number;
  total_kuota_dasar: number;
  total_kuota_tambahan: number;
  total_kuota: number;
}

export interface KonfigurasiSistemDbRow {
  id?: string | number;
  kunci: string;
  nilai: string;
  keterangan?: string | null;
  updated_at?: string;
}

export type AksiAudit =
  | 'TANDAI_HADIR'
  | 'BATALKAN_HADIR'
  | 'EDIT_PESERTA'
  | 'EDIT_TAMU'
  | 'TAMBAH_PESERTA'
  | 'TAMBAH_TAMU'
  | 'HAPUS_PESERTA'
  | 'HAPUS_TAMU'
  | 'EDIT_KUOTA'
  | 'VERIFIKASI_KUOTA'
  | 'TOLAK_KUOTA'
  | 'REFUND_KUOTA'
  | 'TOGGLE_KUOTA_SWITCH'
  | 'PERBARUI_BUKTI_KUOTA'
  | 'UNDUH_BUKTI_KUOTA'
  | 'HAPUS_KUOTA_TAMBAHAN'
  | 'UBAH_PAGU_KUOTA'
  | 'BATAL_MANDIRI_KUOTA'
  | 'BATALKAN_KUOTA'
  | 'KURANGI_KUOTA_SEBAGIAN'
  | 'SELESAIKAN_REFUND_KUOTA'
  | 'KEDALUWARSA_KUOTA';

export interface AuditLogDbRow {
  id?: number;
  panitia_id?: string | null;
  panitia_role?: string | null;
  aksi: AksiAudit | string;
  tabel?: string | null;
  kode?: string | null;
  nama?: string | null;
  field?: string | null;
  nilai_lama?: string | null;
  nilai_baru?: string | null;
  detail?: any;
  catatan?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at?: string;
}



export interface EstimasiKehadiran {
  kuotaId: string;
  perkiraanL: number;
  perkiraanP: number;
  statusHadir?: StatusHadirEstimasi;
  statusKonfirmasi: 'SUDAH' | 'BELUM';
  diisiAt: string;
  diubahOleh?: string;
  catatan?: string;
}

export interface DaftarBelumHadirItem {
  id: string | number;
  kode: string;
  tipe: 'SANTRI' | 'UNDANGAN';
  kategoriUtama: 'BIL_GHOIB' | 'BIN_NADZOR' | 'TAMATAN' | 'UNDANGAN';
  golonganUndangan?: GolonganUndangan;
  nama: string;
  waliAtauInstansi: string;
  kategori: string;
  kelasAtauSub: string;
  noHp?: string;
  alamat?: string;
  kuotaDasar: number;
  kuotaTambahan: number;
  totalKuota: number;
  terpakai: number;
  sisa: number;
  warnaTiket: string;
  statusKonfirmasi: 'SUDAH' | 'BELUM';
  estimasiL?: number;
  estimasiP?: number;
  estimasiTotal?: number;
  estimasiDiisiAt?: string;
}

export interface PesertaHadirItem {
  id: string | number;
  kode: string;
  tipe: 'SANTRI' | 'UNDANGAN';
  kategoriUtama: 'BIL_GHOIB' | 'BIN_NADZOR' | 'TAMATAN' | 'UNDANGAN';
  golonganUndangan?: GolonganUndangan;
  nama: string;
  waliAtauInstansi: string;
  kategori: string;
  kelasAtauSub: string;
  kamar?: string;
  noHp?: string;
  alamat?: string;
  kuotaDasar: number;
  kuotaTambahan: number;
  totalKuota: number;
  terpakai: number;
  sisa: number;
  warnaTiket: string;
  jumlahL: number;
  jumlahP: number;
  tiketPanggungDiberi: number;
  tiketPanggungJatah: number;
  jamMasuk?: string;
  jalur?: string;
}

export interface PresensiLog {
  id: number;
  eventId: string;
  kuotaId?: string;
  hasil: 'SUKSES' | 'KUOTA_HABIS' | 'KUOTA_HANGUS' | 'QR_INVALID' | 'PANGGUNG_BUTUH_PEREMPUAN' | 'WALK_IN';
  jumlahL: number;
  jumlahP: number;
  tiketPanggung: boolean;
  jumlahBalita: number;
  jalur: JalurPemeriksaan;
  panitiaId: string;
  nonce: string;
  serverTime: string;
  catatan?: string;
}

export interface PembelianKuota {
  id: string;
  eventId: string;
  keluargaId: string;
  jumlah: number;
  totalBayar: number;
  buktiUrl?: string;
  status: StatusPembelian;
  kedaluwarsaAt: string; // Batas 6 jam untuk upload bukti bayar
  buktiUploadedAt?: string; // Waktu ketika wali santri mengunggah bukti bayar
  batasVerifikasiAt?: string; // Target verifikasi manual panitia (6 jam setelah upload bukti)
  autoApproveAt?: string; // Batas toleransi auto-approve sistem (12 jam setelah upload bukti)
  autoApprovedBySystem?: boolean; // True jika disetujui otomatis oleh sistem karena melewati 12 jam
  catatanPanitia?: string;
  metodeRefund?: 'TRANSFER' | 'TUNAI_HARI_H';
  buktiRefundUrl?: string;
  createdAt: string;
  diputusAt?: string;
  // Join fields for UI
  keluarga?: Keluarga;
  santri?: Santri;
}

export interface PesanUndangan {
  id: string;
  eventId: string;
  keluargaId: string;
  gelombang: 1 | 2;
  status: StatusPesanWA;
  dikirimOleh?: string;
  dikirimAt?: string;
  portalDibukaAt?: string;
  keluarga?: Keluarga;
  santri?: Santri;
}

export interface CheckinResult {
  ok: boolean;
  reason?: string;
  pesan?: string;
  sisa?: number;
  diminta?: number;
  namaSantri?: string;
  kelas?: string;
  kategori?: string;
  warnaTiket?: string;
  masukSekarang?: number;
  terpakai?: number;
  kuotaTotal?: number;
  tiketPanggung?: boolean;
  tiketReguler?: number;
  zonaLaki?: number;
  zonaPerempuan?: number;
  zonaPanggung?: number;
  riwayat?: { waktu: string; jumlahL: number; jumlahP: number; jalur: string }[];
  detail?: any;
}

export interface KategoriStat {
  nama: string;
  subLabel: string;
  warnaTiket: string;
  badgeWarna: string;
  totalPeserta: number;
  hadirPeserta: number;
  totalKuota: number;
  totalHadir: number;
  persentase: number;
}

export interface DaftarHadirRealtimeItem {
  id: string | number;
  kode: string;
  tipe: 'SANTRI' | 'UNDANGAN';
  kategoriUtama: 'BIL_GHOIB' | 'BIN_NADZOR' | 'TAMATAN' | 'UNDANGAN';
  nama: string;
  waliAtauInstansi: string;
  kategori: string;
  kelasAtauSub: string;
  kuotaDasar: number;
  kuotaTambahan: number;
  totalKuota: number;
  terpakai: number;
  jumlahL: number;
  jumlahP: number;
  jumlahBalita: number;
  tiketPanggung: boolean;
  warnaTiket: string;
  waktuTiba: string;
  jalur: JalurPemeriksaan;
  panitiaId?: string;
  statusHadir: 'HADIR' | 'SEBAGIAN';
}

export interface StatistikLive {
  totalKuota: number;
  totalHadir: number;
  totalLaki: number;
  totalPerempuan: number;
  totalPanggung: number;
  totalBalita: number;
  jalurBarat: number;
  jalurTimur: number;
  jalurRekon: number;
  persentaseHadir: number;
  sisaKuota: number;

  // Rincian kategori lengkap untuk live dashboard
  kategoriStats?: {
    bilGhoib: KategoriStat;
    binNadzor: KategoriStat;
    tamatan: KategoriStat;
    tamuUndangan: KategoriStat;
    kuotaTambahan: {
      paguTotal: number;
      terjual: number;
      terpakai: number;
      persentase: number;
    };
  };

  // Ringkasan khusus Tamu Undangan VIP
  tamuUndanganStat?: {
    totalUndangan: number;
    hadirUndangan: number;
    totalKuota: number;
    totalHadir: number;
    totalLaki: number;
    totalPerempuan: number;
    persentase: number;
  };
}
