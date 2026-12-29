import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Boxes, 
  Plus, 
  MinusCircle, 
  Search, 
  History, 
  PackagePlus,
  Layers,
  Loader2,
  Tags,
  PencilLine,
  Trash2,
  Merge
} from 'lucide-react';
import type { StokItem } from '../types';
import { FILTER_SEMUA_STOK, FILTER_SEMUA_PROJECT, FILTER_TANPA_PROJECT } from '../types';
import {
  formatDateClean,
  formatRupiah,
  getTodayDateString,
  sortList,
  singkatNamaMaterial,
  buatPetaKodeInduk,
  hitungKodePemakaian,
  pilihMaterialUtama,
  type SortOrder
} from '../services/utils';
import { SortControl } from '../components/SortControl';
import { APP_CONFIG } from '../config';

export const StokPage: React.FC = () => {
  const {
    stokList,
    mutasiList,
    hppList,
    addOrUpdateStok,
    updateHargaMaterial,
    deleteStokItem,
    gabungMaterialKembar,
    recordMutasi,
    currentAdmin,
    isSaving,
    notify
  } = useApp();

  const [activeTab, setActiveTab] = useState<'daftar' | 'mutasi'>('daftar');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedKategori, setSelectedKategori] = useState<string>('Semua');
  const [selectedProyek, setSelectedProyek] = useState<string>(FILTER_SEMUA_STOK);
  const [stokSortBy, setStokSortBy] = useState<string>('kode_barang');
  const [stokSortOrder, setStokSortOrder] = useState<SortOrder>('asc');
  const [mutasiSortBy, setMutasiSortBy] = useState<string>('tanggal');
  const [mutasiSortOrder, setMutasiSortOrder] = useState<SortOrder>('desc');

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isMutasiModalOpen, setIsMutasiModalOpen] = useState(false);

  // Form State: Add/Edit Item
  const [formData, setFormData] = useState<Partial<StokItem>>({
    kode_barang: '',
    kode_induk: '',
    kode_proyek: '',
    nama_barang: '',
    kategori: 'Plat',
    spesifikasi: '',
    satuan: 'Lembar',
    stok_masuk: 0,
    terpakai: 0,
    harga_satuan: 0,
    lokasi_gudang: 'Gudang Karoseri A'
  });

  // Form State: Update Harga Material
  const [hargaTarget, setHargaTarget] = useState<StokItem | null>(null);
  const [hargaBaru, setHargaBaru] = useState<number>(0);

  // Konfirmasi hapus material
  const [hapusTarget, setHapusTarget] = useState<StokItem | null>(null);

  // Konfirmasi gabung material bernama sama
  const [konfirmasiGabung, setKonfirmasiGabung] = useState(false);

  // Form State: Record Usage / In
  const [mutasiForm, setMutasiForm] = useState({
    kode_barang: '',
    jenis_mutasi: 'Terpakai' as 'Masuk' | 'Terpakai' | 'Keluar',
    jumlah: 1,
    keterangan: '',
    pj_admin: currentAdmin.name
  });

  /**
   * Daftar project untuk dropdown & filter.
   * Sumber utama: project di menu HPP Produksi. Ditambah project yang
   * terlanjur dipakai di stok (misal hasil sinkron Google Sheets) agar
   * tidak ada material yang kehilangan label project-nya.
   */
  const projectOptions = useMemo(
    () => hppList.map((h) => ({ kode: h.id_proyek, nama: h.nama_proyek })),
    [hppList]
  );

  // Kode induk dihitung ulang dari nama material, bukan dibaca dari data
  // tersimpan, supaya aturan singkatan terbaru langsung berlaku.
  const petaInduk = useMemo(() => buatPetaKodeInduk(stokList), [stokList]);
  const indukDari = (kodeBarang: string) => petaInduk.get(kodeBarang) || kodeBarang;

  /**
   * Pemakaian tiap material: kode_barang -> daftar project yang memakainya
   * beserta jumlah dan nomor pemakaiannya. Diambil langsung dari HPP.
   */
  const pemakaianMaterial = useMemo(() => {
    const map = new Map<
      string,
      { kode: string; nama: string; jumlah: number; kodeAlokasi: string }[]
    >();
    hppList.forEach((h) => {
      (h.material_rows || []).forEach((r) => {
        const kodeBarang = (r.kode_barang || '').trim();
        if (!kodeBarang) return;
        const daftar = map.get(kodeBarang) || [];
        const ada = daftar.find((x) => x.kode === h.id_proyek);
        if (ada) {
          ada.jumlah += Number(r.jumlah) || 0;
        } else {
          daftar.push({
            kode: h.id_proyek,
            nama: h.nama_proyek,
            jumlah: Number(r.jumlah) || 0,
            kodeAlokasi: ''
          });
        }
        map.set(kodeBarang, daftar);
      });
    });

    // Nomor pemakaian berjalan per keluarga material, jadi ukuran berbeda
    // dalam satu keluarga melanjutkan nomor yang sama.
    const pasangan: { kodeBarang: string; kodeProyek: string }[] = [];
    map.forEach((daftar, kodeBarang) => {
      daftar.forEach((pr) => pasangan.push({ kodeBarang, kodeProyek: pr.kode }));
    });

    const petaPemakaian = hitungKodePemakaian(pasangan, petaInduk);
    map.forEach((daftar, kodeBarang) => {
      daftar.sort((a, b) => a.kode.localeCompare(b.kode, 'id-ID', { numeric: true }));
      daftar.forEach((pr) => {
        pr.kodeAlokasi = petaPemakaian.get(`${kodeBarang}|${pr.kode}`) || '';
      });
    });

    return map;
  }, [hppList, petaInduk]);

  const dipakaiOleh = (kodeBarang: string) => pemakaianMaterial.get(kodeBarang) || [];

  const countMaterialProyek = (kodeProyek: string) =>
    stokList.filter((st) => dipakaiOleh(st.kode_barang).some((pr) => pr.kode === kodeProyek))
      .length;

  const modeSemuaProject = selectedProyek === FILTER_SEMUA_PROJECT;
  const modeProject =
    selectedProyek !== FILTER_SEMUA_STOK && selectedProyek !== FILTER_TANPA_PROJECT;

  const matchesSelectedProyek = (kodeBarang: string | undefined) => {
    const daftar = dipakaiOleh(kodeBarang || '');
    if (selectedProyek === FILTER_SEMUA_STOK) return true;
    if (selectedProyek === FILTER_SEMUA_PROJECT) return daftar.length > 0;
    if (selectedProyek === FILTER_TANPA_PROJECT) return daftar.length === 0;
    return daftar.some((pr) => pr.kode === selectedProyek);
  };

  const filteredStok = stokList.filter(item => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = item.nama_barang.toLowerCase().includes(term) ||
                          item.kode_barang.toLowerCase().includes(term) ||
                          indukDari(item.kode_barang).toLowerCase().includes(term) ||
                          (item.nama_proyek || '').toLowerCase().includes(term) ||
                          (item.kode_proyek || '').toLowerCase().includes(term) ||
                          item.spesifikasi.toLowerCase().includes(term);
    const matchesCat = selectedKategori === 'Semua' || item.kategori === selectedKategori;
    return matchesSearch && matchesCat && matchesSelectedProyek(item.kode_barang);
  });

  const sortedStok = sortList(
    filteredStok,
    (item) => {
      switch (stokSortBy) {
        case 'kode_barang': return item.kode_barang;
        case 'nama_barang': return item.nama_barang;
        case 'sisa_barang': return Number(item.sisa_barang) || 0;
        case 'harga_satuan': return Number(item.harga_satuan) || 0;
        case 'total_nilai': return (Number(item.sisa_barang) || 0) * (Number(item.harga_satuan) || 0);
        case 'updated_at': return item.updated_at;
        case 'nama_proyek': {
          const pr = dipakaiOleh(item.kode_barang);
          return `${pr.length > 0 ? pr[0].nama : 'zzz Belum dipakai'}-${item.kode_barang}`;
        }
        default: return item.kode_barang;
      }
    },
    stokSortOrder
  );

  const filteredMutasi = mutasiList.filter((m) => matchesSelectedProyek(m.kode_barang));

  const sortedMutasi = sortList(
    filteredMutasi,
    (m) => {
      switch (mutasiSortBy) {
        case 'tanggal': return `${formatDateClean(m.tanggal)}-${m.id}`;
        case 'id': return m.id;
        case 'nama_barang': return m.nama_barang;
        case 'jumlah': return Number(m.jumlah) || 0;
        default: return `${formatDateClean(m.tanggal)}-${m.id}`;
      }
    },
    mutasiSortOrder
  );

  const categories = ['Semua', 'Plat', 'Besi', 'Interior', 'Komponen', 'Alat Medis', 'Elektrikal'];

  // Mode "Semua Project": material dikelompokkan per project
  const grupProject = useMemo(() => {
    if (!modeSemuaProject) return [];
    return projectOptions
      .map((pr) => {
        const items = sortedStok.filter((st) =>
          (pemakaianMaterial.get(st.kode_barang) || []).some((x) => x.kode === pr.kode)
        );
        return {
          ...pr,
          items,
          total: items.reduce((acc, st) => {
            const pakai = (pemakaianMaterial.get(st.kode_barang) || []).find(
              (x) => x.kode === pr.kode
            );
            return acc + (pakai?.jumlah || 0) * Number(st.harga_satuan);
          }, 0)
        };
      })
      .filter((g) => g.items.length > 0);
  }, [modeSemuaProject, projectOptions, sortedStok, pemakaianMaterial]);

  const jumlahTampil = modeSemuaProject
    ? grupProject.reduce((acc, g) => acc + g.items.length, 0)
    : sortedStok.length;

  // Material dengan nama sama persis, kandidat untuk digabung
  const grupKembar = useMemo(() => {
    const grup = new Map<string, StokItem[]>();
    stokList.forEach((st) => {
      const kunci = (st.nama_barang || '').trim().toLowerCase();
      if (!kunci) return;
      grup.set(kunci, [...(grup.get(kunci) || []), st]);
    });
    return Array.from(grup.values()).filter((g) => g.length > 1);
  }, [stokList]);

  const jumlahTanpaProject = stokList.filter((st) => dipakaiOleh(st.kode_barang).length === 0).length;
  const jumlahBerproject = stokList.length - jumlahTanpaProject;

  const handleSubmitNewItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nama_barang) return;

    const kodeBarang = (formData.kode_barang || '').trim().toUpperCase();
    if (!kodeBarang) {
      notify('Kode barang wajib diisi.', 'error');
      return;
    }

    if (stokList.some((st) => st.kode_barang === kodeBarang)) {
      notify(`Kode material ${kodeBarang} sudah dipakai. Gunakan kode lain.`, 'error');
      return;
    }

    const hargaAwal = Number(formData.harga_satuan) || 0;
    const sisa = (Number(formData.stok_masuk) || 0) - (Number(formData.terpakai) || 0);

    await addOrUpdateStok({
      kode_barang: kodeBarang,
      kode_induk: singkatNamaMaterial(formData.nama_barang),
      nama_barang: formData.nama_barang,
      kategori: formData.kategori || 'Plat',
      spesifikasi: formData.spesifikasi || '',
      satuan: formData.satuan || 'Lembar',
      stok_masuk: Number(formData.stok_masuk) || 0,
      terpakai: Number(formData.terpakai) || 0,
      sisa_barang: sisa,
      harga_satuan: hargaAwal,
      lokasi_gudang: formData.lokasi_gudang || 'Gudang Karoseri',
      status_stok: sisa <= 5 ? 'Kritis' : sisa <= 15 ? 'Menipis' : 'Aman',
      updated_at: new Date().toISOString().split('T')[0]
    });

    setIsAddModalOpen(false);
    setFormData({
      kode_barang: '',
      kode_induk: '',
      kode_proyek: '',
      nama_barang: '',
      kategori: 'Plat',
      spesifikasi: '',
      satuan: 'Lembar',
      stok_masuk: 0,
      terpakai: 0,
      harga_satuan: 0,
      lokasi_gudang: 'Gudang Karoseri A'
    });
  };

  const handleOpenHargaModal = (item: StokItem) => {
    setHargaTarget(item);
    setHargaBaru(Number(item.harga_satuan) || 0);
  };

  const handleGabungKembar = async () => {
    await gabungMaterialKembar();
    setKonfirmasiGabung(false);
  };

  const handleHapusMaterial = async () => {
    if (!hapusTarget) return;
    await deleteStokItem(hapusTarget.kode_barang);
    setHapusTarget(null);
  };

  const handleSubmitHarga = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hargaTarget) return;
    await updateHargaMaterial(hargaTarget.kode_barang, Number(hargaBaru) || 0);
    setHargaTarget(null);
  };

  const handleOpenMutasiModal = (item?: StokItem, defaultType: 'Masuk' | 'Terpakai' = 'Terpakai') => {
    const targetItem = item || stokList[0];
    setMutasiForm({
      kode_barang: targetItem ? targetItem.kode_barang : '',
      jenis_mutasi: defaultType,
      jumlah: 1,
      keterangan: '',
      pj_admin: currentAdmin.name
    });
    setIsMutasiModalOpen(true);
  };

  const handleSubmitMutasi = async (e: React.FormEvent) => {
    e.preventDefault();
    const item = stokList.find(s => s.kode_barang === mutasiForm.kode_barang);
    if (!item) return;

    await recordMutasi({
      tanggal: getTodayDateString(),
      kode_barang: mutasiForm.kode_barang,
      nama_barang: item.nama_barang,
      kode_proyek: item.kode_proyek || '',
      nama_proyek: item.nama_proyek || '',
      jenis_mutasi: mutasiForm.jenis_mutasi,
      jumlah: Number(mutasiForm.jumlah),
      keterangan: mutasiForm.keterangan || (mutasiForm.jenis_mutasi === 'Masuk' ? 'Restock bahan' : 'Pemakaian pengerjaan karoseri'),
      pj_admin: currentAdmin.name
    });

    setIsMutasiModalOpen(false);
  };

  const renderBarisStok = (item: StokItem) => {
    const totalNilai = Number(item.sisa_barang) * Number(item.harga_satuan);
    return (
      <tr key={item.kode_barang} className="hover:bg-slate-50 transition">
        <td className="py-3.5 px-4 font-mono font-black text-slate-800">
          {item.kode_barang}
          {indukDari(item.kode_barang) !== item.kode_barang && (
            <span className="block text-[11px] font-bold text-slate-400">
              induk: {indukDari(item.kode_barang)}
            </span>
          )}
        </td>
        <td className="py-3.5 px-4 font-bold text-slate-900 text-sm">
          {item.nama_barang}
        </td>
        <td className="py-3.5 px-4">
          {dipakaiOleh(item.kode_barang).length > 0 ? (
            <div className="space-y-1">
              {dipakaiOleh(item.kode_barang).map((pr) => (
                <div key={pr.kode}>
                  <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 text-[11px] font-black border border-emerald-300">
                    {pr.nama} &middot; {pr.jumlah} {item.satuan}
                  </span>
                  {pr.kodeAlokasi && (
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5">{pr.kodeAlokasi}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-bold border border-slate-300">
              Belum dipakai
            </span>
          )}
        </td>
        <td className="py-3.5 px-4">
          <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[11px] font-bold border border-slate-300 mb-0.5">
            {item.kategori}
          </span>
          <p className="text-xs text-slate-600 font-medium">{item.spesifikasi}</p>
        </td>
        <td className="py-3.5 px-3 text-center font-bold text-slate-800">
          {item.stok_masuk} {item.satuan}
        </td>
        <td className="py-3.5 px-3 text-center font-black text-amber-700">
          {item.terpakai} {item.satuan}
        </td>
        <td className="py-3.5 px-3 text-center">
          <span className="text-base font-black text-slate-950">
            {item.sisa_barang}
          </span>{' '}
          <span className="text-xs text-slate-600 font-bold">{item.satuan}</span>
        </td>
        <td className="py-3.5 px-4 text-right font-medium text-slate-800">
          <div className="flex items-center justify-end gap-1.5">
            <span>{formatRupiah(item.harga_satuan)}</span>
            <button
              onClick={() => handleOpenHargaModal(item)}
              className="p-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 transition cursor-pointer"
              title="Ubah harga satuan material ini"
            >
              <PencilLine className="w-3.5 h-3.5" />
            </button>
          </div>
          {item.harga_updated_at && (
            <span className="block text-[10px] font-semibold text-slate-400 mt-0.5">
              diubah {item.harga_updated_at}
              {item.harga_updated_by ? ` - ${item.harga_updated_by}` : ''}
            </span>
          )}
        </td>
        <td className="py-3.5 px-4 text-right font-black text-slate-950">
          {formatRupiah(totalNilai)}
        </td>
        <td className="py-3.5 px-3 text-center">
          <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-black border ${
            item.status_stok === 'Aman'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : item.status_stok === 'Menipis'
              ? 'bg-amber-50 border-amber-300 text-amber-900'
              : 'bg-red-50 border-red-300 text-red-800'
          }`}>
            {item.status_stok}
          </span>
        </td>
        <td className="py-3.5 px-4 text-center">
          <div className="flex items-center justify-center gap-1.5">
            <button
              onClick={() => handleOpenMutasiModal(item, 'Terpakai')}
              className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-black border border-amber-300 transition cursor-pointer"
              title="Catat Terpakai di Bengkel"
            >
              - PAKAI
            </button>
            <button
              onClick={() => handleOpenMutasiModal(item, 'Masuk')}
              className="px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-black border border-emerald-300 transition cursor-pointer"
              title="Catat Stok Masuk Baru"
            >
              + MASUK
            </button>
            <button
              onClick={() => setHapusTarget(item)}
              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-800 border border-red-300 transition cursor-pointer"
              title="Hapus material ini"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-slate-300">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Boxes className="w-6 h-6 text-emerald-700" />
            Stok Material Karoseri (Masuk, Terpakai & Sisa)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Pengelolaan bahan baku karoseri (Plat SS, Besi Hollow, Plat Bordes & Perlengkapan) • {APP_CONFIG.COMPANY_NAME}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleOpenMutasiModal(undefined, 'Terpakai')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-black shadow-sm transition cursor-pointer"
          >
            <MinusCircle className="w-4 h-4 text-amber-400" />
            CATAT PEMAKAIAN BAHAN
          </button>

          {grupKembar.length > 0 && (
            <button
              onClick={() => setKonfirmasiGabung(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black shadow-sm transition cursor-pointer"
              title="Gabungkan material yang namanya sama"
            >
              <Merge className="w-4 h-4" />
              GABUNG KEMBAR ({grupKembar.length})
            </button>
          )}

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black shadow-md transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            TAMBAH MATERIAL BARU
          </button>
        </div>
      </div>

      {/* Switcher Tabs */}
      <div className="flex border-b-2 border-slate-300 gap-6 text-xs font-black">
        <button
          onClick={() => setActiveTab('daftar')}
          className={`pb-3 flex items-center gap-2 border-b-4 transition cursor-pointer ${
            activeTab === 'daftar'
              ? 'border-blue-700 text-blue-800 font-black'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          Daftar Stok & Sisa Material Gudang ({stokList.length})
        </button>
        <button
          onClick={() => setActiveTab('mutasi')}
          className={`pb-3 flex items-center gap-2 border-b-4 transition cursor-pointer ${
            activeTab === 'mutasi'
              ? 'border-blue-700 text-blue-800 font-black'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <History className="w-4 h-4" />
          Riwayat Mutasi Masuk / Keluar ({mutasiList.length})
        </button>
      </div>

      {activeTab === 'daftar' && (
        <div className="space-y-4">
          
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border-2 border-slate-300 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari kode, nama material, ukuran..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl border-2 border-slate-300 text-xs font-bold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedKategori(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer border-2 ${
                      selectedKategori === cat
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter per Project / Unit Karoseri */}
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <div className="flex items-center gap-2 text-xs font-black text-slate-700 uppercase tracking-wider">
                <Tags className="w-4 h-4 text-blue-700" />
                Filter Material per Project / Unit
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setSelectedProyek(FILTER_SEMUA_STOK)}
                  title="Seluruh material yang pernah diinput"
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer border-2 ${
                    selectedProyek === FILTER_SEMUA_STOK
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  Stok Umum ({stokList.length})
                </button>

                <button
                  onClick={() => setSelectedProyek(FILTER_TANPA_PROJECT)}
                  title="Material yang belum dipakai project manapun"
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer border-2 ${
                    selectedProyek === FILTER_TANPA_PROJECT
                      ? 'bg-amber-700 border-amber-700 text-white'
                      : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  Belum Dipakai ({jumlahTanpaProject})
                </button>

                {/* Pilihan project dijadikan dropdown agar tidak meluber saat project banyak */}
                <select
                  value={modeProject ? selectedProyek : ''}
                  onChange={(e) => {
                    if (e.target.value) setSelectedProyek(e.target.value);
                  }}
                  title="Pilih semua project atau satu project tertentu"
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border-2 max-w-[260px] ${
                    modeProject
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <option value="" className="bg-white text-slate-800">
                    Pilih Project / Unit...
                  </option>
                  <option value={FILTER_SEMUA_PROJECT} className="bg-white text-slate-800">
                    Semua Project ({jumlahBerproject})
                  </option>
                  {projectOptions.map((pr) => (
                    <option key={pr.kode} value={pr.kode} className="bg-white text-slate-800">
                      {pr.nama} ({countMaterialProyek(pr.kode)})
                    </option>
                  ))}
                </select>

                {modeProject && (
                  <button
                    onClick={() => setSelectedProyek(FILTER_SEMUA_STOK)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold border-2 border-slate-300 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
                    title="Kembali ke seluruh material"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <SortControl
                sortBy={stokSortBy}
                onSortByChange={setStokSortBy}
                sortOrder={stokSortOrder}
                onSortOrderChange={setStokSortOrder}
                options={[
                  { value: 'kode_barang', label: 'Kode Material' },
                  { value: 'nama_barang', label: 'Nama Material' },
                  { value: 'nama_proyek', label: 'Project / Unit' },
                  { value: 'sisa_barang', label: 'Sisa Stok' },
                  { value: 'harga_satuan', label: 'Harga Satuan' },
                  { value: 'total_nilai', label: 'Total Nilai' },
                  { value: 'updated_at', label: 'Terakhir Update' }
                ]}
                ascLabel="Asc ↑"
                descLabel="Desc ↓"
              />
              <span className="text-xs font-semibold text-slate-500">
                Menampilkan {jumlahTampil} Material
                {modeSemuaProject ? ` dalam ${grupProject.length} project` : ''}
              </span>
            </div>
          </div>

          {/* Stok Table */}
          <div className="bg-white rounded-2xl border-2 border-slate-300 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white border-b border-slate-900 font-bold">
                    <th className="py-3 px-4">Kode</th>
                    <th className="py-3 px-4">Nama Material</th>
                    <th className="py-3 px-4">Project / Unit</th>
                    <th className="py-3 px-4">Kategori & Spesifikasi</th>
                    <th className="py-3 px-3 text-center">Masuk</th>
                    <th className="py-3 px-3 text-center">Terpakai</th>
                    <th className="py-3 px-3 text-center">Sisa Stok</th>
                    <th className="py-3 px-4 text-right">Harga Satuan</th>
                    <th className="py-3 px-4 text-right">Total Nilai</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Aksi Cepat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {jumlahTampil === 0 && (
                    <tr>
                      <td colSpan={11} className="py-10 px-4 text-center">
                        <p className="text-sm font-black text-slate-700">
                          Belum ada material untuk filter ini.
                        </p>
                        <p className="text-xs font-semibold text-slate-500 mt-1">
                          {selectedProyek !== FILTER_SEMUA_STOK &&
                          selectedProyek !== FILTER_TANPA_PROJECT
                            ? 'Isi material pada unit di menu HPP Produksi, atau tambah material di sini lalu pilih project-nya.'
                            : 'Coba ubah kata kunci pencarian, kategori, atau filter project.'}
                        </p>
                      </td>
                    </tr>
                  )}
                  {modeSemuaProject
                    ? grupProject.map((g) => (
                        <React.Fragment key={g.kode}>
                          <tr className="bg-slate-100 border-y-2 border-slate-300">
                            <td colSpan={11} className="py-2.5 px-4">
                              <span className="text-xs font-black text-slate-900">{g.nama}</span>
                              <span className="ml-2 text-[11px] font-mono text-slate-500">{g.kode}</span>
                              <span className="ml-2 text-[11px] font-bold text-slate-600">
                                {g.items.length} material &middot; {formatRupiah(g.total)}
                              </span>
                            </td>
                          </tr>
                          {g.items.map(renderBarisStok)}
                        </React.Fragment>
                      ))
                    : sortedStok.map(renderBarisStok)}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Riwayat Mutasi */}
      {activeTab === 'mutasi' && (
        <div className="bg-white rounded-2xl border-2 border-slate-300 shadow-sm overflow-hidden">
          <div className="p-4 border-b-2 border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold text-slate-800">
            <span>Buku Catatan Keluar / Masuk Material Gudang ({sortedMutasi.length})</span>
            <SortControl
              sortBy={mutasiSortBy}
              onSortByChange={setMutasiSortBy}
              sortOrder={mutasiSortOrder}
              onSortOrderChange={setMutasiSortOrder}
              options={[
                { value: 'tanggal', label: 'Tanggal & ID' },
                { value: 'id', label: 'ID Mutasi' },
                { value: 'nama_barang', label: 'Nama Material' },
                { value: 'jumlah', label: 'Jumlah' }
              ]}
              ascLabel="Terlama (Asc ↑)"
              descLabel="Terbaru (Desc ↓)"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-bold">
                  <th className="py-3 px-4">ID Mutasi</th>
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Barang / Kode</th>
                  <th className="py-3 px-4">Project / Unit</th>
                  <th className="py-3 px-3 text-center">Jenis</th>
                  <th className="py-3 px-3 text-center">Jumlah</th>
                  <th className="py-3 px-4">Keperluan Karoseri</th>
                  <th className="py-3 px-4">Petugas Gudang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium">
                {sortedMutasi.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 px-4 text-center">
                      <p className="text-sm font-black text-slate-700">
                        Belum ada mutasi untuk filter project ini.
                      </p>
                    </td>
                  </tr>
                )}
                {sortedMutasi.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">{m.id}</td>
                    <td className="py-3 px-4 text-slate-900 font-mono text-xs">{formatDateClean(m.tanggal)}</td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{m.nama_barang}</p>
                      <p className="text-[11px] font-mono text-slate-500">{m.kode_barang}</p>
                    </td>
                    <td className="py-3 px-4">
                      {m.kode_proyek ? (
                        <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 text-[11px] font-black border border-emerald-300">
                          {m.nama_proyek || m.kode_proyek}
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold text-slate-400">Stok Umum</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-black border ${
                        m.jenis_mutasi === 'Masuk' ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-amber-50 border-amber-300 text-amber-900'
                      }`}>
                        {m.jenis_mutasi}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-black text-slate-900 text-sm">
                      {m.jumlah}
                    </td>
                    <td className="py-3 px-4 text-slate-800">{m.keterangan}</td>
                    <td className="py-3 px-4 font-bold text-slate-700">{m.pj_admin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Tambah Material */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in fade-in border-2 border-slate-400 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
              <PackagePlus className="w-5 h-5 text-emerald-700" />
              Tambah Material Karoseri Baru
            </h3>

            <form onSubmit={handleSubmitNewItem} className="space-y-4 text-xs font-bold">
              <div className="p-3 rounded-xl bg-blue-50 border-2 border-blue-200">
                <label className="block text-slate-700 mb-1 flex items-center gap-1.5">
                  <Tags className="w-3.5 h-3.5 text-blue-700" />
                  Kode Barang *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: PLT-SS03 / MED-05"
                  value={formData.kode_barang}
                  onChange={(e) => setFormData({ ...formData, kode_barang: e.target.value })}
                  className="w-full p-2.5 rounded-xl border-2 border-slate-300 font-mono uppercase bg-white"
                />
                <p className="text-[11px] font-semibold text-slate-500 mt-1">
                  Ini daftar induk material gudang. Pemakaian per project diatur
                  dari menu HPP Produksi, bukan di sini.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Kategori *</label>
                  <select
                    value={formData.kategori}
                    onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                  >
                    <option value="Plat">Plat (Stainless Steel / Bordes)</option>
                    <option value="Besi">Besi (Hollow Rangka / Siku)</option>
                    <option value="Interior">Interior (Polywood / Vinyl Medis)</option>
                    <option value="Alat Medis">Alat Medis (Stretcher / Tabung O2)</option>
                    <option value="Elektrikal">Elektrikal (Lampu Strobo / Sirine)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Nama Barang *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Plat Stainless Steel 304 Tebal 1.2mm"
                  value={formData.nama_barang}
                  onChange={(e) => setFormData({ ...formData, nama_barang: e.target.value })}
                  className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Spesifikasi Detail (Ukuran, Dimensi)</label>
                <input
                  type="text"
                  placeholder="Contoh: 1.2 x 2.4 m x 1.2 mm Hairline"
                  value={formData.spesifikasi}
                  onChange={(e) => setFormData({ ...formData, spesifikasi: e.target.value })}
                  className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Satuan</label>
                  <select
                    value={formData.satuan}
                    onChange={(e) => setFormData({ ...formData, satuan: e.target.value })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                  >
                    <option value="Lembar">Lembar</option>
                    <option value="Batang">Batang</option>
                    <option value="Unit">Unit</option>
                    <option value="Set">Set</option>
                    <option value="Meter">Meter</option>
                    <option value="Pcs">Pcs</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 mb-1">Stok Masuk</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.stok_masuk}
                    onChange={(e) => setFormData({ ...formData, stok_masuk: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300 text-center"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1">Terpakai</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.terpakai}
                    onChange={(e) => setFormData({ ...formData, terpakai: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300 text-center"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Harga Beli Satuan (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.harga_satuan}
                    onChange={(e) => setFormData({ ...formData, harga_satuan: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300 font-black text-blue-900"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1">Lokasi Rak Gudang</label>
                  <input
                    type="text"
                    value={formData.lokasi_gudang}
                    onChange={(e) => setFormData({ ...formData, lokasi_gudang: e.target.value })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border-2 border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:bg-emerald-400 text-white font-black shadow-md cursor-pointer flex items-center gap-2"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isSaving ? 'MENYIMPAN...' : 'SIMPAN MATERIAL'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Catat Pemakaian */}
      {isMutasiModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in border-2 border-slate-400">
            <h3 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
              <History className="w-5 h-5 text-amber-700" />
              Catat Pemakaian / Mutasi Bahan
            </h3>

            <form onSubmit={handleSubmitMutasi} className="space-y-4 text-xs font-bold">
              <div>
                <label className="block text-slate-700 mb-1">Pilih Material Karoseri *</label>
                <select
                  value={mutasiForm.kode_barang}
                  onChange={(e) => setMutasiForm({ ...mutasiForm, kode_barang: e.target.value })}
                  className="w-full p-2.5 rounded-xl border-2 border-slate-300 font-bold"
                >
                  <optgroup label="Stok Umum / Gudang">
                    {stokList
                      .filter((st) => !st.kode_proyek)
                      .map((st) => (
                        <option key={st.kode_barang} value={st.kode_barang}>
                          [{st.kode_barang}] {st.nama_barang} (Sisa: {st.sisa_barang} {st.satuan})
                        </option>
                      ))}
                  </optgroup>
                  {projectOptions.map((pr) => {
                    const items = stokList.filter((st) => st.kode_proyek === pr.kode);
                    if (items.length === 0) return null;
                    return (
                      <optgroup key={pr.kode} label={`${pr.nama} (${pr.kode})`}>
                        {items.map((st) => (
                          <option key={st.kode_barang} value={st.kode_barang}>
                            [{st.kode_barang}] {st.nama_barang} (Sisa: {st.sisa_barang} {st.satuan})
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Jenis Mutasi *</label>
                  <select
                    value={mutasiForm.jenis_mutasi}
                    onChange={(e) => setMutasiForm({ ...mutasiForm, jenis_mutasi: e.target.value as any })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                  >
                    <option value="Terpakai">Terpakai di Bengkel</option>
                    <option value="Masuk">Masuk (Beli / Restock)</option>
                    <option value="Keluar">Keluar (Reject / Rusak)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 mb-1">Jumlah *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={mutasiForm.jumlah}
                    onChange={(e) => setMutasiForm({ ...mutasiForm, jumlah: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300 text-center font-black text-sm text-blue-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Keperluan Proyek Karoseri</label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Pemasangan Karoseri Ambulance Wuling EV Pak Gerry"
                  value={mutasiForm.keterangan}
                  onChange={(e) => setMutasiForm({ ...mutasiForm, keterangan: e.target.value })}
                  className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsMutasiModalOpen(false)}
                  className="px-4 py-2 rounded-xl border-2 border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2 rounded-xl bg-amber-700 hover:bg-amber-600 disabled:bg-amber-400 text-white font-black shadow-md cursor-pointer flex items-center gap-2"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isSaving ? 'MENYIMPAN...' : 'SIMPAN MUTASI'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Update Harga Material */}
      {hargaTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in border-2 border-slate-400">
            <h3 className="text-base font-black text-slate-900 mb-1 flex items-center gap-2">
              <PencilLine className="w-5 h-5 text-blue-700" />
              Ubah Harga Satuan Material
            </h3>
            <p className="text-xs font-semibold text-slate-500 mb-4">
              Harga disimpan per project, jadi project lain tidak ikut berubah.
            </p>

            <div className="p-3 rounded-xl bg-slate-50 border-2 border-slate-200 mb-4 space-y-1">
              <p className="text-sm font-black text-slate-900">{hargaTarget.nama_barang}</p>
              <p className="text-[11px] font-mono font-bold text-slate-600">
                {hargaTarget.kode_barang}
                {indukDari(hargaTarget.kode_barang) !== hargaTarget.kode_barang
                  ? ` (induk: ${indukDari(hargaTarget.kode_barang)})`
                  : ''}
              </p>
              <p className="text-[11px] font-bold text-slate-700">
                Project:{' '}
                {hargaTarget.kode_proyek
                  ? `${hargaTarget.nama_proyek || hargaTarget.kode_proyek} (${hargaTarget.kode_proyek})`
                  : 'Stok Umum / Gudang'}
              </p>
            </div>

            <form onSubmit={handleSubmitHarga} className="space-y-4 text-xs font-bold">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Harga Lama</label>
                  <div className="w-full p-2.5 rounded-xl border-2 border-slate-200 bg-slate-100 text-slate-600">
                    {formatRupiah(hargaTarget.harga_satuan)}
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Harga Baru (Rp) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    autoFocus
                    value={hargaBaru}
                    onChange={(e) => setHargaBaru(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300 text-right font-black text-blue-900"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] font-bold text-blue-900">
                Nilai sisa stok jadi{' '}
                {formatRupiah((Number(hargaTarget.sisa_barang) || 0) * (Number(hargaBaru) || 0))}{' '}
                untuk {hargaTarget.sisa_barang} {hargaTarget.satuan}.
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setHargaTarget(null)}
                  className="px-4 py-2 rounded-xl border-2 border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 disabled:bg-blue-400 text-white font-black shadow-md cursor-pointer flex items-center gap-2"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isSaving ? 'MENYIMPAN...' : 'SIMPAN HARGA'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Gabung Material Kembar */}
      {konfirmasiGabung && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in fade-in border-2 border-amber-300 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-black text-slate-900 mb-1 flex items-center gap-2">
              <Merge className="w-5 h-5 text-amber-700" />
              Gabungkan Material Bernama Sama?
            </h3>
            <p className="text-xs font-semibold text-slate-500 mb-4">
              Stok masuk dan terpakai dijumlahkan, harga memakai yang tertinggi.
            </p>

            <div className="space-y-3 mb-4">
              {grupKembar.map((anggota) => {
                const masuk = anggota.reduce((a, x) => a + (Number(x.stok_masuk) || 0), 0);
                const terpakai = anggota.reduce((a, x) => a + (Number(x.terpakai) || 0), 0);
                const harga = Math.max(...anggota.map((x) => Number(x.harga_satuan) || 0));
                const utama = pilihMaterialUtama(anggota);

                return (
                  <div
                    key={utama.kode_barang}
                    className="p-3 rounded-xl bg-slate-50 border-2 border-slate-200 text-xs"
                  >
                    <p className="font-black text-slate-900 mb-1">{utama.nama_barang}</p>
                    <p className="text-[11px] font-mono text-slate-600 mb-2">
                      {anggota
                        .filter((x) => x.kode_barang !== utama.kode_barang)
                        .map((x) => x.kode_barang)
                        .join(' + ')}{' '}
                      &rarr;{' '}
                      <span className="font-black text-emerald-800">{utama.kode_barang}</span>
                    </p>
                    <p className="text-[11px] font-bold text-slate-700">
                      Masuk {masuk} &middot; terpakai {terpakai} &middot; sisa {masuk - terpakai}{' '}
                      {utama.satuan} &middot; harga {formatRupiah(harga)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-[11px] font-bold text-amber-900 mb-4">
              Baris kembar dihapus dari menu Stok dan Google Sheets. Material yang
              dipakai HPP otomatis diarahkan ke baris yang bertahan.
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 text-xs font-bold">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setKonfirmasiGabung(false)}
                className="px-4 py-2 rounded-xl border-2 border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleGabungKembar}
                className="px-6 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:bg-amber-300 text-white font-black shadow-md cursor-pointer flex items-center gap-2"
              >
                {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSaving ? 'MENGGABUNG...' : 'GABUNGKAN'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Material */}
      {hapusTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in border-2 border-red-300">
            <h3 className="text-base font-black text-slate-900 mb-1 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-700" />
              Hapus Material Ini?
            </h3>
            <p className="text-xs font-semibold text-slate-500 mb-4">
              Material dihapus permanen dari menu Stok dan dari Google Sheets.
            </p>

            <div className="p-3 rounded-xl bg-slate-50 border-2 border-slate-200 mb-4 space-y-1">
              <p className="text-sm font-black text-slate-900">{hapusTarget.nama_barang}</p>
              <p className="text-[11px] font-mono font-bold text-slate-600">
                {hapusTarget.kode_barang}
              </p>
              <p className="text-[11px] font-bold text-slate-700">
                Sisa stok: {hapusTarget.sisa_barang} {hapusTarget.satuan}
              </p>
            </div>

            {dipakaiOleh(hapusTarget.kode_barang).length > 0 ? (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-300 text-[11px] font-bold text-red-900 mb-4">
                Masih dipakai di project:{' '}
                {dipakaiOleh(hapusTarget.kode_barang)
                  .map((pr) => pr.nama)
                  .join(', ')}
                . Hapus dulu material ini dari HPP-nya sebelum bisa dihapus.
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-[11px] font-bold text-amber-900 mb-4">
                Material ini tidak dipakai project manapun, jadi aman dihapus.
                Tindakan ini tidak bisa dibatalkan.
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 text-xs font-bold">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setHapusTarget(null)}
                className="px-4 py-2 rounded-xl border-2 border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSaving || dipakaiOleh(hapusTarget.kode_barang).length > 0}
                onClick={handleHapusMaterial}
                className="px-6 py-2 rounded-xl bg-red-700 hover:bg-red-600 disabled:bg-slate-300 text-white font-black shadow-md cursor-pointer flex items-center gap-2"
              >
                {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSaving ? 'MENGHAPUS...' : 'HAPUS MATERIAL'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
