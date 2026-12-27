/**
 * Utility functions untuk format tanggal, rupiah, dan konversi teks
 */

// Memastikan hanya menampilkan YYYY-MM-DD tanpa jam / zona waktu ISO (T17:00:00.000Z)
export const formatDateClean = (rawDate: string | undefined | null): string => {
  if (!rawDate) return '-';
  const str = String(rawDate).trim();
  if (str.includes('T')) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
    return str.split('T')[0].trim() || '-';
  }
  const dateOnly = str.split(' ')[0].trim();
  return dateOnly || '-';
};

// Mendapatkan waktu sekarang lengkap dengan detik dalam format HH:mm:ss
export const getCurrentTimeWithSeconds = (): string => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
};

// Mendapatkan tanggal & waktu sekarang lengkap dengan detik (YYYY-MM-DD HH:mm:ss)
export const getCurrentDateTimeWithSeconds = (): string => {
  return `${getTodayDateString()} ${getCurrentTimeWithSeconds()}`;
};

// Format tanggal beserta jam:menit:detik (YYYY-MM-DD HH:mm:ss) untuk Buku Besar & Kode Akun
export const formatDateTimeWithSeconds = (
  rawDate: string | undefined | null,
  rawTime?: string | undefined | null
): { datePart: string; timePart: string; full: string } => {
  if (!rawDate) {
    return { datePart: '-', timePart: '00:00:00', full: '-' };
  }

  const str = String(rawDate).trim();
  const cleanExplicitTime = rawTime
    ? rawTime.trim().length === 5
      ? `${rawTime.trim()}:00`
      : rawTime.trim()
    : '';

  // Format YYYY-MM-DD HH:mm:ss atau YYYY-MM-DD HH:mm
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}(:\d{2})?$/.test(str)) {
    const [dPart, tPartRaw] = str.split(/\s+/);
    const tPart = tPartRaw.length === 5 ? `${tPartRaw}:00` : tPartRaw;
    return { datePart: dPart, timePart: tPart, full: `${dPart} ${tPart}` };
  }

  // Format ISO dari Google Sheets / Date (mis. 2026-11-30T16:45:12.000Z)
  if (str.includes('T')) {
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      const d = String(parsed.getDate()).padStart(2, '0');
      const hh = String(parsed.getHours()).padStart(2, '0');
      const mm = String(parsed.getMinutes()).padStart(2, '0');
      const ss = String(parsed.getSeconds()).padStart(2, '0');
      const dPart = `${y}-${m}-${d}`;
      const computedTime = `${hh}:${mm}:${ss}`;
      const finalTime = computedTime === '00:00:00' && cleanExplicitTime ? cleanExplicitTime : computedTime;
      return { datePart: dPart, timePart: finalTime, full: `${dPart} ${finalTime}` };
    }
  }

  // Format hanya tanggal YYYY-MM-DD
  const dPart = str.split(' ')[0];
  const tPart = cleanExplicitTime || '00:00:00';
  return { datePart: dPart, timePart: tPart, full: `${dPart} ${tPart}` };
};

// Mendapatkan tanggal hari ini dalam format YYYY-MM-DD (untuk min constraint kalender)
export const getTodayDateString = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Format nominal rupiah
export const formatRupiah = (val: number | string | undefined | null): string => {
  const num = Number(val || 0);
  return 'Rp ' + num.toLocaleString('id-ID');
};

// Konversi angka ke kalimat terbilang Rupiah
export const angkaKeTerbilang = (nilai: number): string => {
  const bilangan = [
    '', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'
  ];

  const konversi = (n: number): string => {
    if (n < 12) return bilangan[n];
    if (n < 20) return konversi(n - 10) + ' Belas';
    if (n < 100) return konversi(Math.floor(n / 10)) + ' Puluh ' + konversi(n % 10);
    if (n < 200) return 'Seratus ' + konversi(n - 100);
    if (n < 1000) return konversi(Math.floor(n / 100)) + ' Ratus ' + konversi(n % 100);
    if (n < 2000) return 'Seribu ' + konversi(n - 1000);
    if (n < 1000000) return konversi(Math.floor(n / 1000)) + ' Ribu ' + konversi(n % 1000);
    if (n < 1000000000) return konversi(Math.floor(n / 1000000)) + ' Juta ' + konversi(n % 1000000);
    if (n < 1000000000000) return konversi(Math.floor(n / 1000000000)) + ' Miliar ' + konversi(n % 1000000000);
    return '';
  };

  const bulat = Math.floor(nilai);
  if (bulat <= 0) return 'Nol Rupiah';
  const hasil = konversi(bulat).replace(/\s+/g, ' ').trim();
  return `${hasil} Rupiah`;
};

/**
 * Mengambil kode induk material dari kode per-project.
 * "PLCSI-0001" -> "PLCSI". Kode tanpa sufiks angka dikembalikan apa adanya.
 */
export const extractKodeInduk = (kodeBarang: string | undefined | null): string => {
  const code = String(kodeBarang || '').trim().toUpperCase();
  const match = /^(.*)-(\d{3,})$/.exec(code);
  return match ? match[1] : code;
};

/**
 * Menyingkat nama material jadi kode induk, misal
 * "Plat Chassis Stainless Inner" -> "PLACSI".
 * Pola: 3 huruf pertama kata pertama + huruf pertama tiap kata berikutnya.
 */
export const singkatNamaMaterial = (nama: string): string => {
  const bersih = String(nama || '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .trim();

  const kata = bersih.split(/\s+/).filter(Boolean);
  if (kata.length === 0) return 'MAT';

  let kode = kata[0].slice(0, 3);
  for (let i = 1; i < kata.length && kode.length < 6; i++) {
    kode += kata[i].slice(0, 1);
  }

  return kode.slice(0, 6) || 'MAT';
};

/**
 * Membuat kode material unik per project: <KODE_INDUK>-0001, -0002, dst.
 * Nomor urut diambil dari kode yang sudah ada agar tidak pernah bentrok,
 * meskipun ada baris yang sudah dihapus.
 */
export const generateProjectMaterialCode = (
  kodeInduk: string,
  existingCodes: string[]
): string => {
  const base = String(kodeInduk || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!base) return '';

  const escaped = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^${escaped}-(\\d+)$`);

  let maxSeq = 0;
  existingCodes.forEach((code) => {
    const match = pattern.exec(String(code || '').trim().toUpperCase());
    if (match) {
      maxSeq = Math.max(maxSeq, Number(match[1]) || 0);
    }
  });

  return `${base}-${String(maxSeq + 1).padStart(4, '0')}`;
};

export type SortOrder = 'asc' | 'desc';

/**
 * Helper sorting generik (Ascending / Descending) dengan dukungan angka dan teks/kode alami
 */
export const sortList = <T>(
  items: T[],
  getValue: (item: T) => string | number | undefined | null,
  order: SortOrder = 'desc'
): T[] => {
  return [...items].sort((a, b) => {
    const valA = getValue(a);
    const valB = getValue(b);

    let cmp = 0;
    if (typeof valA === 'number' && typeof valB === 'number') {
      cmp = valA - valB;
    } else {
      const strA = String(valA ?? '');
      const strB = String(valB ?? '');
      cmp = strA.localeCompare(strB, 'id-ID', { numeric: true, sensitivity: 'base' });
    }

    return order === 'asc' ? cmp : -cmp;
  });
};
