import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  Handshake,
  Plus,
  Search,
  Tags,
  PencilLine,
  Trash2,
  Loader2,
  BadgeCheck
} from 'lucide-react';
import type { VendorItem } from '../types';
import { FILTER_SEMUA_STOK, FILTER_SEMUA_PROJECT, FILTER_TANPA_PROJECT } from '../types';
import { formatRupiah, sortList, type SortOrder } from '../services/utils';
import { SortControl } from '../components/SortControl';
import { APP_CONFIG } from '../config';

export const VendorPage: React.FC = () => {
  const {
    vendorList,
    hppList,
    addOrUpdateVendor,
    updateHargaVendor,
    deleteVendorItem,
    isSaving,
    notify
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedKategori, setSelectedKategori] = useState<string>('Semua');
  const [selectedProyek, setSelectedProyek] = useState<string>(FILTER_SEMUA_STOK);
  const [sortBy, setSortBy] = useState<string>('kode_vendor');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [hargaTarget, setHargaTarget] = useState<VendorItem | null>(null);
  const [hargaBaru, setHargaBaru] = useState<number>(0);
  const [hapusTarget, setHapusTarget] = useState<VendorItem | null>(null);

  const [formData, setFormData] = useState<Partial<VendorItem>>({
    kode_vendor: '',
    nama_jasa: '',
    nama_vendor: '',
    kategori: 'Pengecatan',
    rincian: '',
    harga: 0,
    kontak: '',
    status: 'Aktif'
  });

  const kategoriList = [
    'Semua',
    'Pengecatan',
    'Kelistrikan',
    'Fabrikasi',
    'Interior',
    'Legalitas',
    'Finishing',
    'Jasa Pekerjaan'
  ];

  const projectOptions = useMemo(
    () => hppList.map((h) => ({ kode: h.id_proyek, nama: h.nama_proyek })),
    [hppList]
  );

  /** Vendor dipakai di project mana saja, diambil langsung dari jasa tiap HPP. */
  const pemakaianVendor = useMemo(() => {
    const map = new Map<string, { kode: string; nama: string; biaya: number }[]>();
    hppList.forEach((h) => {
      (h.jasa_rows || []).forEach((r) => {
        const kode = (r.kode_vendor || '').trim();
        if (!kode) return;
        const daftar = map.get(kode) || [];
        const ada = daftar.find((x) => x.kode === h.id_proyek);
        if (ada) {
          ada.biaya += Number(r.biaya_jasa) || 0;
        } else {
          daftar.push({
            kode: h.id_proyek,
            nama: h.nama_proyek,
            biaya: Number(r.biaya_jasa) || 0
          });
        }
        map.set(kode, daftar);
      });
    });
    map.forEach((daftar) =>
      daftar.sort((a, b) => a.kode.localeCompare(b.kode, 'id-ID', { numeric: true }))
    );
    return map;
  }, [hppList]);

  const dipakaiOleh = (kodeVendor: string) => pemakaianVendor.get(kodeVendor) || [];

  const modeSemuaProject = selectedProyek === FILTER_SEMUA_PROJECT;
  const modeProject =
    selectedProyek !== FILTER_SEMUA_STOK && selectedProyek !== FILTER_TANPA_PROJECT;

  const cocokProyek = (kodeVendor: string) => {
    const daftar = dipakaiOleh(kodeVendor);
    if (selectedProyek === FILTER_SEMUA_STOK) return true;
    if (selectedProyek === FILTER_SEMUA_PROJECT) return daftar.length > 0;
    if (selectedProyek === FILTER_TANPA_PROJECT) return daftar.length === 0;
    return daftar.some((pr) => pr.kode === selectedProyek);
  };

  const filtered = vendorList.filter((v) => {
    const term = searchTerm.toLowerCase();
    const cocokCari =
      v.nama_jasa.toLowerCase().includes(term) ||
      v.nama_vendor.toLowerCase().includes(term) ||
      v.kode_vendor.toLowerCase().includes(term) ||
      (v.rincian || '').toLowerCase().includes(term);
    const cocokKategori = selectedKategori === 'Semua' || v.kategori === selectedKategori;
    return cocokCari && cocokKategori && cocokProyek(v.kode_vendor);
  });

  const sorted = sortList(
    filtered,
    (v) => {
      switch (sortBy) {
        case 'nama_jasa':
          return v.nama_jasa;
        case 'nama_vendor':
          return v.nama_vendor;
        case 'harga':
          return Number(v.harga) || 0;
        case 'jumlah_project':
          return dipakaiOleh(v.kode_vendor).length;
        case 'updated_at':
          return v.updated_at;
        default:
          return v.kode_vendor;
      }
    },
    sortOrder
  );

  const grupProject = useMemo(() => {
    if (!modeSemuaProject) return [];
    return projectOptions
      .map((pr) => {
        const items = sorted.filter((v) =>
          (pemakaianVendor.get(v.kode_vendor) || []).some((x) => x.kode === pr.kode)
        );
        return {
          ...pr,
          items,
          total: items.reduce((acc, v) => {
            const pakai = (pemakaianVendor.get(v.kode_vendor) || []).find(
              (x) => x.kode === pr.kode
            );
            return acc + (pakai?.biaya || 0);
          }, 0)
        };
      })
      .filter((g) => g.items.length > 0);
  }, [modeSemuaProject, projectOptions, sorted, pemakaianVendor]);

  const jumlahTampil = modeSemuaProject
    ? grupProject.reduce((acc, g) => acc + g.items.length, 0)
    : sorted.length;

  const jumlahBelumDipakai = vendorList.filter(
    (v) => dipakaiOleh(v.kode_vendor).length === 0
  ).length;
  const jumlahTerpakai = vendorList.length - jumlahBelumDipakai;
  const countProyek = (kodeProyek: string) =>
    vendorList.filter((v) => dipakaiOleh(v.kode_vendor).some((pr) => pr.kode === kodeProyek))
      .length;

  const handleSubmitVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    const kode = (formData.kode_vendor || '').trim().toUpperCase();
    if (!kode || !formData.nama_jasa) return;

    if (vendorList.some((v) => v.kode_vendor === kode)) {
      notify(`Kode vendor ${kode} sudah dipakai. Gunakan kode lain.`, 'error');
      return;
    }

    await addOrUpdateVendor({
      kode_vendor: kode,
      nama_jasa: formData.nama_jasa,
      nama_vendor: formData.nama_vendor || 'Belum diisi',
      kategori: formData.kategori || 'Jasa Pekerjaan',
      rincian: formData.rincian || '',
      harga: Number(formData.harga) || 0,
      kontak: formData.kontak || '',
      status: formData.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
      updated_at: new Date().toISOString().split('T')[0]
    });

    setIsAddModalOpen(false);
    setFormData({
      kode_vendor: '',
      nama_jasa: '',
      nama_vendor: '',
      kategori: 'Pengecatan',
      rincian: '',
      harga: 0,
      kontak: '',
      status: 'Aktif'
    });
  };

  const handleSubmitHarga = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hargaTarget) return;
    await updateHargaVendor(hargaTarget.kode_vendor, Number(hargaBaru) || 0);
    setHargaTarget(null);
  };

  const handleHapus = async () => {
    if (!hapusTarget) return;
    await deleteVendorItem(hapusTarget.kode_vendor);
    setHapusTarget(null);
  };

  const renderBaris = (v: VendorItem) => (
    <tr key={v.kode_vendor} className="hover:bg-slate-50 transition">
      <td className="py-3.5 px-4 font-mono font-black text-slate-800">{v.kode_vendor}</td>
      <td className="py-3.5 px-4 font-bold text-slate-900 text-sm">
        {v.nama_jasa}
        <span className="block text-xs font-normal text-slate-500">{v.nama_vendor}</span>
      </td>
      <td className="py-3.5 px-4">
        {dipakaiOleh(v.kode_vendor).length > 0 ? (
          <div className="space-y-1">
            {dipakaiOleh(v.kode_vendor).map((pr) => (
              <div key={pr.kode}>
                <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 text-[11px] font-black border border-emerald-300">
                  {pr.nama}
                </span>
                <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {formatRupiah(pr.biaya)}
                </p>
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
          {v.kategori}
        </span>
        <p className="text-xs text-slate-600 font-medium">{v.rincian}</p>
      </td>
      <td className="py-3.5 px-4 text-slate-700 text-xs font-semibold">{v.kontak || '-'}</td>
      <td className="py-3.5 px-4 text-right font-medium text-slate-800">
        <div className="flex items-center justify-end gap-1.5">
          <span>{formatRupiah(v.harga)}</span>
          <button
            onClick={() => {
              setHargaTarget(v);
              setHargaBaru(Number(v.harga) || 0);
            }}
            className="p-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 transition cursor-pointer"
            title="Ubah harga jasa vendor ini"
          >
            <PencilLine className="w-3.5 h-3.5" />
          </button>
        </div>
        {v.harga_updated_at && (
          <span className="block text-[10px] font-semibold text-slate-400 mt-0.5">
            diubah {v.harga_updated_at}
            {v.harga_updated_by ? ` - ${v.harga_updated_by}` : ''}
          </span>
        )}
      </td>
      <td className="py-3.5 px-3 text-center">
        <span
          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-black border ${
            v.status === 'Aktif'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-slate-100 border-slate-300 text-slate-600'
          }`}
        >
          {v.status}
        </span>
      </td>
      <td className="py-3.5 px-4 text-center">
        <button
          onClick={() => setHapusTarget(v)}
          className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-800 border border-red-300 transition cursor-pointer"
          title="Hapus vendor ini"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </td>
    </tr>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-slate-300">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Handshake className="w-6 h-6 text-indigo-700" />
            Vendor Jasa Pihak Ketiga
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Daftar jasa di luar produksi sendiri beserta harga tetapnya &bull;{' '}
            {APP_CONFIG.COMPANY_NAME}
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-black shadow-md transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          TAMBAH VENDOR BARU
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border-2 border-slate-300 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kode, jasa, nama vendor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border-2 border-slate-300 text-xs font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
            {kategoriList.map((k) => (
              <button
                key={k}
                onClick={() => setSelectedKategori(k)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer border-2 ${
                  selectedKategori === k
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 space-y-2">
          <div className="flex items-center gap-2 text-xs font-black text-slate-700 uppercase tracking-wider">
            <Tags className="w-4 h-4 text-indigo-700" />
            Filter Vendor per Project / Unit
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSelectedProyek(FILTER_SEMUA_STOK)}
              title="Seluruh vendor yang terdaftar"
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer border-2 ${
                selectedProyek === FILTER_SEMUA_STOK
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
              }`}
            >
              Semua Vendor ({vendorList.length})
            </button>

            <button
              onClick={() => setSelectedProyek(FILTER_TANPA_PROJECT)}
              title="Vendor yang belum dipakai project manapun"
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer border-2 ${
                selectedProyek === FILTER_TANPA_PROJECT
                  ? 'bg-amber-700 border-amber-700 text-white'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
              }`}
            >
              Belum Dipakai ({jumlahBelumDipakai})
            </button>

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
                Semua Project ({jumlahTerpakai})
              </option>
              {projectOptions.map((pr) => (
                <option key={pr.kode} value={pr.kode} className="bg-white text-slate-800">
                  {pr.nama} ({countProyek(pr.kode)})
                </option>
              ))}
            </select>

            {modeProject && (
              <button
                onClick={() => setSelectedProyek(FILTER_SEMUA_STOK)}
                className="px-2.5 py-1.5 rounded-xl text-xs font-bold border-2 border-slate-300 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
                title="Kembali ke seluruh vendor"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <SortControl
            sortBy={sortBy}
            onSortByChange={setSortBy}
            sortOrder={sortOrder}
            onSortOrderChange={setSortOrder}
            options={[
              { value: 'kode_vendor', label: 'Kode Vendor' },
              { value: 'nama_jasa', label: 'Nama Jasa' },
              { value: 'nama_vendor', label: 'Nama Pihak Ketiga' },
              { value: 'harga', label: 'Harga' },
              { value: 'jumlah_project', label: 'Jumlah Project' },
              { value: 'updated_at', label: 'Terakhir Update' }
            ]}
            ascLabel="Asc &uarr;"
            descLabel="Desc &darr;"
          />
          <span className="text-xs font-semibold text-slate-500">
            Menampilkan {jumlahTampil} Vendor
            {modeSemuaProject ? ` dalam ${grupProject.length} project` : ''}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border-2 border-slate-300 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white border-b border-slate-900 font-bold">
                <th className="py-3 px-4">Kode</th>
                <th className="py-3 px-4">Jasa / Pihak Ketiga</th>
                <th className="py-3 px-4">Project / Unit</th>
                <th className="py-3 px-4">Kategori &amp; Rincian</th>
                <th className="py-3 px-4">Kontak</th>
                <th className="py-3 px-4 text-right">Harga</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {jumlahTampil === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 px-4 text-center">
                    <p className="text-sm font-black text-slate-700">
                      Belum ada vendor untuk filter ini.
                    </p>
                    <p className="text-xs font-semibold text-slate-500 mt-1">
                      Tambah vendor di sini, lalu pilih di bagian Jasa &amp; Upah pada menu
                      HPP Produksi.
                    </p>
                  </td>
                </tr>
              )}

              {modeSemuaProject
                ? grupProject.map((g) => (
                    <React.Fragment key={g.kode}>
                      <tr className="bg-slate-100 border-y-2 border-slate-300">
                        <td colSpan={8} className="py-2.5 px-4">
                          <span className="text-xs font-black text-slate-900">{g.nama}</span>
                          <span className="ml-2 text-[11px] font-mono text-slate-500">
                            {g.kode}
                          </span>
                          <span className="ml-2 text-[11px] font-bold text-slate-600">
                            {g.items.length} vendor &middot; {formatRupiah(g.total)}
                          </span>
                        </td>
                      </tr>
                      {g.items.map(renderBaris)}
                    </React.Fragment>
                  ))
                : sorted.map(renderBaris)}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah Vendor */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in fade-in border-2 border-slate-400 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
              <BadgeCheck className="w-5 h-5 text-indigo-700" />
              Tambah Vendor Jasa Baru
            </h3>

            <form onSubmit={handleSubmitVendor} className="space-y-4 text-xs font-bold">
              <div className="p-3 rounded-xl bg-indigo-50 border-2 border-indigo-200">
                <label className="block text-slate-700 mb-1">Kode Vendor *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: VND-006"
                  value={formData.kode_vendor}
                  onChange={(e) => setFormData({ ...formData, kode_vendor: e.target.value })}
                  className="w-full p-2.5 rounded-xl border-2 border-slate-300 font-mono uppercase bg-white"
                />
                <p className="text-[11px] font-semibold text-slate-500 mt-1">
                  Vendor tidak punya stok. Satu vendor bisa dipakai banyak project.
                </p>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Nama Jasa *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Jasa Pengecatan Oven & Finishing"
                  value={formData.nama_jasa}
                  onChange={(e) => setFormData({ ...formData, nama_jasa: e.target.value })}
                  className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Nama Pihak Ketiga</label>
                  <input
                    type="text"
                    placeholder="Contoh: CV Warna Prima"
                    value={formData.nama_vendor}
                    onChange={(e) => setFormData({ ...formData, nama_vendor: e.target.value })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Kategori</label>
                  <select
                    value={formData.kategori}
                    onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                  >
                    {kategoriList
                      .filter((k) => k !== 'Semua')
                      .map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Rincian Pekerjaan</label>
                <textarea
                  rows={2}
                  placeholder="Cakupan pekerjaan yang dikerjakan vendor"
                  value={formData.rincian}
                  onChange={(e) => setFormData({ ...formData, rincian: e.target.value })}
                  className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Harga Tetap (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.harga}
                    onChange={(e) => setFormData({ ...formData, harga: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300 text-right"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Kontak</label>
                  <input
                    type="text"
                    placeholder="08xx"
                    value={formData.kontak}
                    onChange={(e) => setFormData({ ...formData, kontak: e.target.value })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value === 'Nonaktif' ? 'Nonaktif' : 'Aktif'
                      })
                    }
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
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
                  className="px-6 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 disabled:bg-indigo-400 text-white font-black shadow-md cursor-pointer flex items-center gap-2"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isSaving ? 'MENYIMPAN...' : 'SIMPAN VENDOR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ubah Harga Vendor */}
      {hargaTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in border-2 border-slate-400">
            <h3 className="text-base font-black text-slate-900 mb-1 flex items-center gap-2">
              <PencilLine className="w-5 h-5 text-blue-700" />
              Ubah Harga Jasa Vendor
            </h3>
            <p className="text-xs font-semibold text-slate-500 mb-4">
              Harga vendor bersifat tetap dan berlaku untuk semua project.
            </p>

            <div className="p-3 rounded-xl bg-slate-50 border-2 border-slate-200 mb-4 space-y-1">
              <p className="text-sm font-black text-slate-900">{hargaTarget.nama_jasa}</p>
              <p className="text-[11px] font-mono font-bold text-slate-600">
                {hargaTarget.kode_vendor} &middot; {hargaTarget.nama_vendor}
              </p>
              <p className="text-[11px] font-bold text-slate-700">
                Dipakai di {dipakaiOleh(hargaTarget.kode_vendor).length} project
              </p>
            </div>

            <form onSubmit={handleSubmitHarga} className="space-y-4 text-xs font-bold">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Harga Lama</label>
                  <div className="w-full p-2.5 rounded-xl border-2 border-slate-200 bg-slate-100 text-slate-600">
                    {formatRupiah(hargaTarget.harga)}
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

      {/* Modal Konfirmasi Hapus Vendor */}
      {hapusTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in border-2 border-red-300">
            <h3 className="text-base font-black text-slate-900 mb-1 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-700" />
              Hapus Vendor Ini?
            </h3>
            <p className="text-xs font-semibold text-slate-500 mb-4">
              Vendor dihapus permanen dari menu Vendor dan dari Google Sheets.
            </p>

            <div className="p-3 rounded-xl bg-slate-50 border-2 border-slate-200 mb-4 space-y-1">
              <p className="text-sm font-black text-slate-900">{hapusTarget.nama_jasa}</p>
              <p className="text-[11px] font-mono font-bold text-slate-600">
                {hapusTarget.kode_vendor} &middot; {hapusTarget.nama_vendor}
              </p>
              <p className="text-[11px] font-bold text-slate-700">
                Harga {formatRupiah(hapusTarget.harga)}
              </p>
            </div>

            {dipakaiOleh(hapusTarget.kode_vendor).length > 0 ? (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-300 text-[11px] font-bold text-red-900 mb-4">
                Masih dipakai di project:{' '}
                {dipakaiOleh(hapusTarget.kode_vendor)
                  .map((pr) => pr.nama)
                  .join(', ')}
                . Hapus dulu jasa ini dari HPP-nya sebelum bisa dihapus.
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-[11px] font-bold text-amber-900 mb-4">
                Vendor ini tidak dipakai project manapun, jadi aman dihapus. Tindakan ini
                tidak bisa dibatalkan.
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
                disabled={isSaving || dipakaiOleh(hapusTarget.kode_vendor).length > 0}
                onClick={handleHapus}
                className="px-6 py-2 rounded-xl bg-red-700 hover:bg-red-600 disabled:bg-slate-300 text-white font-black shadow-md cursor-pointer flex items-center gap-2"
              >
                {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSaving ? 'MENGHAPUS...' : 'HAPUS VENDOR'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
