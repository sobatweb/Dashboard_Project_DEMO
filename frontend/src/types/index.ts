export type UserRole = 'Owner' | 'Staff Inventory' | 'Staff HPP' | 'Staff Invoice';

export type ActiveTab = 
  | 'overview' 
  | 'stok' 
  | 'vendor'
  | 'pettycash'
  | 'ledger' 
  | 'labarugi'
  | 'hpp' 
  | 'quotation' 
  | 'invoice' 
  | 'anggaran'
  | 'payroll'
  | 'admins'
  | 'settings';

export const ROLE_PERMISSIONS: Record<UserRole, ActiveTab[]> = {
  'Owner': ['overview', 'stok', 'vendor', 'pettycash', 'ledger', 'labarugi', 'hpp', 'quotation', 'invoice', 'anggaran', 'payroll', 'admins', 'settings'],
  'Staff Inventory': ['stok'],
  'Staff HPP': ['hpp', 'vendor'],
  'Staff Invoice': ['quotation', 'invoice'],
};

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleTitle: string;
  status: 'Aktif' | 'Nonaktif';
  phone: string;
  avatar: string;
  allowedTabs: ActiveTab[];
}

// Master Kode Akun Buku Besar (General Ledger)
export interface AccountCode {
  kode: string; // e.g. "1100-010"
  nama: string; // e.g. "Kas Kecil Workshop"
  kategori: 'Kas' | 'Bank' | 'Piutang' | 'Persediaan' | 'Hutang' | 'Modal' | 'Pendapatan' | 'Beban Pokok' | 'Beban Operasional' | 'Biaya';
  saldo_awal: number;
  keterangan?: string;
  updated_at?: string; // Format YYYY-MM-DD HH:mm:ss
}

// Transaksi Buku Besar
export interface LedgerItem {
  id_transaksi: string;
  tanggal: string; // Format YYYY-MM-DD atau YYYY-MM-DD HH:mm:ss
  waktu?: string; // Format HH:mm:ss (detik waktu transaksi)
  kode_akun: string; // e.g. "1100-010"
  nama_akun: string; // e.g. "Kas Kecil Workshop"
  kategori: string;
  deskripsi: string;
  kas_masuk: number;
  kas_keluar: number;
  saldo: number;
  bukti_nota: string;
  pic_admin: string;
}

// Stok Barang Karoseri = MASTER material gudang. Satu material satu baris.
// Pemakaian per project tidak disimpan di sini, melainkan dihitung dari
// material_rows tiap HPP. Menyimpan HPP mengurangi 'terpakai' material ini,
// dan menghapus HPP mengembalikannya.
export interface StokItem {
  kode_barang: string; // Kode unik material, e.g. "PLT-001" atau "PLASS3"
  kode_induk?: string; // Kode dasar untuk menomori pemakaian, e.g. "PLASS3"
  nama_barang: string;
  kategori: string;
  spesifikasi: string;
  satuan: string;
  stok_masuk: number;
  terpakai: number;
  sisa_barang: number;
  harga_satuan: number;
  lokasi_gudang: string;
  status_stok: 'Aman' | 'Menipis' | 'Kritis';
  updated_at: string;
  // Kolom lama, tidak dipakai lagi: relasi project kini diambil dari HPP
  kode_proyek?: string;
  nama_proyek?: string;
  // Jejak perubahan harga satuan (harga disimpan per baris project)
  harga_updated_at?: string; // Format YYYY-MM-DD HH:mm:ss
  harga_updated_by?: string; // Nama admin yang terakhir mengubah harga
  // Asal baris: 'hpp' = diturunkan dari material HPP (ikut terhapus kalau
  // materialnya dihapus di HPP), 'manual' = diinput sendiri di menu Stok
  sumber?: 'hpp' | 'manual';
}

// Nilai filter pada halaman Stok
export const FILTER_SEMUA_STOK = '__ALL__';        // Seluruh material yang ada
export const FILTER_SEMUA_PROJECT = '__PROJECTS__'; // Dikelompokkan per project
export const FILTER_TANPA_PROJECT = '__UMUM__';     // Belum dipakai project manapun

// Mutasi Stok
export interface MutasiStokItem {
  id: string;
  tanggal: string;
  kode_barang: string;
  nama_barang: string;
  jenis_mutasi: 'Masuk' | 'Terpakai' | 'Keluar';
  jumlah: number;
  keterangan: string;
  pj_admin: string;
  // Project asal material (ikut dari baris stok yang dimutasi)
  kode_proyek?: string;
  nama_proyek?: string;
}

// Detail Material untuk HPP
// HPP tidak membuat material baru: ia MEMAKAI material yang ada di menu Stok.
export interface HPPMaterialRow {
  id: string;
  kode_barang?: string;  // Material di menu Stok yang dipakai baris ini
  kode_alokasi?: string; // Kode pemakaian per project, e.g. "PLASS3-0001"
  kategori: string; // Plat / Besi / Interior / Komponen
  nama_material: string;
  ukuran_spesifikasi: string; // Ukuran detail (e.g. 1.2x2.4m tebal 2mm, 40x40 pjg 6m)
  jumlah: number;
  satuan: string; // Lembar, Batang, Unit, Set, m2
  harga_satuan: number;
  total: number;
}

// Vendor = penyedia jasa pihak ketiga di luar produksi sendiri.
// Mirip master material, tetapi tanpa stok: harganya tetap dan satu vendor
// bisa dipakai oleh banyak project sekaligus.
export interface VendorItem {
  kode_vendor: string;  // Kode unik, e.g. "VND-001"
  nama_jasa: string;    // Jasa yang disediakan
  nama_vendor: string;  // Nama pihak ketiga / perusahaannya
  kategori: string;     // e.g. Pengecatan, Kelistrikan, Legalitas
  rincian: string;      // Cakupan pekerjaan
  harga: number;        // Harga tetap sekali pekerjaan
  kontak: string;
  status: 'Aktif' | 'Nonaktif';
  updated_at: string;
  harga_updated_at?: string;
  harga_updated_by?: string;
}

// Detail Jasa & Upah Pekerjaan untuk HPP
// Sama seperti material, HPP MEMAKAI vendor yang ada di menu Vendor.
export interface HPPJasaRow {
  id: string;
  kode_vendor?: string; // Vendor di menu Vendor yang dipakai baris ini
  nama_jasa: string; // e.g. Jasa Pengelasan & Rangka Utama
  rincian_pekerjaan: string;
  biaya_jasa: number;
}

// Proyek HPP Produksi Karoseri
export interface HPPItem {
  id_proyek: string;
  nama_proyek: string;
  klien: string;
  tipe_unit: string;
  tanggal_mulai: string;
  material_rows: HPPMaterialRow[];
  jasa_rows: HPPJasaRow[];
  biaya_material_total: number;
  biaya_jasa_total: number;
  biaya_overhead: number;
  biaya_srut_perizinan: number;
  total_hpp: number;
  target_jual: number;
  margin_persen: number;
  status_produksi: 'Persiapan' | 'Dalam Pengerjaan' | 'Finishing' | 'Selesai';
  pic_admin: string;
  // Fallback properties for compatibility
  material_plat_detail?: string;
  material_besi_detail?: string;
  material_interior_detail?: string;
  biaya_tenaga_kerja?: number;
}

// Detail Baris SPH / Invoice
export interface QuotationItemDetail {
  no?: number;
  item?: string;
  deskripsi?: string;
  ukuran?: string;
  satuan?: string;
  unit?: string;
  harga_satuan?: number;
  price?: number;
  jumlah?: number;
  qty?: number;
  total?: number;
}

// Surat Penawaran Harga (SPH)
export interface QuotationItem {
  nomor_quote: string;
  tanggal: string;
  jatuh_tempo?: string;
  perihal?: string;
  nama_klien: string;
  perusahaan: string;
  alamat_klien?: string;
  telepon_email: string;
  items_json: QuotationItemDetail[];
  subtotal: number;
  diskon?: number;
  ppn: number;
  total: number;
  terbilang?: string;
  catatan_syarat?: string;
  keterangan?: string[];
  lampiran_spesifikasi?: string[];
  status: 'Draft' | 'Terkirim' | 'Disetujui' | 'Ditolak';
  admin_pembuat?: string;
  penandatangan?: string;
  jabatan_penandatangan?: string;
}

// Faktur Penagihan (Invoice)
export interface InvoiceItem {
  nomor_inv: string;
  tanggal: string;
  jatuh_tempo: string;
  nomor_quote_ref: string;
  klien: string;
  alamat: string;
  items_json: QuotationItemDetail[];
  subtotal: number;
  pajak: number; // PPN 11%
  total_tagihan: number; // Subtotal + Pajak
  terbilang?: string;
  status_bayar: 'Belum Bayar' | 'DP Diterima' | 'Lunas';
  metode_bayar: string;
  catatan_rekening: string;
  admin_pembuat: string;
}

// Anggaran Bulanan per Tahun (Monthly Budget vs Actual)
export interface MonthlyBudgetItem {
  id: string;
  tahun: number; // e.g. 2026
  bulan: number; // 1 - 12
  nama_bulan: string; // "Januari", "Februari", ...
  kategori: string; // "Bahan Baku & Material Karoseri", "Upah Tenaga Kerja & Welder", dll.
  rencana_anggaran: number;
  realisasi_biaya: number;
  selisih: number;
  persentase_terpakai: number;
  status_evaluasi: 'Aman' | 'Sesuai' | 'Overbudget';
  keterangan: string;
}

// Backward-compatibility alias
export type AnggaranItem = MonthlyBudgetItem;

// ==========================================
// MODUL PETTY CASH (KAS KECIL MINGGUAN)
// Anggaran tetap per minggu untuk kebutuhan umum: ATK, logistik, rapat, dll.
// Satu bulan dibagi per 7 hari, jadi jumlah minggunya mengikuti jumlah hari
// bulan tersebut (Februari 28 hari = 4 minggu, Januari 31 hari = 5 minggu).
// ==========================================
export interface PettyCashConfig {
  anggaran_per_minggu: number;
}

export interface PettyCashItem {
  id: string;
  tanggal: string; // YYYY-MM-DD
  tahun: number;
  bulan: number;   // 1 - 12
  minggu: number;  // Minggu ke berapa dalam bulan itu
  kategori: string;
  keterangan: string;
  nominal: number;
  bukti_nota: string;
  pic_admin: string;
  created_at: string;
}

export const KATEGORI_PETTY_CASH = [
  'ATK & Peralatan',
  'Logistik',
  'Rapat & Konsumsi',
  'Transport',
  'Kebersihan',
  'Perbaikan Ringan',
  'Lain-lain'
];

// ==========================================
// MODUL PAYROLL & UPAH BULANAN
// ==========================================
export interface PayrollConfig {
  tunjangan_tetap_default: number; // Gaji tetap standar (tidak perlu input bulanan)
  tarif_lembur_per_jam: number; // Nominal lembur tetap per jam
  tarif_uang_makan_harian: number; // Nominal default uang makan saat catering tidak datang
}

export interface PayrollStaffMaster {
  id: string;
  nama: string;
  jabatan: string;
  tunjangan_tetap: number; // Tetap (otomatis)
  tunjangan_jabatan: number; // Tetap per staff (berbeda tiap staff/jabatan)
  status: 'Aktif' | 'Nonaktif';
}

export interface PayrollTransportEntry {
  id: string;
  tanggal: string; // YYYY-MM-DD (hari pakai duit sendiri)
  nominal: number;
  keterangan: string;
}

export interface PayrollMakanEntry {
  id: string;
  tanggal: string; // YYYY-MM-DD (hari catering tidak datang)
  nominal: number;
  keterangan: string;
}

export interface PayrollLemburEntry {
  id: string;
  tanggal: string; // YYYY-MM-DD
  jumlah_jam: number; // Yang dihitung jam nya dalam satu hari
  tarif_per_jam: number; // Nominal tetap per jam
  total: number;
  keterangan: string;
}

export interface PayrollInsentifEntry {
  id: string;
  tanggal: string; // YYYY-MM-DD
  nama_proyek: string; // Bonus tiap project selesai
  nominal: number;
  keterangan: string;
}

export interface PayrollMonthlyItem {
  id: string;
  tahun: number;
  bulan: number; // 1 - 12
  nama_bulan: string;
  staff_id: string;
  nama_staff: string;
  jabatan: string;
  // Upah Tetap
  tunjangan_tetap: number;
  tunjangan_jabatan: number;
  total_upah_tetap: number;
  // Upah Tidak Tetap
  transport_entries: PayrollTransportEntry[];
  makan_entries: PayrollMakanEntry[];
  lembur_entries: PayrollLemburEntry[];
  insentif_entries: PayrollInsentifEntry[];
  total_transport: number;
  total_uang_makan: number;
  total_lembur: number;
  total_insentif: number;
  total_upah_tidak_tetap: number;
  // Total
  total_gaji: number;
  status_bayar: 'Draft' | 'Sudah Dibayar';
  tanggal_bayar?: string;
  catatan?: string;
}
