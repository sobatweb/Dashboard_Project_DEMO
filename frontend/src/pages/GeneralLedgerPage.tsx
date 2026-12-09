import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  WalletCards,
  Plus,
  Search,
  ArrowDownRight,
  ArrowUpRight,
  Tag,
  BookOpen,
  Printer,
  List,
  Layers,
  Clock,
  Loader2
} from 'lucide-react';
import type { AccountCode, LedgerItem } from '../types';
import {
  formatDateTimeWithSeconds,
  formatRupiah,
  getTodayDateString,
  getCurrentTimeWithSeconds,
  getCurrentDateTimeWithSeconds,
  sortList,
  type SortOrder
} from '../services/utils';
import { SortControl, SortIndicator } from '../components/SortControl';
import { APP_CONFIG } from '../config';

const TRX_SORT_OPTIONS = [
  { value: 'tanggal', label: 'Tanggal & Detik' },
  { value: 'kode_akun', label: 'Kode Akun' },
  { value: 'debit', label: 'Debit (Masuk)' },
  { value: 'credit', label: 'Kredit (Keluar)' },
  { value: 'saldo', label: 'Saldo' },
  { value: 'deskripsi', label: 'Deskripsi (A-Z)' },
  { value: 'bukti_nota', label: 'No. Bukti' }
];

const ACC_SORT_OPTIONS = [
  { value: 'kode', label: 'Kode Akun' },
  { value: 'nama', label: 'Nama Akun' },
  { value: 'updated_at', label: 'Waktu Update (Detik)' },
  { value: 'saldo_awal', label: 'Saldo Awal' },
  { value: 'mutasi', label: 'Mutasi Bersih' },
  { value: 'saldo_akhir', label: 'Saldo Akhir' }
];

export const GeneralLedgerPage: React.FC = () => {
  const { ledgerList, addLedgerEntry, accountCodeList, addAccountCode, currentAdmin, isSaving } = useApp();

  const [selectedAkun, setSelectedAkun] = useState<string>('Semua');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'akun' | 'jurnal' | 'kode_akun'>('akun');

  // Filter Sort Ascending / Descending (Default Desc agar transaksi terbaru langsung di atas!)
  const [trxSortBy, setTrxSortBy] = useState<string>('tanggal');
  const [trxSortOrder, setTrxSortOrder] = useState<SortOrder>('desc');
  const [accSortBy, setAccSortBy] = useState<string>('kode');
  const [accSortOrder, setAccSortOrder] = useState<SortOrder>('asc');

  // Live Clock dengan Detik (Real-Time)
  const [liveClock, setLiveClock] = useState<string>(() => getCurrentDateTimeWithSeconds());

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveClock(getCurrentDateTimeWithSeconds());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Modals
  const [isTrxModalOpen, setIsTrxModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);

  // Form State Transaksi Baru (dilengkapi waktu hingga detik HH:mm:ss)
  const [trxData, setTrxData] = useState(() => ({
    tanggal: getTodayDateString(),
    waktu: getCurrentTimeWithSeconds(),
    kode_akun: accountCodeList[0]?.kode || '1100-00-010',
    jenis: 'masuk' as 'masuk' | 'keluar',
    kategori: 'Pendapatan Karoseri',
    deskripsi: '',
    nominal: 0,
    bukti_nota: '',
    pic_admin: currentAdmin.name
  }));

  // Form State Buat Kode Akun Baru
  const [newAccount, setNewAccount] = useState<AccountCode>({
    kode: '',
    nama: '',
    kategori: 'Kas',
    saldo_awal: 0,
    keterangan: ''
  });

  const toggleTrxSort = (field: string) => {
    if (trxSortBy === field) {
      setTrxSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setTrxSortBy(field);
      setTrxSortOrder('desc');
    }
  };

  const toggleAccSort = (field: string) => {
    if (accSortBy === field) {
      setAccSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setAccSortBy(field);
      setAccSortOrder(field === 'updated_at' || field.includes('saldo') || field === 'mutasi' ? 'desc' : 'asc');
    }
  };

  const getLedgerSortValue = (item: LedgerItem & { computedBalance?: number }, field: string) => {
    switch (field) {
      case 'tanggal':
        return `${formatDateTimeWithSeconds(item.tanggal, item.waktu).full}-${item.id_transaksi}`;
      case 'kode_akun':
        return item.kode_akun;
      case 'nama_akun':
        return item.nama_akun || item.kategori;
      case 'debit':
        return Number(item.kas_masuk) || 0;
      case 'credit':
        return Number(item.kas_keluar) || 0;
      case 'saldo':
        return item.computedBalance !== undefined ? item.computedBalance : Number(item.saldo) || 0;
      case 'deskripsi':
        return item.deskripsi;
      case 'bukti_nota':
        return item.bukti_nota;
      case 'pic_admin':
        return item.pic_admin;
      default:
        return `${formatDateTimeWithSeconds(item.tanggal, item.waktu).full}-${item.id_transaksi}`;
    }
  };

  // Filter list transaksi
  const filteredList = ledgerList.filter((item) => {
    const matchesAkun = selectedAkun === 'Semua' || item.kode_akun === selectedAkun;
    const dt = formatDateTimeWithSeconds(item.tanggal, item.waktu);
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      item.deskripsi.toLowerCase().includes(term) ||
      item.bukti_nota.toLowerCase().includes(term) ||
      item.kategori.toLowerCase().includes(term) ||
      dt.full.toLowerCase().includes(term) ||
      (item.kode_akun && item.kode_akun.toLowerCase().includes(term));
    return matchesAkun && matchesSearch;
  });

  const sortedJournalList = sortList(
    filteredList,
    (item) => getLedgerSortValue(item, trxSortBy),
    trxSortOrder
  );

  // Hitung total Debit dan Kredit
  const totalDebit = filteredList.reduce((acc, curr) => acc + (Number(curr.kas_masuk) || 0), 0);
  const totalCredit = filteredList.reduce((acc, curr) => acc + (Number(curr.kas_keluar) || 0), 0);
  const endingBalance = ledgerList.length > 0 ? ledgerList[ledgerList.length - 1].saldo : 0;

  // Handle Simpan Transaksi Baru
  const handleSubmitTrx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trxData.deskripsi || trxData.nominal <= 0) return;

    const matchedAccount = accountCodeList.find((a) => a.kode === trxData.kode_akun);
    const nama_akun = matchedAccount ? matchedAccount.nama : trxData.kode_akun;
    const rawTime = trxData.waktu || getCurrentTimeWithSeconds();
    const waktuNormalized = rawTime.length === 5 ? `${rawTime}:00` : rawTime;

    await addLedgerEntry({
      tanggal: `${trxData.tanggal} ${waktuNormalized}`,
      waktu: waktuNormalized,
      kode_akun: trxData.kode_akun,
      nama_akun,
      kategori: trxData.kategori,
      deskripsi: trxData.deskripsi,
      kas_masuk: trxData.jenis === 'masuk' ? Number(trxData.nominal) : 0,
      kas_keluar: trxData.jenis === 'keluar' ? Number(trxData.nominal) : 0,
      bukti_nota: trxData.bukti_nota || 'BKK-001',
      pic_admin: currentAdmin.name
    });

    setIsTrxModalOpen(false);
    setTrxData({
      tanggal: getTodayDateString(),
      waktu: getCurrentTimeWithSeconds(),
      kode_akun: accountCodeList[0]?.kode || '1100-00-010',
      jenis: 'masuk',
      kategori: 'Pendapatan Karoseri',
      deskripsi: '',
      nominal: 0,
      bukti_nota: '',
      pic_admin: currentAdmin.name
    });
  };

  // Handle Simpan Kode Akun Baru
  const handleSubmitNewAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccount.kode || !newAccount.nama) return;

    addAccountCode({
      ...newAccount,
      updated_at: getCurrentDateTimeWithSeconds()
    });
    setIsAccountModalOpen(false);
    setNewAccount({
      kode: '',
      nama: '',
      kategori: 'Kas',
      saldo_awal: 0,
      keterangan: ''
    });
  };

  const handlePrint = () => {
    window.print();
  };

  // Hitung summary & urutkan daftar Kode Akun
  const enrichedAccounts = accountCodeList
    .filter((acc) => selectedAkun === 'Semua' || acc.kode === selectedAkun)
    .filter((acc) => {
      if (viewMode !== 'kode_akun' || !searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      return (
        acc.kode.toLowerCase().includes(term) ||
        acc.nama.toLowerCase().includes(term) ||
        acc.kategori.toLowerCase().includes(term) ||
        (acc.keterangan || '').toLowerCase().includes(term)
      );
    })
    .map((acc) => {
      const accTrx = ledgerList.filter((t) => t.kode_akun === acc.kode);
      const deb = accTrx.reduce((s, t) => s + (Number(t.kas_masuk) || 0), 0);
      const cred = accTrx.reduce((s, t) => s + (Number(t.kas_keluar) || 0), 0);
      const mut = deb - cred;
      const endBal = (acc.saldo_awal || 0) + mut;
      return { acc, deb, cred, mut, endBal };
    });

  const sortedAccounts = sortList(
    enrichedAccounts,
    (entry) => {
      switch (accSortBy) {
        case 'kode':
          return entry.acc.kode;
        case 'nama':
          return entry.acc.nama;
        case 'updated_at':
          return formatDateTimeWithSeconds(entry.acc.updated_at || '2026-11-01 08:00:00').full;
        case 'saldo_awal':
          return Number(entry.acc.saldo_awal) || 0;
        case 'mutasi':
          return entry.mut;
        case 'saldo_akhir':
          return entry.endBal;
        default:
          return entry.acc.kode;
      }
    },
    accSortOrder
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <WalletCards className="w-6 h-6 text-slate-800" />
            Buku Besar Kas & Bank & Kode Akun
          </h2>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <p className="text-xs sm:text-sm text-slate-600 font-medium">
              Format Ledger Real Currency & Master Kode Akun • {APP_CONFIG.COMPANY_NAME}
            </p>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-mono text-xs font-bold shadow-xs">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              {liveClock} WIB
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tombol Cetak */}
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            Cetak Ledger
          </button>

          {/* Tombol Buat Kode Akun Baru */}
          <button
            onClick={() => setIsAccountModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
          >
            <Tag className="w-4 h-4 text-blue-600" />
            + Kode Akun Baru
          </button>

          {/* Tombol Catat Transaksi */}
          <button
            onClick={() => {
              setTrxData((prev) => ({
                ...prev,
                tanggal: getTodayDateString(),
                waktu: getCurrentTimeWithSeconds(),
                pic_admin: currentAdmin.name
              }));
              setIsTrxModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Catat Transaksi
          </button>
        </div>
      </div>

      {/* Daftar Kode Akun Tersedia (Pill Bar dengan Info Detik Waktu) */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-blue-600" />
            Master Kode Akun Aktif:
          </span>
          <span className="text-xs text-slate-500 font-medium">
            Total {accountCodeList.length} Akun Terdaftar • Waktu Laporan: <strong className="font-mono text-slate-800">{liveClock}</strong>
          </span>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            onClick={() => setSelectedAkun('Semua')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
              selectedAkun === 'Semua'
                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300'
            }`}
          >
            Semua Akun
          </button>
          {accountCodeList.map((acc) => {
            const accDt = formatDateTimeWithSeconds(acc.updated_at || '2026-11-01 08:00:00');
            const isSelected = selectedAkun === acc.kode;
            return (
              <button
                key={acc.kode}
                onClick={() => setSelectedAkun(isSelected ? 'Semua' : acc.kode)}
                title={`Waktu Update Kode Akun: ${accDt.full}`}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer flex items-center gap-2 ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300'
                }`}
              >
                <span className={`font-mono font-bold ${isSelected ? 'text-blue-300' : 'text-blue-600'}`}>{acc.kode}</span>
                <span>{acc.nama}</span>
                <span className={`font-mono text-[10px] ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                  ({accDt.timePart})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Metric Cards: Saldo, Total Masuk, Total Keluar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 block uppercase tracking-wider">
            Total Kas Masuk (Debit)
          </span>
          <div className="flex items-center gap-2 mt-2">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <ArrowDownRight className="w-5 h-5" />
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900">
              {formatRupiah(totalDebit)}
            </h3>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1.5">Penerimaan kas, DP & pelunasan</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 block uppercase tracking-wider">
            Total Kas Keluar (Credit)
          </span>
          <div className="flex items-center gap-2 mt-2">
            <div className="p-2 rounded-xl bg-rose-50 text-rose-700">
              <ArrowUpRight className="w-5 h-5" />
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900">
              {formatRupiah(totalCredit)}
            </h3>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1.5">Beli material, upah tukang & utilitas</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 block uppercase tracking-wider">
            Saldo Kas Berjalan (Real Time)
          </span>
          <div className="flex items-center gap-2 mt-2">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
              <WalletCards className="w-5 h-5" />
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-blue-900">
              {formatRupiah(endingBalance)}
            </h3>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1.5 font-mono">Per {liveClock} WIB</p>
        </div>
      </div>

      {/* Filter, View Mode & Urutan Ascending / Descending */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Cari transaksi, jam/detik, nota, kode akun..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            {/* Mode Switcher */}
            <div className="flex flex-wrap items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
              <button
                onClick={() => setViewMode('akun')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'akun' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Format Real Currency
              </button>
              <button
                onClick={() => setViewMode('jurnal')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'jurnal' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                Tabel Jurnal
              </button>
              <button
                onClick={() => setViewMode('kode_akun')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'kode_akun' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                Laporan Kode Akun
              </button>
            </div>

            <select
              value={selectedAkun}
              onChange={(e) => setSelectedAkun(e.target.value)}
              className="w-full sm:w-52 p-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
            >
              <option value="Semua">Semua Kode Akun</option>
              {accountCodeList.map((acc) => (
                <option key={acc.kode} value={acc.kode}>
                  {acc.kode} - {acc.nama}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Baris Kontrol Sort Ascending / Descending */}
        <div className="pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {viewMode === 'kode_akun' ? (
              <SortControl
                sortBy={accSortBy}
                onSortByChange={setAccSortBy}
                sortOrder={accSortOrder}
                onSortOrderChange={setAccSortOrder}
                options={ACC_SORT_OPTIONS}
                ascLabel="Asc (A-Z / Kecil)"
                descLabel="Desc (Terbaru / Besar)"
              />
            ) : (
              <SortControl
                sortBy={trxSortBy}
                onSortByChange={setTrxSortBy}
                sortOrder={trxSortOrder}
                onSortOrderChange={setTrxSortOrder}
                options={TRX_SORT_OPTIONS}
                ascLabel="Terlama (Asc ↑)"
                descLabel="Terbaru (Desc ↓)"
              />
            )}
          </div>

          <span className="text-[11px] font-semibold text-slate-500">
            {viewMode === 'kode_akun'
              ? `Menampilkan ${sortedAccounts.length} Kode Akun (${accSortOrder === 'desc' ? 'Descending' : 'Ascending'})`
              : `Menampilkan ${filteredList.length} Transaksi (${trxSortOrder === 'desc' ? 'Terbaru di Atas' : 'Terlama di Atas'})`}
          </span>
        </div>
      </div>

      {/* VIEW 1: FORMAT REAL CURRENCY (Per Kode Akun Lengkap dengan Detik Waktu + Sort Asc/Desc) */}
      {viewMode === 'akun' && (
        <div className="space-y-6">
          {sortedAccounts.map(({ acc: account, deb: accDebit, cred: accCredit, mut: mutation, endBal: accEndingBalance }) => {
            const initialBalance = account.saldo_awal || 0;

            // Hitung running balance secara kronologis (Asc) lebih dulu agar saldo berjalan tetap akurat saat tampilan dibalik Desc!
            const rawAccountTrx = ledgerList.filter((item) => item.kode_akun === account.kode);
            const chronologicalTrx = sortList(
              rawAccountTrx,
              (t) => `${formatDateTimeWithSeconds(t.tanggal, t.waktu).full}-${t.id_transaksi}`,
              'asc'
            );

            let runningBal = initialBalance;
            const withRunningBalance = chronologicalTrx.map((trx) => {
              const debit = Number(trx.kas_masuk) || 0;
              const credit = Number(trx.kas_keluar) || 0;
              runningBal = runningBal + debit - credit;
              return { ...trx, computedBalance: runningBal };
            });

            const filteredAccTrx = withRunningBalance.filter((item) => {
              const dt = formatDateTimeWithSeconds(item.tanggal, item.waktu);
              const term = searchTerm.toLowerCase();
              return (
                item.deskripsi.toLowerCase().includes(term) ||
                item.bukti_nota.toLowerCase().includes(term) ||
                dt.full.toLowerCase().includes(term)
              );
            });

            const sortedAccTrx = sortList(
              filteredAccTrx,
              (item) => getLedgerSortValue(item, trxSortBy),
              trxSortOrder
            );

            const accTimestamp = formatDateTimeWithSeconds(account.updated_at || '2026-11-01 08:00:00');

            return (
              <div key={account.kode} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                {/* Account Header Strip */}
                <div className="bg-slate-100 px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono font-black text-blue-700 text-sm sm:text-base">
                      {account.kode}
                    </span>
                    <span className="font-bold text-slate-900 text-sm sm:text-base">
                      {account.nama}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                      {account.kategori}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      Terdaftar: <strong className="text-slate-700">{accTimestamp.full}</strong>
                    </span>
                    <span className="font-mono font-bold text-slate-600 text-xs sm:text-sm">
                      IDR
                    </span>
                  </div>
                </div>

                {/* Table Per Akun */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-white text-slate-600 border-b border-slate-200 text-xs">
                        <th
                          onClick={() => toggleTrxSort('tanggal')}
                          className="py-2.5 px-4 font-semibold w-44 cursor-pointer hover:text-slate-950 select-none"
                        >
                          Date & Time (Detik)
                          <SortIndicator active={trxSortBy === 'tanggal'} order={trxSortOrder} />
                        </th>
                        <th className="py-2.5 px-4 font-semibold w-16">Tp</th>
                        <th
                          onClick={() => toggleTrxSort('bukti_nota')}
                          className="py-2.5 px-4 font-semibold w-28 cursor-pointer hover:text-slate-950 select-none"
                        >
                          Ref. No.
                          <SortIndicator active={trxSortBy === 'bukti_nota'} order={trxSortOrder} />
                        </th>
                        <th
                          onClick={() => toggleTrxSort('deskripsi')}
                          className="py-2.5 px-4 font-semibold cursor-pointer hover:text-slate-950 select-none"
                        >
                          Description
                          <SortIndicator active={trxSortBy === 'deskripsi'} order={trxSortOrder} />
                        </th>
                        <th
                          onClick={() => toggleTrxSort('debit')}
                          className="py-2.5 px-4 font-semibold text-right w-36 cursor-pointer hover:text-slate-950 select-none"
                        >
                          Debit
                          <SortIndicator active={trxSortBy === 'debit'} order={trxSortOrder} />
                        </th>
                        <th
                          onClick={() => toggleTrxSort('credit')}
                          className="py-2.5 px-4 font-semibold text-right w-36 cursor-pointer hover:text-slate-950 select-none"
                        >
                          Credit
                          <SortIndicator active={trxSortBy === 'credit'} order={trxSortOrder} />
                        </th>
                        <th
                          onClick={() => toggleTrxSort('saldo')}
                          className="py-2.5 px-4 font-semibold text-right w-36 cursor-pointer hover:text-slate-950 select-none"
                        >
                          Balance
                          <SortIndicator active={trxSortBy === 'saldo'} order={trxSortOrder} />
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-xs">
                      {/* Saldo Awal Row (ditaruh di atas saat Asc, atau tetap jadi patokan) */}
                      {trxSortOrder === 'asc' && (
                        <tr className="bg-slate-50/50">
                          <td colSpan={6} className="py-2.5 px-4 font-sans font-bold text-slate-700">
                            Saldo Awal:
                          </td>
                          <td className="py-2.5 px-4 text-right font-black text-slate-900">
                            {formatRupiah(initialBalance)}
                          </td>
                        </tr>
                      )}

                      {sortedAccTrx.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-4 px-4 text-center text-slate-400 font-sans italic">
                            Belum ada mutasi transaksi pada akun ini.
                          </td>
                        </tr>
                      ) : (
                        sortedAccTrx.map((trx) => {
                          const debit = Number(trx.kas_masuk) || 0;
                          const credit = Number(trx.kas_keluar) || 0;
                          const tp = debit > 0 ? 'CR' : 'CD';
                          const dt = formatDateTimeWithSeconds(trx.tanggal, trx.waktu);

                          return (
                            <tr key={trx.id_transaksi} className="hover:bg-slate-50/80 transition">
                              <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                                <span className="font-semibold text-slate-900">{dt.datePart}</span>{' '}
                                <span className="text-[11px] bg-slate-100 text-blue-700 font-bold px-1.5 py-0.5 rounded border border-slate-200">
                                  {dt.timePart}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 font-bold text-slate-500">
                                {tp}
                              </td>
                              <td className="py-2.5 px-4 font-semibold text-slate-700 whitespace-nowrap">
                                {trx.bukti_nota}
                              </td>
                              <td className="py-2.5 px-4 font-sans font-medium text-slate-900">
                                {trx.deskripsi}
                              </td>
                              <td className="py-2.5 px-4 text-right font-bold text-emerald-700 whitespace-nowrap">
                                {debit > 0 ? formatRupiah(debit) : '-'}
                              </td>
                              <td className="py-2.5 px-4 text-right font-bold text-rose-700 whitespace-nowrap">
                                {credit > 0 ? formatRupiah(credit) : '-'}
                              </td>
                              <td className="py-2.5 px-4 text-right font-black text-slate-900 whitespace-nowrap">
                                {formatRupiah(trx.computedBalance)}
                              </td>
                            </tr>
                          );
                        })
                      )}

                      {/* Saldo Awal Row saat Desc (Terbaru di Atas -> Saldo Awal di Bawah) */}
                      {trxSortOrder === 'desc' && (
                        <tr className="bg-slate-50/50">
                          <td colSpan={6} className="py-2.5 px-4 font-sans font-bold text-slate-700">
                            Saldo Awal:
                          </td>
                          <td className="py-2.5 px-4 text-right font-black text-slate-900">
                            {formatRupiah(initialBalance)}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Account Footer Summary */}
                <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 text-xs sm:text-sm font-semibold flex flex-col md:flex-row justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">Beginning Balance : IDR</span>
                      <span className="font-mono font-bold text-slate-900">{formatRupiah(initialBalance)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">Ending Balance : IDR</span>
                      <span className="font-mono font-bold text-blue-900">{formatRupiah(accEndingBalance)}</span>
                    </div>
                  </div>

                  <div className="space-y-1 md:text-right">
                    <div className="flex md:justify-end items-center gap-4">
                      <span className="text-slate-500">Total :</span>
                      <span className="font-mono text-emerald-700 font-bold">Debit: {formatRupiah(accDebit)}</span>
                      <span className="font-mono text-rose-700 font-bold">Credit: {formatRupiah(accCredit)}</span>
                    </div>
                    <div className="flex md:justify-end items-center gap-2">
                      <span className="text-slate-500">Mutation : IDR</span>
                      <span className={`font-mono font-bold ${mutation >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {formatRupiah(mutation)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: TABEL JURNAL TRANSAKSI LENGKAP (DENGAN SORT HEADER) */}
      {viewMode === 'jurnal' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th
                    onClick={() => toggleTrxSort('tanggal')}
                    className="py-3.5 px-4 font-bold border-r border-slate-700 w-44 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Tanggal & Waktu
                    <SortIndicator active={trxSortBy === 'tanggal'} order={trxSortOrder} />
                  </th>
                  <th
                    onClick={() => toggleTrxSort('kode_akun')}
                    className="py-3.5 px-4 font-bold border-r border-slate-700 w-32 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Kode Akun
                    <SortIndicator active={trxSortBy === 'kode_akun'} order={trxSortOrder} />
                  </th>
                  <th
                    onClick={() => toggleTrxSort('nama_akun')}
                    className="py-3.5 px-4 font-bold border-r border-slate-700 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Nama Akun
                    <SortIndicator active={trxSortBy === 'nama_akun'} order={trxSortOrder} />
                  </th>
                  <th
                    onClick={() => toggleTrxSort('bukti_nota')}
                    className="py-3.5 px-4 font-bold border-r border-slate-700 w-32 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    No. Bukti
                    <SortIndicator active={trxSortBy === 'bukti_nota'} order={trxSortOrder} />
                  </th>
                  <th
                    onClick={() => toggleTrxSort('deskripsi')}
                    className="py-3.5 px-4 font-bold border-r border-slate-700 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Deskripsi / Uraian
                    <SortIndicator active={trxSortBy === 'deskripsi'} order={trxSortOrder} />
                  </th>
                  <th
                    onClick={() => toggleTrxSort('debit')}
                    className="py-3.5 px-4 font-bold text-right border-r border-slate-700 w-36 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Debit (Masuk)
                    <SortIndicator active={trxSortBy === 'debit'} order={trxSortOrder} />
                  </th>
                  <th
                    onClick={() => toggleTrxSort('credit')}
                    className="py-3.5 px-4 font-bold text-right border-r border-slate-700 w-36 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Kredit (Keluar)
                    <SortIndicator active={trxSortBy === 'credit'} order={trxSortOrder} />
                  </th>
                  <th
                    onClick={() => toggleTrxSort('saldo')}
                    className="py-3.5 px-4 font-bold text-right border-r border-slate-700 w-36 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Saldo
                    <SortIndicator active={trxSortBy === 'saldo'} order={trxSortOrder} />
                  </th>
                  <th
                    onClick={() => toggleTrxSort('pic_admin')}
                    className="py-3.5 px-4 font-bold w-28 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Admin PIC
                    <SortIndicator active={trxSortBy === 'pic_admin'} order={trxSortOrder} />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedJournalList.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-500 font-semibold">
                      Belum ada transaksi pada akun yang dipilih.
                    </td>
                  </tr>
                ) : (
                  sortedJournalList.map((item) => {
                    const dt = formatDateTimeWithSeconds(item.tanggal, item.waktu);
                    return (
                      <tr key={item.id_transaksi} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-4 font-mono font-medium text-slate-800 border-r border-slate-100 whitespace-nowrap">
                          <span className="font-bold text-slate-900">{dt.datePart}</span>{' '}
                          <span className="text-[11px] bg-blue-50 text-blue-700 font-bold px-1.5 py-0.5 rounded border border-blue-200">
                            {dt.timePart}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-blue-700 border-r border-slate-100 whitespace-nowrap">
                          {item.kode_akun || '-'}
                        </td>
                        <td className="py-3.5 px-4 text-slate-800 font-medium border-r border-slate-100 whitespace-nowrap">
                          {item.nama_akun || item.kategori}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-600 border-r border-slate-100 whitespace-nowrap">
                          {item.bukti_nota}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-900 border-r border-slate-100">
                          {item.deskripsi}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-emerald-700 border-r border-slate-100 whitespace-nowrap">
                          {Number(item.kas_masuk) > 0 ? formatRupiah(item.kas_masuk) : '-'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-rose-700 border-r border-slate-100 whitespace-nowrap">
                          {Number(item.kas_keluar) > 0 ? formatRupiah(item.kas_keluar) : '-'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-slate-900 border-r border-slate-100 whitespace-nowrap">
                          {formatRupiah(item.saldo)}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-slate-600 whitespace-nowrap">
                          {item.pic_admin}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: LAPORAN MASTER KODE AKUN (DENGAN DETIK WAKTU & SORT HEADER) */}
      {viewMode === 'kode_akun' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900 text-sm">
              Laporan Master Kode Akun & Rekap Saldo ({sortedAccounts.length} Akun)
            </h3>
            <span className="font-mono text-xs text-slate-600">
              Posisi per: <strong>{liveClock} WIB</strong>
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th
                    onClick={() => toggleAccSort('kode')}
                    className="py-3.5 px-4 font-bold border-r border-slate-700 w-36 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Kode Akun
                    <SortIndicator active={accSortBy === 'kode'} order={accSortOrder} />
                  </th>
                  <th
                    onClick={() => toggleAccSort('nama')}
                    className="py-3.5 px-4 font-bold border-r border-slate-700 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Nama Akun
                    <SortIndicator active={accSortBy === 'nama'} order={accSortOrder} />
                  </th>
                  <th className="py-3.5 px-3 font-bold border-r border-slate-700 w-36">Kategori</th>
                  <th
                    onClick={() => toggleAccSort('updated_at')}
                    className="py-3.5 px-4 font-bold border-r border-slate-700 w-44 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Waktu Update (Detik)
                    <SortIndicator active={accSortBy === 'updated_at'} order={accSortOrder} />
                  </th>
                  <th
                    onClick={() => toggleAccSort('saldo_awal')}
                    className="py-3.5 px-4 font-bold text-right border-r border-slate-700 w-36 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Saldo Awal
                    <SortIndicator active={accSortBy === 'saldo_awal'} order={accSortOrder} />
                  </th>
                  <th
                    onClick={() => toggleAccSort('mutasi')}
                    className="py-3.5 px-4 font-bold text-right border-r border-slate-700 w-36 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Mutasi Bersih
                    <SortIndicator active={accSortBy === 'mutasi'} order={accSortOrder} />
                  </th>
                  <th
                    onClick={() => toggleAccSort('saldo_akhir')}
                    className="py-3.5 px-4 font-bold text-right border-r border-slate-700 w-36 cursor-pointer hover:bg-slate-800 select-none"
                  >
                    Saldo Akhir
                    <SortIndicator active={accSortBy === 'saldo_akhir'} order={accSortOrder} />
                  </th>
                  <th className="py-3.5 px-4 font-bold">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedAccounts.map(({ acc, mut, endBal }) => {
                  const dt = formatDateTimeWithSeconds(acc.updated_at || '2026-11-01 08:00:00');

                  return (
                    <tr key={acc.kode} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono font-black text-blue-700 border-r border-slate-100 whitespace-nowrap">
                        {acc.kode}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 border-r border-slate-100 whitespace-nowrap">
                        {acc.nama}
                      </td>
                      <td className="py-3 px-3 border-r border-slate-100 whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold">
                          {acc.kategori}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs border-r border-slate-100 whitespace-nowrap">
                        <span className="font-bold text-slate-900">{dt.datePart}</span>{' '}
                        <span className="bg-blue-50 text-blue-700 font-bold px-1.5 py-0.5 rounded border border-blue-200">
                          {dt.timePart}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800 border-r border-slate-100 whitespace-nowrap">
                        {formatRupiah(acc.saldo_awal)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-bold border-r border-slate-100 whitespace-nowrap ${
                          mut >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {mut >= 0 ? `+ ${formatRupiah(mut)}` : formatRupiah(mut)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-slate-900 border-r border-slate-100 whitespace-nowrap">
                        {formatRupiah(endBal)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {acc.keterangan || '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal 1: Catat Transaksi Baru (Dilengkapi Input Jam:Menit:Detik) */}
      {isTrxModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 animate-in fade-in max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                <WalletCards className="w-5 h-5 text-blue-600" />
                Catat Transaksi Buku Besar
              </h3>
              <button
                onClick={() => setIsTrxModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitTrx} className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tanggal Transaksi *</label>
                  <input
                    type="date"
                    required
                    value={trxData.tanggal}
                    onChange={(e) => setTrxData({ ...trxData, tanggal: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-700">Waktu & Detik (HH:mm:ss) *</label>
                    <button
                      type="button"
                      onClick={() => setTrxData({ ...trxData, waktu: getCurrentTimeWithSeconds() })}
                      className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      Set Sekarang
                    </button>
                  </div>
                  <input
                    type="time"
                    step="1"
                    required
                    value={trxData.waktu}
                    onChange={(e) => setTrxData({ ...trxData, waktu: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold text-blue-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Jenis Mutasi *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTrxData({ ...trxData, jenis: 'masuk' })}
                    className={`py-2.5 rounded-xl font-bold text-xs transition cursor-pointer border ${
                      trxData.jenis === 'masuk'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-300'
                    }`}
                  >
                    Debit (Masuk)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrxData({ ...trxData, jenis: 'keluar' })}
                    className={`py-2.5 rounded-xl font-bold text-xs transition cursor-pointer border ${
                      trxData.jenis === 'keluar'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-300'
                    }`}
                  >
                    Kredit (Keluar)
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Pilih Kode Akun *</label>
                <select
                  value={trxData.kode_akun}
                  onChange={(e) => setTrxData({ ...trxData, kode_akun: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold bg-white"
                >
                  {accountCodeList.map((acc) => (
                    <option key={acc.kode} value={acc.kode}>
                      {acc.kode} - {acc.nama} ({acc.kategori})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Deskripsi / Uraian Transaksi *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Pembayaran DP Karoseri Ambulance PT Medika"
                  value={trxData.deskripsi}
                  onChange={(e) => setTrxData({ ...trxData, deskripsi: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nominal (Rp) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={trxData.nominal}
                    onChange={(e) => setTrxData({ ...trxData, nominal: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-black text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">No. Bukti / Ref Nota</label>
                  <input
                    type="text"
                    placeholder="Contoh: BKK-018 / INV-001"
                    value={trxData.bukti_nota}
                    onChange={(e) => setTrxData({ ...trxData, bukti_nota: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsTrxModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold shadow-xs cursor-pointer flex items-center gap-2"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isSaving ? 'Menyimpan...' : 'Simpan Transaksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Buat Kode Akun Baru */}
      {isAccountModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 animate-in fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                <Tag className="w-5 h-5 text-blue-600" />
                Tambah Master Kode Akun Baru
              </h3>
              <button
                onClick={() => setIsAccountModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitNewAccount} className="space-y-4 text-xs sm:text-sm">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <span className="text-slate-600 font-medium flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  Waktu Pencatatan:
                </span>
                <span className="font-mono font-bold text-slate-900">{liveClock} WIB</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nomor Kode Akun *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 1100-00-030 atau 1200-00-020"
                  value={newAccount.kode}
                  onChange={(e) => setNewAccount({ ...newAccount, kode: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold"
                />
                <p className="text-[11px] text-slate-500 mt-0.5">Format standar: 4 digit - 2 digit - 3 digit</p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Akun *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Kas Operasional Lapangan / Bank Mandiri"
                  value={newAccount.nama}
                  onChange={(e) => setNewAccount({ ...newAccount, nama: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kategori Akun</label>
                  <select
                    value={newAccount.kategori}
                    onChange={(e) => setNewAccount({ ...newAccount, kategori: e.target.value as AccountCode['kategori'] })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-medium"
                  >
                    <option value="Kas">Kas</option>
                    <option value="Bank">Bank</option>
                    <option value="Piutang">Piutang</option>
                    <option value="Persediaan">Persediaan</option>
                    <option value="Hutang">Hutang</option>
                    <option value="Modal">Modal</option>
                    <option value="Pendapatan">Pendapatan</option>
                    <option value="Beban Pokok">Beban Pokok</option>
                    <option value="Beban Operasional">Beban Operasional</option>
                    <option value="Biaya">Biaya</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Saldo Awal (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={newAccount.saldo_awal}
                    onChange={(e) => setNewAccount({ ...newAccount, saldo_awal: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Keterangan / Catatan</label>
                <input
                  type="text"
                  placeholder="Opsional: untuk rekening BCA / Kas Kecil Workshop"
                  value={newAccount.keterangan || ''}
                  onChange={(e) => setNewAccount({ ...newAccount, keterangan: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAccountModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs cursor-pointer"
                >
                  Simpan Kode Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
