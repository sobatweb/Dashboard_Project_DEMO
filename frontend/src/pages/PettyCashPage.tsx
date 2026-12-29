import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  Wallet,
  Plus,
  Trash2,
  Loader2,
  Settings2,
  CalendarRange,
  Search
} from 'lucide-react';
import { KATEGORI_PETTY_CASH } from '../types';
import {
  formatRupiah,
  formatDateClean,
  getTodayDateString,
  NAMA_BULAN,
  jumlahHariBulan,
  jumlahMingguBulan,
  rentangMinggu
} from '../services/utils';
import { APP_CONFIG } from '../config';

export const PettyCashPage: React.FC = () => {
  const {
    pettyCashList,
    pettyCashConfig,
    addPettyCash,
    deletePettyCash,
    updatePettyCashConfig,
    currentAdmin,
    isSaving
  } = useApp();

  const hariIni = getTodayDateString();
  const [tahun, setTahun] = useState<number>(Number(hariIni.split('-')[0]));
  const [bulan, setBulan] = useState<number>(Number(hariIni.split('-')[1]));
  const [cari, setCari] = useState('');
  const [filterKategori, setFilterKategori] = useState('Semua');

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [anggaranDraft, setAnggaranDraft] = useState<number>(pettyCashConfig.anggaran_per_minggu);
  const [hapusId, setHapusId] = useState<string | null>(null);

  const [form, setForm] = useState({
    tanggal: hariIni,
    kategori: KATEGORI_PETTY_CASH[0],
    keterangan: '',
    nominal: 0,
    bukti_nota: ''
  });

  const anggaranMingguan = Number(pettyCashConfig.anggaran_per_minggu) || 0;
  const totalMinggu = jumlahMingguBulan(tahun, bulan);
  const totalHari = jumlahHariBulan(tahun, bulan);

  const tahunTersedia = useMemo(() => {
    const set = new Set<number>(pettyCashList.map((p) => p.tahun));
    set.add(Number(hariIni.split('-')[0]));
    return Array.from(set).sort((a, b) => b - a);
  }, [pettyCashList, hariIni]);

  const dataBulanIni = useMemo(
    () =>
      pettyCashList.filter((p) => {
        if (p.tahun !== tahun || p.bulan !== bulan) return false;
        const term = cari.toLowerCase();
        const cocokCari =
          !term ||
          p.keterangan.toLowerCase().includes(term) ||
          p.kategori.toLowerCase().includes(term) ||
          (p.bukti_nota || '').toLowerCase().includes(term) ||
          (p.pic_admin || '').toLowerCase().includes(term);
        const cocokKategori = filterKategori === 'Semua' || p.kategori === filterKategori;
        return cocokCari && cocokKategori;
      }),
    [pettyCashList, tahun, bulan, cari, filterKategori]
  );

  const perMinggu = useMemo(
    () =>
      Array.from({ length: totalMinggu }, (_, i) => {
        const minggu = i + 1;
        const rentang = rentangMinggu(tahun, bulan, minggu);
        const items = dataBulanIni
          .filter((p) => p.minggu === minggu)
          .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
        const terpakai = items.reduce((acc, p) => acc + (Number(p.nominal) || 0), 0);
        return {
          minggu,
          ...rentang,
          items,
          terpakai,
          sisa: anggaranMingguan - terpakai,
          persen: anggaranMingguan > 0 ? Math.round((terpakai / anggaranMingguan) * 100) : 0
        };
      }),
    [totalMinggu, tahun, bulan, dataBulanIni, anggaranMingguan]
  );

  const totalAnggaranBulan = anggaranMingguan * totalMinggu;
  const totalTerpakai = perMinggu.reduce((acc, m) => acc + m.terpakai, 0);
  const totalSisa = totalAnggaranBulan - totalTerpakai;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.keterangan || !form.nominal) return;

    await addPettyCash({
      tanggal: form.tanggal,
      kategori: form.kategori,
      keterangan: form.keterangan,
      nominal: Number(form.nominal) || 0,
      bukti_nota: form.bukti_nota,
      pic_admin: currentAdmin.name
    });

    setIsAddOpen(false);
    setForm({
      tanggal: hariIni,
      kategori: KATEGORI_PETTY_CASH[0],
      keterangan: '',
      nominal: 0,
      bukti_nota: ''
    });
  };

  const handleSimpanConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePettyCashConfig({ anggaran_per_minggu: Number(anggaranDraft) || 0 });
    setIsConfigOpen(false);
  };

  const warnaStatus = (persen: number) =>
    persen > 100
      ? 'bg-red-50 border-red-300 text-red-800'
      : persen >= 80
        ? 'bg-amber-50 border-amber-300 text-amber-900'
        : 'bg-emerald-50 border-emerald-300 text-emerald-800';

  const labelStatus = (persen: number) =>
    persen > 100 ? 'Over Budget' : persen >= 80 ? 'Hampir Habis' : 'Aman';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-slate-300">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Wallet className="w-6 h-6 text-teal-700" />
            Petty Cash (Kas Kecil Mingguan)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Anggaran tetap {formatRupiah(anggaranMingguan)} per minggu untuk kebutuhan umum
            &bull; {APP_CONFIG.COMPANY_NAME}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setAnggaranDraft(anggaranMingguan);
              setIsConfigOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-black shadow-sm transition cursor-pointer"
          >
            <Settings2 className="w-4 h-4" />
            ATUR ANGGARAN
          </button>

          <button
            onClick={() => setIsAddOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-black shadow-md transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            CATAT PENGELUARAN
          </button>
        </div>
      </div>

      {/* Pemilih periode & filter */}
      <div className="bg-white p-4 rounded-2xl border-2 border-slate-300 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-black text-slate-700 uppercase tracking-wider shrink-0">
            <CalendarRange className="w-4 h-4 text-teal-700" />
            Periode
          </div>

          <select
            value={bulan}
            onChange={(e) => setBulan(Number(e.target.value))}
            className="p-2 rounded-xl border-2 border-slate-300 text-xs font-bold bg-white cursor-pointer"
          >
            {NAMA_BULAN.map((nama, i) => (
              <option key={nama} value={i + 1}>
                {nama}
              </option>
            ))}
          </select>

          <select
            value={tahun}
            onChange={(e) => setTahun(Number(e.target.value))}
            className="p-2 rounded-xl border-2 border-slate-300 text-xs font-bold bg-white cursor-pointer"
          >
            {tahunTersedia.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <span className="text-xs font-semibold text-slate-500">
            {totalHari} hari &middot; {totalMinggu} minggu
          </span>

          <div className="relative w-full sm:w-64 sm:ml-auto">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari keterangan, nota, PIC..."
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border-2 border-slate-300 text-xs font-bold focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-slate-200">
          {['Semua', ...KATEGORI_PETTY_CASH].map((k) => (
            <button
              key={k}
              onClick={() => setFilterKategori(k)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer border-2 ${
                filterKategori === k
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      {/* Ringkasan bulan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border-2 border-slate-300 shadow-sm">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Anggaran {NAMA_BULAN[bulan - 1]} {tahun}
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {formatRupiah(totalAnggaranBulan)}
          </p>
          <p className="text-xs font-semibold text-slate-500 mt-1">
            {totalMinggu} minggu &times; {formatRupiah(anggaranMingguan)}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border-2 border-slate-300 shadow-sm">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Total Terpakai
          </p>
          <p className="text-2xl font-black text-amber-700 mt-1">
            {formatRupiah(totalTerpakai)}
          </p>
          <p className="text-xs font-semibold text-slate-500 mt-1">
            {dataBulanIni.length} catatan pengeluaran
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border-2 border-slate-300 shadow-sm">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Sisa Anggaran
          </p>
          <p
            className={`text-2xl font-black mt-1 ${
              totalSisa < 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {formatRupiah(totalSisa)}
          </p>
          <p className="text-xs font-semibold text-slate-500 mt-1">
            {totalAnggaranBulan > 0
              ? `${Math.round((totalTerpakai / totalAnggaranBulan) * 100)}% terpakai`
              : 'Anggaran belum diatur'}
          </p>
        </div>
      </div>

      {/* Rincian per minggu */}
      <div className="space-y-4">
        {perMinggu.map((m) => (
          <div
            key={m.minggu}
            className="bg-white rounded-2xl border-2 border-slate-300 shadow-sm overflow-hidden"
          >
            <div className="p-4 border-b-2 border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-black text-slate-900">
                  Minggu {m.minggu}
                  <span className="ml-2 text-xs font-bold text-slate-500">
                    {m.awal}&ndash;{m.akhir} {NAMA_BULAN[bulan - 1]} {tahun} ({m.jumlahHari} hari)
                  </span>
                </p>
                <p className="text-xs font-semibold text-slate-600 mt-0.5">
                  {m.items.length} catatan &middot; terpakai {formatRupiah(m.terpakai)} dari{' '}
                  {formatRupiah(anggaranMingguan)}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-xs font-bold text-slate-500">Sisa</p>
                  <p
                    className={`text-base font-black ${
                      m.sisa < 0 ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {formatRupiah(m.sisa)}
                  </p>
                </div>
                <span
                  className={`inline-block px-2.5 py-1 rounded-full text-xs font-black border ${warnaStatus(
                    m.persen
                  )}`}
                >
                  {labelStatus(m.persen)} &middot; {m.persen}%
                </span>
              </div>
            </div>

            <div className="h-2 bg-slate-100">
              <div
                className={`h-full transition-all ${
                  m.persen > 100 ? 'bg-red-600' : m.persen >= 80 ? 'bg-amber-500' : 'bg-emerald-600'
                }`}
                style={{ width: `${Math.min(100, m.persen)}%` }}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white font-bold">
                    <th className="py-2.5 px-4">Tanggal</th>
                    <th className="py-2.5 px-4">Kategori</th>
                    <th className="py-2.5 px-4">Keterangan</th>
                    <th className="py-2.5 px-4">Bukti Nota</th>
                    <th className="py-2.5 px-4">PIC</th>
                    <th className="py-2.5 px-4 text-right">Nominal</th>
                    <th className="py-2.5 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {m.items.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-6 px-4 text-center">
                        <p className="text-xs font-bold text-slate-500">
                          Belum ada pengeluaran di minggu ini.
                        </p>
                      </td>
                    </tr>
                  )}

                  {m.items.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4 font-mono font-bold text-slate-700">
                        {formatDateClean(p.tanggal)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[11px] font-bold border border-slate-300">
                          {p.kategori}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">{p.keterangan}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">
                        {p.bukti_nota || '-'}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700">{p.pic_admin}</td>
                      <td className="py-3 px-4 text-right font-black text-slate-950">
                        {formatRupiah(p.nominal)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => setHapusId(p.id)}
                          className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-800 border border-red-300 transition cursor-pointer"
                          title="Hapus catatan ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Catat Pengeluaran */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in fade-in border-2 border-slate-400 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-black text-slate-900 mb-1 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-teal-700" />
              Catat Pengeluaran Petty Cash
            </h3>
            <p className="text-xs font-semibold text-slate-500 mb-4">
              Minggu ditentukan otomatis dari tanggalnya.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs font-bold">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Tanggal *</label>
                  <input
                    type="date"
                    required
                    value={form.tanggal}
                    onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                  />
                  <p className="text-[11px] font-semibold text-teal-800 mt-1">
                    Masuk minggu ke-
                    {Math.max(1, Math.ceil((Number(form.tanggal.split('-')[2]) || 1) / 7))}
                  </p>
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Kategori *</label>
                  <select
                    value={form.kategori}
                    onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                  >
                    {KATEGORI_PETTY_CASH.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Keterangan *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Kertas A4, tinta printer, map arsip"
                  value={form.keterangan}
                  onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                  className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Nominal (Rp) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.nominal}
                    onChange={(e) => setForm({ ...form, nominal: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300 text-right font-black text-teal-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Bukti Nota</label>
                  <input
                    type="text"
                    placeholder="Contoh: NOTA-ATK-01"
                    value={form.bukti_nota}
                    onChange={(e) => setForm({ ...form, bukti_nota: e.target.value })}
                    className="w-full p-2.5 rounded-xl border-2 border-slate-300"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-xl border-2 border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 disabled:bg-teal-400 text-white font-black shadow-md cursor-pointer flex items-center gap-2"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isSaving ? 'MENYIMPAN...' : 'SIMPAN CATATAN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Atur Anggaran */}
      {isConfigOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in border-2 border-slate-400">
            <h3 className="text-base font-black text-slate-900 mb-1 flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-slate-800" />
              Atur Anggaran Mingguan
            </h3>
            <p className="text-xs font-semibold text-slate-500 mb-4">
              Berlaku untuk semua minggu di setiap bulan.
            </p>

            <form onSubmit={handleSimpanConfig} className="space-y-4 text-xs font-bold">
              <div>
                <label className="block text-slate-700 mb-1">Anggaran per Minggu (Rp) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  autoFocus
                  value={anggaranDraft}
                  onChange={(e) => setAnggaranDraft(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border-2 border-slate-300 text-right font-black text-teal-900"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200 text-[11px] font-bold text-teal-900">
                {NAMA_BULAN[bulan - 1]} {tahun} punya {totalHari} hari, jadi {totalMinggu}{' '}
                minggu. Total anggaran bulan ini{' '}
                {formatRupiah((Number(anggaranDraft) || 0) * totalMinggu)}.
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsConfigOpen(false)}
                  className="px-4 py-2 rounded-xl border-2 border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:bg-slate-400 text-white font-black shadow-md cursor-pointer flex items-center gap-2"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isSaving ? 'MENYIMPAN...' : 'SIMPAN ANGGARAN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {hapusId && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in border-2 border-red-300">
            <h3 className="text-base font-black text-slate-900 mb-1 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-700" />
              Hapus Catatan Ini?
            </h3>
            <p className="text-xs font-semibold text-slate-500 mb-4">
              Catatan dihapus permanen dan sisa anggaran minggunya dihitung ulang.
            </p>

            {(() => {
              const target = pettyCashList.find((p) => p.id === hapusId);
              if (!target) return null;
              return (
                <div className="p-3 rounded-xl bg-slate-50 border-2 border-slate-200 mb-4 space-y-1">
                  <p className="text-sm font-black text-slate-900">{target.keterangan}</p>
                  <p className="text-[11px] font-mono font-bold text-slate-600">
                    {formatDateClean(target.tanggal)} &middot; minggu {target.minggu} &middot;{' '}
                    {target.kategori}
                  </p>
                  <p className="text-[11px] font-black text-slate-800">
                    {formatRupiah(target.nominal)}
                  </p>
                </div>
              );
            })()}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 text-xs font-bold">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setHapusId(null)}
                className="px-4 py-2 rounded-xl border-2 border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={async () => {
                  await deletePettyCash(hapusId);
                  setHapusId(null);
                }}
                className="px-6 py-2 rounded-xl bg-red-700 hover:bg-red-600 disabled:bg-red-400 text-white font-black shadow-md cursor-pointer flex items-center gap-2"
              >
                {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSaving ? 'MENGHAPUS...' : 'HAPUS CATATAN'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
