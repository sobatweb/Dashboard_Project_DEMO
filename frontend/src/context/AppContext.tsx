import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import type {
  AdminUser,
  StokItem,
  MutasiStokItem,
  AccountCode,
  LedgerItem,
  HPPItem,
  HPPMaterialRow,
  HPPJasaRow,
  VendorItem,
  PettyCashItem,
  PettyCashConfig,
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
  initialVendors,
  initialPettyCash,
  initialPettyCashConfig,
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
import {
  getCurrentTimeWithSeconds,
  getCurrentDateTimeWithSeconds,
  formatRupiah,
  mingguKeBerapa,
  singkatNamaMaterial,
  buatPetaKodeInduk,
  hitungKodePemakaian,
  pilihMaterialUtama
} from '../services/utils';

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
  vendorList: VendorItem[];
  pettyCashList: PettyCashItem[];
  pettyCashConfig: PettyCashConfig;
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
  isSaving: boolean;
  savingText: string;
  notification: NotificationState | null;
  notify: (message: string, type?: 'success' | 'error' | 'info') => void;
  refreshFromGAS: () => Promise<void>;
  
  // CRUD Handlers
  addOrUpdateStok: (item: StokItem) => Promise<void>;
  updateHargaMaterial: (kode_barang: string, harga_baru: number) => Promise<void>;
  recordMutasi: (mutasi: Omit<MutasiStokItem, 'id'>) => Promise<void>;
  addLedgerEntry: (entry: Omit<LedgerItem, 'id_transaksi' | 'saldo'>) => Promise<void>;
  addOrUpdateHPP: (hpp: HPPItem) => Promise<void>;
  deleteHPP: (id_proyek: string) => Promise<void>;
  deleteStokItem: (kode_barang: string) => Promise<void>;
  gabungMaterialKembar: () => Promise<void>;
  addOrUpdateVendor: (vendor: VendorItem) => Promise<void>;
  updateHargaVendor: (kode_vendor: string, harga_baru: number) => Promise<void>;
  deleteVendorItem: (kode_vendor: string) => Promise<void>;
  addPettyCash: (item: Omit<PettyCashItem, 'id' | 'tahun' | 'bulan' | 'minggu' | 'created_at'>) => Promise<void>;
  deletePettyCash: (id: string) => Promise<void>;
  updatePettyCashConfig: (cfg: PettyCashConfig) => Promise<void>;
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
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [savingText, setSavingText] = useState<string>('Menyimpan data...');
  const pendingSavesCountRef = useRef<number>(0);

  const runWithSaving = async <T,>(label: string, fn: () => Promise<T>): Promise<T> => {
    pendingSavesCountRef.current += 1;
    setSavingText(label);
    setIsSaving(true);
    try {
      return await fn();
    } finally {
      pendingSavesCountRef.current = Math.max(0, pendingSavesCountRef.current - 1);
      if (pendingSavesCountRef.current === 0) {
        setIsSaving(false);
      }
    }
  };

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

  // Stok Barang (v4: material dipecah per project + jejak perubahan harga)
  const [stokList, setStokList] = useState<StokItem[]>(() => {
    try {
      const savedV4 = localStorage.getItem('asa_stok_v4');
      if (savedV4) return JSON.parse(savedV4);

      const savedV3 = localStorage.getItem('asa_stok_v3');
      if (savedV3) {
        // Data lama belum punya relasi project: perlakukan sebagai Stok Umum
        const prev = JSON.parse(savedV3) as StokItem[];
        return prev.map((item) => ({
          ...item,
          kode_induk: item.kode_induk || item.kode_barang,
          kode_proyek: item.kode_proyek || '',
          nama_proyek: item.nama_proyek || ''
        }));
      }
    } catch {}
    return initialStok;
  });

  // Vendor jasa pihak ketiga
  const [vendorList, setVendorList] = useState<VendorItem[]>(() => {
    try {
      const saved = localStorage.getItem('asa_vendor_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return initialVendors;
  });

  // Petty cash (kas kecil mingguan)
  const [pettyCashList, setPettyCashList] = useState<PettyCashItem[]>(() => {
    try {
      const saved = localStorage.getItem('asa_pettycash_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return initialPettyCash;
  });

  const [pettyCashConfig, setPettyCashConfig] = useState<PettyCashConfig>(() => {
    try {
      const saved = localStorage.getItem('asa_pettycash_config_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return initialPettyCashConfig;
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
  useEffect(() => { localStorage.setItem('asa_stok_v4', JSON.stringify(stokList)); }, [stokList]);
  useEffect(() => { localStorage.setItem('asa_vendor_v1', JSON.stringify(vendorList)); }, [vendorList]);
  useEffect(() => { localStorage.setItem('asa_pettycash_v1', JSON.stringify(pettyCashList)); }, [pettyCashList]);
  useEffect(() => { localStorage.setItem('asa_pettycash_config_v1', JSON.stringify(pettyCashConfig)); }, [pettyCashConfig]);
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
        if (data.vendor && data.vendor.length) setVendorList(data.vendor);
        if (data.pettyCash && data.pettyCash.length) setPettyCashList(data.pettyCash);
        if (data.pettyCashConfig && data.pettyCashConfig.length) {
          const cfg = data.pettyCashConfig[0];
          if (cfg?.anggaran_per_minggu) {
            setPettyCashConfig({ anggaran_per_minggu: Number(cfg.anggaran_per_minggu) || 0 });
          }
        }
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
    const stampedItem: StokItem = {
      ...item,
      kode_induk: item.kode_induk || item.kode_barang,
      kode_proyek: item.kode_proyek || '',
      nama_proyek: item.nama_proyek || ''
    };

    await runWithSaving(`Menyimpan material "${stampedItem.nama_barang}"...`, async () => {
      setStokList((prev) => {
        const exists = prev.some((s) => s.kode_barang === stampedItem.kode_barang);
        return exists
          ? prev.map((s) => (s.kode_barang === stampedItem.kode_barang ? stampedItem : s))
          : [...prev, stampedItem];
      });

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'stok', stampedItem);
        } catch (err) {
          console.error(err);
          notify('Tersimpan di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      const labelProyek = stampedItem.nama_proyek
        ? ` (Project: ${stampedItem.nama_proyek})`
        : ' (Stok Umum)';
      notify(`Data stok material ${stampedItem.nama_barang}${labelProyek} berhasil disimpan!`, 'success');
    });
  };

  /**
   * Update harga satuan satu baris material.
   * Harga disimpan PER BARIS PROJECT, jadi mengubah harga di satu project
   * tidak mengubah harga material yang sama di project lain.
   */
  const updateHargaMaterial = async (kode_barang: string, harga_baru: number) => {
    const target = stokList.find((s) => s.kode_barang === kode_barang);
    if (!target) return;

    const hargaLama = Number(target.harga_satuan) || 0;
    const hargaFinal = Number(harga_baru) || 0;
    if (hargaLama === hargaFinal) {
      notify('Harga tidak berubah, tidak ada yang disimpan.', 'info');
      return;
    }

    const updatedItem: StokItem = {
      ...target,
      harga_satuan: hargaFinal,
      harga_updated_at: getCurrentDateTimeWithSeconds(),
      harga_updated_by: currentAdmin.name,
      updated_at: new Date().toISOString().split('T')[0]
    };

    await runWithSaving(`Memperbarui harga "${target.nama_barang}"...`, async () => {
      setStokList((prev) =>
        prev.map((s) => (s.kode_barang === kode_barang ? updatedItem : s))
      );

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'stok', updatedItem);
        } catch (err) {
          console.error(err);
          notify('Harga terupdate di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(
        `Harga ${target.nama_barang} (${kode_barang}) diubah: ${formatRupiah(hargaLama)} -> ${formatRupiah(hargaFinal)}`,
        'success'
      );
    });
  };

  const recordMutasi = async (mutasiData: Omit<MutasiStokItem, 'id'>) => {
    await runWithSaving(`Mencatat mutasi ${mutasiData.jenis_mutasi} ${mutasiData.nama_barang}...`, async () => {
      const newId = `MUT-${String(mutasiList.length + 1).padStart(3, '0')}`;

      // Ambil identitas project dari baris stok yang dimutasi
      const sourceStok = stokList.find((s) => s.kode_barang === mutasiData.kode_barang);
      const newMutasi: MutasiStokItem = {
        id: newId,
        ...mutasiData,
        kode_proyek: mutasiData.kode_proyek || sourceStok?.kode_proyek || '',
        nama_proyek: mutasiData.nama_proyek || sourceStok?.nama_proyek || ''
      };
      setMutasiList([newMutasi, ...mutasiList]);

      // Update stok
      const stokItem = sourceStok;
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

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'mutasiStok', newMutasi);
        } catch (err) {
          console.error(err);
          notify('Mutasi tersimpan di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Mutasi ${mutasiData.jenis_mutasi} ${mutasiData.nama_barang} berhasil dicatat!`, 'success');
    });
  };

  const addLedgerEntry = async (entry: Omit<LedgerItem, 'id_transaksi' | 'saldo'>) => {
    await runWithSaving(`Menyimpan transaksi "${entry.deskripsi}"...`, async () => {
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

      setLedgerList((prev) => [...prev, newLedgerItem]);

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'generalLedger', newLedgerItem);
        } catch (err) {
          console.error(err);
          notify('Transaksi tersimpan di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Transaksi buku besar ${entry.deskripsi} (${finalWaktu}) berhasil dicatat!`, 'success');
    });
  };

  const hitungStatusStok = (sisa: number): StokItem['status_stok'] =>
    sisa <= 5 ? 'Kritis' : sisa <= 15 ? 'Menipis' : 'Aman';

  /** Kode material baru yang belum dipakai baris stok manapun. */
  const kodeMaterialBaru = (base: string, rows: StokItem[]): string => {
    let kandidat = base;
    let n = 2;
    while (rows.some((s) => s.kode_barang === kandidat)) {
      kandidat = `${base}${n}`;
      n += 1;
    }
    return kandidat;
  };

  /** Menjumlahkan pemakaian tiap material pada satu daftar baris HPP. */
  const hitungPemakaian = (rows: HPPMaterialRow[] | undefined) => {
    const map = new Map<string, number>();
    (rows || []).forEach((r) => {
      const kode = (r.kode_barang || '').trim();
      if (!kode) return;
      map.set(kode, (map.get(kode) || 0) + (Number(r.jumlah) || 0));
    });
    return map;
  };

  /**
   * Menghubungkan tiap material HPP ke material di menu Stok, lalu memperbarui
   * angka pemakaiannya. HPP TIDAK pernah menggandakan material: ia memakai yang
   * sudah ada, sehingga menyimpan HPP mengurangi sisa stok material tersebut.
   * Selisih dihitung terhadap versi HPP sebelumnya, jadi menyimpan berulang kali
   * tidak menggandakan pengurangan.
   */
  const terapkanPemakaianHPP = (
    hpp: HPPItem,
    prevStok: StokItem[],
    prevHppList: HPPItem[],
    prevVendor: VendorItem[]
  ): { hppFinal: HPPItem; stokFinal: StokItem[]; vendorFinal: VendorItem[] } => {
    const working = [...prevStok];
    const vendorKerja = [...prevVendor];
    const today = new Date().toISOString().split('T')[0];

    const barisTerhubung: HPPMaterialRow[] = (hpp.material_rows || []).map((row) => {
      const nama = (row.nama_material || '').trim();
      if (!nama) return row;
      const namaKey = nama.toLowerCase();

      let idx = row.kode_barang
        ? working.findIndex((s) => s.kode_barang === row.kode_barang)
        : -1;
      if (idx < 0) {
        idx = working.findIndex(
          (s) => (s.nama_barang || '').trim().toLowerCase() === namaKey
        );
      }

      // Material belum terdaftar di menu Stok: daftarkan dengan stok masuk 0
      // supaya terlihat jelas bahwa barangnya belum pernah dibeli.
      if (idx < 0) {
        working.push({
          kode_barang: kodeMaterialBaru(singkatNamaMaterial(nama), working),
          nama_barang: nama,
          kategori: row.kategori || 'Komponen',
          spesifikasi: row.ukuran_spesifikasi || '',
          satuan: row.satuan || 'Unit',
          stok_masuk: 0,
          terpakai: 0,
          sisa_barang: 0,
          harga_satuan: Number(row.harga_satuan) || 0,
          lokasi_gudang: 'Gudang Karoseri',
          status_stok: 'Kritis',
          updated_at: today,
          sumber: 'hpp'
        });
        idx = working.length - 1;
      }

      return { ...row, kode_barang: working[idx].kode_barang };
    });

    // Kode induk dan nomor pemakaian SELALU dihitung ulang dari nama material,
    // jadi perubahan aturan singkatan langsung berlaku tanpa migrasi data.
    const petaInduk = buatPetaKodeInduk(working);

    working.forEach((st, i) => {
      const induk = petaInduk.get(st.kode_barang);
      if (induk && st.kode_induk !== induk) {
        working[i] = { ...st, kode_induk: induk };
      }
    });

    const semuaHpp = [
      ...prevHppList.filter((h) => h.id_proyek !== hpp.id_proyek),
      { ...hpp, material_rows: barisTerhubung }
    ];

    // Nomor pemakaian berjalan per keluarga material, mencakup semua ukuran
    const pasangan: { kodeBarang: string; kodeProyek: string }[] = [];
    semuaHpp.forEach((h) => {
      const sudah = new Set<string>();
      (h.material_rows || []).forEach((r) => {
        const kb = (r.kode_barang || '').trim();
        if (!kb || sudah.has(kb)) return;
        sudah.add(kb);
        pasangan.push({ kodeBarang: kb, kodeProyek: h.id_proyek });
      });
    });

    const petaPemakaian = hitungKodePemakaian(pasangan, petaInduk);

    const barisBaru: HPPMaterialRow[] = barisTerhubung.map((row) => {
      const kodeBarang = (row.kode_barang || '').trim();
      if (!kodeBarang) return row;
      return {
        ...row,
        kode_alokasi: petaPemakaian.get(`${kodeBarang}|${hpp.id_proyek}`) || ''
      };
    });

    const sebelum = hitungPemakaian(
      prevHppList.find((h) => h.id_proyek === hpp.id_proyek)?.material_rows
    );
    const sesudah = hitungPemakaian(barisBaru);

    const semuaKode = Array.from(
      new Set([...Array.from(sebelum.keys()), ...Array.from(sesudah.keys())])
    );

    semuaKode.forEach((kode) => {
      const delta = (sesudah.get(kode) || 0) - (sebelum.get(kode) || 0);
      if (delta === 0) return;
      const i = working.findIndex((s) => s.kode_barang === kode);
      if (i < 0) return;
      const prev = working[i];
      const terpakai = Math.max(0, (Number(prev.terpakai) || 0) + delta);
      const sisa = (Number(prev.stok_masuk) || 0) - terpakai;
      working[i] = {
        ...prev,
        terpakai,
        sisa_barang: sisa,
        status_stok: hitungStatusStok(sisa),
        updated_at: today
      };
    });

    // Jasa & upah pekerjaan ditautkan ke menu Vendor. Vendor tidak punya stok,
    // jadi tidak ada angka yang berkurang; satu vendor boleh dipakai banyak project.
    const jasaBaru: HPPJasaRow[] = (hpp.jasa_rows || []).map((row) => {
      const namaJasa = (row.nama_jasa || '').trim();
      if (!namaJasa) return row;
      const kunci = namaJasa.toLowerCase();

      let vIdx = row.kode_vendor
        ? vendorKerja.findIndex((v) => v.kode_vendor === row.kode_vendor)
        : -1;
      if (vIdx < 0) {
        vIdx = vendorKerja.findIndex(
          (v) => (v.nama_jasa || '').trim().toLowerCase() === kunci
        );
      }

      // Jasa yang belum terdaftar otomatis masuk ke menu Vendor
      if (vIdx < 0) {
        const nomor = vendorKerja.length + 1;
        let kode = `VND-${String(nomor).padStart(3, '0')}`;
        let n = nomor;
        while (vendorKerja.some((v) => v.kode_vendor === kode)) {
          n += 1;
          kode = `VND-${String(n).padStart(3, '0')}`;
        }

        vendorKerja.push({
          kode_vendor: kode,
          nama_jasa: namaJasa,
          nama_vendor: 'Belum diisi',
          kategori: 'Jasa Pekerjaan',
          rincian: row.rincian_pekerjaan || '',
          harga: Number(row.biaya_jasa) || 0,
          kontak: '',
          status: 'Aktif',
          updated_at: today
        });
        vIdx = vendorKerja.length - 1;
      }

      return { ...row, kode_vendor: vendorKerja[vIdx].kode_vendor };
    });

    return {
      hppFinal: { ...hpp, material_rows: barisBaru, jasa_rows: jasaBaru },
      stokFinal: working,
      vendorFinal: vendorKerja
    };
  };

  const addOrUpdateHPP = async (hpp: HPPItem) => {
    await runWithSaving(`Menyimpan HPP Unit "${hpp.nama_proyek}"...`, async () => {
      const { hppFinal, stokFinal, vendorFinal } = terapkanPemakaianHPP(
        hpp,
        stokList,
        hppList,
        vendorList
      );
      const stokBerubah = stokFinal.filter((row) => !stokList.includes(row));
      const vendorBaru = vendorFinal.filter((v) => !vendorList.includes(v));

      setHppList((prev) => {
        const exists = prev.some((h) => h.id_proyek === hppFinal.id_proyek);
        return exists
          ? prev.map((h) => (h.id_proyek === hppFinal.id_proyek ? hppFinal : h))
          : [...prev, hppFinal];
      });
      if (stokBerubah.length > 0) setStokList(stokFinal);
      if (vendorBaru.length > 0) setVendorList(vendorFinal);

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'hppProduksi', hppFinal);
          for (const row of stokBerubah) {
            await saveToGAS(scriptUrl, 'stok', row);
          }
          for (const v of vendorBaru) {
            await saveToGAS(scriptUrl, 'vendor', v);
          }
        } catch (err) {
          console.error(err);
          notify('HPP tersimpan di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }

      notify(
        stokBerubah.length > 0
          ? `HPP Unit "${hppFinal.nama_proyek}" disimpan. Sisa stok ${stokBerubah.length} material diperbarui.`
          : `HPP Unit "${hppFinal.nama_proyek}" berhasil disimpan!`,
        'success'
      );
    });
  };

  /**
   * Menghapus HPP. Material TIDAK ikut dihapus dari menu Stok, hanya jumlah
   * pemakaiannya yang dikembalikan sesuai yang tercatat di HPP tersebut.
   */
  const deleteHPP = async (id_proyek: string) => {
    const target = hppList.find((h) => h.id_proyek === id_proyek);
    if (!target) return;

    const today = new Date().toISOString().split('T')[0];
    const kembali = hitungPemakaian(target.material_rows);

    const stokFinal = stokList.map((st) => {
      const jumlah = kembali.get(st.kode_barang);
      if (!jumlah) return st;
      const terpakai = Math.max(0, (Number(st.terpakai) || 0) - jumlah);
      const sisa = (Number(st.stok_masuk) || 0) - terpakai;
      return {
        ...st,
        terpakai,
        sisa_barang: sisa,
        status_stok: hitungStatusStok(sisa),
        updated_at: today
      };
    });

    const stokBerubah = stokFinal.filter((row) => !stokList.includes(row));

    await runWithSaving(`Menghapus HPP Unit ${id_proyek}...`, async () => {
      setHppList((prev) => prev.filter((h) => h.id_proyek !== id_proyek));
      if (stokBerubah.length > 0) setStokList(stokFinal);

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'deleteHpp', { id_proyek });
          for (const row of stokBerubah) {
            await saveToGAS(scriptUrl, 'stok', row);
          }
        } catch (err) {
          console.error(err);
          notify('Terhapus di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }

      notify(
        stokBerubah.length > 0
          ? `HPP Unit "${target.nama_proyek}" dihapus. Stok ${stokBerubah.length} material dikembalikan.`
          : `HPP Unit "${target.nama_proyek}" dihapus dari daftar.`,
        'info'
      );
    });
  };

  /**
   * Menggabungkan material yang namanya sama menjadi satu baris:
   * stok masuk dan terpakai dijumlahkan, harga memakai yang tertinggi.
   * Baris HPP yang menunjuk material lama diarahkan ke baris yang bertahan.
   */
  const gabungMaterialKembar = async () => {
    const grup = new Map<string, StokItem[]>();
    stokList.forEach((st) => {
      const kunci = (st.nama_barang || '').trim().toLowerCase();
      if (!kunci) return;
      grup.set(kunci, [...(grup.get(kunci) || []), st]);
    });

    const kembar = Array.from(grup.values()).filter((g) => g.length > 1);
    if (kembar.length === 0) {
      notify('Tidak ada material dengan nama yang sama.', 'info');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const pemetaan = new Map<string, string>(); // kode lama -> kode yang bertahan
    const dihapus: string[] = [];
    const hasilGabung: StokItem[] = [];

    kembar.forEach((anggota) => {
      const utama = pilihMaterialUtama(anggota);
      const masuk = anggota.reduce((acc, x) => acc + (Number(x.stok_masuk) || 0), 0);
      const terpakai = anggota.reduce((acc, x) => acc + (Number(x.terpakai) || 0), 0);
      const harga = Math.max(...anggota.map((x) => Number(x.harga_satuan) || 0));
      const sisa = masuk - terpakai;

      anggota
        .filter((x) => x.kode_barang !== utama.kode_barang)
        .forEach((x) => {
          pemetaan.set(x.kode_barang, utama.kode_barang);
          dihapus.push(x.kode_barang);
        });

      hasilGabung.push({
        ...utama,
        spesifikasi: utama.spesifikasi || anggota.find((x) => x.spesifikasi)?.spesifikasi || '',
        stok_masuk: masuk,
        terpakai,
        sisa_barang: sisa,
        harga_satuan: harga,
        status_stok: hitungStatusStok(sisa),
        updated_at: today
      });
    });

    // Arahkan baris HPP yang memakai material lama ke material yang bertahan
    const hppDiperbarui: HPPItem[] = [];
    const hppFinal = hppList.map((h) => {
      let berubah = false;
      const rows = (h.material_rows || []).map((r) => {
        const baru = r.kode_barang ? pemetaan.get(r.kode_barang) : undefined;
        if (!baru) return r;
        berubah = true;
        return { ...r, kode_barang: baru };
      });
      if (!berubah) return h;
      const diperbarui = { ...h, material_rows: rows };
      hppDiperbarui.push(diperbarui);
      return diperbarui;
    });

    const stokFinal = stokList
      .filter((st) => !dihapus.includes(st.kode_barang))
      .map((st) => hasilGabung.find((g) => g.kode_barang === st.kode_barang) || st);

    await runWithSaving(`Menggabungkan ${kembar.length} material kembar...`, async () => {
      setStokList(stokFinal);
      if (hppDiperbarui.length > 0) setHppList(hppFinal);

      if (scriptUrl && isConnected) {
        try {
          for (const row of hasilGabung) {
            await saveToGAS(scriptUrl, 'stok', row);
          }
          if (dihapus.length > 0) {
            await saveToGAS(scriptUrl, 'deleteStok', { kode_barang: dihapus });
          }
          for (const h of hppDiperbarui) {
            await saveToGAS(scriptUrl, 'hppProduksi', h);
          }
        } catch (err) {
          console.error(err);
          notify('Tergabung di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }

      notify(
        `${kembar.length} nama material digabung, ${dihapus.length} baris kembar dihapus.`,
        'success'
      );
    });
  };

  // ==========================================
  // VENDOR JASA PIHAK KETIGA
  // Tidak punya stok: hanya daftar jasa yang tersedia beserta harga tetapnya.
  // ==========================================

  const addOrUpdateVendor = async (vendor: VendorItem) => {
    await runWithSaving(`Menyimpan vendor "${vendor.nama_jasa}"...`, async () => {
      setVendorList((prev) => {
        const ada = prev.some((v) => v.kode_vendor === vendor.kode_vendor);
        return ada
          ? prev.map((v) => (v.kode_vendor === vendor.kode_vendor ? vendor : v))
          : [...prev, vendor];
      });

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'vendor', vendor);
        } catch (err) {
          console.error(err);
          notify('Tersimpan di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Vendor "${vendor.nama_jasa}" (${vendor.nama_vendor}) berhasil disimpan!`, 'success');
    });
  };

  const updateHargaVendor = async (kode_vendor: string, harga_baru: number) => {
    const target = vendorList.find((v) => v.kode_vendor === kode_vendor);
    if (!target) return;

    const hargaLama = Number(target.harga) || 0;
    const hargaFinal = Number(harga_baru) || 0;
    if (hargaLama === hargaFinal) {
      notify('Harga tidak berubah, tidak ada yang disimpan.', 'info');
      return;
    }

    const updated: VendorItem = {
      ...target,
      harga: hargaFinal,
      harga_updated_at: getCurrentDateTimeWithSeconds(),
      harga_updated_by: currentAdmin.name,
      updated_at: new Date().toISOString().split('T')[0]
    };

    await runWithSaving(`Memperbarui harga "${target.nama_jasa}"...`, async () => {
      setVendorList((prev) => prev.map((v) => (v.kode_vendor === kode_vendor ? updated : v)));

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'vendor', updated);
        } catch (err) {
          console.error(err);
          notify('Harga terupdate di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(
        `Harga ${target.nama_jasa} diubah: ${formatRupiah(hargaLama)} -> ${formatRupiah(hargaFinal)}`,
        'success'
      );
    });
  };

  const deleteVendorItem = async (kode_vendor: string) => {
    const target = vendorList.find((v) => v.kode_vendor === kode_vendor);
    if (!target) return;

    const dipakai = hppList.filter((h) =>
      (h.jasa_rows || []).some((r) => r.kode_vendor === kode_vendor)
    );
    if (dipakai.length > 0) {
      notify(
        `Vendor "${target.nama_jasa}" masih dipakai di project: ${dipakai
          .map((h) => h.nama_proyek)
          .join(', ')}. Hapus dulu dari HPP-nya.`,
        'error'
      );
      return;
    }

    await runWithSaving(`Menghapus vendor "${target.nama_jasa}"...`, async () => {
      setVendorList((prev) => prev.filter((v) => v.kode_vendor !== kode_vendor));

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'deleteVendor', { kode_vendor: [kode_vendor] });
        } catch (err) {
          console.error(err);
          notify('Terhapus di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Vendor "${target.nama_jasa}" (${kode_vendor}) dihapus.`, 'info');
    });
  };

  // ==========================================
  // PETTY CASH (KAS KECIL MINGGUAN)
  // ==========================================

  const addPettyCash = async (
    item: Omit<PettyCashItem, 'id' | 'tahun' | 'bulan' | 'minggu' | 'created_at'>
  ) => {
    const tanggal = (item.tanggal || '').trim() || new Date().toISOString().split('T')[0];
    const [thnStr, blnStr] = tanggal.split('-');
    const tahun = Number(thnStr);
    const bulan = Number(blnStr);
    const minggu = mingguKeBerapa(tanggal);

    const urut = pettyCashList.filter((p) => p.tahun === tahun && p.bulan === bulan).length + 1;
    const id = `PC-${tahun}-${String(bulan).padStart(2, '0')}-${String(urut).padStart(3, '0')}`;

    const baru: PettyCashItem = {
      ...item,
      id,
      tanggal,
      tahun,
      bulan,
      minggu,
      created_at: getCurrentDateTimeWithSeconds()
    };

    await runWithSaving(`Mencatat pengeluaran "${baru.keterangan}"...`, async () => {
      setPettyCashList((prev) => [...prev, baru]);

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'pettyCash', baru);
        } catch (err) {
          console.error(err);
          notify('Tercatat di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(
        `Pengeluaran ${formatRupiah(baru.nominal)} pada minggu ke-${minggu} berhasil dicatat!`,
        'success'
      );
    });
  };

  const deletePettyCash = async (id: string) => {
    const target = pettyCashList.find((p) => p.id === id);
    if (!target) return;

    await runWithSaving(`Menghapus catatan "${target.keterangan}"...`, async () => {
      setPettyCashList((prev) => prev.filter((p) => p.id !== id));

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'deletePettyCash', { id: [id] });
        } catch (err) {
          console.error(err);
          notify('Terhapus di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Catatan ${target.keterangan} (${formatRupiah(target.nominal)}) dihapus.`, 'info');
    });
  };

  const updatePettyCashConfig = async (cfg: PettyCashConfig) => {
    await runWithSaving('Menyimpan anggaran mingguan petty cash...', async () => {
      setPettyCashConfig(cfg);

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'pettyCashConfig', { id: 'CONFIG', ...cfg });
        } catch (err) {
          console.error(err);
          notify('Tersimpan di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(
        `Anggaran petty cash diatur ${formatRupiah(cfg.anggaran_per_minggu)} per minggu.`,
        'success'
      );
    });
  };

  /** Menghapus satu material dari menu Stok. */
  const deleteStokItem = async (kode_barang: string) => {
    const target = stokList.find((s) => s.kode_barang === kode_barang);
    if (!target) return;

    const dipakai = hppList.filter((h) =>
      (h.material_rows || []).some((r) => r.kode_barang === kode_barang)
    );
    if (dipakai.length > 0) {
      notify(
        `Material "${target.nama_barang}" masih dipakai di project: ${dipakai
          .map((h) => h.nama_proyek)
          .join(', ')}. Hapus dulu dari HPP-nya.`,
        'error'
      );
      return;
    }

    await runWithSaving(`Menghapus material "${target.nama_barang}"...`, async () => {
      setStokList((prev) => prev.filter((s) => s.kode_barang !== kode_barang));

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'deleteStok', { kode_barang: [kode_barang] });
        } catch (err) {
          console.error(err);
          notify('Terhapus di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Material "${target.nama_barang}" (${kode_barang}) dihapus.`, 'info');
    });
  };

  const saveQuotation = async (quote: QuotationItem) => {
    await runWithSaving(`Menyimpan Surat Penawaran ${quote.nomor_quote}...`, async () => {
      const exists = quotationList.some((q) => q.nomor_quote === quote.nomor_quote);
      const updated = exists
        ? quotationList.map((q) => (q.nomor_quote === quote.nomor_quote ? quote : q))
        : [quote, ...quotationList];
      setQuotationList(updated);

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'quotations', quote);
        } catch (err) {
          console.error(err);
          notify('SPH tersimpan di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Surat Penawaran Harga ${quote.nomor_quote} berhasil disimpan!`, 'success');
    });
  };

  const saveInvoice = async (inv: InvoiceItem) => {
    await runWithSaving(`Menerbitkan Invoice ${inv.nomor_inv}...`, async () => {
      const exists = invoiceList.some((i) => i.nomor_inv === inv.nomor_inv);
      const updated = exists
        ? invoiceList.map((i) => (i.nomor_inv === inv.nomor_inv ? inv : i))
        : [inv, ...invoiceList];
      setInvoiceList(updated);

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'invoices', inv);
        } catch (err) {
          console.error(err);
          notify('Invoice tersimpan di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Invoice ${inv.nomor_inv} berhasil diterbitkan!`, 'success');
    });
  };

  const updateInvoiceStatus = async (nomor_inv: string, status: 'Belum Bayar' | 'DP Diterima' | 'Lunas') => {
    await runWithSaving(`Memperbarui status Invoice ${nomor_inv}...`, async () => {
      const updated = invoiceList.map((inv) =>
        inv.nomor_inv === nomor_inv ? { ...inv, status_bayar: status } : inv
      );
      setInvoiceList(updated);

      const targetInv = updated.find((i) => i.nomor_inv === nomor_inv);
      if (targetInv && scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'invoices', targetInv);
        } catch (err) {
          console.error(err);
          notify('Status terupdate di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Status Invoice ${nomor_inv} diubah menjadi: ${status}`, 'success');
    });
  };

  const addOrUpdateMonthlyBudget = async (item: MonthlyBudgetItem) => {
    await runWithSaving(`Menyimpan anggaran ${item.nama_bulan} ${item.tahun}...`, async () => {
      const exists = monthlyBudgetList.some((b) => b.id === item.id);
      const updated = exists
        ? monthlyBudgetList.map((b) => (b.id === item.id ? item : b))
        : [...monthlyBudgetList, item];
      setMonthlyBudgetList(updated);

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'anggaranRealisasi', item);
        } catch (err) {
          console.error(err);
          notify('Anggaran tersimpan di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Anggaran bulan ${item.nama_bulan} ${item.tahun} berhasil diperbarui!`, 'success');
    });
  };

  const updatePayrollConfig = async (cfg: PayrollConfig) => {
    await runWithSaving('Menyimpan pengaturan tarif tetap payroll...', async () => {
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
      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'payrollConfig', cfg);
        } catch (err) {
          console.error(err);
        }
      }
      notify('Pengaturan tarif tetap & lembur payroll berhasil diperbarui!', 'success');
    });
  };

  const savePayrollStaff = async (staff: PayrollStaffMaster) => {
    await runWithSaving(`Menyimpan data staff ${staff.nama}...`, async () => {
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

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'payrollStaff', staff);
        } catch (err) {
          console.error(err);
          notify('Data staff tersimpan di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Data gaji tetap ${staff.nama} (${staff.jabatan}) berhasil disimpan!`, 'success');
    });
  };

  const deletePayrollStaff = (staffId: string) => {
    setPayrollStaffList(payrollStaffList.filter((s) => s.id !== staffId));
    notify('Data staff dihapus dari master payroll.', 'info');
  };

  const savePayrollItem = async (item: PayrollMonthlyItem) => {
    await runWithSaving(`Menyimpan payroll ${item.nama_staff}...`, async () => {
      const exists = payrollList.some((p) => p.id === item.id);
      const updated = exists
        ? payrollList.map((p) => (p.id === item.id ? item : p))
        : [...payrollList, item];
      setPayrollList(updated);

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'payroll', item);
        } catch (err) {
          console.error(err);
          notify('Payroll tersimpan di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Payroll ${item.nama_staff} (${item.nama_bulan} ${item.tahun}) berhasil disimpan!`, 'success');
    });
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
    const target = payrollList.find((p) => p.id === id);
    if (!target) return;

    await runWithSaving(`Memproses pembayaran gaji ${target.nama_staff}...`, async () => {
      const today = new Date().toISOString().split('T')[0];
      const updatedItem: PayrollMonthlyItem = {
        ...target,
        status_bayar: 'Sudah Dibayar',
        tanggal_bayar: today
      };

      setPayrollList((prev) => prev.map((p) => (p.id === id ? updatedItem : p)));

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
        try {
          await saveToGAS(scriptUrl, 'payroll', updatedItem);
        } catch (err) {
          console.error(err);
          notify('Status lunas tersimpan di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Gaji ${target.nama_staff} (${target.nama_bulan} ${target.tahun}) ditandai Sudah Dibayar!`, 'success');
    });
  };

  const saveAdmin = async (admin: AdminUser) => {
    await runWithSaving(`Menyimpan data admin ${admin.name}...`, async () => {
      const exists = admins.some((a) => a.id === admin.id);
      const updated = exists
        ? admins.map((a) => (a.id === admin.id ? admin : a))
        : [...admins, admin];
      setAdmins(updated);

      if (scriptUrl && isConnected) {
        try {
          await saveToGAS(scriptUrl, 'admins', admin);
        } catch (err) {
          console.error(err);
          notify('Data admin tersimpan di lokal, namun gagal sinkron ke Google Sheets.', 'error');
          return;
        }
      }
      notify(`Data admin ${admin.name} berhasil disimpan!`, 'success');
    });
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
        vendorList,
        pettyCashList,
        pettyCashConfig,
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
        isSaving,
        savingText,
        notification,
        notify,
        refreshFromGAS,
        addOrUpdateStok,
        updateHargaMaterial,
        recordMutasi,
        addLedgerEntry,
        addOrUpdateHPP,
        deleteHPP,
        deleteStokItem,
        gabungMaterialKembar,
        addOrUpdateVendor,
        updateHargaVendor,
        deleteVendorItem,
        addPettyCash,
        deletePettyCash,
        updatePettyCashConfig,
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
