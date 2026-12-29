import type { 
  StokItem, 
  MutasiStokItem, 
  AccountCode, 
  LedgerItem, 
  HPPItem, 
  QuotationItem, 
  InvoiceItem, 
  MonthlyBudgetItem, 
  AdminUser,
  VendorItem,
  PettyCashItem,
  PettyCashConfig,
  PayrollConfig,
  PayrollStaffMaster,
  PayrollMonthlyItem
} from '../types';

// ==========================================
// 1. DATA 5 ADMIN USER (2 OWNER + 3 STAFF)
// ==========================================
export const initialAdmins: AdminUser[] = [
  {
    id: 'ADM-1',
    name: 'Admin A',
    email: 'admin.a@asakaroseri.com',
    role: 'Owner',
    roleTitle: 'Pemilik / Direktur Utama',
    status: 'Aktif',
    phone: '0812-0000-0001',
    avatar: 'A',
    allowedTabs: ['overview', 'stok', 'ledger', 'labarugi', 'hpp', 'quotation', 'invoice', 'anggaran', 'admins', 'settings']
  },
  {
    id: 'ADM-2',
    name: 'Admin B',
    email: 'admin.b@asakaroseri.com',
    role: 'Owner',
    roleTitle: 'Pemilik / Komisaris Utama',
    status: 'Aktif',
    phone: '0812-0000-0002',
    avatar: 'B',
    allowedTabs: ['overview', 'stok', 'ledger', 'labarugi', 'hpp', 'quotation', 'invoice', 'anggaran', 'admins', 'settings']
  },
  {
    id: 'ADM-3',
    name: 'Admin C',
    email: 'admin.c@asakaroseri.com',
    role: 'Staff Inventory',
    roleTitle: 'Staff Gudang & Material',
    status: 'Aktif',
    phone: '0812-0000-0003',
    avatar: 'C',
    allowedTabs: ['stok']
  },
  {
    id: 'ADM-4',
    name: 'Admin D',
    email: 'admin.d@asakaroseri.com',
    role: 'Staff HPP',
    roleTitle: 'Staff Estimator & HPP Produksi',
    status: 'Aktif',
    phone: '0812-0000-0004',
    avatar: 'D',
    allowedTabs: ['hpp']
  },
  {
    id: 'ADM-5',
    name: 'Admin E',
    email: 'admin.e@asakaroseri.com',
    role: 'Staff Invoice',
    roleTitle: 'Staff Penagihan & SPH',
    status: 'Aktif',
    phone: '0812-0000-0005',
    avatar: 'E',
    allowedTabs: ['quotation', 'invoice']
  }
];

// ==========================================
// ==========================================
// 2. MASTER KODE AKUN BUKU BESAR (FORMAT REAL CURRENCY)
// ==========================================
export const initialAccountCodes: AccountCode[] = [
  { kode: '1100-00-010', nama: 'Kas Kecil', kategori: 'Kas', saldo_awal: 1500000, keterangan: 'Kas kecil operasional harian workshop', updated_at: '2026-11-01 08:00:12' },
  { kode: '1100-00-020', nama: 'Kas', kategori: 'Kas', saldo_awal: 10000000, keterangan: 'Kas tunai kantor PT Asa Karoseri', updated_at: '2026-11-01 08:02:35' },
  { kode: '1200-00-010', nama: 'Bank', kategori: 'Bank', saldo_awal: 50000000, keterangan: 'Rekening Giro BCA PT Asa Karoseri', updated_at: '2026-11-01 08:05:19' },
  { kode: '1300-00-010', nama: 'Piutang Giro', kategori: 'Piutang', saldo_awal: 0, keterangan: 'Piutang giro & cek mundur customer', updated_at: '2026-11-01 08:07:44' },
  { kode: '4100-00-010', nama: 'Pendapatan Karoseri', kategori: 'Pendapatan', saldo_awal: 0, keterangan: 'Hasil penjualan unit karoseri & modifikasi', updated_at: '2026-11-01 08:10:08' },
  { kode: '5100-00-010', nama: 'Bahan Baku Plat & Rangka', kategori: 'Beban Pokok', saldo_awal: 0, keterangan: 'Pembelian plat SS, plat bordes, dan hollow', updated_at: '2026-11-01 08:11:50' },
  { kode: '5200-00-010', nama: 'Upah Tukang & Welder', kategori: 'Beban Pokok', saldo_awal: 0, keterangan: 'Upah langsung perakitan karoseri', updated_at: '2026-11-01 08:13:27' },
  { kode: '6100-00-010', nama: 'Listrik, Air & Utilitas', kategori: 'Beban Operasional', saldo_awal: 0, keterangan: 'Biaya utilitas workshop pabrik', updated_at: '2026-11-01 08:14:53' },
  { kode: '6200-00-010', nama: 'Legalitas & Uji SRUT', kategori: 'Beban Operasional', saldo_awal: 0, keterangan: 'Sertifikat Registrasi Uji Tipe Dishub', updated_at: '2026-11-01 08:16:09' }
];

// ==========================================
// 3. TRANSAKSI GENERAL LEDGER (BUKU BESAR)
// ==========================================
export const initialLedger: LedgerItem[] = [
  // Akun: 1100-00-010 Kas Kecil
  {
    id_transaksi: 'TRX-2026-001',
    tanggal: '2026-11-01 08:32:14',
    waktu: '08:32:14',
    kode_akun: '1100-00-010',
    nama_akun: 'Kas Kecil',
    kategori: 'Kas Kecil',
    deskripsi: 'Pengisian Kas Kecil dari Bank BCA',
    kas_masuk: 5000000,
    kas_keluar: 0,
    saldo: 6500000,
    bukti_nota: 'CR000001',
    pic_admin: 'Admin E'
  },
  {
    id_transaksi: 'TRX-2026-002',
    tanggal: '2026-11-03 10:18:47',
    waktu: '10:18:47',
    kode_akun: '1100-00-010',
    nama_akun: 'Kas Kecil',
    kategori: 'Kas Kecil',
    deskripsi: 'Beli Perlengkapan Kawat Las & Amplas',
    kas_masuk: 0,
    kas_keluar: 1300000,
    saldo: 5200000,
    bukti_nota: 'CD000001',
    pic_admin: 'Admin C'
  },
  {
    id_transaksi: 'TRX-2026-003',
    tanggal: '2026-11-06 19:05:33',
    waktu: '19:05:33',
    kode_akun: '1100-00-010',
    nama_akun: 'Kas Kecil',
    kategori: 'Kas Kecil',
    deskripsi: 'Konsumsi Lembur Teknisi Karoseri',
    kas_masuk: 0,
    kas_keluar: 850000,
    saldo: 4350000,
    bukti_nota: 'CD000002',
    pic_admin: 'Admin D'
  },

  // Akun: 1100-00-020 Kas
  {
    id_transaksi: 'TRX-2026-004',
    tanggal: '2026-11-02 11:24:08',
    waktu: '11:24:08',
    kode_akun: '1100-00-020',
    nama_akun: 'Kas',
    kategori: 'Kas Tunai',
    deskripsi: 'Sales Down Payment Tunai - PT Maju Berkah',
    kas_masuk: 15000000,
    kas_keluar: 0,
    saldo: 25000000,
    bukti_nota: 'SA000001',
    pic_admin: 'Admin E'
  },
  {
    id_transaksi: 'TRX-2026-005',
    tanggal: '2026-11-05 14:12:56',
    waktu: '14:12:56',
    kode_akun: '1100-00-020',
    nama_akun: 'Kas',
    kategori: 'Kas Tunai',
    deskripsi: 'Purchase Advance Bahan Cat Primer',
    kas_masuk: 0,
    kas_keluar: 4500000,
    saldo: 20500000,
    bukti_nota: 'PA000001',
    pic_admin: 'Admin C'
  },

  // Akun: 1200-00-010 Bank
  {
    id_transaksi: 'TRX-2026-006',
    tanggal: '2026-11-01 09:45:11',
    waktu: '09:45:11',
    kode_akun: '1200-00-010',
    nama_akun: 'Bank',
    kategori: 'Bank BCA',
    deskripsi: 'Setoran Tunai Hasil Proyek Karoseri',
    kas_masuk: 25000000,
    kas_keluar: 0,
    saldo: 75000000,
    bukti_nota: 'CR000006',
    pic_admin: 'Admin A'
  },
  {
    id_transaksi: 'TRX-2026-007',
    tanggal: '2026-11-05 13:50:29',
    waktu: '13:50:29',
    kode_akun: '1200-00-010',
    nama_akun: 'Bank',
    kategori: 'Bank BCA',
    deskripsi: 'Pelunasan DP 50% Invoice INV-ASA-2026-001 PT Medika',
    kas_masuk: 41625000,
    kas_keluar: 0,
    saldo: 116625000,
    bukti_nota: 'CR000007',
    pic_admin: 'Admin E'
  },
  {
    id_transaksi: 'TRX-2026-008',
    tanggal: '2026-11-08 15:09:42',
    waktu: '15:09:42',
    kode_akun: '1200-00-010',
    nama_akun: 'Bank',
    kategori: 'Bank BCA',
    deskripsi: 'Transfer Pembelian Plat SS 304 PT Aneka Steel',
    kas_masuk: 0,
    kas_keluar: 22125000,
    saldo: 94500000,
    bukti_nota: 'CD000010',
    pic_admin: 'Admin C'
  },
  {
    id_transaksi: 'TRX-2026-009',
    tanggal: '2026-11-12 10:03:18',
    waktu: '10:03:18',
    kode_akun: '1200-00-010',
    nama_akun: 'Bank',
    kategori: 'Bank BCA',
    deskripsi: 'Pembayaran Tagihan Listrik PLN Workshop',
    kas_masuk: 0,
    kas_keluar: 4750000,
    saldo: 89750000,
    bukti_nota: 'CD000011',
    pic_admin: 'Admin A'
  },
  {
    id_transaksi: 'TRX-2026-010',
    tanggal: '2026-11-15 16:40:05',
    waktu: '16:40:05',
    kode_akun: '1200-00-010',
    nama_akun: 'Bank',
    kategori: 'Bank BCA',
    deskripsi: 'Transfer Upah Mingguan Welder & Teknisi',
    kas_masuk: 0,
    kas_keluar: 9600000,
    saldo: 80150000,
    bukti_nota: 'CD000012',
    pic_admin: 'Admin D'
  }
];

// ==========================================
// 4. DATA STOK BARANG KAROSERI
// ==========================================
// ==========================================
// PETTY CASH (KAS KECIL MINGGUAN)
// ==========================================
export const initialPettyCashConfig: PettyCashConfig = {
  anggaran_per_minggu: 1000000
};

export const initialPettyCash: PettyCashItem[] = [
  {
    id: 'PC-2026-12-001', tanggal: '2026-12-02', tahun: 2026, bulan: 12, minggu: 1,
    kategori: 'ATK & Peralatan', keterangan: 'Kertas A4, tinta printer, map arsip',
    nominal: 285000, bukti_nota: 'NOTA-ATK-01', pic_admin: 'Admin C',
    created_at: '2026-12-02 09:14:22'
  },
  {
    id: 'PC-2026-12-002', tanggal: '2026-12-04', tahun: 2026, bulan: 12, minggu: 1,
    kategori: 'Rapat & Konsumsi', keterangan: 'Konsumsi rapat mingguan produksi',
    nominal: 350000, bukti_nota: 'NOTA-KSM-04', pic_admin: 'Admin A',
    created_at: '2026-12-04 13:40:05'
  },
  {
    id: 'PC-2026-12-003', tanggal: '2026-12-09', tahun: 2026, bulan: 12, minggu: 2,
    kategori: 'Logistik', keterangan: 'Ongkos kirim komponen dari supplier',
    nominal: 420000, bukti_nota: 'NOTA-LOG-09', pic_admin: 'Admin C',
    created_at: '2026-12-09 10:05:48'
  },
  {
    id: 'PC-2026-12-004', tanggal: '2026-12-11', tahun: 2026, bulan: 12, minggu: 2,
    kategori: 'Kebersihan', keterangan: 'Sapu, pel, dan cairan pembersih workshop',
    nominal: 180000, bukti_nota: 'NOTA-KBR-11', pic_admin: 'Admin D',
    created_at: '2026-12-11 08:30:12'
  },
  {
    id: 'PC-2026-12-005', tanggal: '2026-12-16', tahun: 2026, bulan: 12, minggu: 3,
    kategori: 'Transport', keterangan: 'BBM operasional pengurusan dokumen',
    nominal: 250000, bukti_nota: 'NOTA-TRP-16', pic_admin: 'Admin E',
    created_at: '2026-12-16 15:22:37'
  },
  {
    id: 'PC-2026-12-006', tanggal: '2026-12-18', tahun: 2026, bulan: 12, minggu: 3,
    kategori: 'Perbaikan Ringan', keterangan: 'Servis gerinda dan ganti mata potong',
    nominal: 575000, bukti_nota: 'NOTA-PRB-18', pic_admin: 'Admin D',
    created_at: '2026-12-18 11:08:54'
  },
  {
    id: 'PC-2026-12-007', tanggal: '2026-12-23', tahun: 2026, bulan: 12, minggu: 4,
    kategori: 'ATK & Peralatan', keterangan: 'Sarung tangan kerja dan masker',
    nominal: 320000, bukti_nota: 'NOTA-ATK-23', pic_admin: 'Admin C',
    created_at: '2026-12-23 09:50:31'
  }
];

// ==========================================
// VENDOR JASA PIHAK KETIGA
// ==========================================
export const initialVendors: VendorItem[] = [
  {
    kode_vendor: 'VND-001',
    nama_jasa: 'Jasa Pengecatan Oven & Finishing',
    nama_vendor: 'CV Warna Prima Auto',
    kategori: 'Pengecatan',
    rincian: 'Cat dasar, cat warna, clear coat, dan poles akhir satu unit',
    harga: 6500000,
    kontak: '0812-3344-5566',
    status: 'Aktif',
    updated_at: '2026-12-20'
  },
  {
    kode_vendor: 'VND-002',
    nama_jasa: 'Jasa Instalasi Kelistrikan & Sirine',
    nama_vendor: 'Bengkel Listrik Mandiri',
    kategori: 'Kelistrikan',
    rincian: 'Wiring bodi, lampu strobo, sirine, dan panel kontrol',
    harga: 4500000,
    kontak: '0813-7788-9900',
    status: 'Aktif',
    updated_at: '2026-12-20'
  },
  {
    kode_vendor: 'VND-003',
    nama_jasa: 'Pengurusan Dokumen SRUT',
    nama_vendor: 'Biro Jasa Sertifikasi Nusantara',
    kategori: 'Legalitas',
    rincian: 'Sertifikat Registrasi Uji Tipe resmi Dishub / Kemenhub',
    harga: 3500000,
    kontak: '0811-2233-4455',
    status: 'Aktif',
    updated_at: '2026-12-20'
  },
  {
    kode_vendor: 'VND-004',
    nama_jasa: 'Jasa Bubut & Fabrikasi Presisi',
    nama_vendor: 'Teknik Jaya Machining',
    kategori: 'Fabrikasi',
    rincian: 'Pembuatan bracket, dudukan, dan komponen presisi',
    harga: 2750000,
    kontak: '0857-1122-3344',
    status: 'Aktif',
    updated_at: '2026-12-20'
  },
  {
    kode_vendor: 'VND-005',
    nama_jasa: 'Jasa Pemasangan Stiker & Cutting',
    nama_vendor: 'Sticker Pro Advertising',
    kategori: 'Finishing',
    rincian: 'Desain, cutting, dan pemasangan stiker identitas unit',
    harga: 1850000,
    kontak: '0896-5544-3322',
    status: 'Nonaktif',
    updated_at: '2026-12-20'
  }
];

export const initialStok: StokItem[] = [
  {
    kode_barang: 'PLT-001',
    kode_induk: 'PLT-001',
    kode_proyek: '',
    nama_proyek: '',
    nama_barang: 'Plat Stainless Steel 304',
    kategori: 'Plat Karoseri',
    spesifikasi: '1.2 x 2.4 m tebal 1.5 mm (Food & Medical Grade)',
    satuan: 'Lembar',
    stok_masuk: 30,
    terpakai: 12,
    sisa_barang: 18,
    harga_satuan: 1850000,
    lokasi_gudang: 'Rak Plat A-1',
    status_stok: 'Aman',
    updated_at: '2026-11-20'
  },
  {
    kode_barang: 'PLT-002',
    kode_induk: 'PLT-002',
    kode_proyek: '',
    nama_proyek: '',
    nama_barang: 'Plat Bordes Aluminium',
    kategori: 'Plat Karoseri',
    spesifikasi: '1.2 x 2.4 m tebal 2.0 mm (Lantai Pijakan Anti Selip)',
    satuan: 'Lembar',
    stok_masuk: 20,
    terpakai: 16,
    sisa_barang: 4,
    harga_satuan: 1250000,
    lokasi_gudang: 'Rak Plat A-2',
    status_stok: 'Menipis',
    updated_at: '2026-11-20'
  },
  {
    kode_barang: 'BSI-001',
    kode_induk: 'BSI-001',
    kode_proyek: '',
    nama_proyek: '',
    nama_barang: 'Besi Hollow Galvanis 40x40',
    kategori: 'Besi Rangka',
    spesifikasi: '40 x 40 x 1.8 mm (Panjang 6 Meter)',
    satuan: 'Batang',
    stok_masuk: 120,
    terpakai: 45,
    sisa_barang: 75,
    harga_satuan: 145000,
    lokasi_gudang: 'Rak Besi B-1',
    status_stok: 'Aman',
    updated_at: '2026-11-20'
  },
  {
    kode_barang: 'BSI-002',
    kode_induk: 'BSI-002',
    kode_proyek: '',
    nama_proyek: '',
    nama_barang: 'Besi Hollow Galvanis 40x80',
    kategori: 'Besi Rangka',
    spesifikasi: '40 x 80 x 2.0 mm (Panjang 6 Meter)',
    satuan: 'Batang',
    stok_masuk: 80,
    terpakai: 32,
    sisa_barang: 48,
    harga_satuan: 275000,
    lokasi_gudang: 'Rak Besi B-2',
    status_stok: 'Aman',
    updated_at: '2026-11-20'
  },
  {
    kode_barang: 'INT-001',
    kode_induk: 'INT-001',
    kode_proyek: '',
    nama_proyek: '',
    nama_barang: 'Polywood Karoseri 15mm',
    kategori: 'Interior & Lantai',
    spesifikasi: 'Tebal 15mm Grade Karoseri Tahan Air',
    satuan: 'Lembar',
    stok_masuk: 40,
    terpakai: 18,
    sisa_barang: 22,
    harga_satuan: 320000,
    lokasi_gudang: 'Rak Kayu C-1',
    status_stok: 'Aman',
    updated_at: '2026-11-20'
  },
  {
    kode_barang: 'INT-002',
    kode_induk: 'INT-002',
    kode_proyek: '',
    nama_proyek: '',
    nama_barang: 'Vinyl Lantai Medis Antibakteri',
    kategori: 'Interior & Lantai',
    spesifikasi: 'Tebal 2.0mm Hospital Grade Anti Bakteri',
    satuan: 'm2',
    stok_masuk: 100,
    terpakai: 35,
    sisa_barang: 65,
    harga_satuan: 185000,
    lokasi_gudang: 'Gudang Interior C-2',
    status_stok: 'Aman',
    updated_at: '2026-11-20'
  },
  {
    kode_barang: 'MED-001',
    kode_induk: 'MED-001',
    kode_proyek: '',
    nama_proyek: '',
    nama_barang: 'Rotary Strobo Lightbar LED',
    kategori: 'Perlengkapan Khusus',
    spesifikasi: 'Warna Merah-Biru + Sirine Multisuara & Mic',
    satuan: 'Set',
    stok_masuk: 12,
    terpakai: 4,
    sisa_barang: 8,
    harga_satuan: 6500000,
    lokasi_gudang: 'Ruang Alat D-1',
    status_stok: 'Aman',
    updated_at: '2026-11-20'
  },
  {
    kode_barang: 'MED-002',
    kode_induk: 'MED-002',
    kode_proyek: '',
    nama_proyek: '',
    nama_barang: 'Ambulance Roll-in Stretcher SS',
    kategori: 'Perlengkapan Khusus',
    spesifikasi: 'Aluminium SS Otomatis Masuk Ambulan + Matras',
    satuan: 'Unit',
    stok_masuk: 8,
    terpakai: 3,
    sisa_barang: 5,
    harga_satuan: 14500000,
    lokasi_gudang: 'Ruang Alat D-2',
    status_stok: 'Aman',
    updated_at: '2026-11-20'
  },
  // ==========================================
  // CONTOH MATERIAL TERIKAT PROJECT
  // Material yang sama dipakai di project berbeda = baris terpisah
  // dengan kode induk sama namun nomor urut berbeda.
  // ==========================================
  {
    kode_barang: 'PLCSI-0001',
    kode_induk: 'PLCSI',
    kode_proyek: 'HPP-UNIT-001',
    nama_proyek: 'Ambulance Standar',
    nama_barang: 'Plat Chassis Stainless Inner',
    kategori: 'Plat Karoseri',
    spesifikasi: '1.2 x 2.4 m tebal 1.2 mm (Dinding Dalam)',
    satuan: 'Lembar',
    stok_masuk: 12,
    terpakai: 7,
    sisa_barang: 5,
    harga_satuan: 1420000,
    lokasi_gudang: 'Rak Plat A-1',
    status_stok: 'Kritis',
    updated_at: '2026-11-22',
    harga_updated_at: '2026-11-22 09:15:40',
    harga_updated_by: 'Admin C'
  },
  {
    kode_barang: 'PLCSI-0002',
    kode_induk: 'PLCSI',
    kode_proyek: 'HPP-ASA-001',
    nama_proyek: 'Ambulance VIP Deluxe',
    nama_barang: 'Plat Chassis Stainless Inner',
    kategori: 'Plat Karoseri',
    spesifikasi: '1.2 x 2.4 m tebal 1.2 mm (Dinding Dalam)',
    satuan: 'Lembar',
    stok_masuk: 18,
    terpakai: 6,
    sisa_barang: 12,
    harga_satuan: 1565000,
    lokasi_gudang: 'Rak Plat A-1',
    status_stok: 'Menipis',
    updated_at: '2026-11-24',
    harga_updated_at: '2026-11-24 14:02:11',
    harga_updated_by: 'Admin C'
  },
  {
    kode_barang: 'BSHLW-0001',
    kode_induk: 'BSHLW',
    kode_proyek: 'HPP-UNIT-001',
    nama_proyek: 'Ambulance Standar',
    nama_barang: 'Besi Hollow Galvanis Rangka Plafon',
    kategori: 'Besi Rangka',
    spesifikasi: '40 x 40 x 1.8 mm (Panjang 6 m)',
    satuan: 'Batang',
    stok_masuk: 40,
    terpakai: 18,
    sisa_barang: 22,
    harga_satuan: 145000,
    lokasi_gudang: 'Rak Besi Rangka 1',
    status_stok: 'Aman',
    updated_at: '2026-11-21'
  },
  {
    kode_barang: 'BSHLW-0002',
    kode_induk: 'BSHLW',
    kode_proyek: 'HPP-UNIT-003',
    nama_proyek: 'Mobil Box Aluminium Standar',
    nama_barang: 'Besi Hollow Galvanis Rangka Plafon',
    kategori: 'Besi Rangka',
    spesifikasi: '40 x 40 x 1.8 mm (Panjang 6 m)',
    satuan: 'Batang',
    stok_masuk: 30,
    terpakai: 26,
    sisa_barang: 4,
    harga_satuan: 152000,
    lokasi_gudang: 'Rak Besi Rangka 2',
    status_stok: 'Kritis',
    updated_at: '2026-11-25',
    harga_updated_at: '2026-11-25 10:48:05',
    harga_updated_by: 'Admin D'
  },
  {
    kode_barang: 'VNYL-0001',
    kode_induk: 'VNYL',
    kode_proyek: 'HPP-ASA-001',
    nama_proyek: 'Ambulance VIP Deluxe',
    nama_barang: 'Vinyl Lantai Hospital Grade Premium',
    kategori: 'Interior & Lantai',
    spesifikasi: 'Anti Bakteri + Anti Slip (Roll 2 m)',
    satuan: 'm2',
    stok_masuk: 45,
    terpakai: 20,
    sisa_barang: 25,
    harga_satuan: 215000,
    lokasi_gudang: 'Gudang Bahan Interior',
    status_stok: 'Aman',
    updated_at: '2026-11-23'
  }
];

// ==========================================
// 5. RIWAYAT MUTASI STOK
// ==========================================
export const initialMutasi: MutasiStokItem[] = [
  {
    id: 'MUT-001',
    tanggal: '2026-11-01',
    kode_barang: 'PLT-001',
    nama_barang: 'Plat Stainless Steel 304',
    jenis_mutasi: 'Masuk',
    jumlah: 30,
    keterangan: 'Penerimaan stok dari supplier PT Steel Utama',
    pj_admin: 'Admin C'
  },
  {
    id: 'MUT-002',
    tanggal: '2026-11-06',
    kode_barang: 'PLT-001',
    nama_barang: 'Plat Stainless Steel 304',
    jenis_mutasi: 'Terpakai',
    jumlah: 6,
    keterangan: 'Fabrikasi Ambulance VIP (PT Medika Nusantara)',
    pj_admin: 'Admin D'
  },
  {
    id: 'MUT-003',
    tanggal: '2026-11-07',
    kode_barang: 'BSI-001',
    nama_barang: 'Besi Hollow Galvanis 40x40',
    jenis_mutasi: 'Terpakai',
    jumlah: 15,
    keterangan: 'Rangka dinding dan partisi plafon ambulance',
    pj_admin: 'Admin D'
  }
];

// ==========================================
// 6. DATA HPP PRODUKSI KAROSERI
// ==========================================
export const initialHPP: HPPItem[] = [
  {
    id_proyek: 'HPP-UNIT-001',
    nama_proyek: 'Ambulance Standar',
    klien: 'Katalog Unit Standar / Umum',
    tipe_unit: 'Ambulance Standar (Gran Max / APV / Wuling)',
    tanggal_mulai: '2026-11-01',
    material_rows: [
      {
        id: 'MAT-STD-1',
        kategori: 'Plat',
        nama_material: 'Plat Besi SPHC & Stainless Dinding Dalam',
        ukuran_spesifikasi: '1.2 x 2.4 m x 1.2 mm',
        jumlah: 3,
        satuan: 'Lembar',
        harga_satuan: 950000,
        total: 2850000
      },
      {
        id: 'MAT-STD-2',
        kategori: 'Besi',
        nama_material: 'Besi Hollow Galvanis 40x40 Rangka Plafon & Lemari',
        ukuran_spesifikasi: '40 x 40 x 1.6 mm (6 Meter)',
        jumlah: 10,
        satuan: 'Batang',
        harga_satuan: 145000,
        total: 1450000
      },
      {
        id: 'MAT-STD-3',
        kategori: 'Interior',
        nama_material: 'Polywood 15mm + Vinyl Lantai Standar Medis',
        ukuran_spesifikasi: 'Anti Slip & Mudah Dibersihkan',
        jumlah: 1,
        satuan: 'Lot',
        harga_satuan: 3600000,
        total: 3600000
      },
      {
        id: 'MAT-STD-4',
        kategori: 'Interior',
        nama_material: 'Jok Pengiring & Lemari Peralatan Medis HPL',
        ukuran_spesifikasi: 'Bangku Lipat 2 Penumpang + Kabinet',
        jumlah: 1,
        satuan: 'Set',
        harga_satuan: 4200000,
        total: 4200000
      },
      {
        id: 'MAT-STD-5',
        kategori: 'Komponen',
        nama_material: 'Lightbar LED Merah-Merah + Sirine & Mic',
        ukuran_spesifikasi: 'Standar Ambulans Jalan Raya',
        jumlah: 1,
        satuan: 'Set',
        harga_satuan: 5500000,
        total: 5500000
      },
      {
        id: 'MAT-STD-6',
        kategori: 'Komponen',
        nama_material: 'Stretcher Standar + Tabung Oksigen 1m3 + Bracket',
        ukuran_spesifikasi: 'Aluminium Stretcher + Regulator',
        jumlah: 1,
        satuan: 'Set',
        harga_satuan: 11500000,
        total: 11500000
      }
    ],
    jasa_rows: [
      {
        id: 'JAS-STD-1',
        nama_jasa: 'Jasa Fabrikasi Rangka & Pengelasan',
        rincian_pekerjaan: 'Rangka plafon, sekat pengemudi & dudukan stretcher',
        biaya_jasa: 4000000
      },
      {
        id: 'JAS-STD-2',
        nama_jasa: 'Jasa Pemasangan Interior & Kelistrikan',
        rincian_pekerjaan: 'Lampu periksa LED, soket DC/AC & sirine',
        biaya_jasa: 2500000
      },
      {
        id: 'JAS-STD-3',
        nama_jasa: 'Jasa Pengecatan & Stiker Logo Standar',
        rincian_pekerjaan: 'Cat dasar, finishing & stiker reflektor standar',
        biaya_jasa: 2800000
      }
    ],
    biaya_material_total: 29100000,
    biaya_jasa_total: 9300000,
    biaya_overhead: 2500000,
    biaya_srut_perizinan: 3500000,
    total_hpp: 44400000,
    target_jual: 55000000,
    margin_persen: 23.9,
    status_produksi: 'Selesai',
    pic_admin: 'Admin D'
  },
  {
    id_proyek: 'HPP-ASA-001',
    nama_proyek: 'Ambulance VIP Deluxe',
    klien: 'PT Medika Nusantara Sejahtera',
    tipe_unit: 'Ambulance VIP (Wuling Mitra EV / HiAce)',
    tanggal_mulai: '2026-11-04',
    material_rows: [
      {
        id: 'MAT-1',
        kategori: 'Plat',
        nama_material: 'Plat Stainless Steel 304 Bumper & Dinding',
        ukuran_spesifikasi: '1.2 x 2.4 m x 1.5 mm',
        jumlah: 4,
        satuan: 'Lembar',
        harga_satuan: 1850000,
        total: 7400000
      },
      {
        id: 'MAT-2',
        kategori: 'Plat',
        nama_material: 'Plat Bordes Aluminium Lantai',
        ukuran_spesifikasi: '1.2 x 2.4 m x 2.0 mm',
        jumlah: 2,
        satuan: 'Lembar',
        harga_satuan: 1250000,
        total: 2500000
      },
      {
        id: 'MAT-3',
        kategori: 'Besi',
        nama_material: 'Besi Hollow Galvanis 40x40 Rangka',
        ukuran_spesifikasi: '40 x 40 x 1.8 mm (6 Meter)',
        jumlah: 12,
        satuan: 'Batang',
        harga_satuan: 145000,
        total: 1740000
      },
      {
        id: 'MAT-4',
        kategori: 'Besi',
        nama_material: 'Besi Hollow Galvanis 40x80 Dudukan Utama',
        ukuran_spesifikasi: '40 x 80 x 2.0 mm (6 Meter)',
        jumlah: 6,
        satuan: 'Batang',
        harga_satuan: 275000,
        total: 1650000
      },
      {
        id: 'MAT-5',
        kategori: 'Interior',
        nama_material: 'Polywood 15mm & Vinyl Antibakteri',
        ukuran_spesifikasi: 'Lantai & Sekat Lemari Medis',
        jumlah: 1,
        satuan: 'Lot',
        harga_satuan: 5800000,
        total: 5800000
      },
      {
        id: 'MAT-6',
        kategori: 'Komponen',
        nama_material: 'Paket Medis (Strobo, Sirine, Stretcher, Oksigen)',
        ukuran_spesifikasi: 'Full Set Standar Kemenkes',
        jumlah: 1,
        satuan: 'Set',
        harga_satuan: 24500000,
        total: 24500000
      }
    ],
    jasa_rows: [
      {
        id: 'JAS-1',
        nama_jasa: 'Jasa Fabrikasi Rangka & Pengelasan Body',
        rincian_pekerjaan: 'Welding MIG rangka galvanis dan plat SS',
        biaya_jasa: 5500000
      },
      {
        id: 'JAS-2',
        nama_jasa: 'Jasa Pemasangan Interior & Kelistrikan Medis',
        rincian_pekerjaan: 'Instalasi kabel tahan panas, inverter 1000W & lampu LED',
        biaya_jasa: 3200000
      },
      {
        id: 'JAS-3',
        nama_jasa: 'Jasa Pengecatan Cat Oven Polyurethane',
        rincian_pekerjaan: 'Epoxy primer, cat dasar putih & striping stiker ambulance',
        biaya_jasa: 3800000
      }
    ],
    biaya_material_total: 43590000,
    biaya_jasa_total: 12500000,
    biaya_overhead: 3500000,
    biaya_srut_perizinan: 3500000,
    total_hpp: 63090000,
    target_jual: 75000000,
    margin_persen: 18.9,
    status_produksi: 'Dalam Pengerjaan',
    pic_admin: 'Admin D'
  },
  {
    id_proyek: 'HPP-UNIT-003',
    nama_proyek: 'Mobil Box Aluminium Standar',
    klien: 'Katalog Unit Box Logistik',
    tipe_unit: 'Box Aluminium (Isuzu Traga / L300)',
    tanggal_mulai: '2026-11-08',
    material_rows: [
      {
        id: 'MAT-BOX-1',
        kategori: 'Plat',
        nama_material: 'Plat Aluminium Kulit Luar & Plat Bordes Lantai',
        ukuran_spesifikasi: 'Tebal 1.2mm Dinding & 2.0mm Lantai',
        jumlah: 6,
        satuan: 'Lembar',
        harga_satuan: 1250000,
        total: 7500000
      },
      {
        id: 'MAT-BOX-2',
        kategori: 'Besi',
        nama_material: 'Besi Hollow Galvanis & Kanal U Sasis Box',
        ukuran_spesifikasi: '40x40 & Kanal UNP 65',
        jumlah: 18,
        satuan: 'Batang',
        harga_satuan: 195000,
        total: 3510000
      },
      {
        id: 'MAT-BOX-3',
        kategori: 'Komponen',
        nama_material: 'Engsel Pintu Belakang, Handle & Karet Sealant',
        ukuran_spesifikasi: 'Heavy Duty Anti Bocor',
        jumlah: 1,
        satuan: 'Set',
        harga_satuan: 2450000,
        total: 2450000
      }
    ],
    jasa_rows: [
      {
        id: 'JAS-BOX-1',
        nama_jasa: 'Jasa Perakitan Rangka, Rivet & Sealant Box',
        rincian_pekerjaan: 'Las sasis box, pasang dinding aluminium & pintu belakang',
        biaya_jasa: 4800000
      },
      {
        id: 'JAS-BOX-2',
        nama_jasa: 'Jasa Pengecatan & Lampu Dimensi Box',
        rincian_pekerjaan: 'Epoxy, cat rangka bawah & lampu samping',
        biaya_jasa: 1800000
      }
    ],
    biaya_material_total: 13460000,
    biaya_jasa_total: 6600000,
    biaya_overhead: 1800000,
    biaya_srut_perizinan: 3500000,
    total_hpp: 25360000,
    target_jual: 32000000,
    margin_persen: 26.2,
    status_produksi: 'Persiapan',
    pic_admin: 'Admin D'
  }
];

// ==========================================
// 7. SURAT PENAWARAN HARGA (SPH)
// ==========================================
export const initialQuotations: QuotationItem[] = [
  {
    nomor_quote: '018/SPH-ASA/XI/2026',
    tanggal: '2026-11-04',
    jatuh_tempo: '2026-11-18',
    perihal: 'Surat Penawaran Harga Pembuatan Karoseri Ambulance VIP Deluxe',
    nama_klien: 'dr. Ardiansyah',
    perusahaan: 'PT Medika Nusantara Sejahtera',
    alamat_klien: 'Kawasan Niaga Surya Mas Blok B-12, Tangerang',
    telepon_email: '0812-9876-0000 / procurement@medikanusantara.id',
    items_json: [
      {
        no: 1,
        item: 'Pekerjaan Pembuatan Karoseri Ambulance VIP Deluxe (Chassis Wuling Mitra EV)',
        deskripsi: 'Modifikasi lengkap interior, kelistrikan medis, lantai antibakteri, rotary lightbar strobo, stretcher roll-in, dan surat rancang bangun SRUT',
        ukuran: 'Unit EV Standar',
        qty: 1,
        satuan: 'Unit',
        price: 75000000,
        total: 75000000
      }
    ],
    subtotal: 75000000,
    diskon: 0,
    ppn: 8250000, // PPN 11%
    total: 83250000,
    terbilang: 'Delapan Puluh Tiga Juta Dua Ratus Lima Puluh Ribu Rupiah',
    catatan_syarat: 
      '1. Masa berlaku penawaran harga 14 (empat belas) hari kalender sejak tanggal penawaran.\n' +
      '2. Pembayaran DP 50% saat PO / Surat Perintah Kerja disetujui, Pelunasan 50% sebelum serah terima unit.\n' +
      '3. Pembayaran via transfer Bank BCA No. Rek: 7890-123-456 an PT ASA KAROSERI.\n' +
      '4. Waktu pengerjaan karoseri 14 - 21 hari kerja setelah chassis dan DP diterima di workshop PT Asa Karoseri.\n' +
      '5. Sudah termasuk sertifikat SRUT resmi dari Kementerian Perhubungan RI.',
    status: 'Disetujui',
    admin_pembuat: 'Admin E',
    penandatangan: 'Admin A',
    jabatan_penandatangan: 'Direktur Utama'
  }
];

// ==========================================
// 8. FAKTUR PENAGIHAN (INVOICE DENGAN PPN 11%)
// ==========================================
export const initialInvoices: InvoiceItem[] = [
  {
    nomor_inv: 'INV-ASA-2026-001',
    tanggal: '2026-11-05',
    jatuh_tempo: '2026-11-12',
    nomor_quote_ref: '018/SPH-ASA/XI/2026',
    klien: 'PT Medika Nusantara Sejahtera (dr. Ardiansyah)',
    alamat: 'Kawasan Niaga Surya Mas Blok B-12, Tangerang',
    items_json: [
      {
        no: 1,
        item: 'Termin 1 (Uang Muka 50%) Pembuatan Karoseri Ambulance VIP Deluxe',
        deskripsi: 'Sesuai Surat Penawaran Harga No. 018/SPH-ASA/XI/2026 (Chassis Wuling Mitra EV)',
        qty: 1,
        satuan: 'Lot',
        price: 37500000,
        total: 37500000
      }
    ],
    subtotal: 37500000,
    pajak: 4125000, // PPN 11% dari Rp 37.500.000
    total_tagihan: 41625000, // Subtotal + PPN
    terbilang: 'Empat Puluh Satu Juta Enam Ratus Dua Puluh Lima Ribu Rupiah',
    status_bayar: 'Lunas',
    metode_bayar: 'Transfer Bank BCA',
    catatan_rekening: 'Bank BCA No. Rek: 7890-123-456 a/n PT ASA KAROSERI',
    admin_pembuat: 'Admin E'
  },
  {
    nomor_inv: 'INV-ASA-2026-002',
    tanggal: '2026-11-20',
    jatuh_tempo: '2026-11-27',
    nomor_quote_ref: '018/SPH-ASA/XI/2026',
    klien: 'PT Medika Nusantara Sejahtera (dr. Ardiansyah)',
    alamat: 'Kawasan Niaga Surya Mas Blok B-12, Tangerang',
    items_json: [
      {
        no: 1,
        item: 'Termin 2 (Pelunasan 50%) Pembuatan Karoseri Ambulance VIP Deluxe',
        deskripsi: 'Pelunasan pekerjaan fisik karoseri dan kelengkapan dokumen SRUT resmi Kemenhub',
        qty: 1,
        satuan: 'Lot',
        price: 37500000,
        total: 37500000
      }
    ],
    subtotal: 37500000,
    pajak: 4125000, // PPN 11%
    total_tagihan: 41625000,
    terbilang: 'Empat Puluh Satu Juta Enam Ratus Dua Puluh Lima Ribu Rupiah',
    status_bayar: 'Belum Bayar',
    metode_bayar: 'Transfer Bank BCA',
    catatan_rekening: 'Bank BCA No. Rek: 7890-123-456 a/n PT ASA KAROSERI',
    admin_pembuat: 'Admin E'
  }
];

// ==========================================
// 9. ANGGARAN BULANAN PER TAHUN (2026)
// ==========================================
const namaBulanList = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export const initialMonthlyBudgets: MonthlyBudgetItem[] = [
  {
    id: 'BGT-2026-01',
    tahun: 2026,
    bulan: 1,
    nama_bulan: 'Januari',
    kategori: 'Bahan Baku & Material Karoseri',
    rencana_anggaran: 85000000,
    realisasi_biaya: 81200000,
    selisih: 3800000,
    persentase_terpakai: 95.5,
    status_evaluasi: 'Aman',
    keterangan: 'Pengadaan plat SS 304 dan hollow batch awal tahun'
  },
  {
    id: 'BGT-2026-02',
    tahun: 2026,
    bulan: 2,
    nama_bulan: 'Februari',
    kategori: 'Upah Tenaga Kerja & Welder',
    rencana_anggaran: 42000000,
    realisasi_biaya: 41500000,
    selisih: 500000,
    persentase_terpakai: 98.8,
    status_evaluasi: 'Sesuai',
    keterangan: 'Upah bulanan teknisi karoseri & lembur proyek'
  },
  {
    id: 'BGT-2026-03',
    tahun: 2026,
    bulan: 3,
    nama_bulan: 'Maret',
    kategori: 'Operasional & Listrik Workshop',
    rencana_anggaran: 18000000,
    realisasi_biaya: 17200000,
    selisih: 800000,
    persentase_terpakai: 95.5,
    status_evaluasi: 'Aman',
    keterangan: 'Listrik PLN daya 33.000 VA & gas argon'
  },
  {
    id: 'BGT-2026-11',
    tahun: 2026,
    bulan: 11,
    nama_bulan: 'November',
    kategori: 'Bahan Baku & Material Karoseri',
    rencana_anggaran: 95000000,
    realisasi_biaya: 88500000,
    selisih: 6500000,
    persentase_terpakai: 93.2,
    status_evaluasi: 'Aman',
    keterangan: 'Material ambulance & box aluminium berjalan lancar'
  },
  {
    id: 'BGT-2026-11-2',
    tahun: 2026,
    bulan: 11,
    nama_bulan: 'November',
    kategori: 'Upah Tenaga Kerja & Welder',
    rencana_anggaran: 45000000,
    realisasi_biaya: 43200000,
    selisih: 1800000,
    persentase_terpakai: 96.0,
    status_evaluasi: 'Aman',
    keterangan: 'Upah mingguan tim perakitan dan finishing cat'
  },
  {
    id: 'BGT-2026-11-3',
    tahun: 2026,
    bulan: 11,
    nama_bulan: 'November',
    kategori: 'Pengurusan Dokumen SRUT & Legalitas',
    rencana_anggaran: 15000000,
    realisasi_biaya: 14000000,
    selisih: 1000000,
    persentase_terpakai: 93.3,
    status_evaluasi: 'Aman',
    keterangan: 'Penerbitan SRUT resmi Kemenhub untuk unit ambulans'
  },
  {
    id: 'BGT-2026-12',
    tahun: 2026,
    bulan: 12,
    nama_bulan: 'Desember',
    kategori: 'Bahan Baku & Material Karoseri',
    rencana_anggaran: 110000000,
    realisasi_biaya: 25000000,
    selisih: 85000000,
    persentase_terpakai: 22.7,
    status_evaluasi: 'Aman',
    keterangan: 'Alokasi proyek akhir tahun'
  }
];

// Helper membuat template bulan kosong
export const generateEmptyYearBudgets = (tahun: number): MonthlyBudgetItem[] => {
  return namaBulanList.map((bulan, idx) => ({
    id: `BGT-${tahun}-${String(idx + 1).padStart(2, '0')}`,
    tahun,
    bulan: idx + 1,
    nama_bulan: bulan,
    kategori: 'Bahan Baku & Material Karoseri',
    rencana_anggaran: 50000000,
    realisasi_biaya: 0,
    selisih: 50000000,
    persentase_terpakai: 0,
    status_evaluasi: 'Aman',
    keterangan: `Target anggaran bulan ${bulan} ${tahun}`
  }));
};

// ==========================================
// 10. DATA MASTER & PAYROLL BULANAN
// ==========================================
export const initialPayrollConfig: PayrollConfig = {
  tunjangan_tetap_default: 3500000, // Gaji tetap standar (tanpa input di form bulanan)
  tarif_lembur_per_jam: 25000,      // Tarif lembur tetap per jam
  tarif_uang_makan_harian: 30000    // Tarif default reimburse uang makan per hari
};

export const initialPayrollStaff: PayrollStaffMaster[] = [
  {
    id: 'EMP-01',
    nama: 'Admin C',
    jabatan: 'Staff Gudang & Material',
    tunjangan_tetap: 3500000,
    tunjangan_jabatan: 600000,
    status: 'Aktif'
  },
  {
    id: 'EMP-02',
    nama: 'Admin D',
    jabatan: 'Staff Estimator & HPP Produksi',
    tunjangan_tetap: 3500000,
    tunjangan_jabatan: 900000,
    status: 'Aktif'
  },
  {
    id: 'EMP-03',
    nama: 'Admin E',
    jabatan: 'Staff Penagihan & SPH',
    tunjangan_tetap: 3500000,
    tunjangan_jabatan: 750000,
    status: 'Aktif'
  },
  {
    id: 'EMP-04',
    nama: 'Teknisi A',
    jabatan: 'Kepala Tukang & Welder MIG',
    tunjangan_tetap: 3500000,
    tunjangan_jabatan: 1200000,
    status: 'Aktif'
  },
  {
    id: 'EMP-05',
    nama: 'Teknisi B',
    jabatan: 'Teknisi Interior & Cat Oven',
    tunjangan_tetap: 3500000,
    tunjangan_jabatan: 850000,
    status: 'Aktif'
  }
];

export const initialPayrollMonthly: PayrollMonthlyItem[] = [
  // NOVEMBER 2026
  {
    id: 'PAY-2026-11-EMP01',
    tahun: 2026,
    bulan: 11,
    nama_bulan: 'November',
    staff_id: 'EMP-01',
    nama_staff: 'Admin C',
    jabatan: 'Staff Gudang & Material',
    tunjangan_tetap: 3500000,
    tunjangan_jabatan: 600000,
    total_upah_tetap: 4100000,
    transport_entries: [
      { id: 'TR-1', tanggal: '2026-11-03', nominal: 45000, keterangan: 'Ambil material baut & sealant pakai motor pribadi' },
      { id: 'TR-2', tanggal: '2026-11-11', nominal: 60000, keterangan: 'Antar surat jalan ke supplier plat' }
    ],
    makan_entries: [
      { id: 'MK-1', tanggal: '2026-11-07', nominal: 30000, keterangan: 'Catering libur hari Sabtu' },
      { id: 'MK-2', tanggal: '2026-11-14', nominal: 30000, keterangan: 'Catering tidak datang' }
    ],
    lembur_entries: [
      { id: 'LB-1', tanggal: '2026-11-05', jumlah_jam: 2, tarif_per_jam: 25000, total: 50000, keterangan: 'Stock opname gudang plat malam' }
    ],
    insentif_entries: [],
    total_transport: 105000,
    total_uang_makan: 60000,
    total_lembur: 50000,
    total_insentif: 0,
    total_upah_tidak_tetap: 215000,
    total_gaji: 4315000,
    status_bayar: 'Draft',
    catatan: 'Reimburse transport & uang makan bulan November'
  },
  {
    id: 'PAY-2026-11-EMP02',
    tahun: 2026,
    bulan: 11,
    nama_bulan: 'November',
    staff_id: 'EMP-02',
    nama_staff: 'Admin D',
    jabatan: 'Staff Estimator & HPP Produksi',
    tunjangan_tetap: 3500000,
    tunjangan_jabatan: 900000,
    total_upah_tetap: 4400000,
    transport_entries: [
      { id: 'TR-3', tanggal: '2026-11-06', nominal: 75000, keterangan: 'Cek chassis di dealer Wuling' }
    ],
    makan_entries: [
      { id: 'MK-3', tanggal: '2026-11-14', nominal: 30000, keterangan: 'Catering tidak datang' }
    ],
    lembur_entries: [
      { id: 'LB-2', tanggal: '2026-11-08', jumlah_jam: 3, tarif_per_jam: 25000, total: 75000, keterangan: 'Hitung ulang HPP Ambulance Standar' },
      { id: 'LB-3', tanggal: '2026-11-15', jumlah_jam: 2, tarif_per_jam: 25000, total: 50000, keterangan: 'Finishing cek kelengkapan SRUT' }
    ],
    insentif_entries: [
      { id: 'IN-1', tanggal: '2026-11-18', nama_proyek: 'Ambulance Standar', nominal: 500000, keterangan: 'Bonus penyelesaian unit tepat waktu' }
    ],
    total_transport: 75000,
    total_uang_makan: 30000,
    total_lembur: 125000,
    total_insentif: 500000,
    total_upah_tidak_tetap: 730000,
    total_gaji: 5130000,
    status_bayar: 'Draft'
  },
  {
    id: 'PAY-2026-11-EMP03',
    tahun: 2026,
    bulan: 11,
    nama_bulan: 'November',
    staff_id: 'EMP-03',
    nama_staff: 'Admin E',
    jabatan: 'Staff Penagihan & SPH',
    tunjangan_tetap: 3500000,
    tunjangan_jabatan: 750000,
    total_upah_tetap: 4250000,
    transport_entries: [
      { id: 'TR-4', tanggal: '2026-11-12', nominal: 50000, keterangan: 'Antar dokumen faktur & SPH ke klien' }
    ],
    makan_entries: [],
    lembur_entries: [],
    insentif_entries: [
      { id: 'IN-2', tanggal: '2026-11-18', nama_proyek: 'Ambulance Standar', nominal: 350000, keterangan: 'Bonus closing & pelunasan unit' }
    ],
    total_transport: 50000,
    total_uang_makan: 0,
    total_lembur: 0,
    total_insentif: 350000,
    total_upah_tidak_tetap: 400000,
    total_gaji: 4650000,
    status_bayar: 'Draft'
  },
  {
    id: 'PAY-2026-11-EMP04',
    tahun: 2026,
    bulan: 11,
    nama_bulan: 'November',
    staff_id: 'EMP-04',
    nama_staff: 'Teknisi A',
    jabatan: 'Kepala Tukang & Welder MIG',
    tunjangan_tetap: 3500000,
    tunjangan_jabatan: 1200000,
    total_upah_tetap: 4700000,
    transport_entries: [],
    makan_entries: [
      { id: 'MK-4', tanggal: '2026-11-07', nominal: 30000, keterangan: 'Catering libur' },
      { id: 'MK-5', tanggal: '2026-11-14', nominal: 30000, keterangan: 'Catering tidak datang' },
      { id: 'MK-6', tanggal: '2026-11-21', nominal: 30000, keterangan: 'Catering tidak datang' }
    ],
    lembur_entries: [
      { id: 'LB-4', tanggal: '2026-11-09', jumlah_jam: 4, tarif_per_jam: 25000, total: 100000, keterangan: 'Lembur las rangka Ambulance VIP' },
      { id: 'LB-5', tanggal: '2026-11-16', jumlah_jam: 3, tarif_per_jam: 25000, total: 75000, keterangan: 'Pemasangan dudukan stretcher' }
    ],
    insentif_entries: [
      { id: 'IN-3', tanggal: '2026-11-18', nama_proyek: 'Ambulance Standar', nominal: 750000, keterangan: 'Bonus produksi unit selesai' }
    ],
    total_transport: 0,
    total_uang_makan: 90000,
    total_lembur: 175000,
    total_insentif: 750000,
    total_upah_tidak_tetap: 1015000,
    total_gaji: 5715000,
    status_bayar: 'Draft'
  },
  {
    id: 'PAY-2026-11-EMP05',
    tahun: 2026,
    bulan: 11,
    nama_bulan: 'November',
    staff_id: 'EMP-05',
    nama_staff: 'Teknisi B',
    jabatan: 'Teknisi Interior & Cat Oven',
    tunjangan_tetap: 3500000,
    tunjangan_jabatan: 850000,
    total_upah_tetap: 4350000,
    transport_entries: [
      { id: 'TR-5', tanggal: '2026-11-10', nominal: 40000, keterangan: 'Beli thinner & amplas mendadak' }
    ],
    makan_entries: [
      { id: 'MK-7', tanggal: '2026-11-14', nominal: 30000, keterangan: 'Catering tidak datang' }
    ],
    lembur_entries: [
      { id: 'LB-6', tanggal: '2026-11-17', jumlah_jam: 3, tarif_per_jam: 25000, total: 75000, keterangan: 'Finishing cat oven unit Ambulance' }
    ],
    insentif_entries: [
      { id: 'IN-4', tanggal: '2026-11-18', nama_proyek: 'Ambulance Standar', nominal: 600000, keterangan: 'Bonus finishing interior & cat selesai' }
    ],
    total_transport: 40000,
    total_uang_makan: 30000,
    total_lembur: 75000,
    total_insentif: 600000,
    total_upah_tidak_tetap: 745000,
    total_gaji: 5095000,
    status_bayar: 'Sudah Dibayar',
    tanggal_bayar: '2026-11-25'
  },
  // OKTOBER 2026 (Riwayat Bulan Sebelumnya)
  {
    id: 'PAY-2026-10-EMP01',
    tahun: 2026,
    bulan: 10,
    nama_bulan: 'Oktober',
    staff_id: 'EMP-01',
    nama_staff: 'Admin C',
    jabatan: 'Staff Gudang & Material',
    tunjangan_tetap: 3500000,
    tunjangan_jabatan: 600000,
    total_upah_tetap: 4100000,
    transport_entries: [
      { id: 'TR-101', tanggal: '2026-10-12', nominal: 50000, keterangan: 'Beli aksesoris kelistrikan' }
    ],
    makan_entries: [
      { id: 'MK-101', tanggal: '2026-10-19', nominal: 30000, keterangan: 'Catering tidak datang' }
    ],
    lembur_entries: [],
    insentif_entries: [],
    total_transport: 50000,
    total_uang_makan: 30000,
    total_lembur: 0,
    total_insentif: 0,
    total_upah_tidak_tetap: 80000,
    total_gaji: 4180000,
    status_bayar: 'Sudah Dibayar',
    tanggal_bayar: '2026-10-30'
  },
  {
    id: 'PAY-2026-10-EMP02',
    tahun: 2026,
    bulan: 10,
    nama_bulan: 'Oktober',
    staff_id: 'EMP-02',
    nama_staff: 'Admin D',
    jabatan: 'Staff Estimator & HPP Produksi',
    tunjangan_tetap: 3500000,
    tunjangan_jabatan: 900000,
    total_upah_tetap: 4400000,
    transport_entries: [],
    makan_entries: [
      { id: 'MK-102', tanggal: '2026-10-19', nominal: 30000, keterangan: 'Catering tidak datang' }
    ],
    lembur_entries: [
      { id: 'LB-101', tanggal: '2026-10-22', jumlah_jam: 2, tarif_per_jam: 25000, total: 50000, keterangan: 'Perhitungan RAB proyek baru' }
    ],
    insentif_entries: [
      { id: 'IN-101', tanggal: '2026-10-28', nama_proyek: 'Box Aluminium Standar', nominal: 400000, keterangan: 'Bonus proyek selesai' }
    ],
    total_transport: 0,
    total_uang_makan: 30000,
    total_lembur: 50000,
    total_insentif: 400000,
    total_upah_tidak_tetap: 480000,
    total_gaji: 4880000,
    status_bayar: 'Sudah Dibayar',
    tanggal_bayar: '2026-10-30'
  },
  {
    id: 'PAY-2026-10-EMP04',
    tahun: 2026,
    bulan: 10,
    nama_bulan: 'Oktober',
    staff_id: 'EMP-04',
    nama_staff: 'Teknisi A',
    jabatan: 'Kepala Tukang & Welder MIG',
    tunjangan_tetap: 3500000,
    tunjangan_jabatan: 1200000,
    total_upah_tetap: 4700000,
    transport_entries: [],
    makan_entries: [
      { id: 'MK-103', tanggal: '2026-10-19', nominal: 30000, keterangan: 'Catering tidak datang' }
    ],
    lembur_entries: [
      { id: 'LB-102', tanggal: '2026-10-24', jumlah_jam: 3, tarif_per_jam: 25000, total: 75000, keterangan: 'Lembur kejar target serah terima' }
    ],
    insentif_entries: [
      { id: 'IN-102', tanggal: '2026-10-28', nama_proyek: 'Box Aluminium Standar', nominal: 600000, keterangan: 'Bonus penyelesaian tepat waktu' }
    ],
    total_transport: 0,
    total_uang_makan: 30000,
    total_lembur: 75000,
    total_insentif: 600000,
    total_upah_tidak_tetap: 705000,
    total_gaji: 5405000,
    status_bayar: 'Sudah Dibayar',
    tanggal_bayar: '2026-10-30'
  }
];
