import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Banknote,
  Calendar,
  CheckCircle2,
  Clock,
  Car,
  Utensils,
  Award,
  Plus,
  Trash2,
  Printer,
  Settings2,
  Lock,
  Edit2,
  Users,
  BarChart3,
  Check,
  Loader2
} from 'lucide-react';
import type {
  PayrollMonthlyItem,
  PayrollStaffMaster,
  PayrollConfig,
  PayrollTransportEntry,
  PayrollMakanEntry,
  PayrollLemburEntry,
  PayrollInsentifEntry
} from '../types';
import { formatDateClean, formatRupiah, sortList, type SortOrder } from '../services/utils';
import { SortControl } from '../components/SortControl';
import { APP_CONFIG } from '../config';

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const getDefaultDateForMonth = (tahun: number, bulan: number) => {
  const now = new Date();
  if (now.getFullYear() === tahun && now.getMonth() + 1 === bulan) {
    return now.toISOString().split('T')[0];
  }
  return `${tahun}-${String(bulan).padStart(2, '0')}-01`;
};

export const PayrollPage: React.FC = () => {
  const {
    payrollConfig,
    updatePayrollConfig,
    payrollStaffList,
    savePayrollStaff,
    deletePayrollStaff,
    payrollList,
    savePayrollItem,
    initializePayrollMonth,
    markPayrollPaid,
    hppList,
    setPrintableDoc,
    isSaving
  } = useApp();

  // Periode & Sub-Tab
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedMonth, setSelectedMonth] = useState<number>(11);
  const [viewMode, setViewMode] = useState<'bulanan' | 'rekap_tahunan'>('bulanan');
  const [paySortBy, setPaySortBy] = useState<string>('total_gaji');
  const [paySortOrder, setPaySortOrder] = useState<SortOrder>('desc');
  const [rekapSortBy, setRekapSortBy] = useState<string>('bulan');
  const [rekapSortOrder, setRekapSortOrder] = useState<SortOrder>('desc');

  // Modals
  const [editingPayroll, setEditingPayroll] = useState<PayrollMonthlyItem | null>(null);
  const [activeVariableTab, setActiveVariableTab] = useState<'transport' | 'makan' | 'lembur' | 'insentif'>('transport');
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [payConfirmItem, setPayConfirmItem] = useState<PayrollMonthlyItem | null>(null);
  const [recordToLedgerOnPay, setRecordToLedgerOnPay] = useState<boolean>(true);

  // Quick-add states inside modal
  const [trDate, setTrDate] = useState<string>(getDefaultDateForMonth(2026, 11));
  const [trNominal, setTrNominal] = useState<number>(50000);
  const [trKet, setTrKet] = useState<string>('');

  const [mkDate, setMkDate] = useState<string>(getDefaultDateForMonth(2026, 11));
  const [mkNominal, setMkNominal] = useState<number>(payrollConfig.tarif_uang_makan_harian);
  const [mkKet, setMkKet] = useState<string>('Catering tidak datang');

  const [lbDate, setLbDate] = useState<string>(getDefaultDateForMonth(2026, 11));
  const [lbJam, setLbJam] = useState<number>(2);
  const [lbKet, setLbKet] = useState<string>('');

  const [inDate, setInDate] = useState<string>(getDefaultDateForMonth(2026, 11));
  const [inProyek, setInProyek] = useState<string>(hppList[0]?.nama_proyek || 'Ambulance Standar');
  const [inNominal, setInNominal] = useState<number>(500000);
  const [inKet, setInKet] = useState<string>('Bonus project selesai');

  // Config & Staff Master modal states
  const [cfgDraft, setCfgDraft] = useState<PayrollConfig>(payrollConfig);
  const [staffJabatanDrafts, setStaffJabatanDrafts] = useState<Record<string, number>>({});
  const [newStaffNama, setNewStaffNama] = useState<string>('');
  const [newStaffJabatan, setNewStaffJabatan] = useState<string>('');
  const [newStaffTunjJabatan, setNewStaffTunjJabatan] = useState<number>(500000);

  const selectedMonthName = NAMA_BULAN[selectedMonth - 1] || 'November';

  // Data untuk bulan & tahun terpilih
  const currentMonthItems = payrollList.filter(
    (p) => Number(p.tahun) === selectedYear && Number(p.bulan) === selectedMonth
  );

  const activeStaffCount = payrollStaffList.filter((s) => s.status === 'Aktif').length;
  const hasMissingStaff = currentMonthItems.length < activeStaffCount;

  // Ringkasan KPI bulan terpilih
  const totalPayrollBulan = currentMonthItems.reduce((acc, p) => acc + Number(p.total_gaji), 0);
  const totalUpahTetapBulan = currentMonthItems.reduce((acc, p) => acc + Number(p.total_upah_tetap), 0);
  const totalUpahTidakTetapBulan = currentMonthItems.reduce((acc, p) => acc + Number(p.total_upah_tidak_tetap), 0);
  const paidCount = currentMonthItems.filter((p) => p.status_bayar === 'Sudah Dibayar').length;

  // Buka Modal Input Upah Tidak Tetap untuk Staff
  const handleOpenEditPayroll = (item: PayrollMonthlyItem) => {
    const defDate = getDefaultDateForMonth(item.tahun, item.bulan);
    setEditingPayroll({
      ...item,
      transport_entries: [...(item.transport_entries || [])],
      makan_entries: [...(item.makan_entries || [])],
      lembur_entries: [...(item.lembur_entries || [])],
      insentif_entries: [...(item.insentif_entries || [])]
    });
    setActiveVariableTab('transport');
    setTrDate(defDate);
    setTrNominal(50000);
    setTrKet('');
    setMkDate(defDate);
    setMkNominal(payrollConfig.tarif_uang_makan_harian);
    setMkKet('Catering tidak datang');
    setLbDate(defDate);
    setLbJam(2);
    setLbKet('');
    setInDate(defDate);
    setInProyek(hppList[0]?.nama_proyek || 'Ambulance Standar');
    setInNominal(500000);
    setInKet('Bonus project selesai');
  };

  // Recalculate totals whenever variable entries change inside modal
  const recalculatePayroll = (draft: PayrollMonthlyItem): PayrollMonthlyItem => {
    const total_transport = draft.transport_entries.reduce((acc, r) => acc + Number(r.nominal), 0);
    const total_uang_makan = draft.makan_entries.reduce((acc, r) => acc + Number(r.nominal), 0);
    const total_lembur = draft.lembur_entries.reduce((acc, r) => acc + Number(r.total), 0);
    const total_insentif = draft.insentif_entries.reduce((acc, r) => acc + Number(r.nominal), 0);
    const total_upah_tidak_tetap = total_transport + total_uang_makan + total_lembur + total_insentif;
    const total_upah_tetap = Number(draft.tunjangan_tetap) + Number(draft.tunjangan_jabatan);
    return {
      ...draft,
      total_upah_tetap,
      total_transport,
      total_uang_makan,
      total_lembur,
      total_insentif,
      total_upah_tidak_tetap,
      total_gaji: total_upah_tetap + total_upah_tidak_tetap
    };
  };

  // Handlers Add/Remove Transport
  const handleAddTransport = () => {
    if (!editingPayroll || !trDate || trNominal <= 0) return;
    const entry: PayrollTransportEntry = {
      id: `TR-${Date.now()}`,
      tanggal: trDate,
      nominal: Number(trNominal),
      keterangan: trKet.trim() || 'Reimburse transport pribadi'
    };
    setEditingPayroll(
      recalculatePayroll({
        ...editingPayroll,
        transport_entries: [...editingPayroll.transport_entries, entry]
      })
    );
    setTrKet('');
  };

  const handleRemoveTransport = (id: string) => {
    if (!editingPayroll) return;
    setEditingPayroll(
      recalculatePayroll({
        ...editingPayroll,
        transport_entries: editingPayroll.transport_entries.filter((e) => e.id !== id)
      })
    );
  };

  // Handlers Add/Remove Uang Makan
  const handleAddMakan = () => {
    if (!editingPayroll || !mkDate || mkNominal <= 0) return;
    const entry: PayrollMakanEntry = {
      id: `MK-${Date.now()}`,
      tanggal: mkDate,
      nominal: Number(mkNominal),
      keterangan: mkKet.trim() || 'Catering tidak datang'
    };
    setEditingPayroll(
      recalculatePayroll({
        ...editingPayroll,
        makan_entries: [...editingPayroll.makan_entries, entry]
      })
    );
  };

  const handleRemoveMakan = (id: string) => {
    if (!editingPayroll) return;
    setEditingPayroll(
      recalculatePayroll({
        ...editingPayroll,
        makan_entries: editingPayroll.makan_entries.filter((e) => e.id !== id)
      })
    );
  };

  // Handlers Add/Remove Lembur
  const handleAddLembur = () => {
    if (!editingPayroll || !lbDate || lbJam <= 0) return;
    const rate = Number(payrollConfig.tarif_lembur_per_jam);
    const jam = Number(lbJam);
    const entry: PayrollLemburEntry = {
      id: `LB-${Date.now()}`,
      tanggal: lbDate,
      jumlah_jam: jam,
      tarif_per_jam: rate,
      total: Math.round(jam * rate),
      keterangan: lbKet.trim() || 'Lembur workshop'
    };
    setEditingPayroll(
      recalculatePayroll({
        ...editingPayroll,
        lembur_entries: [...editingPayroll.lembur_entries, entry]
      })
    );
    setLbKet('');
  };

  const handleRemoveLembur = (id: string) => {
    if (!editingPayroll) return;
    setEditingPayroll(
      recalculatePayroll({
        ...editingPayroll,
        lembur_entries: editingPayroll.lembur_entries.filter((e) => e.id !== id)
      })
    );
  };

  // Handlers Add/Remove Insentif Project
  const handleAddInsentif = () => {
    if (!editingPayroll || !inDate || !inProyek.trim() || inNominal <= 0) return;
    const entry: PayrollInsentifEntry = {
      id: `IN-${Date.now()}`,
      tanggal: inDate,
      nama_proyek: inProyek.trim(),
      nominal: Number(inNominal),
      keterangan: inKet.trim() || 'Bonus project selesai'
    };
    setEditingPayroll(
      recalculatePayroll({
        ...editingPayroll,
        insentif_entries: [...editingPayroll.insentif_entries, entry]
      })
    );
  };

  const handleRemoveInsentif = (id: string) => {
    if (!editingPayroll) return;
    setEditingPayroll(
      recalculatePayroll({
        ...editingPayroll,
        insentif_entries: editingPayroll.insentif_entries.filter((e) => e.id !== id)
      })
    );
  };

  const handleSaveEditedPayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayroll) return;
    await savePayrollItem(editingPayroll);
    setEditingPayroll(null);
  };

  // Config & Staff Master Handlers
  const handleOpenConfigModal = () => {
    setCfgDraft(payrollConfig);
    const map: Record<string, number> = {};
    payrollStaffList.forEach((st) => {
      map[st.id] = st.tunjangan_jabatan;
    });
    setStaffJabatanDrafts(map);
    setIsConfigModalOpen(true);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePayrollConfig(cfgDraft);
    setIsConfigModalOpen(false);
  };

  const handleSaveStaffRow = async (st: PayrollStaffMaster) => {
    const val = staffJabatanDrafts[st.id] ?? st.tunjangan_jabatan;
    await savePayrollStaff({ ...st, tunjangan_jabatan: Number(val) || 0 });
  };

  const handleAddNewStaff = async () => {
    if (!newStaffNama.trim() || !newStaffJabatan.trim()) return;
    const newStaff: PayrollStaffMaster = {
      id: `EMP-${String(payrollStaffList.length + 1).padStart(2, '0')}`,
      nama: newStaffNama.trim(),
      jabatan: newStaffJabatan.trim(),
      tunjangan_tetap: cfgDraft.tunjangan_tetap_default,
      tunjangan_jabatan: Number(newStaffTunjJabatan) || 0,
      status: 'Aktif'
    };
    await savePayrollStaff(newStaff);
    setNewStaffNama('');
    setNewStaffJabatan('');
    setNewStaffTunjJabatan(500000);
  };

  const handleConfirmPay = async () => {
    if (!payConfirmItem) return;
    await markPayrollPaid(payConfirmItem.id, recordToLedgerOnPay);
    setPayConfirmItem(null);
  };

  // Rekap 12 bulan untuk view Rekap Tahunan
  const yearlyMonthlySummary = NAMA_BULAN.map((namaBulan, idx) => {
    const bNum = idx + 1;
    const items = payrollList.filter(
      (p) => Number(p.tahun) === selectedYear && Number(p.bulan) === bNum
    );
    const tetap = items.reduce((a, c) => a + Number(c.total_upah_tetap), 0);
    const transport = items.reduce((a, c) => a + Number(c.total_transport), 0);
    const makan = items.reduce((a, c) => a + Number(c.total_uang_makan), 0);
    const lembur = items.reduce((a, c) => a + Number(c.total_lembur), 0);
    const insentif = items.reduce((a, c) => a + Number(c.total_insentif), 0);
    const total = items.reduce((a, c) => a + Number(c.total_gaji), 0);
    const paid = items.filter((p) => p.status_bayar === 'Sudah Dibayar').length;

    return {
      bulan: bNum,
      namaBulan,
      staffCount: items.length,
      tetap,
      transport,
      makan,
      lembur,
      insentif,
      total,
      paid
    };
  });

  const totalYearlyPayroll = yearlyMonthlySummary.reduce((a, m) => a + m.total, 0);

  const sortedMonthItems = sortList(
    currentMonthItems,
    (item) => {
      switch (paySortBy) {
        case 'nama_staff': return item.nama_staff;
        case 'total_upah_tetap': return Number(item.total_upah_tetap) || 0;
        case 'total_transport': return Number(item.total_transport) || 0;
        case 'total_uang_makan': return Number(item.total_uang_makan) || 0;
        case 'total_lembur': return Number(item.total_lembur) || 0;
        case 'total_insentif': return Number(item.total_insentif) || 0;
        case 'total_gaji': return Number(item.total_gaji) || 0;
        case 'status_bayar': return item.status_bayar;
        default: return Number(item.total_gaji) || 0;
      }
    },
    paySortOrder
  );

  const sortedYearlySummary = sortList(
    yearlyMonthlySummary,
    (row) => {
      switch (rekapSortBy) {
        case 'bulan': return row.bulan;
        case 'total': return row.total;
        case 'tetap': return row.tetap;
        case 'lembur': return row.lembur;
        case 'insentif': return row.insentif;
        default: return row.bulan;
      }
    },
    rekapSortOrder
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Banknote className="w-6 h-6 text-slate-800" />
            Payroll & Penggajian Bulanan
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Upah Tetap (Gaji & Jabatan Otomatis) + Upah Tidak Tetap (Reimburse Transport, Makan, Lembur/Jam, Insentif Project) • {APP_CONFIG.COMPANY_NAME}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Selector Bulan & Tahun */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-2.5 py-1.5 rounded-xl shadow-xs">
            <Calendar className="w-4 h-4 text-slate-500" />
            <select
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(Number(e.target.value));
                setViewMode('bulanan');
              }}
              className="text-xs sm:text-sm font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
            >
              {NAMA_BULAN.map((b, idx) => (
                <option key={idx + 1} value={idx + 1}>{b}</option>
              ))}
            </select>
            <span className="text-slate-300">|</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="text-xs sm:text-sm font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value={2025}>2025</option>
              <option value={2026}>2026</option>
              <option value={2027}>2027</option>
            </select>
          </div>

          {/* Toggle Bulanan vs Rekap Tahunan */}
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('bulanan')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewMode === 'bulanan' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Detail Bulan
            </button>
            <button
              onClick={() => setViewMode('rekap_tahunan')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                viewMode === 'rekap_tahunan' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Rekap 12 Bulan
            </button>
          </div>

          <button
            onClick={handleOpenConfigModal}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
          >
            <Settings2 className="w-4 h-4 text-blue-600" />
            Atur Upah Tetap & Tarif
          </button>
        </div>
      </div>

      {/* VIEW 1: DETAIL PAYROLL BULAN TERPILIH */}
      {viewMode === 'bulanan' && (
        <>
          {/* 4 Kartu Ringkasan Bulan Terpilih */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Total Payroll {selectedMonthName} {selectedYear}
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
                {formatRupiah(totalPayrollBulan)}
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-1">
                {currentMonthItems.length} Staff terdaftar bulan ini
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Total Upah Tetap (Fixed)
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
                {formatRupiah(totalUpahTetapBulan)}
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Tunj. Tetap ({formatRupiah(payrollConfig.tunjangan_tetap_default)}) + Tunj. Jabatan
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Total Upah Tidak Tetap
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-blue-700 mt-2">
                {formatRupiah(totalUpahTidakTetapBulan)}
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Transport, Makan, Lembur ({formatRupiah(payrollConfig.tarif_lembur_per_jam)}/jam) & Insentif
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Status Pembayaran
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-emerald-700 mt-2">
                {paidCount} / {currentMonthItems.length} Lunas
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-1">
                {currentMonthItems.length - paidCount === 0 && currentMonthItems.length > 0
                  ? 'Semua staff sudah dibayar'
                  : `${currentMonthItems.length - paidCount} staff masih Draft / belum bayar`}
              </p>
            </div>
          </div>

          {/* Info Banner Tarif & Generate Bulan */}
          <div className="bg-slate-900 text-white p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                Gaji Tetap Otomatis: <strong>{formatRupiah(payrollConfig.tunjangan_tetap_default)}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                <Clock className="w-3.5 h-3.5 text-blue-400" />
                Tarif Lembur Tetap: <strong>{formatRupiah(payrollConfig.tarif_lembur_per_jam)} / jam</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                <Utensils className="w-3.5 h-3.5 text-amber-400" />
                Default Makan (Catering Off): <strong>{formatRupiah(payrollConfig.tarif_uang_makan_harian)} / hari</strong>
              </span>
            </div>

            {hasMissingStaff && (
              <button
                onClick={() => initializePayrollMonth(selectedYear, selectedMonth, selectedMonthName)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-xs transition cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                {currentMonthItems.length === 0
                  ? `Buat Payroll ${selectedMonthName} ${selectedYear}`
                  : 'Sinkronkan Staff Baru'}
              </button>
            )}
          </div>

          {/* Tabel Payroll Bulanan per Staff */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <SortControl
                sortBy={paySortBy}
                onSortByChange={setPaySortBy}
                sortOrder={paySortOrder}
                onSortOrderChange={setPaySortOrder}
                options={[
                  { value: 'total_gaji', label: 'Total Gaji Bersih' },
                  { value: 'nama_staff', label: 'Nama Staff (A-Z)' },
                  { value: 'total_upah_tetap', label: 'Upah Tetap' },
                  { value: 'total_transport', label: 'Transport' },
                  { value: 'total_uang_makan', label: 'Uang Makan' },
                  { value: 'total_lembur', label: 'Lembur' },
                  { value: 'total_insentif', label: 'Insentif' },
                  { value: 'status_bayar', label: 'Status Bayar' }
                ]}
                ascLabel="Asc ↑"
                descLabel="Desc ↓"
              />
              <span className="text-xs font-semibold text-slate-500">
                {sortedMonthItems.length} Staff Bulan {selectedMonthName}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-3.5 px-4 font-bold border-r border-slate-700">Nama Staff & Jabatan</th>
                    <th className="py-3.5 px-3 font-bold text-right border-r border-slate-700">
                      Upah Tetap
                      <span className="block text-[10px] font-normal text-slate-300">Tetap + Jabatan</span>
                    </th>
                    <th className="py-3.5 px-3 font-bold text-right border-r border-slate-700">
                      Transport
                      <span className="block text-[10px] font-normal text-slate-300">Reimburse Harian</span>
                    </th>
                    <th className="py-3.5 px-3 font-bold text-right border-r border-slate-700">
                      Uang Makan
                      <span className="block text-[10px] font-normal text-slate-300">Catering Off</span>
                    </th>
                    <th className="py-3.5 px-3 font-bold text-right border-r border-slate-700">
                      Lembur
                      <span className="block text-[10px] font-normal text-slate-300">Jam × Tarif Tetap</span>
                    </th>
                    <th className="py-3.5 px-3 font-bold text-right border-r border-slate-700">
                      Insentif
                      <span className="block text-[10px] font-normal text-slate-300">Project Selesai</span>
                    </th>
                    <th className="py-3.5 px-4 font-bold text-right border-r border-slate-700 bg-slate-800">
                      Total Gaji Bersih
                    </th>
                    <th className="py-3.5 px-3 font-bold text-center border-r border-slate-700">Status</th>
                    <th className="py-3.5 px-3 font-bold text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedMonthItems.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-slate-500">
                        <p className="font-bold text-sm text-slate-700 mb-2">
                          Belum ada data payroll untuk {selectedMonthName} {selectedYear}.
                        </p>
                        <button
                          onClick={() => initializePayrollMonth(selectedYear, selectedMonth, selectedMonthName)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          Buat Daftar Payroll {selectedMonthName} {selectedYear} Otomatis
                        </button>
                      </td>
                    </tr>
                  ) : (
                    sortedMonthItems.map((item) => {
                      const totalJam = (item.lembur_entries || []).reduce((acc, l) => acc + Number(l.jumlah_jam), 0);
                      const isPaid = item.status_bayar === 'Sudah Dibayar';
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3.5 px-4 border-r border-slate-100">
                            <p className="font-bold text-slate-900 text-xs sm:text-sm">{item.nama_staff}</p>
                            <p className="text-[11px] text-slate-500 font-medium">{item.jabatan}</p>
                          </td>

                          <td className="py-3.5 px-3 text-right border-r border-slate-100 whitespace-nowrap">
                            <p className="font-bold text-slate-900">{formatRupiah(item.total_upah_tetap)}</p>
                            <p className="text-[10px] text-slate-500">
                              {formatRupiah(item.tunjangan_tetap)} + {formatRupiah(item.tunjangan_jabatan)}
                            </p>
                          </td>

                          <td className="py-3.5 px-3 text-right border-r border-slate-100 whitespace-nowrap">
                            <p className="font-bold text-slate-800">{formatRupiah(item.total_transport)}</p>
                            <p className="text-[10px] text-slate-500">
                              {(item.transport_entries || []).length} hari klaim
                            </p>
                          </td>

                          <td className="py-3.5 px-3 text-right border-r border-slate-100 whitespace-nowrap">
                            <p className="font-bold text-slate-800">{formatRupiah(item.total_uang_makan)}</p>
                            <p className="text-[10px] text-slate-500">
                              {(item.makan_entries || []).length} hari catering off
                            </p>
                          </td>

                          <td className="py-3.5 px-3 text-right border-r border-slate-100 whitespace-nowrap">
                            <p className="font-bold text-slate-800">{formatRupiah(item.total_lembur)}</p>
                            <p className="text-[10px] text-slate-500">{totalJam} jam lembur</p>
                          </td>

                          <td className="py-3.5 px-3 text-right border-r border-slate-100 whitespace-nowrap">
                            <p className="font-bold text-emerald-700">{formatRupiah(item.total_insentif)}</p>
                            <p className="text-[10px] text-slate-500">
                              {(item.insentif_entries || []).length} project
                            </p>
                          </td>

                          <td className="py-3.5 px-4 text-right border-r border-slate-100 whitespace-nowrap bg-slate-50/70">
                            <p className="font-black text-slate-950 text-xs sm:text-sm">
                              {formatRupiah(item.total_gaji)}
                            </p>
                          </td>

                          <td className="py-3.5 px-3 text-center border-r border-slate-100 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                isPaid
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                  : 'bg-amber-50 text-amber-800 border-amber-300'
                              }`}
                            >
                              {isPaid ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                              {item.status_bayar}
                            </span>
                            {item.tanggal_bayar && (
                              <span className="block text-[10px] text-slate-400 mt-0.5">
                                {formatDateClean(item.tanggal_bayar)}
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-3 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleOpenEditPayroll(item)}
                                className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                                title="Input Transport, Uang Makan, Lembur & Insentif"
                              >
                                <Edit2 className="w-3 h-3" />
                                Input Variabel
                              </button>

                              {!isPaid && (
                                <button
                                  onClick={() => setPayConfirmItem(item)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                                  title="Tandai Sudah Dibayar"
                                >
                                  <Check className="w-3 h-3" />
                                  Bayar
                                </button>
                              )}

                              <button
                                onClick={() => setPrintableDoc({ type: 'payroll', data: item })}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                                title="Cetak Slip Gaji PDF"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* VIEW 2: REKAP BULANAN 12 BULAN */}
      {viewMode === 'rekap_tahunan' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900">
                Rekapitulasi Payroll Bulanan Tahun {selectedYear}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Ringkasan pengeluaran gaji tetap & upah tidak tetap dari Januari sampai Desember {selectedYear}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Total Akumulasi Tahun {selectedYear}</span>
              <span className="text-xl font-black text-blue-700">{formatRupiah(totalYearlyPayroll)}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <SortControl
                sortBy={rekapSortBy}
                onSortByChange={setRekapSortBy}
                sortOrder={rekapSortOrder}
                onSortOrderChange={setRekapSortOrder}
                options={[
                  { value: 'bulan', label: 'Urutan Bulan' },
                  { value: 'total', label: 'Total Payroll' },
                  { value: 'tetap', label: 'Upah Tetap' },
                  { value: 'lembur', label: 'Lembur' },
                  { value: 'insentif', label: 'Insentif' }
                ]}
                ascLabel="Jan → Des (Asc)"
                descLabel="Des → Jan (Desc)"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-3.5 px-4 font-bold border-r border-slate-700">Bulan</th>
                    <th className="py-3.5 px-3 font-bold text-center border-r border-slate-700">Jml Staff</th>
                    <th className="py-3.5 px-3 font-bold text-right border-r border-slate-700">Upah Tetap</th>
                    <th className="py-3.5 px-3 font-bold text-right border-r border-slate-700">Transport</th>
                    <th className="py-3.5 px-3 font-bold text-right border-r border-slate-700">Uang Makan</th>
                    <th className="py-3.5 px-3 font-bold text-right border-r border-slate-700">Lembur</th>
                    <th className="py-3.5 px-3 font-bold text-right border-r border-slate-700">Insentif</th>
                    <th className="py-3.5 px-4 font-bold text-right border-r border-slate-700">Total Payroll</th>
                    <th className="py-3.5 px-3 font-bold text-center border-r border-slate-700">Status</th>
                    <th className="py-3.5 px-3 font-bold text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedYearlySummary.map((row) => (
                    <tr key={row.bulan} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4 font-bold text-slate-900 border-r border-slate-100">
                        {row.namaBulan} {selectedYear}
                      </td>
                      <td className="py-3 px-3 text-center font-semibold text-slate-700 border-r border-slate-100">
                        {row.staffCount > 0 ? `${row.staffCount} org` : '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-slate-800 border-r border-slate-100">
                        {row.tetap > 0 ? formatRupiah(row.tetap) : '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-slate-700 border-r border-slate-100">
                        {row.transport > 0 ? formatRupiah(row.transport) : '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-slate-700 border-r border-slate-100">
                        {row.makan > 0 ? formatRupiah(row.makan) : '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-slate-700 border-r border-slate-100">
                        {row.lembur > 0 ? formatRupiah(row.lembur) : '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-emerald-700 border-r border-slate-100">
                        {row.insentif > 0 ? formatRupiah(row.insentif) : '-'}
                      </td>
                      <td className="py-3 px-4 text-right font-black text-slate-900 border-r border-slate-100">
                        {row.total > 0 ? formatRupiah(row.total) : '-'}
                      </td>
                      <td className="py-3 px-3 text-center border-r border-slate-100">
                        {row.staffCount === 0 ? (
                          <span className="text-[11px] text-slate-400 font-medium">Belum dibuat</span>
                        ) : row.paid === row.staffCount ? (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Lunas ({row.paid}/{row.staffCount})
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            Proses ({row.paid}/{row.staffCount})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => {
                            setSelectedMonth(row.bulan);
                            setViewMode('bulanan');
                          }}
                          className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Buka Bulan
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: KELOLA UPAH TIDAK TETAP STAFF (DENGAN UPAH TETAP READ-ONLY) */}
      {editingPayroll && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-5 sm:p-7 shadow-xl border border-slate-200 animate-in fade-in max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">
                  Rincian Payroll: {editingPayroll.nama_staff} ({editingPayroll.nama_bulan} {editingPayroll.tahun})
                </h3>
                <p className="text-xs text-slate-500 font-medium">{editingPayroll.jabatan}</p>
              </div>
              <button
                onClick={() => setEditingPayroll(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditedPayroll} className="space-y-5">
              {/* BAGIAN 1: UPAH TETAP (TANPA INPUT - OTOMATIS) */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-600" />
                    Upah Tetap (Otomatis — Tanpa Input Bulanan)
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">
                    Total Tetap: <strong className="text-slate-900">{formatRupiah(editingPayroll.total_upah_tetap)}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800">1. Tunjangan Tetap (Gaji Tetap)</p>
                      <p className="text-[11px] text-slate-500">Gaji pokok tetap bulanan (tanpa input)</p>
                    </div>
                    <span className="font-black text-sm text-slate-900">{formatRupiah(editingPayroll.tunjangan_tetap)}</span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800">2. Tunjangan Jabatan</p>
                      <p className="text-[11px] text-slate-500">Tetap sesuai jabatan staff ({editingPayroll.jabatan})</p>
                    </div>
                    <span className="font-black text-sm text-slate-900">{formatRupiah(editingPayroll.tunjangan_jabatan)}</span>
                  </div>
                </div>
              </div>

              {/* BAGIAN 2: UPAH TIDAK TETAP (4 TABS HARIAN & PROJECT) */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <div className="bg-slate-100 p-2 flex flex-wrap gap-1.5 border-b border-slate-200">
                  <button
                    type="button"
                    onClick={() => setActiveVariableTab('transport')}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activeVariableTab === 'transport' ? 'bg-slate-900 text-white shadow-xs' : 'bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Car className="w-3.5 h-3.5" />
                    1. Transport ({editingPayroll.transport_entries.length} hr)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveVariableTab('makan')}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activeVariableTab === 'makan' ? 'bg-slate-900 text-white shadow-xs' : 'bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Utensils className="w-3.5 h-3.5" />
                    2. Uang Makan ({editingPayroll.makan_entries.length} hr)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveVariableTab('lembur')}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activeVariableTab === 'lembur' ? 'bg-slate-900 text-white shadow-xs' : 'bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    3. Lembur ({editingPayroll.lembur_entries.reduce((a, l) => a + l.jumlah_jam, 0)} jam)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveVariableTab('insentif')}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activeVariableTab === 'insentif' ? 'bg-slate-900 text-white shadow-xs' : 'bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" />
                    4. Insentif Project ({editingPayroll.insentif_entries.length})
                  </button>
                </div>

                <div className="p-4 bg-white space-y-4">
                  {/* TAB 1: TRANSPORT REIMBURSE HARIAN */}
                  {activeVariableTab === 'transport' && (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-600 font-medium">
                        Catat tanggal berapa saja dalam bulan <strong>{editingPayroll.nama_bulan}</strong> staff memakai uang pribadi untuk transport (sistem reimburse):
                      </p>
                      <div className="grid grid-cols-12 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 items-end">
                        <div className="col-span-12 sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Tanggal</label>
                          <input
                            type="date"
                            value={trDate}
                            onChange={(e) => setTrDate(e.target.value)}
                            className="w-full p-2 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                        </div>
                        <div className="col-span-12 sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Nominal Reimburse (Rp)</label>
                          <input
                            type="number"
                            min="1000"
                            value={trNominal}
                            onChange={(e) => setTrNominal(Number(e.target.value))}
                            className="w-full p-2 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                          />
                        </div>
                        <div className="col-span-12 sm:col-span-4">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Keperluan / Rute</label>
                          <input
                            type="text"
                            placeholder="Contoh: Beli material pakai motor pribadi"
                            value={trKet}
                            onChange={(e) => setTrKet(e.target.value)}
                            className="w-full p-2 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                        </div>
                        <div className="col-span-12 sm:col-span-2">
                          <button
                            type="button"
                            onClick={handleAddTransport}
                            className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Tambah
                          </button>
                        </div>
                      </div>

                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                        {editingPayroll.transport_entries.length === 0 ? (
                          <p className="p-4 text-center text-xs text-slate-400">Belum ada klaim reimburse transport bulan ini.</p>
                        ) : (
                          editingPayroll.transport_entries.map((tr) => (
                            <div key={tr.id} className="p-3 flex items-center justify-between text-xs hover:bg-slate-50">
                              <div>
                                <span className="font-bold text-slate-900">{formatDateClean(tr.tanggal)}</span>
                                <span className="mx-2 text-slate-300">•</span>
                                <span className="text-slate-600">{tr.keterangan}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-black text-slate-900">{formatRupiah(tr.nominal)}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveTransport(tr.id)}
                                  className="text-rose-500 hover:text-rose-700 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="text-right text-xs font-bold text-slate-800">
                        Total Transport ({editingPayroll.transport_entries.length} hari):{' '}
                        <span className="text-blue-700 font-black text-sm">{formatRupiah(editingPayroll.total_transport)}</span>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: UANG MAKAN (CATERING TIDAK DATANG) */}
                  {activeVariableTab === 'makan' && (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-600 font-medium">
                        Catat tanggal hari apa saja <strong>catering tidak datang</strong> sehingga dihitung uang makan harian (reimburse). Default tarif:{' '}
                        <strong>{formatRupiah(payrollConfig.tarif_uang_makan_harian)}/hari</strong>.
                      </p>
                      <div className="grid grid-cols-12 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 items-end">
                        <div className="col-span-12 sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Catering Off</label>
                          <input
                            type="date"
                            value={mkDate}
                            onChange={(e) => setMkDate(e.target.value)}
                            className="w-full p-2 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                        </div>
                        <div className="col-span-12 sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Nominal Reimburse (Rp)</label>
                          <input
                            type="number"
                            min="1000"
                            value={mkNominal}
                            onChange={(e) => setMkNominal(Number(e.target.value))}
                            className="w-full p-2 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                          />
                        </div>
                        <div className="col-span-12 sm:col-span-4">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Keterangan</label>
                          <input
                            type="text"
                            placeholder="Contoh: Catering tidak datang / libur"
                            value={mkKet}
                            onChange={(e) => setMkKet(e.target.value)}
                            className="w-full p-2 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                        </div>
                        <div className="col-span-12 sm:col-span-2">
                          <button
                            type="button"
                            onClick={handleAddMakan}
                            className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Tambah
                          </button>
                        </div>
                      </div>

                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                        {editingPayroll.makan_entries.length === 0 ? (
                          <p className="p-4 text-center text-xs text-slate-400">Belum ada klaim uang makan bulan ini.</p>
                        ) : (
                          editingPayroll.makan_entries.map((mk) => (
                            <div key={mk.id} className="p-3 flex items-center justify-between text-xs hover:bg-slate-50">
                              <div>
                                <span className="font-bold text-slate-900">{formatDateClean(mk.tanggal)}</span>
                                <span className="mx-2 text-slate-300">•</span>
                                <span className="text-slate-600">{mk.keterangan}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-black text-slate-900">{formatRupiah(mk.nominal)}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMakan(mk.id)}
                                  className="text-rose-500 hover:text-rose-700 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="text-right text-xs font-bold text-slate-800">
                        Total Uang Makan ({editingPayroll.makan_entries.length} hari):{' '}
                        <span className="text-blue-700 font-black text-sm">{formatRupiah(editingPayroll.total_uang_makan)}</span>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: LEMBUR HARIAN (NOMINAL TETAP PER JAM) */}
                  {activeVariableTab === 'lembur' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50 border border-blue-200 px-3 py-2 rounded-xl text-xs">
                        <span className="text-blue-900 font-medium">
                          Cukup input <strong>jumlah jam lembur per hari</strong>. Nominal per jam bersifat tetap:
                        </span>
                        <span className="font-black text-blue-800">{formatRupiah(payrollConfig.tarif_lembur_per_jam)} / jam</span>
                      </div>
                      <div className="grid grid-cols-12 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 items-end">
                        <div className="col-span-12 sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Lembur</label>
                          <input
                            type="date"
                            value={lbDate}
                            onChange={(e) => setLbDate(e.target.value)}
                            className="w-full p-2 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                        </div>
                        <div className="col-span-6 sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Jml Jam (1 Hari)</label>
                          <input
                            type="number"
                            min="0.5"
                            step="0.5"
                            value={lbJam}
                            onChange={(e) => setLbJam(Number(e.target.value))}
                            className="w-full p-2 rounded-lg border border-slate-300 text-xs font-black text-center bg-white"
                          />
                        </div>
                        <div className="col-span-6 sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-500 mb-1">Otomatis</label>
                          <div className="p-2 rounded-lg bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800 text-right">
                            {formatRupiah(Math.round(lbJam * payrollConfig.tarif_lembur_per_jam))}
                          </div>
                        </div>
                        <div className="col-span-12 sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Pekerjaan</label>
                          <input
                            type="text"
                            placeholder="Contoh: Las rangka unit"
                            value={lbKet}
                            onChange={(e) => setLbKet(e.target.value)}
                            className="w-full p-2 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                        </div>
                        <div className="col-span-12 sm:col-span-2">
                          <button
                            type="button"
                            onClick={handleAddLembur}
                            className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Tambah
                          </button>
                        </div>
                      </div>

                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                        {editingPayroll.lembur_entries.length === 0 ? (
                          <p className="p-4 text-center text-xs text-slate-400">Belum ada catatan jam lembur bulan ini.</p>
                        ) : (
                          editingPayroll.lembur_entries.map((lb) => (
                            <div key={lb.id} className="p-3 flex items-center justify-between text-xs hover:bg-slate-50">
                              <div>
                                <span className="font-bold text-slate-900">{formatDateClean(lb.tanggal)}</span>
                                <span className="mx-2 text-slate-300">•</span>
                                <span className="font-bold text-blue-700">{lb.jumlah_jam} jam</span>
                                <span className="text-slate-500 ml-1">(@ {formatRupiah(lb.tarif_per_jam)})</span>
                                {lb.keterangan && <span className="text-slate-600 ml-2">— {lb.keterangan}</span>}
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-black text-slate-900">{formatRupiah(lb.total)}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveLembur(lb.id)}
                                  className="text-rose-500 hover:text-rose-700 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="text-right text-xs font-bold text-slate-800">
                        Total Lembur ({editingPayroll.lembur_entries.reduce((a, l) => a + l.jumlah_jam, 0)} jam):{' '}
                        <span className="text-blue-700 font-black text-sm">{formatRupiah(editingPayroll.total_lembur)}</span>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: INSENTIF PROJECT SELESAI */}
                  {activeVariableTab === 'insentif' && (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-600 font-medium">
                        Bonus insentif yang dibayarkan setiap kali project karoseri selesai dikerjakan:
                      </p>
                      <div className="grid grid-cols-12 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 items-end">
                        <div className="col-span-12 sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Tanggal Project Selesai</label>
                          <input
                            type="date"
                            value={inDate}
                            onChange={(e) => setInDate(e.target.value)}
                            className="w-full p-2 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                        </div>
                        <div className="col-span-12 sm:col-span-4">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama Project / Unit</label>
                          <input
                            type="text"
                            list="hpp-project-options"
                            placeholder="Pilih atau ketik nama project..."
                            value={inProyek}
                            onChange={(e) => setInProyek(e.target.value)}
                            className="w-full p-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                          />
                          <datalist id="hpp-project-options">
                            {hppList.map((h) => (
                              <option key={h.id_proyek} value={`${h.nama_proyek} (${h.id_proyek})`} />
                            ))}
                          </datalist>
                        </div>
                        <div className="col-span-12 sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Nominal Bonus (Rp)</label>
                          <input
                            type="number"
                            min="1000"
                            value={inNominal}
                            onChange={(e) => setInNominal(Number(e.target.value))}
                            className="w-full p-2 rounded-lg border border-slate-300 text-xs font-bold text-emerald-800 bg-white"
                          />
                        </div>
                        <div className="col-span-12 sm:col-span-2">
                          <button
                            type="button"
                            onClick={handleAddInsentif}
                            className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Tambah
                          </button>
                        </div>
                      </div>

                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                        {editingPayroll.insentif_entries.length === 0 ? (
                          <p className="p-4 text-center text-xs text-slate-400">Belum ada bonus insentif project bulan ini.</p>
                        ) : (
                          editingPayroll.insentif_entries.map((ins) => (
                            <div key={ins.id} className="p-3 flex items-center justify-between text-xs hover:bg-slate-50">
                              <div>
                                <span className="font-bold text-slate-900">{ins.nama_proyek}</span>
                                <span className="mx-2 text-slate-300">•</span>
                                <span className="text-slate-500">{formatDateClean(ins.tanggal)}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-black text-emerald-700">{formatRupiah(ins.nominal)}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveInsentif(ins.id)}
                                  className="text-rose-500 hover:text-rose-700 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="text-right text-xs font-bold text-slate-800">
                        Total Insentif Project:{' '}
                        <span className="text-emerald-700 font-black text-sm">{formatRupiah(editingPayroll.total_insentif)}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer Ringkasan Take Home Pay */}
              <div className="p-4 bg-slate-900 text-white rounded-xl flex flex-col sm:flex-row justify-between items-center gap-3">
                <div className="text-xs space-y-0.5">
                  <p className="text-slate-400">
                    Upah Tetap: <strong className="text-white">{formatRupiah(editingPayroll.total_upah_tetap)}</strong> + Upah Tidak Tetap:{' '}
                    <strong className="text-blue-300">{formatRupiah(editingPayroll.total_upah_tidak_tetap)}</strong>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    (Transport {formatRupiah(editingPayroll.total_transport)} • Makan {formatRupiah(editingPayroll.total_uang_makan)} • Lembur {formatRupiah(editingPayroll.total_lembur)} • Insentif {formatRupiah(editingPayroll.total_insentif)})
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 block uppercase font-bold">Total Gaji Diterima</span>
                  <span className="text-xl font-black text-white">{formatRupiah(editingPayroll.total_gaji)}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setEditingPayroll(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs sm:text-sm hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold text-xs sm:text-sm shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  {isSaving ? 'Menyimpan...' : 'Simpan Data Payroll'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: PENGATURAN UPAH TETAP, TARIF LEMBUR & MASTER STAFF */}
      {isConfigModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-xl border border-slate-200 animate-in fade-in max-h-[92vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                <Settings2 className="w-5 h-5 text-blue-600" />
                Pengaturan Tarif Tetap & Tunjangan Jabatan Staff
              </h3>
              <button
                onClick={() => setIsConfigModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveConfig} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tunjangan Tetap / Gaji Tetap (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={cfgDraft.tunjangan_tetap_default}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, tunjangan_tetap_default: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold bg-white"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Otomatis terisi tanpa input di payroll bulanan</p>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tarif Lembur Tetap / Jam (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={cfgDraft.tarif_lembur_per_jam}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, tarif_lembur_per_jam: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold bg-white"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Dikalikan otomatis dengan jam lembur harian</p>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Default Uang Makan / Hari (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={cfgDraft.tarif_uang_makan_harian}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, tarif_uang_makan_harian: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold bg-white"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Berlaku saat catering tidak datang</p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isSaving ? 'Menyimpan...' : 'Simpan Tarif Global'}
                </button>
              </div>
            </form>

            {/* Daftar Master Staff & Tunjangan Jabatan Berbeda */}
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-700" />
                <h4 className="font-bold text-slate-900 text-sm">Daftar Staff & Tunjangan Jabatan (Berbeda Tiap Staff)</h4>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                {payrollStaffList.map((st) => {
                  const draftVal = staffJabatanDrafts[st.id] ?? st.tunjangan_jabatan;
                  const isDirty = Number(draftVal) !== Number(st.tunjangan_jabatan);
                  return (
                    <div key={st.id} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white">
                      <div>
                        <p className="font-bold text-slate-900">{st.nama} <span className="text-slate-400 font-mono text-[10px]">({st.id})</span></p>
                        <p className="text-slate-500">{st.jabatan}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-500">Tunj. Jabatan:</span>
                        <input
                          type="number"
                          min="0"
                          value={draftVal}
                          onChange={(e) =>
                            setStaffJabatanDrafts((prev) => ({
                              ...prev,
                              [st.id]: Number(e.target.value)
                            }))
                          }
                          className="w-32 p-1.5 rounded-lg border border-slate-300 text-right font-bold text-slate-900"
                        />
                        {isDirty && (
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleSaveStaffRow(st)}
                            className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            {isSaving && <Loader2 className="w-3 h-3 animate-spin" />}
                            Simpan
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deletePayrollStaff(st.id)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 cursor-pointer"
                          title="Hapus staff"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Form Tambah Staff Baru */}
              <div className="grid grid-cols-12 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 items-end text-xs">
                <div className="col-span-12 sm:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama Staff Baru</label>
                  <input
                    type="text"
                    placeholder="Contoh: Teknisi C"
                    value={newStaffNama}
                    onChange={(e) => setNewStaffNama(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div className="col-span-12 sm:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Jabatan</label>
                  <input
                    type="text"
                    placeholder="Contoh: Welder / Helper"
                    value={newStaffJabatan}
                    onChange={(e) => setNewStaffJabatan(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div className="col-span-8 sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tunj. Jabatan (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={newStaffTunjJabatan}
                    onChange={(e) => setNewStaffTunjJabatan(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border border-slate-300 font-bold bg-white"
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleAddNewStaff}
                    className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-500 text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                    {isSaving ? 'Menyimpan...' : 'Tambah'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: KONFIRMASI BAYAR GAJI */}
      {payConfirmItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-black text-slate-900">Konfirmasi Pembayaran Gaji</h3>
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
              <p>Staff: <strong>{payConfirmItem.nama_staff}</strong> ({payConfirmItem.jabatan})</p>
              <p>Periode: <strong>{payConfirmItem.nama_bulan} {payConfirmItem.tahun}</strong></p>
              <p>Total Dibayarkan: <strong className="text-emerald-700 text-sm">{formatRupiah(payConfirmItem.total_gaji)}</strong></p>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={recordToLedgerOnPay}
                onChange={(e) => setRecordToLedgerOnPay(e.target.checked)}
                className="mt-0.5 rounded border-slate-300"
              />
              <span>
                Catat otomatis sebagai pengeluaran kas di <strong>Buku Besar (General Ledger)</strong>.
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setPayConfirmItem(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleConfirmPay}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isSaving ? 'Memproses...' : 'Konfirmasi Sudah Dibayar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
