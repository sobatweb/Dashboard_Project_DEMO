import React, { createContext, useContext, useState, useEffect } from 'react';
import type {
  AdminUser,
  StokItem,
  MutasiStokItem,
  AccountCode,
  LedgerItem,
  HPPItem,
  QuotationItem,
  InvoiceItem,
  MonthlyBudgetItem,
  PayrollConfig,
  PayrollStaffMaster,
  PayrollMonthlyItem,
  ActiveTab
} from '../types';
import { ROLE_PERMISSIONS } from '../types';
import {
  initialAdmins,
  initialAccountCodes,
  initialStok,
  initialMutasi,
  initialLedger,
  initialHPP,
  initialQuotations,
  initialInvoices,
  initialMonthlyBudgets,
  initialPayrollConfig,
  initialPayrollStaff,
  initialPayrollMonthly
} from '../services/mockData';
import {
  getStoredScriptUrl,
  setStoredScriptUrl,
  fetchAllFromGAS,
  saveToGAS,
  testGASConnection
} from '../services/api';
import { APP_CONFIG } from '../config';
import { getCurrentTimeWithSeconds, getCurrentDateTimeWithSeconds } from '../services/utils';

interface NotificationState {
  message: string;
  type: 'success' | 'error' | 'info';
}

interface PrintableDocState {
  type: 'invoice' | 'quotation' | 'payroll';
  data: InvoiceItem | QuotationItem | PayrollMonthlyItem;
}

interface AppContextType {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  currentAdmin: AdminUser;
  setCurrentAdmin: (admin: AdminUser) => void;
  admins: AdminUser[];
  
  // Mobile drawer
  isMobileDrawerOpen: boolean;
  setIsMobileDrawerOpen: (open: boolean) => void;

  // Master Kode Akun
  accountCodeList: AccountCode[];
  addAccountCode: (account: AccountCode) => void;

  // Modul Data
  stokList: StokItem[];
  mutasiList: MutasiStokItem[];
  ledgerList: LedgerItem[];
  hppList: HPPItem[];
  quotationList: QuotationItem[];
  invoiceList: InvoiceItem[];
  monthlyBudgetList: MonthlyBudgetItem[];
  payrollConfig: PayrollConfig;
  payrollStaffList: PayrollStaffMaster[];
  payrollList: PayrollMonthlyItem[];

  // Script & API Connection
  scriptUrl: string;
  updateScriptUrl: (url: string) => Promise<boolean>;
  isConnected: boolean;
  isLoading: boolean;
  notification: NotificationState | null;
  notify: (message: string, type?: 'success' | 'error' | 'info') => void;
  refreshFromGAS: () => Promise<void>;
  
  // CRUD Handlers
  addOrUpdateStok: (item: StokItem) => Promise<void>;
  recordMutasi: (mutasi: Omit<MutasiStokItem, 'id'>) => Promise<void>;
  addLedgerEntry: (entry: Omit<LedgerItem, 'id_transaksi' | 'saldo'>) => Promise<void>;
  addOrUpdateHPP: (hpp: HPPItem) => Promise<void>;
  deleteHPP: (id_proyek: string) => void;
  saveQuotation: (quote: QuotationItem) => Promise<void>;
  saveInvoice: (inv: InvoiceItem) => Promise<void>;
  updateInvoiceStatus: (nomor_inv: string, status: 'Belum Bayar' | 'DP Diterima' | 'Lunas') => Promise<void>;
  addOrUpdateMonthlyBudget: (item: MonthlyBudgetItem) => Promise<void>;
  updatePayrollConfig: (cfg: PayrollConfig) => Promise<void>;
  savePayrollStaff: (staff: PayrollStaffMaster) => Promise<void>;
  deletePayrollStaff: (staffId: string) => void;
  savePayrollItem: (item: PayrollMonthlyItem) => Promise<void>;
  initializePayrollMonth: (tahun: number, bulan: number, namaBulan: string) => void;
  markPayrollPaid: (id: string, recordToLedger?: boolean) => Promise<void>;
  saveAdmin: (admin: AdminUser) => Promise<void>;

  // Print Modal
  printableDoc: PrintableDocState | null;
  setPrintableDoc: (doc: PrintableDocState | null) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTabState] = useState<ActiveTab>('overview');
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const [notification, setNotification] = useState<NotificationState | null>(null);

  // Default scriptUrl: dari config jika di-hardcode, atau dari stored localStorage
  const defaultScriptUrl = APP_CONFIG.APPS_SCRIPT_URL || getStoredScriptUrl();
  const [scriptUrl, setScriptUrlState] = useState<string>(defaultScriptUrl);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Initialize Admins PT Asa Karoseri (v4 - dummy names)
  const [admins, setAdmins] = useState<AdminUser[]>(() => {
    try {
      const saved = localStorage.getItem('asa_admins_v4');
      if (saved) {
        const parsed = JSON.parse(saved);
        const hasRealName = parsed.some((a: AdminUser) => 
          /Hendra|Nur Hasanah|Ahmad Fauzi|Budi Santoso|Maya Kartika|Suhadi|Radina/i.test(a.name)
        );
        if (!hasRealName && Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch {}
    return initialAdmins;
  });

  const [currentAdmin, setCurrentAdminState] = useState<AdminUser>(() => admins[0] || initialAdmins[0]);

  // Master Kode Akun (v4: dengan detik waktu updated_at)
  const [accountCodeList, setAccountCodeList] = useState<AccountCode[]>(() => {
    try {
      const savedV4 = localStorage.getItem('asa_accounts_v4');
      if (savedV4) return JSON.parse(savedV4);
      const savedV3 = localStorage.getItem('asa_accounts_v3');
      if (savedV3) {
        const prev = JSON.parse(savedV3) as AccountCode[];
        return prev.map((acc) => {
          const mockMatch = initialAccountCodes.find((m) => m.kode === acc.kode);
          return {
            ...acc,
            updated_at: acc.updated_at || mockMatch?.updated_at || '2026-11-01 08:00:00'
          };
        });
      }
    } catch {}
    return initialAccountCodes;
  });

  // Stok Barang
  const [stokList, setStokList] = useState<StokItem[]>(() => {
    const saved = localStorage.getItem('asa_stok_v3');
    return saved ? JSON.parse(saved) : initialStok;
  });

  // Mutasi Stok
  const [mutasiList, setMutasiList] = useState<MutasiStokItem[]>(() => {
    const saved = localStorage.getItem('asa_mutasi_v3');
    return saved ? JSON.parse(saved) : initialMutasi;
  });

  // Buku Besar (General Ledger v4: dengan detik waktu HH:mm:ss)
  const [ledgerList, setLedgerList] = useState<LedgerItem[]>(() => {
    try {
      const savedV4 = localStorage.getItem('asa_ledger_v4');
      if (savedV4) return JSON.parse(savedV4);
      const savedV3 = localStorage.getItem('asa_ledger_v3');
      if (savedV3) {
        const prev = JSON.parse(savedV3) as LedgerItem[];
        return prev.map((trx) => {
          const mockMatch = initialLedger.find((m) => m.id_transaksi === trx.id_transaksi);
          if (mockMatch && !String(trx.tanggal).includes(':')) {
            return { ...trx, tanggal: mockMatch.tanggal, waktu: mockMatch.waktu };
          }
          return trx;
        });
      }
    } catch {}
    return initialLedger;
  });

  // HPP Produksi (v4: Katalog Unit + Ambulance Standar)
  const [hppList, setHppList] = useState<HPPItem[]>(() => {
    try {
      const savedV4 = localStorage.getItem('asa_hpp_v4');
      if (savedV4) return JSON.parse(savedV4);
      const savedV3 = localStorage.getItem('asa_hpp_v3');
      if (savedV3) {
        const prev = JSON.parse(savedV3) as HPPItem[];
        const customOnes = prev.filter((item) => item.id_proyek !== 'HPP-ASA-001');
        return [...initialHPP, ...customOnes];
      }
    } catch {}
    return initialHPP;
  });

  // Quotations / SPH
  const [quotationList, setQuotationList] = useState<QuotationItem[]>(() => {
    const saved = localStorage.getItem('asa_quotations_v3');
    return saved ? JSON.parse(saved) : initialQuotations;
  });

  // Invoices
  const [invoiceList, setInvoiceList] = useState<InvoiceItem[]>(() => {
    const saved = localStorage.getItem('asa_invoices_v3');
    return saved ? JSON.parse(saved) : initialInvoices;
  });

  // Anggaran Bulanan per Tahun
  const [monthlyBudgetList, setMonthlyBudgetList] = useState<MonthlyBudgetItem[]>(() => {
    const saved = localStorage.getItem('asa_budgets_v3');
    return saved ? JSON.parse(saved) : initialMonthlyBudgets;
  });

  // Payroll Config, Master Staff & Bulanan
  const [payrollConfig, setPayrollConfig] = useState<PayrollConfig>(() => {
    try {
      const saved = localStorage.getItem('asa_payroll_config_v1');
      return saved ? JSON.parse(saved) : initialPayrollConfig;
    } catch {
      return initialPayrollConfig;
    }
  });

  const [payrollStaffList, setPayrollStaffList] = useState<PayrollStaffMaster[]>(() => {
    try {
      const saved = localStorage.getItem('asa_payroll_staff_v1');
      return saved ? JSON.parse(saved) : initialPayrollStaff;
    } catch {
      return initialPayrollStaff;
    }
  });

  const [payrollList, setPayrollList] = useState<PayrollMonthlyItem[]>(() => {
    try {
      const saved = localStorage.getItem('asa_payroll_monthly_v1');
      return saved ? JSON.parse(saved) : initialPayrollMonthly;
    } catch {
      return initialPayrollMonthly;
    }
  });

  const [printableDoc, setPrintableDoc] = useState<PrintableDocState | null>(null);

  // Tab switcher with strict role enforcement
  const setActiveTab = (tab: ActiveTab) => {
    const allowed = ROLE_PERMISSIONS[currentAdmin.role] || ['stok'];
    if (allowed.includes(tab)) {
      setActiveTabState(tab);
    } else {
      setActiveTabState(allowed[0]);
    }
    // Close mobile drawer on tab switch
    setIsMobileDrawerOpen(false);
  };

  const setCurrentAdmin = (admin: AdminUser) => {
    setCurrentAdminState(admin);
    const allowed = ROLE_PERMISSIONS[admin.role] || ['stok'];
    if (!allowed.includes(activeTab)) {
      setActiveTabState(allowed[0]);
    }
    notify(`Beralih ke pengguna: ${admin.name} (${admin.roleTitle})`, 'info');
  };

  // Sync state ke LocalStorage
  useEffect(() => { localStorage.setItem('asa_admins_v4', JSON.stringify(admins)); }, [admins]);
  useEffect(() => { localStorage.setItem('asa_accounts_v4', JSON.stringify(accountCodeList)); }, [accountCodeList]);
  useEffect(() => { localStorage.setItem('asa_stok_v3', JSON.stringify(stokList)); }, [stokList]);
  useEffect(() => { localStorage.setItem('asa_mutasi_v3', JSON.stringify(mutasiList)); }, [mutasiList]);
  useEffect(() => { localStorage.setItem('asa_ledger_v4', JSON.stringify(ledgerList)); }, [ledgerList]);
  useEffect(() => { localStorage.setItem('asa_hpp_v4', JSON.stringify(hppList)); }, [hppList]);
  useEffect(() => { localStorage.setItem('asa_quotations_v3', JSON.stringify(quotationList)); }, [quotationList]);
  useEffect(() => { localStorage.setItem('asa_invoices_v3', JSON.stringify(invoiceList)); }, [invoiceList]);
  useEffect(() => { localStorage.setItem('asa_budgets_v3', JSON.stringify(monthlyBudgetList)); }, [monthlyBudgetList]);
  useEffect(() => { localStorage.setItem('asa_payroll_config_v1', JSON.stringify(payrollConfig)); }, [payrollConfig]);
  useEffect(() => { localStorage.setItem('asa_payroll_staff_v1', JSON.stringify(payrollStaffList)); }, [payrollStaffList]);
  useEffect(() => { localStorage.setItem('asa_payroll_monthly_v1', JSON.stringify(payrollList)); }, [payrollList]);

  const notify = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 4000);
  };

  const updateScriptUrl = async (url: string): Promise<boolean> => {
    setStoredScriptUrl(url);
    setScriptUrlState(url);
    if (!url.trim()) {
      setIsConnected(false);
      notify('Beralih ke mode penyimpanan lokal offline', 'info');
      return true;
    }

    setIsLoading(true);
    const ok = await testGASConnection(url);
    setIsConnected(ok);
    setIsLoading(false);

    if (ok) {
      notify('Berhasil terhubung ke Google Apps Script PT. Asa Karoseri!', 'success');
      refreshFromGAS();
      return true;
    } else {
      notify('Gagal terhubung. Pastikan Web App diset ke "Anyone"!', 'error');
      return false;
    }
  };

  const refreshFromGAS = async () => {
    if (!scriptUrl) return;
    setIsLoading(true);
    try {
      const data = await fetchAllFromGAS(scriptUrl);
      if (data) {
        if (data.stok && data.stok.length) setStokList(data.stok);
        if (data.mutasiStok && data.mutasiStok.length) setMutasiList(data.mutasiStok);
        if (data.generalLedger && data.generalLedger.length) setLedgerList(data.generalLedger);
        if (data.hppProduksi && data.hppProduksi.length) setHppList(data.hppProduksi);
        if (data.quotations && data.quotations.length) setQuotationList(data.quotations);
        if (data.invoices && data.invoices.length) setInvoiceList(data.invoices);
        if (data.anggaranRealisasi && data.anggaranRealisasi.length) setMonthlyBudgetList(data.anggaranRealisasi);
        if (data.payroll && data.payroll.length) setPayrollList(data.payroll);
        if (data.payrollStaff && data.payrollStaff.length) setPayrollStaffList(data.payrollStaff);
        if (data.admins && data.admins.length) setAdmins(data.admins);
        setIsConnected(true);
        notify('Data tersinkronisasi realtime dengan Google Sheets!', 'success');
      }
    } catch (err: any) {
      console.error(err);
      notify('Gagal memuat data dari Google Sheets. Menggunakan data lokal.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Auto connect if hardcoded
  useEffect(() => {
    if (scriptUrl) {
      testGASConnection(scriptUrl).then((ok) => {
        setIsConnected(ok);
        if (ok) refreshFromGAS();
      });
    }
  }, []);

  // CRUD Actions
  const addAccountCode = (account: AccountCode) => {
    const stampedAccount: AccountCode = {
      ...account,
      updated_at: account.updated_at || getCurrentDateTimeWithSeconds()
    };
    const exists = accountCodeList.some(a => a.kode === stampedAccount.kode);
    if (exists) {
      setAccountCodeList(accountCodeList.map(a => a.kode === stampedAccount.kode ? stampedAccount : a));
    } else {
      setAccountCodeList([...accountCodeList, stampedAccount]);
    }
    notify(`Kode Akun ${stampedAccount.kode} (${stampedAccount.nama}) berhasil disimpan!`, 'success');
  };

  const addOrUpdateStok = async (item: StokItem) => {
    const exists = stokList.some((s) => s.kode_barang === item.kode_barang);
    const updated = exists
      ? stokList.map((s) => (s.kode_barang === item.kode_barang ? item : s))
      : [...stokList, item];
    setStokList(updated);
    notify(`Data stok material ${item.nama_barang} berhasil disimpan!`, 'success');

    if (scriptUrl && isConnected) {
      await saveToGAS(scriptUrl, 'stok', item);
    }
  };

  const recordMutasi = async (mutasiData: Omit<MutasiStokItem, 'id'>) => {
    const newId = `MUT-${String(mutasiList.length + 1).padStart(3, '0')}`;
    const newMutasi: MutasiStokItem = { id: newId, ...mutasiData };
    setMutasiList([newMutasi, ...mutasiList]);

    // Update stok
    const stokItem = stokList.find((s) => s.kode_barang === mutasiData.kode_barang);
    if (stokItem) {
      let masuk = Number(stokItem.stok_masuk);
      let terpakai = Number(stokItem.terpakai);
      if (mutasiData.jenis_mutasi === 'Masuk') {
        masuk += Number(mutasiData.jumlah);
      } else {
        terpakai += Number(mutasiData.jumlah);
      }
      const sisa = masuk - terpakai;
      const status_stok = sisa <= 5 ? 'Kritis' : sisa <= 15 ? 'Menipis' : 'Aman';

      const updatedStok: StokItem = {
        ...stokItem,
        stok_masuk: masuk,
        terpakai,
        sisa_barang: sisa,
        status_stok,
        updated_at: new Date().toISOString().split('T')[0]
      };
      await addOrUpdateStok(updatedStok);
    }

    notify(`Mutasi ${mutasiData.jenis_mutasi} ${mutasiData.nama_barang} berhasil dicatat!`, 'success');
    if (scriptUrl && isConnected) {
      await saveToGAS(scriptUrl, 'mutasiStok', newMutasi);
    }
  };

  const addLedgerEntry = async (entry: Omit<LedgerItem, 'id_transaksi' | 'saldo'>) => {
    const lastSaldo = ledgerList.length > 0 ? ledgerList[ledgerList.length - 1].saldo : 0;
    const newSaldo = lastSaldo + Number(entry.kas_masuk) - Number(entry.kas_keluar);
    const newTrxId = `TRX-${new Date().getFullYear()}-${String(ledgerList.length + 1).padStart(3, '0')}`;

    const nowSec = getCurrentTimeWithSeconds();
    const rawTanggal = String(entry.tanggal || '').trim();
    const hasTimeInTanggal = rawTanggal.includes(':');
    const finalWaktu = entry.waktu
      ? entry.waktu.length === 5
        ? `${entry.waktu}:00`
        : entry.waktu
      : hasTimeInTanggal
      ? rawTanggal.split(/\s+/)[1] || nowSec
      : nowSec;
    const dateOnly = rawTanggal.split(/\s+/)[0] || new Date().toISOString().split('T')[0];
    const finalTanggal = hasTimeInTanggal ? rawTanggal : `${dateOnly} ${finalWaktu}`;

    const newLedgerItem: LedgerItem = {
      id_transaksi: newTrxId,
      ...entry,
      tanggal: finalTanggal,
      waktu: finalWaktu,
      saldo: newSaldo
    };

    setLedgerList([...ledgerList, newLedgerItem]);
    notify(`Transaksi buku besar ${entry.deskripsi} (${finalWaktu}) berhasil dicatat!`, 'success');

    if (scriptUrl && isConnected) {
      await saveToGAS(scriptUrl, 'generalLedger', newLedgerItem);
    }
  };

  const addOrUpdateHPP = async (hpp: HPPItem) => {
    const exists = hppList.some((h) => h.id_proyek === hpp.id_proyek);
    const updated = exists
      ? hppList.map((h) => (h.id_proyek === hpp.id_proyek ? hpp : h))
      : [...hppList, hpp];
    setHppList(updated);
    notify(`HPP Unit "${hpp.nama_proyek}" berhasil disimpan!`, 'success');

    if (scriptUrl && isConnected) {
      await saveToGAS(scriptUrl, 'hppProduksi', hpp);
    }
  };

  const deleteHPP = (id_proyek: string) => {
    setHppList(hppList.filter((h) => h.id_proyek !== id_proyek));
    notify(`Data HPP unit ${id_proyek} dihapus dari daftar.`, 'info');
  };

  const saveQuotation = async (quote: QuotationItem) => {
    const exists = quotationList.some((q) => q.nomor_quote === quote.nomor_quote);
    const updated = exists
      ? quotationList.map((q) => (q.nomor_quote === quote.nomor_quote ? quote : q))
      : [quote, ...quotationList];
    setQuotationList(updated);
    notify(`Surat Penawaran Harga ${quote.nomor_quote} berhasil disimpan!`, 'success');

    if (scriptUrl && isConnected) {
      await saveToGAS(scriptUrl, 'quotations', quote);
    }
  };

  const saveInvoice = async (inv: InvoiceItem) => {
    const exists = invoiceList.some((i) => i.nomor_inv === inv.nomor_inv);
    const updated = exists
      ? invoiceList.map((i) => (i.nomor_inv === inv.nomor_inv ? inv : i))
      : [inv, ...invoiceList];
    setInvoiceList(updated);
    notify(`Invoice ${inv.nomor_inv} berhasil diterbitkan!`, 'success');

    if (scriptUrl && isConnected) {
      await saveToGAS(scriptUrl, 'invoices', inv);
    }
  };

  const updateInvoiceStatus = async (nomor_inv: string, status: 'Belum Bayar' | 'DP Diterima' | 'Lunas') => {
    const updated = invoiceList.map((inv) =>
      inv.nomor_inv === nomor_inv ? { ...inv, status_bayar: status } : inv
    );
    setInvoiceList(updated);
    notify(`Status Invoice ${nomor_inv} diubah menjadi: ${status}`, 'success');

    const targetInv = updated.find((i) => i.nomor_inv === nomor_inv);
    if (targetInv && scriptUrl && isConnected) {
      await saveToGAS(scriptUrl, 'invoices', targetInv);
    }
  };

  const addOrUpdateMonthlyBudget = async (item: MonthlyBudgetItem) => {
    const exists = monthlyBudgetList.some((b) => b.id === item.id);
    const updated = exists
      ? monthlyBudgetList.map((b) => (b.id === item.id ? item : b))
      : [...monthlyBudgetList, item];
    setMonthlyBudgetList(updated);
    notify(`Anggaran bulan ${item.nama_bulan} ${item.tahun} berhasil diperbarui!`, 'success');

    if (scriptUrl && isConnected) {
      await saveToGAS(scriptUrl, 'anggaranRealisasi', item);
    }
  };

  const updatePayrollConfig = async (cfg: PayrollConfig) => {
    setPayrollConfig(cfg);
    // Sync default tunjangan tetap ke master staff & draft payroll bulan berjalan
    setPayrollStaffList((prev) =>
      prev.map((st) => ({ ...st, tunjangan_tetap: cfg.tunjangan_tetap_default }))
    );
    setPayrollList((prev) =>
      prev.map((item) => {
        if (item.status_bayar !== 'Draft') return item;
        const newLemburEntries = item.lembur_entries.map((lb) => ({
          ...lb,
          tarif_per_jam: cfg.tarif_lembur_per_jam,
          total: Number(lb.jumlah_jam) * Number(cfg.tarif_lembur_per_jam)
        }));
        const totalLembur = newLemburEntries.reduce((acc, curr) => acc + curr.total, 0);
        const totalUpahTetap = Number(cfg.tunjangan_tetap_default) + Number(item.tunjangan_jabatan);
        const totalUpahTidakTetap =
          Number(item.total_transport) +
          Number(item.total_uang_makan) +
          totalLembur +
          Number(item.total_insentif);
        return {
          ...item,
          tunjangan_tetap: cfg.tunjangan_tetap_default,
          total_upah_tetap: totalUpahTetap,
          lembur_entries: newLemburEntries,
          total_lembur: totalLembur,
          total_upah_tidak_tetap: totalUpahTidakTetap,
          total_gaji: totalUpahTetap + totalUpahTidakTetap
        };
      })
    );
    notify('Pengaturan tarif tetap & lembur payroll berhasil diperbarui!', 'success');
    if (scriptUrl && isConnected) {
      await saveToGAS(scriptUrl, 'payrollConfig', cfg);
    }
  };

  const savePayrollStaff = async (staff: PayrollStaffMaster) => {
    const exists = payrollStaffList.some((s) => s.id === staff.id);
    const updated = exists
      ? payrollStaffList.map((s) => (s.id === staff.id ? staff : s))
      : [...payrollStaffList, staff];
    setPayrollStaffList(updated);

    // Sync tunjangan jabatan & nama ke Draft payroll yang sudah ada
    setPayrollList((prev) =>
      prev.map((item) => {
        if (item.staff_id !== staff.id || item.status_bayar !== 'Draft') return item;
        const totalUpahTetap = Number(staff.tunjangan_tetap) + Number(staff.tunjangan_jabatan);
        return {
          ...item,
          nama_staff: staff.nama,
          jabatan: staff.jabatan,
          tunjangan_tetap: staff.tunjangan_tetap,
          tunjangan_jabatan: staff.tunjangan_jabatan,
          total_upah_tetap: totalUpahTetap,
          total_gaji: totalUpahTetap + Number(item.total_upah_tidak_tetap)
        };
      })
    );

    notify(`Data gaji tetap ${staff.nama} (${staff.jabatan}) berhasil disimpan!`, 'success');
    if (scriptUrl && isConnected) {
      await saveToGAS(scriptUrl, 'payrollStaff', staff);
    }
  };

  const deletePayrollStaff = (staffId: string) => {
    setPayrollStaffList(payrollStaffList.filter((s) => s.id !== staffId));
    notify('Data staff dihapus dari master payroll.', 'info');
  };

  const savePayrollItem = async (item: PayrollMonthlyItem) => {
    const exists = payrollList.some((p) => p.id === item.id);
    const updated = exists
      ? payrollList.map((p) => (p.id === item.id ? item : p))
      : [...payrollList, item];
    setPayrollList(updated);
    notify(`Payroll ${item.nama_staff} (${item.nama_bulan} ${item.tahun}) berhasil disimpan!`, 'success');

    if (scriptUrl && isConnected) {
      await saveToGAS(scriptUrl, 'payroll', item);
    }
  };

  const initializePayrollMonth = (tahun: number, bulan: number, namaBulan: string) => {
    const activeStaff = payrollStaffList.filter((s) => s.status === 'Aktif');
    const newRecords: PayrollMonthlyItem[] = [];

    activeStaff.forEach((st) => {
      const id = `PAY-${tahun}-${String(bulan).padStart(2, '0')}-${st.id.replace(/[^A-Z0-9]/gi, '')}`;
      const alreadyExists = payrollList.some(
        (p) => p.tahun === tahun && p.bulan === bulan && p.staff_id === st.id
      );
      if (!alreadyExists) {
        const upahTetap = Number(st.tunjangan_tetap) + Number(st.tunjangan_jabatan);
        newRecords.push({
          id,
          tahun,
          bulan,
          nama_bulan: namaBulan,
          staff_id: st.id,
          nama_staff: st.nama,
          jabatan: st.jabatan,
          tunjangan_tetap: st.tunjangan_tetap,
          tunjangan_jabatan: st.tunjangan_jabatan,
          total_upah_tetap: upahTetap,
          transport_entries: [],
          makan_entries: [],
          lembur_entries: [],
          insentif_entries: [],
          total_transport: 0,
          total_uang_makan: 0,
          total_lembur: 0,
          total_insentif: 0,
          total_upah_tidak_tetap: 0,
          total_gaji: upahTetap,
          status_bayar: 'Draft'
        });
      }
    });

    if (newRecords.length > 0) {
      setPayrollList([...payrollList, ...newRecords]);
      notify(`Daftar payroll ${namaBulan} ${tahun} dibuat untuk ${newRecords.length} staff!`, 'success');
    } else {
      notify(`Semua staff aktif sudah terdaftar di payroll ${namaBulan} ${tahun}.`, 'info');
    }
  };

  const markPayrollPaid = async (id: string, recordToLedger = false) => {
    const today = new Date().toISOString().split('T')[0];
    const target = payrollList.find((p) => p.id === id);
    if (!target) return;

    const updatedItem: PayrollMonthlyItem = {
      ...target,
      status_bayar: 'Sudah Dibayar',
      tanggal_bayar: today
    };

    setPayrollList(payrollList.map((p) => (p.id === id ? updatedItem : p)));
    notify(`Gaji ${target.nama_staff} (${target.nama_bulan} ${target.tahun}) ditandai Sudah Dibayar!`, 'success');

    if (recordToLedger) {
      await addLedgerEntry({
        tanggal: today,
        kode_akun: '5200-00-010',
        nama_akun: 'Upah Tukang & Welder',
        kategori: 'Payroll & Gaji',
        deskripsi: `Pembayaran Payroll ${target.nama_bulan} ${target.tahun} - ${target.nama_staff} (${target.jabatan})`,
        kas_masuk: 0,
        kas_keluar: target.total_gaji,
        bukti_nota: target.id,
        pic_admin: currentAdmin.name
      });
    }

    if (scriptUrl && isConnected) {
      await saveToGAS(scriptUrl, 'payroll', updatedItem);
    }
  };

  const saveAdmin = async (admin: AdminUser) => {
    const exists = admins.some((a) => a.id === admin.id);
    const updated = exists
      ? admins.map((a) => (a.id === admin.id ? admin : a))
      : [...admins, admin];
    setAdmins(updated);
    notify(`Data admin ${admin.name} berhasil disimpan!`, 'success');

    if (scriptUrl && isConnected) {
      await saveToGAS(scriptUrl, 'admins', admin);
    }
  };

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        currentAdmin,
        setCurrentAdmin,
        admins,
        isMobileDrawerOpen,
        setIsMobileDrawerOpen,
        accountCodeList,
        addAccountCode,
        stokList,
        mutasiList,
        ledgerList,
        hppList,
        quotationList,
        invoiceList,
        monthlyBudgetList,
        payrollConfig,
        payrollStaffList,
        payrollList,
        scriptUrl,
        updateScriptUrl,
        isConnected,
        isLoading,
        notification,
        notify,
        refreshFromGAS,
        addOrUpdateStok,
        recordMutasi,
        addLedgerEntry,
        addOrUpdateHPP,
        deleteHPP,
        saveQuotation,
        saveInvoice,
        updateInvoiceStatus,
        addOrUpdateMonthlyBudget,
        updatePayrollConfig,
        savePayrollStaff,
        deletePayrollStaff,
        savePayrollItem,
        initializePayrollMonth,
        markPayrollPaid,
        saveAdmin,
        printableDoc,
        setPrintableDoc
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
