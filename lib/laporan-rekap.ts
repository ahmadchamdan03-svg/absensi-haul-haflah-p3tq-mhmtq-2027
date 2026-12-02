import { supabase } from '@/lib/supabase/client';
import { getWarnaTiketUndangan, getWarnaTiketSantri } from '@/lib/types';
import { DEFAULT_PAGU_KUOTA, PAGU_CONFIG_KEY, parsePaguFromConfig } from '@/lib/kuota-config';
import * as XLSX from 'xlsx';

// Definisikan 20 Rincian Sub-Kategori Tamu Undangan (Blok 3) Terkelompok Berdasarkan 3 Kategori Utama
export const BLOK_3_SUBKATEGORI_DEFINITIONS = [
  // ── KATEGORI UTAMA 1: TAMU ISTIMEWA ──
  { no: 16, kategoriUtama: 'Tamu Istimewa', kategori: 'VVIP', matchers: ['vvip'], warna: 'Cream' },
  { no: 17, kategoriUtama: 'Tamu Istimewa', kategori: 'VIP Bani Marzuqi', matchers: ['marzuqi'], warna: 'Cream' },
  { no: 18, kategoriUtama: 'Tamu Istimewa', kategori: 'VIP Bani Qomariyah', matchers: ['qomariyah'], warna: 'Cream' },
  { no: 19, kategoriUtama: 'Tamu Istimewa', kategori: 'VIP Bani Mahrus (Zainab)', matchers: ['mahrus', 'zainab'], warna: 'Cream' },
  { no: 20, kategoriUtama: 'Tamu Istimewa', kategori: 'VIP Bani Salamah', matchers: ['salamah'], warna: 'Cream' },
  { no: 21, kategoriUtama: 'Tamu Istimewa', kategori: 'VIP Bani Aisyah', matchers: ['aisyah'], warna: 'Cream' },
  { no: 22, kategoriUtama: 'Tamu Istimewa', kategori: 'VIP Bandar', matchers: ['bandar'], warna: 'Cream' },
  { no: 23, kategoriUtama: 'Tamu Istimewa', kategori: 'VIP Keluarga Kunir – Blitar', matchers: ['kunir', 'blitar'], warna: 'Cream' },
  { no: 24, kategoriUtama: 'Tamu Istimewa', kategori: 'VIP IDS', matchers: ['vip ids', 'ids'], warna: 'Cream' },

  // ── KATEGORI UTAMA 2: TAMU KEHORMATAN ──
  { no: 25, kategoriUtama: 'Tamu Kehormatan', kategori: 'Tamu Kehormatan', matchers: ['kehormatan', 'tamu kehormatan', 'undangan_kehormatan'], warna: '' },

  // ── KATEGORI UTAMA 3: TAMU UMUM ──
  { no: 26, kategoriUtama: 'Tamu Umum', kategori: 'PENGUJI AL QUR-AN', matchers: ['penguji'], warna: 'Biru' },
  { no: 27, kategoriUtama: 'Tamu Umum', kategori: 'MUSTAHIQ TAMATAN ALIYAH', matchers: ['mustahiq tamatan aliyah', 'tamatan aliyah'], warna: 'Biru' },
  { no: 28, kategoriUtama: 'Tamu Umum', kategori: 'MUSTAHIQ TAMATAN NON PURNA', matchers: ['mustahiq tamatan non purna', 'non purna'], warna: 'Biru' },
  { no: 29, kategoriUtama: 'Tamu Umum', kategori: "MUSTAHIQOH PURNA IBTIDA'IYAH", matchers: ['mustahiqoh', 'purna ibtida'], warna: 'Biru' },
  { no: 30, kategoriUtama: 'Tamu Umum', kategori: 'ASATIDZ PURNA BAKTI', matchers: ['purna bakti'], warna: 'Biru' },
  { no: 31, kategoriUtama: 'Tamu Umum', kategori: 'ASATIDZ MHMTQ SEKALIAN', matchers: ['asatidz mhmtq', 'sekalian', 'masyaikh', 'masyayikh'], warna: 'Biru' },
  { no: 32, kategoriUtama: 'Tamu Umum', kategori: 'ASATIDZAH MHMTQ NDUDUK RUMAH', matchers: ['nduduk'], warna: 'Biru' },
  { no: 33, kategoriUtama: 'Tamu Umum', kategori: 'PENGAJAR EKSTRAKURIKULER PONDOK (MUTAKHORIJIN)', matchers: ['ekstrakurikuler', 'ekstra', 'mutakhorijin'], warna: 'Biru' },
  { no: 34, kategoriUtama: 'Tamu Umum', kategori: 'PERWAKILAN PONDOK', matchers: ['perwakilan'], warna: 'Biru' },
  { no: 35, kategoriUtama: 'Tamu Umum', kategori: 'Tamu Umum / Lainnya', matchers: [], warna: 'Biru' },
];

// Template 15 Kategori Santri
export const templateBlokSantri = [
  { no: 1, kategori: 'Bil Ghoib (Khadimatul Qur-an)', warna: 'Cream' },
  { no: 2, kategori: 'Bin Nadzori 2 Tsanawiyah', warna: 'Biru' },
  { no: 3, kategori: 'Bin Nadzori 3 Tsanawiyah', warna: 'Biru' },
  { no: 4, kategori: 'Bin Nadzori 1 Aliyah', warna: 'Biru' },
  { no: 5, kategori: 'Bin Nadzori 2 Aliyah', warna: 'Biru' },
  { no: 6, kategori: 'Bin Nadzori 3 Aliyah', warna: 'Biru' },
  { no: 7, kategori: 'Bin Nadzori Mutakhorijat', warna: 'Biru' },
  { no: 8, kategori: 'Bin Nadzori Pondok Timur', warna: 'Biru' },
  { no: 9, kategori: 'Tamatan Bagian A.01', warna: 'Biru' },
  { no: 10, kategori: 'Tamatan Bagian A.02', warna: 'Biru' },
  { no: 11, kategori: 'Tamatan Bagian A.03', warna: 'Biru' },
  { no: 12, kategori: 'Tamatan Bagian A.04', warna: 'Biru' },
  { no: 13, kategori: 'Tamatan Bagian B.01', warna: 'Biru' },
  { no: 14, kategori: 'Tamatan Bagian B.02', warna: 'Biru' },
  { no: 15, kategori: 'Tamatan Bagian B.03', warna: 'Biru' },
];

export const getSantriIndex = (s: any) => {
  const kat = s.kategori_utama || 'BIL_GHOIB';
  const sub = (s.sub_kategori || '').toLowerCase();
  const kelas = (s.kelas || '').toLowerCase();

  if (kat === 'BIL_GHOIB' || sub.includes('bil ghoib')) return 0;

  if (kat === 'BIN_NADZOR') {
    if (kelas.includes('2 tsanawiyah') || kelas.includes('2 tsanawi') || kelas.includes('2 tsn') || sub.includes('2 tsn')) return 1;
    if (kelas.includes('3 tsanawiyah') || kelas.includes('3 tsanawi') || kelas.includes('3 tsn') || sub.includes('3 tsn')) return 2;
    if (kelas.includes('1 aliyah') || kelas.includes('1 aly') || sub.includes('1 aly')) return 3;
    if (kelas.includes('2 aliyah') || kelas.includes('2 aly') || sub.includes('2 aly')) return 4;
    if (sub.includes('mutakhorijat') || kelas.includes('mutakhorijat')) return 6;
    if (kelas.includes('pondok timur') || sub.includes('pondok timur')) return 7;
    if (kelas.includes('3 aliyah') || kelas.includes('3 aly') || sub.includes('3 aly')) return 5;
    return 1;
  }

  if (kat === 'TAMATAN') {
    const combined = (sub + ' ' + kelas).toUpperCase();
    if (combined.includes('A.01')) return 8;
    if (combined.includes('A.02')) return 9;
    if (combined.includes('A.03')) return 10;
    if (combined.includes('A.04')) return 11;
    if (combined.includes('B.01')) return 12;
    if (combined.includes('B.02')) return 13;
    if (combined.includes('B.03')) return 14;
    return 8;
  }

  return 0;
};

export const getBlok3Index = (und: any) => {
  const gol = (und.sub_kategori || und.subKategori || und.golongan || '').toUpperCase();
  const kat = (und.kategori || '').toLowerCase();
  const inst = (und.instansi || '').toLowerCase();
  const nama = (und.nama || '').toLowerCase();
  const alamat = (und.alamat || '').toLowerCase();
  const combined = `${kat} ${gol} ${inst} ${nama} ${alamat}`.toLowerCase();

  // Jika secara eksplisit KEHORMATAN
  if (gol === 'KEHORMATAN' || combined.includes('kehormatan')) {
    return 9; // Tamu Kehormatan berada pada index 9 (no 25)
  }

  for (let i = 0; i < BLOK_3_SUBKATEGORI_DEFINITIONS.length - 1; i++) {
    if (i === 9) continue;
    const def = BLOK_3_SUBKATEGORI_DEFINITIONS[i];
    if (def.matchers.some((m) => combined.includes(m))) {
      return i;
    }
  }

  return BLOK_3_SUBKATEGORI_DEFINITIONS.length - 1; // Index 19: Tamu Umum / Lainnya (no 35)
};

/**
 * Menghitung skor pembobotan prioritas kategori & sub-kategori
 * Hierarki:
 * 1. Santri: BIL_GHOIB (3000) > TAMATAN (2000) > BIN_NADZOR (1000)
 *    - Tamatan: A.01 (70) > A.02 (60) > A.03 (50) > A.04 (40) > B.01 (30) > B.02 (20) > B.03 (10)
 *    - Bin Nadzor: 1 Aliyah (80) > 2 Aliyah (70) > 3 Aliyah (60) > 1 Tsanawiyah (50) > 2 Tsanawiyah (40) > 3 Tsanawiyah (30) > Mutakhorijat (20) > Pondok Timur (10)
 * 2. Tamu: ISTIMEWA (3000) > KEHORMATAN (2000) > UMUM (1000)
 *    - Tamu Istimewa: VVIP (100) > VIP (50)
 */
export function getCategoryPriorityScore(item: any): number {
  if (!item) return 0;
  const isTamu =
    item.tipe === 'UNDANGAN' ||
    item.kode?.startsWith('UND') ||
    !!item.golonganUndangan ||
    (!item.kategoriUtama && !item.kategori_utama && !!item.kategori);

  if (isTamu) {
    const gol = (item.sub_kategori || item.subKategori || item.golonganUndangan || item.golongan || '').toUpperCase();
    const kat = (item.kategori || '').toUpperCase();

    if (gol === 'ISTIMEWA' || kat.includes('VIP')) {
      let score = 3000;
      if (kat.includes('VVIP')) score += 100;
      else score += 50;
      return score;
    }
    if (gol === 'KEHORMATAN' || kat.includes('KEHORMATAN')) {
      return 2000;
    }
    return 1000;
  }

  // Santri
  const kat = (item.kategori_utama || item.kategoriUtama || '').toUpperCase();
  const sub = (item.sub_kategori || item.subKategori || '').toUpperCase();
  const kelas = (item.kelas || '').toUpperCase();
  const combined = `${kat} ${sub} ${kelas}`;

  if (kat.includes('BIL_GHOIB') || combined.includes('BIL GHOIB') || combined.includes('KHADIMATUL')) {
    return 3000;
  }

  if (kat.includes('TAMATAN') || combined.includes('TAMATAN')) {
    let score = 2000;
    if (combined.includes('A.01')) score += 70;
    else if (combined.includes('A.02')) score += 60;
    else if (combined.includes('A.03')) score += 50;
    else if (combined.includes('A.04')) score += 40;
    else if (combined.includes('B.01')) score += 30;
    else if (combined.includes('B.02')) score += 20;
    else if (combined.includes('B.03')) score += 10;
    return score;
  }

  if (kat.includes('BIN_NADZOR') || combined.includes('NADZOR')) {
    let score = 1000;
    if (combined.includes('1 ALIYAH') || combined.includes('1 ALY')) score += 80;
    else if (combined.includes('2 ALIYAH') || combined.includes('2 ALY')) score += 70;
    else if (combined.includes('3 ALIYAH') || combined.includes('3 ALY')) score += 60;
    else if (combined.includes('1 TSANAWIYAH') || combined.includes('1 TSN')) score += 50;
    else if (combined.includes('2 TSANAWIYAH') || combined.includes('2 TSN')) score += 40;
    else if (combined.includes('3 TSANAWIYAH') || combined.includes('3 TSN')) score += 30;
    else if (combined.includes('MUTAKHORIJAT')) score += 20;
    else if (combined.includes('PONDOK TIMUR')) score += 10;
    return score;
  }

  return 500;
}

/**
 * Mendeduplikasi data peserta yang memiliki merged_group_id agar tidak dihitung ganda
 * dan dialokasikan ke kategori dengan prioritas tertinggi.
 */
export function deduplicateMergedRecords(list: any[]): any[] {
  if (!list || list.length === 0) return [];
  const mergedGroups = new Map<string, any[]>();
  const unmerged: any[] = [];

  for (const item of list) {
    const groupId = item.merged_group_id || item.mergedGroupId;
    if (groupId) {
      if (!mergedGroups.has(groupId)) {
        mergedGroups.set(groupId, []);
      }
      mergedGroups.get(groupId)!.push(item);
    } else {
      unmerged.push(item);
    }
  }

  const prioritizedRepresentatives: any[] = [];
  mergedGroups.forEach((groupItems) => {
    const sorted = [...groupItems].sort(
      (a, b) => getCategoryPriorityScore(b) - getCategoryPriorityScore(a)
    );
    const rep = sorted[0];

    const maxTerpakai = Math.max(...groupItems.map((g) => Number(g.kuota_terpakai || 0)));
    const maxKuotaDasar = Math.max(...groupItems.map((g) => Number(g.kuota_dasar || g.kuotaDasar || 0)));
    const sumKuotaTambahan = groupItems.reduce(
      (acc, g) => acc + Number(g.kuota_tambahan || g.kuotaTambahan || 0),
      0
    );

    prioritizedRepresentatives.push({
      ...rep,
      kuota_terpakai: maxTerpakai,
      kuota_dasar: maxKuotaDasar > 0 ? maxKuotaDasar : rep.kuota_dasar,
      kuota_tambahan: sumKuotaTambahan,
      _allMergedKodes: groupItems.map((g) => g.kode),
    });
  });

  return [...prioritizedRepresentatives, ...unmerged];
}

export async function fetchLaporanDataFromSupabase() {
  const [resSantri, resTamu, resLogs, resPagu] = await Promise.all([
    supabase.from('peserta_santri').select('*').order('created_at', { ascending: false }),
    supabase.from('tamu_undangan').select('*').order('created_at', { ascending: false }),
    supabase.from('presensi_log').select('*').order('created_at', { ascending: false }),
    supabase.from('konfigurasi_sistem').select('value').eq('key', PAGU_CONFIG_KEY).maybeSingle(),
  ]);

  const paguTambahan = resPagu.data ? parsePaguFromConfig(resPagu.data.value) : DEFAULT_PAGU_KUOTA;

  const rawSantri = resSantri.data || [];
  const rawTamu = resTamu.data || [];

  // Auto update massal di Supabase jika ada Tamu Umum yang di database warna_tiket-nya belum 'Biru'
  const unassignedUmumInDb = rawTamu.filter((u: any) => {
    const gol = (u.sub_kategori || u.golongan || '').toUpperCase();
    return (gol === 'UMUM' || gol === 'UNDANGAN_UMUM' || gol === 'TAMU_UMUM') && u.warna_tiket !== 'Biru';
  });

  if (unassignedUmumInDb.length > 0) {
    supabase
      .from('tamu_undangan')
      .update({ warna_tiket: 'Biru' })
      .or('sub_kategori.eq.UMUM,sub_kategori.eq.UNDANGAN_UMUM,sub_kategori.eq.TAMU_UMUM')
      .then(
        () => {},
        (err) => console.warn('Mass update warning:', err)
      );
  }

  // Auto update massal di Supabase jika ada peserta_santri non-Bil Ghoib yang di database warna_tiket-nya belum 'Biru'
  const unassignedSantriInDb = rawSantri.filter((s: any) => {
    const kat = (s.kategori_utama || '').toUpperCase();
    const sub = (s.sub_kategori || '').toLowerCase();
    const isBilGhoib = kat === 'BIL_GHOIB' || sub.includes('bil ghoib');
    if (isBilGhoib) {
      return s.warna_tiket !== 'Cream';
    }
    return s.warna_tiket !== 'Biru';
  });

  if (unassignedSantriInDb.length > 0) {
    supabase
      .from('peserta_santri')
      .update({ warna_tiket: 'Cream' })
      .or('kategori_utama.eq.BIL_GHOIB,sub_kategori.ilike.%bil ghoib%')
      .then(
        () => {},
        (err) => console.warn('Mass update santri Bil Ghoib warning:', err)
      );

    supabase
      .from('peserta_santri')
      .update({ warna_tiket: 'Biru' })
      .not('kategori_utama', 'eq', 'BIL_GHOIB')
      .then(
        () => {},
        (err) => console.warn('Mass update santri Non-Bil Ghoib warning:', err)
      );
  }

  const santriList = rawSantri.map((s: any) => {
    const rawWarna = s.warna_tiket && String(s.warna_tiket).trim() !== '' && s.warna_tiket !== '-' ? s.warna_tiket : null;
    return {
      ...s,
      warna_tiket: rawWarna || getWarnaTiketSantri(s.kategori_utama, s.sub_kategori),
    };
  });

  const tamuList = rawTamu.map((u: any) => {
    // 100% baca nilai warna_tiket dari kolom database Supabase
    const rawWarna = u.warna_tiket && String(u.warna_tiket).trim() !== '' && u.warna_tiket !== '-' ? u.warna_tiket : null;
    const gol = (u.sub_kategori || u.golongan || '').toUpperCase();
    const isUmum = gol === 'UMUM' || gol === 'UNDANGAN_UMUM' || gol === 'TAMU_UMUM';
    return {
      ...u,
      warna_tiket: rawWarna || (isUmum ? 'Biru' : getWarnaTiketUndangan(u.sub_kategori, u.kategori)),
    };
  });

  const presensiLogs = resLogs.data || [];

  return { santriList, tamuList, presensiLogs, paguTambahan };
}

export function computeLaporanThreeBlocks(
  santriList: any[],
  tamuList: any[],
  presensiLogs: any[],
  paguTambahan: number = DEFAULT_PAGU_KUOTA
) {
  // Anti Double-Counting: Filter & Dedup data peserta yang memiliki merged_group_id
  // Alokasikan hanya 1 kali ke kategori dengan skor prioritas tertinggi.
  const dedupedSantriList = deduplicateMergedRecords(santriList);
  const dedupedTamuList = deduplicateMergedRecords(tamuList);

  // Kalkulasi Blok 1: Santri Sohibul Hajat
  const blokSantri = templateBlokSantri.map((tpl) => ({
    ...tpl,
    sh: 0,
    l: 0,
    p: 0,
    total: 0,
    kuota: 0,
    pct: 0,
  }));

  for (const s of dedupedSantriList) {
    const idx = getSantriIndex(s);
    if (blokSantri[idx]) {
      blokSantri[idx].sh += 1;
      const kTot = Number(s.kuota_dasar || 2) + Number(s.kuota_tambahan || 0);
      blokSantri[idx].kuota += kTot;

      if (s.warna_tiket) {
        blokSantri[idx].warna = s.warna_tiket;
      }

      const terpakai = Number(s.kuota_terpakai || 0);
      const logs = presensiLogs.filter(
        (l) => l.kode_qr === s.kode || (s._allMergedKodes && s._allMergedKodes.includes(l.kode_qr))
      );
      let hadirL = 0;
      let hadirP = 0;
      if (logs.length > 0) {
        for (const l of logs) {
          hadirL += Number(l.jumlah_l || l.jumlahL || 0);
          hadirP += Number(l.jumlah_p || l.jumlahP || 0);
        }
      } else if (terpakai > 0) {
        hadirL += Math.ceil(terpakai / 2);
        hadirP += Math.floor(terpakai / 2);
      }
      blokSantri[idx].l += hadirL;
      blokSantri[idx].p += hadirP;
      blokSantri[idx].total += terpakai > 0 ? terpakai : hadirL + hadirP;
    }
  }

  for (const row of blokSantri) {
    row.pct = row.kuota > 0 ? Math.round((row.total / row.kuota) * 1000) / 10 : 0;
  }

  const subtotalSantri = blokSantri.reduce(
    (acc, row) => ({
      sh: acc.sh + row.sh,
      l: acc.l + row.l,
      p: acc.p + row.p,
      total: acc.total + row.total,
      kuota: acc.kuota + row.kuota,
    }),
    { sh: 0, l: 0, p: 0, total: 0, kuota: 0 }
  );
  const pctSubtotalSantri =
    subtotalSantri.kuota > 0
      ? Math.round((subtotalSantri.total / subtotalSantri.kuota) * 1000) / 10
      : 0;

  // Kalkulasi Blok 2: Kuota Tambahan (300)
  let tambahanSh = 0;
  let tambahanKuota = 0;
  let tambahanHadirL = 0;
  let tambahanHadirP = 0;
  let tambahanHadirTotal = 0;

  for (const s of dedupedSantriList) {
    const kExtra = Number(s.kuota_tambahan || 0);
    const terpakai = Number(s.kuota_terpakai || 0);
    const kDasar = Number(s.kuota_dasar || 2);
    if (kExtra > 0) {
      tambahanSh += 1;
      tambahanKuota += kExtra;
      if (terpakai > kDasar) {
        const lebih = terpakai - kDasar;
        const pakai = Math.min(kExtra, lebih);
        tambahanHadirTotal += pakai;
        tambahanHadirL += Math.ceil(pakai / 2);
        tambahanHadirP += Math.floor(pakai / 2);
      }
    }
  }

  const blokTambahan = [
    {
      no: 15,
      kategori: `Kuota Tambahan (${paguTambahan})`,
      sh: tambahanSh,
      l: tambahanHadirL,
      p: tambahanHadirP,
      total: tambahanHadirTotal,
      kuota: tambahanKuota > 0 ? tambahanKuota : paguTambahan,
      pct:
        (tambahanKuota > 0 ? tambahanKuota : paguTambahan) > 0
          ? Math.round((tambahanHadirTotal / (tambahanKuota > 0 ? tambahanKuota : paguTambahan)) * 1000) / 10
          : 0,
      warna: 'Biru',
    },
  ];

  // Kalkulasi Blok 3: Tamu Undangan
  const blokUndangan = BLOK_3_SUBKATEGORI_DEFINITIONS.map((tpl) => ({
    no: tpl.no,
    kategoriUtama: tpl.kategoriUtama,
    kategori: tpl.kategori,
    warna: tpl.warna,
    sh: 0,
    l: 0,
    p: 0,
    total: 0,
    kuota: 0,
    pct: 0,
  }));

  for (const und of dedupedTamuList) {
    const idx = getBlok3Index(und);
    if (blokUndangan[idx]) {
      blokUndangan[idx].sh += 1;
      const kBase =
        (und.nama_putra && String(und.nama_putra).trim() !== '' ? 1 : 0) +
        (und.nama_putri && String(und.nama_putri).trim() !== '' ? 1 : 0);
      const kTot = kBase + Number(und.kuota_tambahan || 0);
      blokUndangan[idx].kuota += kTot;

      if (und.warna_tiket !== undefined && und.warna_tiket !== null && und.warna_tiket !== '') {
        blokUndangan[idx].warna = und.warna_tiket;
      }

      const terpakai = Number(und.kuota_terpakai || 0);
      const logs = presensiLogs.filter(
        (l) => l.kode_qr === und.kode || (und._allMergedKodes && und._allMergedKodes.includes(l.kode_qr))
      );
      let hadirL = 0;
      let hadirP = 0;
      if (logs.length > 0) {
        for (const l of logs) {
          hadirL += Number(l.jumlah_l || l.jumlahL || 0);
          hadirP += Number(l.jumlah_p || l.jumlahP || 0);
        }
      } else if (terpakai > 0) {
        hadirL += Math.ceil(terpakai / 2);
        hadirP += Math.floor(terpakai / 2);
      }

      blokUndangan[idx].l += hadirL;
      blokUndangan[idx].p += hadirP;
      blokUndangan[idx].total += terpakai > 0 ? terpakai : hadirL + hadirP;
    }
  }

  for (const row of blokUndangan) {
    row.pct = row.kuota > 0 ? Math.round((row.total / row.kuota) * 1000) / 10 : 0;
  }

  const subtotalUndangan = blokUndangan.reduce(
    (acc, row) => ({
      sh: acc.sh + row.sh,
      l: acc.l + row.l,
      p: acc.p + row.p,
      total: acc.total + row.total,
      kuota: acc.kuota + row.kuota,
    }),
    { sh: 0, l: 0, p: 0, total: 0, kuota: 0 }
  );
  const pctSubtotalUndangan =
    subtotalUndangan.kuota > 0
      ? Math.round((subtotalUndangan.total / subtotalUndangan.kuota) * 1000) / 10
      : 0;

  const rowsIstimewa = blokUndangan.filter((r) => r.kategoriUtama === 'Tamu Istimewa');
  const rowsKehormatan = blokUndangan.filter((r) => r.kategoriUtama === 'Tamu Kehormatan');
  const rowsUmum = blokUndangan.filter((r) => r.kategoriUtama === 'Tamu Umum');

  const subtotalIstimewa = rowsIstimewa.reduce(
    (a, b) => ({ sh: a.sh + b.sh, l: a.l + b.l, p: a.p + b.p, total: a.total + b.total, kuota: a.kuota + b.kuota }),
    { sh: 0, l: 0, p: 0, total: 0, kuota: 0 }
  );
  const pctIstimewa =
    subtotalIstimewa.kuota > 0
      ? Math.round((subtotalIstimewa.total / subtotalIstimewa.kuota) * 1000) / 10
      : 0;

  const subtotalKehormatan = rowsKehormatan.reduce(
    (a, b) => ({ sh: a.sh + b.sh, l: a.l + b.l, p: a.p + b.p, total: a.total + b.total, kuota: a.kuota + b.kuota }),
    { sh: 0, l: 0, p: 0, total: 0, kuota: 0 }
  );
  const pctKehormatan =
    subtotalKehormatan.kuota > 0
      ? Math.round((subtotalKehormatan.total / subtotalKehormatan.kuota) * 1000) / 10
      : 0;

  const subtotalUmum = rowsUmum.reduce(
    (a, b) => ({ sh: a.sh + b.sh, l: a.l + b.l, p: a.p + b.p, total: a.total + b.total, kuota: a.kuota + b.kuota }),
    { sh: 0, l: 0, p: 0, total: 0, kuota: 0 }
  );
  const pctUmum =
    subtotalUmum.kuota > 0
      ? Math.round((subtotalUmum.total / subtotalUmum.kuota) * 1000) / 10
      : 0;

  const countBilGhoib = santriList.filter((s) => (s.kategori_utama || '').toUpperCase() === 'BIL_GHOIB').length;
  const countBinNadzor = santriList.filter((s) => (s.kategori_utama || '').toUpperCase() === 'BIN_NADZOR').length;
  const countTamatan = santriList.filter((s) => (s.kategori_utama || '').toUpperCase() === 'TAMATAN').length;

  return {
    blokSantri,
    subtotalSantri,
    pctSubtotalSantri,
    blokTambahan,
    blokUndangan,
    subtotalUndangan,
    pctSubtotalUndangan,
    rowsIstimewa,
    rowsKehormatan,
    rowsUmum,
    subtotalIstimewa,
    pctIstimewa,
    subtotalKehormatan,
    pctKehormatan,
    subtotalUmum,
    pctUmum,
    countBilGhoib,
    countBinNadzor,
    countTamatan,
  };
}

export function exportLaporanRekapExcel(
  blokSantri: any[],
  subtotalSantri: any,
  pctSubtotalSantri: number,
  blokTambahan: any[],
  blokUndangan: any[],
  subtotalUndangan: any,
  pctSubtotalUndangan: number,
  paguTambahan: number = DEFAULT_PAGU_KUOTA
) {
  const dataForExport = [
    ['LEMBAR REKAPITULASI PRESENSI HAUL & HAFLAH 1448 H / 2027 M'],
    ['PONDOK PESANTREN PUTRI TAHFIZHIL QUR-AN (P3TQ) — MADRASAH HIDAYATUL MUBTADI-AAT FITTAHFIZHI WAL QIRO-AT (MHMTQ) LIRBOYO KEDIRI'],
    ['Alamat: Jl. HM. Winarto, Campurejo, Kec. Mojoroto, Kabupaten Kediri, Jawa Timur 64117'],
    ['Tanggal Acara: Sabtu, 24 Rajab 1448 H. / 02 Januari 2027 M.'],
    [],
    ['No', 'Kategori Utama', 'Rincian Sub-Kategori', 'Warna Tiket', 'Jumlah Tamu', 'WS Laki-laki', 'WS Perempuan', 'Total Hadir', 'Total Kuota', 'Prosentase (%)'],
    ...blokSantri.map((r) => [r.no, 'Wali Santri Shohibul Hajat', r.kategori, r.warna || '', r.sh, r.l, r.p, r.total, r.kuota, `${r.pct}%`]),
    ['', '', `SUBTOTAL WALI SANTRI SHOHIBUL HAJAT (${subtotalSantri.sh} SANTRI)`, '', subtotalSantri.sh, subtotalSantri.l, subtotalSantri.p, subtotalSantri.total, subtotalSantri.kuota, `${pctSubtotalSantri}%`],
    [],
    [`-- BLOK 2: KUOTA TAMBAHAN (${paguTambahan}) --`],
    ...blokTambahan.map((r) => [r.no, 'Kuota Tambahan', r.kategori, r.warna || '', r.sh, r.l, r.p, r.total, r.kuota, `${r.pct}%`]),
    [],
    ['-- BLOK 3: TAMU UNDANGAN (TERKELOMPOK KATEGORI UTAMA) --'],
    ...blokUndangan.map((r) => [r.no, r.kategoriUtama, r.kategori, r.warna || '', r.sh, r.l, r.p, r.total, r.kuota, `${r.pct}%`]),
    ['', '', `SUBTOTAL TAMU UNDANGAN KESELURUHAN (${subtotalUndangan.sh} TAMU)`, '', subtotalUndangan.sh, subtotalUndangan.l, subtotalUndangan.p, subtotalUndangan.total, subtotalUndangan.kuota, `${pctSubtotalUndangan}%`],
  ];

  const ws = XLSX.utils.aoa_to_sheet(dataForExport);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Rekapitulasi 3 Blok');

  XLSX.writeFile(wb, `Rekapitulasi_Haul_Haflah_2027_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
