import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Calculator,
  Plus,
  FileText,
  Search,
  Trash2,
  CheckCircle2,
  Wrench,
  Package,
  ChevronDown,
  ChevronUp,
  Edit2,
  Copy,
  Layers,
  Loader2
} from 'lucide-react';
import type { HPPItem, HPPMaterialRow, HPPJasaRow, QuotationItem } from '../types';
import { formatDateClean, formatRupiah, getTodayDateString, sortList, type SortOrder } from '../services/utils';
import { SortControl } from '../components/SortControl';
import { APP_CONFIG } from '../config';

const DEFAULT_NEW_MATERIALS: HPPMaterialRow[] = [
  {
    id: 'm-1',
    kategori: 'Plat',
    nama_material: 'Plat Besi SPHC & Stainless Dinding',
    ukuran_spesifikasi: '1.2 x 2.4 m x 1.2 mm',
    jumlah: 3,
    satuan: 'Lembar',
    harga_satuan: 950000,
    total: 2850000
  },
  {
    id: 'm-2',
    kategori: 'Besi',
    nama_material: 'Besi Hollow Galvanis 40x40 Rangka',
    ukuran_spesifikasi: '40 x 40 x 1.6 mm (6 Meter)',
    jumlah: 10,
    satuan: 'Batang',
    harga_satuan: 145000,
    total: 1450000
  },
  {
    id: 'm-3',
    kategori: 'Interior',
    nama_material: 'Polywood 15mm + Vinyl Lantai Standar',
    ukuran_spesifikasi: 'Anti Slip Medis',
    jumlah: 1,
    satuan: 'Lot',
    harga_satuan: 3600000,
    total: 3600000
  },
  {
    id: 'm-4',
    kategori: 'Komponen',
    nama_material: 'Lightbar LED + Sirine + Stretcher Standar',
    ukuran_spesifikasi: 'Paket Standar Ambulance',
    jumlah: 1,
    satuan: 'Set',
    harga_satuan: 15000000,
    total: 15000000
  }
];

const DEFAULT_NEW_JASA: HPPJasaRow[] = [
  {
    id: 'j-1',
    nama_jasa: 'Jasa Fabrikasi Rangka & Las Body',
    rincian_pekerjaan: 'Perakitan rangka hollow & sekat kabin',
    biaya_jasa: 4000000
  },
  {
    id: 'j-2',
    nama_jasa: 'Jasa Interior, Kelistrikan & Cat',
    rincian_pekerjaan: 'Instalasi lampu, sirine & finishing cat',
    biaya_jasa: 4500000
  }
];

export const HPPProduksiPage: React.FC = () => {
  const { hppList, stokList,
    vendorList, addOrUpdateHPP, deleteHPP, saveQuotation, setActiveTab, currentAdmin, isSaving } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUnitFilter, setSelectedUnitFilter] = useState<string>('Semua');
  const [collapsedUnits, setCollapsedUnits] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('tanggal_mulai');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // Form State Unit HPP
  const [namaProyek, setNamaProyek] = useState('Ambulance Standar');
  const [klien, setKlien] = useState('Katalog Unit Standar');
  const [tipeUnit, setTipeUnit] = useState('Ambulance Standar (Gran Max / APV / Wuling)');
  const [statusProduksi, setStatusProduksi] = useState<'Persiapan' | 'Dalam Pengerjaan' | 'Finishing' | 'Selesai'>('Persiapan');
  const [materialRows, setMaterialRows] = useState<HPPMaterialRow[]>(DEFAULT_NEW_MATERIALS);
  const [jasaRows, setJasaRows] = useState<HPPJasaRow[]>(DEFAULT_NEW_JASA);
  const [biayaOverhead, setBiayaOverhead] = useState<number>(2500000);
  const [biayaSrut, setBiayaSrut] = useState<number>(3500000);
  const [marginPersen, setMarginPersen] = useState<number>(20);
  const [selectedStockPick, setSelectedStockPick] = useState<string>('');
  const [selectedVendorPick, setSelectedVendorPick] = useState<string>('');

  // Perhitungan Otomatis
  const totalBiayaMaterial = materialRows.reduce((acc, curr) => acc + Number(curr.jumlah) * Number(curr.harga_satuan), 0);
  const totalBiayaJasa = jasaRows.reduce((acc, curr) => acc + Number(curr.biaya_jasa), 0);
  const totalHPP = totalBiayaMaterial + totalBiayaJasa + Number(biayaOverhead) + Number(biayaSrut);
  const rekomendasiHargaJual = Math.round(totalHPP * (1 + Number(marginPersen) / 100));

  // Buka modal Tambah Unit Baru
  const handleOpenNew = () => {
    setEditingId(null);
    setNamaProyek('');
    setKlien('Katalog Unit Standar');
    setTipeUnit('');
    setStatusProduksi('Persiapan');
    setMaterialRows(DEFAULT_NEW_MATERIALS.map((m) => ({ ...m, id: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` })));
    setJasaRows(DEFAULT_NEW_JASA.map((j) => ({ ...j, id: `jas-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` })));
    setBiayaOverhead(2500000);
    setBiayaSrut(3500000);
    setMarginPersen(20);
    setIsModalOpen(true);
  };

  // Buka modal Edit Unit Existing
  const handleOpenEdit = (unit: HPPItem) => {
    setEditingId(unit.id_proyek);
    setNamaProyek(unit.nama_proyek);
    setKlien(unit.klien);
    setTipeUnit(unit.tipe_unit);
    setStatusProduksi(unit.status_produksi);
    setMaterialRows((unit.material_rows || []).map((m) => ({ ...m })));
    setJasaRows((unit.jasa_rows || []).map((j) => ({ ...j })));
    setBiayaOverhead(Number(unit.biaya_overhead) || 0);
    setBiayaSrut(Number(unit.biaya_srut_perizinan) || 0);
    setMarginPersen(Number(unit.margin_persen) || 20);
    setIsModalOpen(true);
  };

  // Duplikat Unit sebagai template baru
  const handleDuplicate = (unit: HPPItem) => {
    setEditingId(null);
    setNamaProyek(`${unit.nama_proyek} (Varian Baru)`);
    setKlien(unit.klien);
    setTipeUnit(unit.tipe_unit);
    setStatusProduksi('Persiapan');
    setMaterialRows((unit.material_rows || []).map((m, idx) => ({ ...m, id: `mat-${Date.now()}-${idx}` })));
    setJasaRows((unit.jasa_rows || []).map((j, idx) => ({ ...j, id: `jas-${Date.now()}-${idx}` })));
    setBiayaOverhead(Number(unit.biaya_overhead) || 0);
    setBiayaSrut(Number(unit.biaya_srut_perizinan) || 0);
    setMarginPersen(Number(unit.margin_persen) || 20);
    setIsModalOpen(true);
  };

  // Handler Tambah/Hapus Baris Material
  const addMaterialRow = () => {
    const newRow: HPPMaterialRow = {
      id: `mat-${Date.now()}`,
      kategori: 'Plat',
      nama_material: '',
      ukuran_spesifikasi: '',
      jumlah: 1,
      satuan: 'Lembar',
      harga_satuan: 0,
      total: 0
    };
    setMaterialRows([...materialRows, newRow]);
  };

  const addMaterialFromStock = () => {
    if (!selectedStockPick) return;
    const stockItem = stokList.find((s) => s.kode_barang === selectedStockPick);
    if (!stockItem) return;
    const newRow: HPPMaterialRow = {
      id: `mat-${Date.now()}`,
      kode_barang: stockItem.kode_barang,
      kategori: stockItem.kategori.includes('Plat')
        ? 'Plat'
        : stockItem.kategori.includes('Besi')
        ? 'Besi'
        : stockItem.kategori.includes('Interior')
        ? 'Interior'
        : 'Komponen',
      nama_material: stockItem.nama_barang,
      ukuran_spesifikasi: stockItem.spesifikasi,
      jumlah: 1,
      satuan: stockItem.satuan,
      harga_satuan: Number(stockItem.harga_satuan),
      total: Number(stockItem.harga_satuan)
    };
    setMaterialRows([...materialRows, newRow]);
    setSelectedStockPick('');
  };

  const removeMaterialRow = (id: string) => {
    setMaterialRows(materialRows.filter((r) => r.id !== id));
  };

  const updateMaterialRow = (id: string, field: keyof HPPMaterialRow, val: string | number) => {
    setMaterialRows(
      materialRows.map((r) => {
        if (r.id === id) {
          const updated = { ...r, [field]: val };
          updated.total = Number(updated.jumlah) * Number(updated.harga_satuan);
          return updated;
        }
        return r;
      })
    );
  };

  // Handler Tambah/Hapus Baris Jasa
  const addJasaRow = () => {
    const newRow: HPPJasaRow = {
      id: `jas-${Date.now()}`,
      nama_jasa: '',
      rincian_pekerjaan: '',
      biaya_jasa: 0
    };
    setJasaRows([...jasaRows, newRow]);
  };

  const addJasaFromVendor = () => {
    if (!selectedVendorPick) return;
    const vendor = vendorList.find((v) => v.kode_vendor === selectedVendorPick);
    if (!vendor) return;

    setJasaRows([
      ...jasaRows,
      {
        id: `jas-${Date.now()}`,
        kode_vendor: vendor.kode_vendor,
        nama_jasa: vendor.nama_jasa,
        rincian_pekerjaan: vendor.rincian || '',
        biaya_jasa: Number(vendor.harga) || 0
      }
    ]);
    setSelectedVendorPick('');
  };

  const removeJasaRow = (id: string) => {
    setJasaRows(jasaRows.filter((r) => r.id !== id));
  };

  const updateJasaRow = (id: string, field: keyof HPPJasaRow, val: string | number) => {
    setJasaRows(jasaRows.map((r) => (r.id === id ? { ...r, [field]: val } : r)));
  };

  // Simpan HPP Unit
  const handleSubmitHPP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaProyek.trim()) return;

    const existingUnit = editingId ? hppList.find((h) => h.id_proyek === editingId) : null;
    const id_proyek = editingId || `HPP-UNIT-${String(hppList.length + 1).padStart(3, '0')}`;

    const newHPP: HPPItem = {
      id_proyek,
      nama_proyek: namaProyek.trim(),
      klien: klien.trim() || 'Katalog Unit Standar',
      tipe_unit: tipeUnit.trim() || namaProyek.trim(),
      tanggal_mulai: existingUnit?.tanggal_mulai || getTodayDateString(),
      material_rows: materialRows,
      jasa_rows: jasaRows,
      biaya_material_total: totalBiayaMaterial,
      biaya_jasa_total: totalBiayaJasa,
      biaya_overhead: Number(biayaOverhead),
      biaya_srut_perizinan: Number(biayaSrut),
      total_hpp: totalHPP,
      target_jual: rekomendasiHargaJual,
      margin_persen: Number(marginPersen),
      status_produksi: statusProduksi,
      pic_admin: currentAdmin.name
    };

    await addOrUpdateHPP(newHPP);
    setIsModalOpen(false);
    setEditingId(null);
  };

  // Convert HPP Unit ke Penawaran Harga (SPH)
  const handleConvertToQuotation = async (hpp: HPPItem) => {
    const quoteNumber = `0${Math.floor(20 + Math.random() * 20)}/SPH-ASA/XI/2026`;
    const subtotalVal = hpp.target_jual;
    const ppnVal = Math.round(subtotalVal * 0.11);
    const grandTotalVal = subtotalVal + ppnVal;

    const newQuote: QuotationItem = {
      nomor_quote: quoteNumber,
      tanggal: getTodayDateString(),
      jatuh_tempo: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      perihal: `Surat Penawaran Harga ${hpp.nama_proyek}`,
      nama_klien: hpp.klien,
      perusahaan: `Pengadaan Unit ${hpp.nama_proyek}`,
      alamat_klien: 'di Tempat',
      telepon_email: '-',
      items_json: [
        {
          no: 1,
          item: `Pabrikasi Karoseri: ${hpp.nama_proyek}`,
          deskripsi: `Pekerjaan modifikasi karoseri ${hpp.tipe_unit || 'unit khusus'}. Termasuk ${(hpp.material_rows || []).length} komponen material, jasa fabrikasi, interior dan dokumen SRUT resmi.`,
          ukuran: hpp.tipe_unit,
          qty: 1,
          satuan: 'Unit',
          price: subtotalVal,
          total: subtotalVal
        }
      ],
      subtotal: subtotalVal,
      diskon: 0,
      ppn: ppnVal,
      total: grandTotalVal,
      catatan_syarat:
        '1. Penawaran harga berlaku selama 14 hari kalender.\n' +
        '2. Pembayaran DP 50% saat PO disetujui, Pelunasan sebelum unit diserahterimakan.\n' +
        `3. Pembayaran via transfer ${APP_CONFIG.BANK_NAME} No. Rek: ${APP_CONFIG.BANK_ACCOUNT_NO} an ${APP_CONFIG.BANK_ACCOUNT_NAME}.\n` +
        '4. Sudah termasuk dokumen uji tipe SRUT resmi Kemenhub.',
      status: 'Terkirim',
      admin_pembuat: currentAdmin.name,
      penandatangan: APP_CONFIG.DIRECTOR_NAME,
      jabatan_penandatangan: APP_CONFIG.DIRECTOR_TITLE
    };

    await saveQuotation(newQuote);
    setActiveTab('quotation');
  };

  // Toggle expand/collapse per unit
  const toggleUnitCollapse = (id: string) => {
    setCollapsedUnits((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAllUnits = (collapse: boolean) => {
    const next: Record<string, boolean> = {};
    hppList.forEach((h) => {
      next[h.id_proyek] = collapse;
    });
    setCollapsedUnits(next);
  };

  // Filter unit & item inside unit
  const filteredHPP = hppList.filter((h) => {
    const matchesUnitPill = selectedUnitFilter === 'Semua' || h.id_proyek === selectedUnitFilter;
    const term = searchTerm.toLowerCase();
    if (!term) return matchesUnitPill;

    const matchesHeader =
      h.nama_proyek.toLowerCase().includes(term) ||
      h.klien.toLowerCase().includes(term) ||
      h.tipe_unit.toLowerCase().includes(term) ||
      h.id_proyek.toLowerCase().includes(term);

    const matchesMaterials = (h.material_rows || []).some(
      (m) => m.nama_material.toLowerCase().includes(term) || m.ukuran_spesifikasi.toLowerCase().includes(term)
    );
    const matchesJasa = (h.jasa_rows || []).some((j) => j.nama_jasa.toLowerCase().includes(term));

    return matchesUnitPill && (matchesHeader || matchesMaterials || matchesJasa);
  });

  const sortedHPP = sortList(
    filteredHPP,
    (h) => {
      switch (sortBy) {
        case 'tanggal_mulai': return `${formatDateClean(h.tanggal_mulai)}-${h.id_proyek}`;
        case 'nama_proyek': return h.nama_proyek;
        case 'total_hpp': return Number(h.total_hpp) || 0;
        case 'target_jual': return Number(h.target_jual) || 0;
        case 'margin_persen': return Number(h.margin_persen) || 0;
        default: return `${formatDateClean(h.tanggal_mulai)}-${h.id_proyek}`;
      }
    },
    sortOrder
  );

  const avgHPP =
    hppList.length > 0 ? Math.round(hppList.reduce((acc, h) => acc + Number(h.total_hpp), 0) / hppList.length) : 0;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Calculator className="w-6 h-6 text-slate-800" />
            HPP Produksi Karoseri (List Per Unit & Rincian Item)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Daftar HPP per tipe unit (seperti Ambulance Standar, VIP, Box) lengkap dengan daftar item material, jasa & HPP per item • {APP_CONFIG.COMPANY_NAME}
          </p>
        </div>

        <button
          onClick={handleOpenNew}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Unit HPP Baru
        </button>
      </div>

      {/* Ringkasan 3 Kartu */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Total Tipe Unit Terdaftar</span>
          <h3 className="text-2xl font-black text-slate-900 mt-1.5">{hppList.length} Unit</h3>
          <p className="text-xs text-slate-500 mt-0.5">Katalog & proyek karoseri aktif</p>
        </div>
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Rata-Rata HPP / Unit</span>
          <h3 className="text-2xl font-black text-slate-900 mt-1.5">{formatRupiah(avgHPP)}</h3>
          <p className="text-xs text-slate-500 mt-0.5">Rata-rata modal produksi per unit</p>
        </div>
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Total Item Terdata</span>
          <h3 className="text-2xl font-black text-blue-700 mt-1.5">
            {hppList.reduce((acc, h) => acc + (h.material_rows?.length || 0) + (h.jasa_rows?.length || 0), 0)} Item
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Akumulasi item material & jasa seluruh unit</p>
        </div>
      </div>

      {/* Filter / Search Bar + Unit Pills */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama unit (e.g. Ambulance Standar) atau nama item..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SortControl
              sortBy={sortBy}
              onSortByChange={setSortBy}
              sortOrder={sortOrder}
              onSortOrderChange={setSortOrder}
              options={[
                { value: 'tanggal_mulai', label: 'Tanggal Unit' },
                { value: 'nama_proyek', label: 'Nama Unit (A-Z)' },
                { value: 'total_hpp', label: 'Total HPP' },
                { value: 'target_jual', label: 'Harga Jual' },
                { value: 'margin_persen', label: 'Margin (%)' }
              ]}
              ascLabel="Asc ↑"
              descLabel="Desc ↓"
            />
            <button
              onClick={() => toggleAllUnits(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Buka Semua List
            </button>
            <button
              onClick={() => toggleAllUnits(true)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Tutup Semua
            </button>
          </div>
        </div>

        {/* Unit Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-500 mr-1 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" /> Pilih Unit:
          </span>
          <button
            onClick={() => setSelectedUnitFilter('Semua')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer border ${
              selectedUnitFilter === 'Semua'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Semua Unit ({hppList.length})
          </button>
          {hppList.map((u) => (
            <button
              key={u.id_proyek}
              onClick={() => setSelectedUnitFilter(u.id_proyek)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer border ${
                selectedUnitFilter === u.id_proyek
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {u.nama_proyek}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar Kartu HPP Per Unit (Dengan List Item Lengkap & HPP-nya) */}
      <div className="space-y-5">
        {sortedHPP.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center text-slate-500 text-sm font-semibold">
            Tidak ada unit HPP atau item yang cocok dengan pencarian Anda.
          </div>
        ) : (
          sortedHPP.map((hpp) => {
            const isCollapsed = !!collapsedUnits[hpp.id_proyek];
            const matRows = hpp.material_rows || [];
            const jasRows = hpp.jasa_rows || [];
            const totalItemCount = matRows.length + jasRows.length;

            return (
              <div key={hpp.id_proyek} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                {/* Card Header Unit */}
                <div className="p-5 border-b border-slate-100 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-100">
                          {hpp.id_proyek}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                          {hpp.status_produksi}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">
                          Update: {formatDateClean(hpp.tanggal_mulai)}
                        </span>
                      </div>
                      <h3 className="text-lg sm:text-xl font-black text-slate-900">{hpp.nama_proyek}</h3>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">
                        Tipe / Chassis: <strong>{hpp.tipe_unit || 'Karoseri'}</strong> • Keterangan/Klien: <strong>{hpp.klien}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => handleOpenEdit(hpp)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-blue-600" />
                        Edit Item & HPP
                      </button>

                      <button
                        onClick={() => handleDuplicate(hpp)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                        title="Duplikat unit sebagai template varian baru"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Duplikat
                      </button>

                      <button
                        onClick={() => handleConvertToQuotation(hpp)}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold transition cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Jadikan SPH
                      </button>

                      <button
                        onClick={() => setConfirmDeleteId(hpp.id_proyek)}
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                        title="Hapus unit ini"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Breakdown Ringkas 4 Kolom */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 block uppercase">1. Material ({matRows.length} item)</span>
                      <p className="text-sm font-black text-slate-900 mt-1">{formatRupiah(hpp.biaya_material_total)}</p>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 block uppercase">2. Jasa / Upah ({jasRows.length} item)</span>
                      <p className="text-sm font-black text-slate-900 mt-1">
                        {formatRupiah(hpp.biaya_jasa_total || hpp.biaya_tenaga_kerja || 0)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 block uppercase">3. Overhead & SRUT</span>
                      <p className="text-sm font-black text-slate-900 mt-1">
                        {formatRupiah((Number(hpp.biaya_overhead) || 0) + (Number(hpp.biaya_srut_perizinan) || 0))}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-blue-700 block uppercase">
                        Total HPP Unit (+{hpp.margin_persen}% Jual)
                      </span>
                      <p className="text-base font-black text-slate-950 mt-0.5">{formatRupiah(hpp.total_hpp)}</p>
                      <p className="text-[11px] font-bold text-blue-700">Jual: {formatRupiah(hpp.target_jual)}</p>
                    </div>
                  </div>
                </div>

                {/* Toggle Bar untuk List Item & HPP-nya */}
                <button
                  onClick={() => toggleUnitCollapse(hpp.id_proyek)}
                  className="w-full px-5 py-2.5 bg-slate-50/70 hover:bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-700 cursor-pointer transition"
                >
                  <span className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-blue-600" />
                    List Item & Rincian HPP Unit "{hpp.nama_proyek}" ({totalItemCount} Item + Overhead/SRUT)
                  </span>
                  <span className="flex items-center gap-1 text-blue-700">
                    {isCollapsed ? (
                      <>
                        Tampilkan List Item <ChevronDown className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        Sembunyikan <ChevronUp className="w-4 h-4" />
                      </>
                    )}
                  </span>
                </button>

                {/* TABEL LIST ITEM & HPP PER UNIT */}
                {!isCollapsed && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-900 text-white">
                          <th className="py-2.5 px-4 font-bold w-12 text-center border-r border-slate-700">No</th>
                          <th className="py-2.5 px-3 font-bold w-28 border-r border-slate-700">Kategori</th>
                          <th className="py-2.5 px-4 font-bold border-r border-slate-700">Nama Item / Pekerjaan</th>
                          <th className="py-2.5 px-4 font-bold border-r border-slate-700">Ukuran / Spesifikasi / Rincian</th>
                          <th className="py-2.5 px-3 font-bold text-center w-24 border-r border-slate-700">Qty</th>
                          <th className="py-2.5 px-3 font-bold text-right w-32 border-r border-slate-700">Harga Satuan</th>
                          <th className="py-2.5 px-4 font-bold text-right w-36">HPP Item (Total)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {/* Material Items */}
                        {matRows.map((mat, idx) => (
                          <tr key={mat.id} className="hover:bg-slate-50/80">
                            <td className="py-2.5 px-4 text-center font-mono text-slate-500 border-r border-slate-100">
                              {idx + 1}
                            </td>
                            <td className="py-2.5 px-3 border-r border-slate-100">
                              <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[10px] uppercase">
                                {mat.kategori}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 font-bold text-slate-900 border-r border-slate-100">
                              {mat.nama_material}
                            </td>
                            <td className="py-2.5 px-4 text-slate-600 border-r border-slate-100">
                              {mat.ukuran_spesifikasi || '-'}
                            </td>
                            <td className="py-2.5 px-3 text-center font-semibold text-slate-800 border-r border-slate-100 whitespace-nowrap">
                              {mat.jumlah} {mat.satuan}
                            </td>
                            <td className="py-2.5 px-3 text-right font-medium text-slate-700 border-r border-slate-100 whitespace-nowrap">
                              {formatRupiah(mat.harga_satuan)}
                            </td>
                            <td className="py-2.5 px-4 text-right font-black text-slate-900 whitespace-nowrap">
                              {formatRupiah(mat.total)}
                            </td>
                          </tr>
                        ))}

                        {/* Jasa Items */}
                        {jasRows.map((jas, idx) => (
                          <tr key={jas.id} className="hover:bg-emerald-50/40 bg-emerald-50/20">
                            <td className="py-2.5 px-4 text-center font-mono text-slate-500 border-r border-slate-100">
                              {matRows.length + idx + 1}
                            </td>
                            <td className="py-2.5 px-3 border-r border-slate-100">
                              <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[10px] uppercase">
                                Jasa
                              </span>
                            </td>
                            <td className="py-2.5 px-4 font-bold text-slate-900 border-r border-slate-100">
                              {jas.nama_jasa}
                            </td>
                            <td className="py-2.5 px-4 text-slate-600 border-r border-slate-100">
                              {jas.rincian_pekerjaan || '-'}
                            </td>
                            <td className="py-2.5 px-3 text-center text-slate-500 border-r border-slate-100">1 Paket</td>
                            <td className="py-2.5 px-3 text-right text-slate-700 border-r border-slate-100 whitespace-nowrap">
                              {formatRupiah(jas.biaya_jasa)}
                            </td>
                            <td className="py-2.5 px-4 text-right font-black text-emerald-800 whitespace-nowrap">
                              {formatRupiah(jas.biaya_jasa)}
                            </td>
                          </tr>
                        ))}

                        {/* Overhead & SRUT Rows */}
                        <tr className="bg-slate-50/60">
                          <td className="py-2.5 px-4 text-center font-mono text-slate-500 border-r border-slate-100">
                            {totalItemCount + 1}
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-100">
                            <span className="inline-block px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-bold text-[10px] uppercase">
                              Overhead
                            </span>
                          </td>
                          <td className="py-2.5 px-4 font-bold text-slate-800 border-r border-slate-100">
                            Overhead Workshop & Utilitas
                          </td>
                          <td className="py-2.5 px-4 text-slate-500 border-r border-slate-100">
                            Listrik las, gas argon, konsumsi alat habis pakai
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-500 border-r border-slate-100">1 Lot</td>
                          <td className="py-2.5 px-3 text-right text-slate-700 border-r border-slate-100">
                            {formatRupiah(hpp.biaya_overhead)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-bold text-slate-900">
                            {formatRupiah(hpp.biaya_overhead)}
                          </td>
                        </tr>
                        <tr className="bg-slate-50/60">
                          <td className="py-2.5 px-4 text-center font-mono text-slate-500 border-r border-slate-100">
                            {totalItemCount + 2}
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-100">
                            <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[10px] uppercase">
                              Legalitas
                            </span>
                          </td>
                          <td className="py-2.5 px-4 font-bold text-slate-800 border-r border-slate-100">
                            Pengurusan Dokumen SRUT
                          </td>
                          <td className="py-2.5 px-4 text-slate-500 border-r border-slate-100">
                            Sertifikat Registrasi Uji Tipe resmi Dishub / Kemenhub
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-500 border-r border-slate-100">1 Dok</td>
                          <td className="py-2.5 px-3 text-right text-slate-700 border-r border-slate-100">
                            {formatRupiah(hpp.biaya_srut_perizinan)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-bold text-slate-900">
                            {formatRupiah(hpp.biaya_srut_perizinan)}
                          </td>
                        </tr>

                        {/* Grand Total Footer Row */}
                        <tr className="bg-slate-900 text-white font-black">
                          <td colSpan={6} className="py-3 px-4 text-right uppercase tracking-wider text-xs border-r border-slate-700">
                            TOTAL HPP PER UNIT ({hpp.nama_proyek})
                          </td>
                          <td className="py-3 px-4 text-right text-sm text-emerald-300 whitespace-nowrap">
                            {formatRupiah(hpp.total_hpp)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal: Tambah / Edit HPP Unit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-5 sm:p-7 shadow-xl border border-slate-200 animate-in fade-in max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-blue-600" />
                  {editingId ? `Edit Item & HPP Unit (${editingId})` : 'Buat HPP Unit Karoseri Baru'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kelola daftar item material & jasa untuk unit ini — HPP dihitung otomatis per item dan total unit
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitHPP} className="space-y-5 text-xs sm:text-sm">
              {/* Info Dasar Unit */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Nama Unit Karoseri *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Ambulance Standar / Box Aluminium"
                    value={namaProyek}
                    onChange={(e) => setNamaProyek(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Klien / Keterangan Katalog</label>
                  <input
                    type="text"
                    placeholder="Katalog Unit Standar"
                    value={klien}
                    onChange={(e) => setKlien(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipe Chassis / Kategori Unit</label>
                  <input
                    type="text"
                    placeholder="Contoh: Ambulance Standar (Gran Max / APV / Wuling)"
                    value={tipeUnit}
                    onChange={(e) => setTipeUnit(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status Produksi / Katalog</label>
                  <select
                    value={statusProduksi}
                    onChange={(e) => setStatusProduksi(e.target.value as HPPItem['status_produksi'])}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="Persiapan">Persiapan</option>
                    <option value="Dalam Pengerjaan">Dalam Pengerjaan</option>
                    <option value="Finishing">Finishing</option>
                    <option value="Selesai">Selesai (Katalog Siap)</option>
                  </select>
                </div>
              </div>

              {/* SECTION 1: RINCIAN ITEM MATERIAL */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-blue-600" />
                    <span className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                      1. List Item Material & Komponen ({materialRows.length} Item):
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1">
                      <select
                        value={selectedStockPick}
                        onChange={(e) => setSelectedStockPick(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-xs bg-white max-w-[200px]"
                      >
                        <option value="">-- Ambil dari Stok Gudang --</option>
                        {stokList.map((st) => (
                          <option key={st.kode_barang} value={st.kode_barang}>
                            [{st.kode_barang}] {st.nama_barang} - sisa {st.sisa_barang} {st.satuan} ({formatRupiah(st.harga_satuan)})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={addMaterialFromStock}
                        disabled={!selectedStockPick}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 disabled:bg-slate-300 text-white text-xs font-bold cursor-pointer"
                      >
                        + Pilih
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={addMaterialRow}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer flex items-center gap-1 shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Item Manual
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {materialRows.map((row) => (
                    <div key={row.id} className="grid grid-cols-12 gap-2 p-2.5 bg-white rounded-xl border border-slate-200 items-center">
                      <div className="col-span-6 sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Kategori</label>
                        <select
                          value={row.kategori}
                          onChange={(e) => updateMaterialRow(row.id, 'kategori', e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                        >
                          <option value="Plat">Plat</option>
                          <option value="Besi">Besi</option>
                          <option value="Interior">Interior</option>
                          <option value="Komponen">Komponen</option>
                          <option value="Kelistrikan">Kelistrikan</option>
                          <option value="Lainnya">Lainnya</option>
                        </select>
                      </div>

                      <div className="col-span-6 sm:col-span-3">
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Nama Item / Material</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Plat SS 304"
                          value={row.nama_material}
                          onChange={(e) => updateMaterialRow(row.id, 'nama_material', e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-200 text-xs font-semibold"
                        />
                      </div>

                      <div className="col-span-12 sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Ukuran / Spek</label>
                        <input
                          type="text"
                          placeholder="e.g. 1.2x2.4m"
                          value={row.ukuran_spesifikasi}
                          onChange={(e) => updateMaterialRow(row.id, 'ukuran_spesifikasi', e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-1">
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Qty</label>
                        <input
                          type="number"
                          min="1"
                          value={row.jumlah}
                          onChange={(e) => updateMaterialRow(row.id, 'jumlah', Number(e.target.value))}
                          className="w-full p-2 rounded-lg border border-slate-200 text-xs text-center font-bold"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-1">
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Satuan</label>
                        <input
                          type="text"
                          value={row.satuan}
                          onChange={(e) => updateMaterialRow(row.id, 'satuan', e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-200 text-xs text-center"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Harga Satuan (Rp)</label>
                        <input
                          type="number"
                          min="0"
                          value={row.harga_satuan}
                          onChange={(e) => updateMaterialRow(row.id, 'harga_satuan', Number(e.target.value))}
                          className="w-full p-2 rounded-lg border border-slate-200 text-xs text-right font-semibold"
                        />
                      </div>

                      <div className="col-span-10 sm:col-span-1 text-right hidden sm:block">
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Aksi</label>
                        <button
                          type="button"
                          onClick={() => removeMaterialRow(row.id)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 cursor-pointer"
                          title="Hapus item ini"
                        >
                          <Trash2 className="w-4 h-4 mx-auto" />
                        </button>
                      </div>

                      <div className="col-span-12 flex items-center justify-between pt-1 border-t border-slate-100 text-[11px]">
                        <span className="text-slate-500">
                          HPP Item: <strong className="text-slate-900">{formatRupiah(row.total)}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => removeMaterialRow(row.id)}
                          className="sm:hidden text-rose-600 font-bold text-xs cursor-pointer"
                        >
                          Hapus Item
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="text-right text-xs font-bold text-slate-800 pt-1">
                  Subtotal Material: <span className="text-blue-700 text-sm font-black">{formatRupiah(totalBiayaMaterial)}</span>
                </div>
              </div>

              {/* SECTION 2: RINCIAN JASA & UPAH */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-emerald-600" />
                    <span className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                      2. List Jasa & Upah Pekerjaan ({jasaRows.length} Item):
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1">
                      <select
                        value={selectedVendorPick}
                        onChange={(e) => setSelectedVendorPick(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-xs bg-white max-w-[220px]"
                      >
                        <option value="">-- Ambil dari Vendor --</option>
                        {vendorList
                          .filter((v) => v.status === 'Aktif')
                          .map((v) => (
                            <option key={v.kode_vendor} value={v.kode_vendor}>
                              [{v.kode_vendor}] {v.nama_jasa} ({formatRupiah(v.harga)})
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        onClick={addJasaFromVendor}
                        disabled={!selectedVendorPick}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 disabled:bg-slate-300 text-white text-xs font-bold cursor-pointer"
                      >
                        + Pilih
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={addJasaRow}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer flex items-center gap-1 shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Manual
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {jasaRows.map((jasa) => (
                    <div key={jasa.id} className="grid grid-cols-12 gap-2 p-2.5 bg-white rounded-xl border border-slate-200 items-center">
                      <div className="col-span-12 sm:col-span-4">
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Nama Jasa / Pekerjaan</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Jasa Pengelasan Rangka"
                          value={jasa.nama_jasa}
                          onChange={(e) => updateJasaRow(jasa.id, 'nama_jasa', e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-200 text-xs font-semibold"
                        />
                      </div>

                      <div className="col-span-12 sm:col-span-5">
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Rincian / Lingkup Kerja</label>
                        <input
                          type="text"
                          placeholder="Keterangan pekerjaan teknisi"
                          value={jasa.rincian_pekerjaan}
                          onChange={(e) => updateJasaRow(jasa.id, 'rincian_pekerjaan', e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>

                      <div className="col-span-10 sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">HPP Jasa (Rp)</label>
                        <input
                          type="number"
                          min="0"
                          value={jasa.biaya_jasa}
                          onChange={(e) => updateJasaRow(jasa.id, 'biaya_jasa', Number(e.target.value))}
                          className="w-full p-2 rounded-lg border border-slate-200 text-xs text-right font-bold text-emerald-800"
                        />
                      </div>

                      <div className="col-span-2 sm:col-span-1 text-center">
                        <label className="block text-[10px] text-transparent mb-0.5">Aksi</label>
                        <button
                          type="button"
                          onClick={() => removeJasaRow(jasa.id)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 cursor-pointer"
                          title="Hapus jasa ini"
                        >
                          <Trash2 className="w-4 h-4 mx-auto" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="text-right text-xs font-bold text-slate-800 pt-1">
                  Subtotal Jasa: <span className="text-emerald-700 text-sm font-black">{formatRupiah(totalBiayaJasa)}</span>
                </div>
              </div>

              {/* SECTION 3: OVERHEAD, SRUT & MARGIN */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Overhead Workshop (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={biayaOverhead}
                    onChange={(e) => setBiayaOverhead(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pengurusan Dokumen SRUT (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={biayaSrut}
                    onChange={(e) => setBiayaSrut(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Margin Laba (%)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={marginPersen}
                    onChange={(e) => setMarginPersen(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-black text-blue-700 bg-white"
                  />
                </div>
              </div>

              {/* Total Calculation Display Card */}
              <div className="p-4 bg-slate-900 text-white rounded-xl flex flex-col sm:flex-row justify-between items-center gap-3">
                <div>
                  <p className="text-xs text-slate-400">Total HPP Unit (Material + Jasa + Overhead + SRUT):</p>
                  <p className="text-lg font-black text-slate-100">{formatRupiah(totalHPP)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-blue-400 font-semibold">Rekomendasi Harga Jual (+{marginPersen}%):</p>
                  <p className="text-xl font-black text-white">{formatRupiah(rekomendasiHargaJual)}</p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  {isSaving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan Unit' : 'Simpan Unit HPP'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Unit */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-black text-slate-900">Hapus Unit HPP?</h3>
            <p className="text-xs text-slate-600">
              Apakah Anda yakin ingin menghapus unit HPP <strong>{confirmDeleteId}</strong> beserta daftar itemnya?
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  deleteHPP(confirmDeleteId);
                  setConfirmDeleteId(null);
                  if (selectedUnitFilter === confirmDeleteId) setSelectedUnitFilter('Semua');
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Ya, Hapus Unit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
