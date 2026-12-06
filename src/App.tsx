import {
  Activity,
  BedDouble,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarOff,
  ClipboardList,
  Languages,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  Plus,
  Receipt,
  Search,
  Sun,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import type {
  Appointment,
  Department,
  Employee,
  HospitalBed,
  HospitalDatabase,
  InvoiceLineItem,
  LeaveRequest,
  Patient,
  PayrollRun,
  ShiftAssignment,
} from '../shared/types.ts';
import { DancingMouseEffect } from './components/DancingMouseEffect.tsx';
import { LoginModule, type AuthUser } from './components/LoginModule.tsx';
import { StaffAvatar } from './components/StaffAvatar.tsx';
import {
  AnimatedNavIcon,
  AnimatedPlusIcon,
  AnimatedSearchIcon,
  AnimatedThemeIcon,
  LiveHospitalHeartbeatLogo,
  LiveOperationsBeacon,
} from './components/AnimatedIcons.tsx';
import { AppointmentsModule } from './components/AppointmentsModule.tsx';
import { BedsModule } from './components/BedsModule.tsx';
import { BillingModule } from './components/BillingModule.tsx';
import { CommandPalette } from './components/CommandPalette.tsx';
import { DepartmentsModule } from './components/DepartmentsModule.tsx';
import { DirectoryModule } from './components/DirectoryModule.tsx';
import { LeaveModule } from './components/LeaveModule.tsx';
import { CLINICAL_EASE, SPRING_SNAPPY } from './components/MotionPrimitives.tsx';
import { OverviewModule, type NavTab } from './components/OverviewModule.tsx';
import { PatientsModule } from './components/PatientsModule.tsx';
import { PayrollModule } from './components/PayrollModule.tsx';
import { RosterModule } from './components/RosterModule.tsx';
import { hospitalApi } from './lib/api.ts';
import { I18nProvider, useI18n, type TranslationKey } from './lib/i18n.tsx';

const NAV_GROUPS: {
  groupKey: TranslationKey;
  items: { id: NavTab; labelKey: TranslationKey; icon: typeof LayoutDashboard }[];
}[] = [
  {
    groupKey: 'navGroupClinical',
    items: [
      { id: 'overview', labelKey: 'navOverview', icon: LayoutDashboard },
      { id: 'patients', labelKey: 'navPatients', icon: ClipboardList },
      { id: 'appointments', labelKey: 'navAppointments', icon: CalendarCheck },
      { id: 'beds', labelKey: 'navBeds', icon: BedDouble },
      { id: 'billing', labelKey: 'navBilling', icon: Receipt },
    ],
  },
  {
    groupKey: 'navGroupWorkforce',
    items: [
      { id: 'directory', labelKey: 'navDirectory', icon: Users },
      { id: 'payroll', labelKey: 'navPayroll', icon: Wallet },
      { id: 'leave', labelKey: 'navLeave', icon: CalendarOff },
      { id: 'roster', labelKey: 'navRoster', icon: CalendarClock },
      { id: 'departments', labelKey: 'navDepartments', icon: Building2 },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function AppContent() {
  const { lang, setLang, t, pick, digits, payrollStatus, bedStatus, appointmentStatus, leaveStatus } =
    useI18n();
  const [db, setDb] = useState<HospitalDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'ok' | 'err' } | null>(null);
  const [isDark, setIsDark] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      const stored = localStorage.getItem('dsh_auth_session');
      return stored ? (JSON.parse(stored) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  const handleLoginSuccess = (user: AuthUser) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('dsh_auth_session', JSON.stringify(user));
    } catch {
      // ignore
    }
    showToast(
      lang === 'bn'
        ? `স্বাগতম, ${pick(user.fullName, user.fullNameBn)}`
        : `Terminal unlocked: ${user.fullName}`
    );
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('dsh_auth_session');
    } catch {
      // ignore
    }
    showToast(
      lang === 'bn' ? 'সেশন সমাপ্ত হয়েছে। টার্মিনাল লক করা হয়েছে।' : 'Workstation locked & signed out.'
    );
  };

  // Contextual modal triggers
  const [isAddEmployeeOpen, setIsAddEmployeeOpen] = useState(false);
  const [isNewPayrollOpen, setIsNewPayrollOpen] = useState(false);
  const [isSubmitLeaveOpen, setIsSubmitLeaveOpen] = useState(false);
  const [isAssignShiftOpen, setIsAssignShiftOpen] = useState(false);
  const [isAddDeptOpen, setIsAddDeptOpen] = useState(false);
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const [isBookAptOpen, setIsBookAptOpen] = useState(false);
  const [isAddBedOpen, setIsAddBedOpen] = useState(false);
  const [isNewInvoiceOpen, setIsNewInvoiceOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const showToast = useCallback((message: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const data = await hospitalApi.fetchDatabase();
      setDb(data);
      setLoadError(null);
      setSelectedEmployee((prev) =>
        prev ? data.employees.find((e) => e.id === prev.id) ?? null : null
      );
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t('loadErrorFallback'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  // Employee & HR handlers
  const handleCreateEmployee = async (payload: Partial<Employee>) => {
    const created = await hospitalApi.createEmployee(payload);
    await refreshData();
    showToast(
      lang === 'bn'
        ? `নিবন্ধিত: ${pick(created.fullName, created.fullNameBn)} (${created.employeeCode})`
        : `Registered ${created.fullName} (${created.employeeCode})`
    );
  };

  const handleUpdateEmployee = async (id: string, payload: Partial<Employee>) => {
    const updated = await hospitalApi.updateEmployee(id, payload);
    await refreshData();
    showToast(
      lang === 'bn'
        ? `তথ্য হালনাগাদ: ${pick(updated.fullName, updated.fullNameBn)}`
        : `Updated record for ${updated.fullName}`
    );
  };

  const handleDeleteEmployee = async (id: string) => {
    await hospitalApi.deleteEmployee(id);
    await refreshData();
    showToast(
      lang === 'bn' ? 'কর্মীর তথ্য তালিকা থেকে সরানো হয়েছে' : 'Staff record removed from active directory'
    );
  };

  const handleCreateDepartment = async (payload: Partial<Department>) => {
    const dept = await hospitalApi.createDepartment(payload);
    await refreshData();
    showToast(
      lang === 'bn'
        ? `নতুন বিভাগ তৈরি হয়েছে: ${pick(dept.name, dept.nameBn)}`
        : `Created department ${dept.name}`
    );
  };

  // Payroll handlers
  const handleCreatePayrollRun = async (payload: {
    periodLabel: string;
    periodStart: string;
    periodEnd: string;
    payDate: string;
  }): Promise<PayrollRun> => {
    const res = await hospitalApi.createPayrollRun(payload);
    await refreshData();
    showToast(
      lang === 'bn'
        ? `${pick(res.run.periodLabel, res.run.periodLabelBn)} খসড়া বেতন রান তৈরি হয়েছে`
        : `Generated ${res.run.periodLabel} draft payroll`
    );
    return res.run;
  };

  const handleUpdatePayslip = async (
    id: string,
    payload: { overtimeHours?: number; onCallShifts?: number; hazardAllowance?: number }
  ) => {
    await hospitalApi.updatePayslip(id, payload);
    await refreshData();
    showToast(
      lang === 'bn'
        ? 'পে-স্লিপ ও মোট বেতন পুনরায় হিসাব করা হয়েছে'
        : 'Recalculated payslip and payroll totals'
    );
  };

  const handleUpdateRunStatus = async (id: string, status: PayrollRun['status']) => {
    const res = await hospitalApi.updatePayrollRunStatus(id, status);
    await refreshData();
    showToast(
      lang === 'bn'
        ? `${pick(res.run.periodLabel, res.run.periodLabelBn)} বেতন ${payrollStatus(status)}`
        : `${res.run.periodLabel} payroll marked ${status}`
    );
  };

  const handleDeleteRun = async (id: string) => {
    await hospitalApi.deletePayrollRun(id);
    await refreshData();
    showToast(lang === 'bn' ? 'খসড়া বেতন রান বাতিল করা হয়েছে' : 'Draft payroll run discarded');
  };

  // Leave handlers
  const handleSubmitLeave = async (payload: Partial<LeaveRequest>) => {
    await hospitalApi.submitLeaveRequest(payload);
    await refreshData();
    showToast(
      lang === 'bn' ? 'ছুটির আবেদন অনুমোদনের জন্য জমা হয়েছে' : 'Leave request submitted for review'
    );
  };

  const handleReviewLeave = async (
    id: string,
    payload: { status: 'Approved' | 'Rejected'; reviewNote?: string }
  ) => {
    await hospitalApi.reviewLeaveRequest(id, payload);
    await refreshData();
    showToast(
      lang === 'bn'
        ? `ছুটির আবেদন ${leaveStatus(payload.status)}`
        : `Leave request ${payload.status.toLowerCase()}`
    );
  };

  const handleQuickLeaveDecision = async (id: string, status: 'Approved' | 'Rejected') => {
    await handleReviewLeave(id, { status });
  };

  // Shift handlers
  const handleAssignShift = async (payload: Partial<ShiftAssignment>) => {
    await hospitalApi.assignShift(payload);
    await refreshData();
    showToast(lang === 'bn' ? 'রোস্টারে শিফট যুক্ত হয়েছে' : 'Shift scheduled in clinical roster');
  };

  const handleDeleteShift = async (id: string) => {
    await hospitalApi.deleteShift(id);
    await refreshData();
    showToast(lang === 'bn' ? 'রোস্টার থেকে শিফট সরানো হয়েছে' : 'Shift removed from roster');
  };

  // Clinical handlers
  const handleCreatePatient = async (payload: Partial<Patient>) => {
    const created = await hospitalApi.createPatient(payload);
    await refreshData();
    showToast(
      lang === 'bn'
        ? `রোগী নিবন্ধিত: ${pick(created.fullName, created.fullNameBn)} (${created.mrn})`
        : `Registered patient ${created.fullName} (${created.mrn})`
    );
  };

  const handleUpdatePatient = async (id: string, payload: Partial<Patient>) => {
    const updated = await hospitalApi.updatePatient(id, payload);
    await refreshData();
    showToast(
      lang === 'bn'
        ? `রোগীর চার্ট হালনাগাদ: ${pick(updated.fullName, updated.fullNameBn)}`
        : `Updated chart for ${updated.fullName}`
    );
  };

  const handleCreateAppointment = async (payload: Partial<Appointment>) => {
    await hospitalApi.createAppointment(payload);
    await refreshData();
    showToast(lang === 'bn' ? 'ওপিডি অ্যাপয়েন্টমেন্ট নির্ধারিত হয়েছে' : 'OPD appointment scheduled');
  };

  const handleUpdateAppointment = async (id: string, payload: Partial<Appointment>) => {
    const updated = await hospitalApi.updateAppointment(id, payload);
    await refreshData();
    showToast(
      lang === 'bn'
        ? `অ্যাপয়েন্টমেন্ট: ${appointmentStatus(updated.status)}`
        : `Appointment marked ${updated.status}`
    );
  };

  const handleCreateBed = async (payload: Partial<HospitalBed>) => {
    const created = await hospitalApi.createBed(payload);
    await refreshData();
    showToast(
      lang === 'bn'
        ? `নতুন বেড ${created.bedCode} (${pick(created.wardName, created.wardNameBn)}) যুক্ত হয়েছে`
        : `Added bed ${created.bedCode} to ${created.wardName}`
    );
  };

  const handleUpdateBed = async (id: string, payload: Partial<HospitalBed>) => {
    const updated = await hospitalApi.updateBed(id, payload);
    await refreshData();
    showToast(
      lang === 'bn'
        ? `বেড ${updated.bedCode} হালনাগাদ (${bedStatus(updated.status)})`
        : `Bed ${updated.bedCode} updated (${updated.status})`
    );
  };

  const handleDeleteBed = async (id: string) => {
    await hospitalApi.deleteBed(id);
    await refreshData();
    showToast(lang === 'bn' ? 'ওয়ার্ড তালিকা থেকে বেড সরানো হয়েছে' : 'Bed removed from ward inventory');
  };

  const handleCreateInvoice = async (payload: {
    patientId: string;
    items: InvoiceLineItem[];
    insuranceCoverPercent: number;
    dueDate?: string;
  }) => {
    const inv = await hospitalApi.createInvoice(payload);
    await refreshData();
    showToast(
      lang === 'bn' ? `নতুন বিল ইস্যু হয়েছে: ${inv.invoiceNumber}` : `Issued invoice ${inv.invoiceNumber}`
    );
  };

  const handleRecordPayment = async (id: string, amount: number) => {
    const inv = await hospitalApi.recordInvoicePayment(id, amount);
    await refreshData();
    showToast(
      lang === 'bn' ? `বিল ${inv.invoiceNumber}-এ পেমেন্ট জমা হয়েছে` : `Posted payment to ${inv.invoiceNumber}`
    );
  };

  const activeNavMeta = ALL_NAV_ITEMS.find((n) => n.id === activeTab) ?? ALL_NAV_ITEMS[0];

  const handlePrimaryHeaderAction = () => {
    if (activeTab === 'patients') setIsAddPatientOpen(true);
    else if (activeTab === 'appointments') setIsBookAptOpen(true);
    else if (activeTab === 'beds') setIsAddBedOpen(true);
    else if (activeTab === 'billing') setIsNewInvoiceOpen(true);
    else if (activeTab === 'directory') setIsAddEmployeeOpen(true);
    else if (activeTab === 'payroll') setIsNewPayrollOpen(true);
    else if (activeTab === 'leave') setIsSubmitLeaveOpen(true);
    else if (activeTab === 'roster') setIsAssignShiftOpen(true);
    else if (activeTab === 'departments') setIsAddDeptOpen(true);
    else {
      setActiveTab('patients');
      setIsAddPatientOpen(true);
    }
  };

  const primaryActionLabel =
    activeTab === 'appointments'
      ? t('actionBookAppointment')
      : activeTab === 'beds'
        ? t('actionAddBed')
        : activeTab === 'billing'
          ? t('actionNewInvoice')
          : activeTab === 'directory'
            ? t('actionAddStaff')
            : activeTab === 'payroll'
              ? t('actionNewPayroll')
              : activeTab === 'leave'
                ? t('actionRequestLeave')
                : activeTab === 'roster'
                  ? t('actionAssignShift')
                  : activeTab === 'departments'
                    ? t('actionAddDept')
                    : t('actionAdmitPatient');

  const handleSelectEmployeeFromOverview = (emp: Employee) => {
    setActiveTab('directory');
    setSelectedEmployee(emp);
  };

  if (!loading && db && !currentUser) {
    return (
      <MotionConfig reducedMotion="user">
        <DancingMouseEffect />
        <LoginModule
          employees={db.employees}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onLoginSuccess={handleLoginSuccess}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <DancingMouseEffect />
      <div className="min-h-screen bg-[#F4F4F6] dark:bg-[#09090B] clinical-canvas text-zinc-900 dark:text-zinc-100 flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white/95 dark:bg-[#111114]/95 backdrop-blur-md border-r border-zinc-200/85 dark:border-zinc-800/85 no-print sticky top-0 h-screen">
          <div className="h-16 px-5 border-b border-zinc-200/85 dark:border-zinc-800/85 flex items-center">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveTab('overview')}
              className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LiveHospitalHeartbeatLogo size={32} />
              <div className="flex flex-col min-w-0">
                <span className="text-[16px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
                  {t('hospitalBrandShort')}
                </span>
                <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono tracking-wider uppercase">
                  Dhaka Specialized
                </span>
              </div>
            </motion.button>
          </div>

          <nav aria-label="Primary Navigation" className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
            {NAV_GROUPS.map((group) => (
              <div key={group.groupKey} className="space-y-1">
                <p className="px-3 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 tracking-wide">
                  {t(group.groupKey)}
                </p>
                {group.items.map((item) => {
                  const isActive = activeTab === item.id;
                  const navCount =
                    !db
                      ? null
                      : item.id === 'patients'
                        ? digits(db.patients.length)
                        : item.id === 'beds'
                          ? `${digits(db.beds.filter((b) => b.status === 'Occupied').length)}/${digits(db.beds.length)}`
                          : item.id === 'leave'
                            ? db.leaveRequests.filter((l) => l.status === 'Pending').length > 0
                              ? digits(db.leaveRequests.filter((l) => l.status === 'Pending').length)
                              : null
                            : item.id === 'directory'
                              ? digits(db.employees.length)
                              : null;

                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileHover={{ x: isActive ? 0 : 3 }}
                      whileTap={{ scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      onClick={() => setActiveTab(item.id)}
                      className={`relative w-full flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'text-blue-700 dark:text-blue-300 font-semibold'
                          : 'text-zinc-600 dark:text-zinc-400 font-medium hover:text-zinc-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="sidebar-active-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 bg-blue-50 dark:bg-blue-500/15 border border-blue-500/20 dark:border-blue-400/20 rounded-xl shadow-xs"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-3 min-w-0">
                        <AnimatedNavIcon
                          id={item.id}
                          isActive={isActive}
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isActive
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-zinc-400 dark:text-zinc-500'
                          }`}
                        />
                        <span className="truncate">{t(item.labelKey)}</span>
                      </span>
                      {navCount && (
                        <span
                          className={`relative z-10 text-[11px] font-mono tabular-nums shrink-0 ${
                            item.id === 'leave'
                              ? 'text-amber-600 dark:text-amber-400 font-semibold'
                              : isActive
                                ? 'text-blue-700 dark:text-blue-300'
                                : 'text-zinc-400 dark:text-zinc-500'
                          }`}
                        >
                          {navCount}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="p-3.5 border-t border-zinc-200/85 dark:border-zinc-800/85 space-y-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <StaffAvatar
                fullName={currentUser ? pick(currentUser.fullName, currentUser.fullNameBn) : t('sidebarUserName')}
                avatarUrl={currentUser?.avatarUrl}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {currentUser ? pick(currentUser.fullName, currentUser.fullNameBn) : t('sidebarUserName')}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                  {currentUser ? pick(currentUser.roleTitle, currentUser.roleTitleBn) : t('sidebarUserRole')}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
              <button
                type="button"
                onClick={handleSignOut}
                title={lang === 'bn' ? 'টার্মিনাল লক ও লগআউট' : 'Lock Terminal / Sign Out'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'লক' : 'Lock'}</span>
              </button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => setIsDark((d) => !d)}
                aria-label={isDark ? t('lightMode') : t('darkMode')}
                title={isDark ? t('lightMode') : t('darkMode')}
                className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 shrink-0 cursor-pointer"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <AnimatedThemeIcon isDark={isDark} />
                </AnimatePresence>
              </motion.button>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              key="mobile-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) setMobileMenuOpen(false);
              }}
              className="fixed inset-0 z-50 lg:hidden flex bg-zinc-950/60 backdrop-blur-[2px] no-print"
            >
              <motion.aside
                key="mobile-drawer-panel"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.24, ease: CLINICAL_EASE }}
                className="w-68 bg-white dark:bg-[#111114] h-full border-r border-zinc-200 dark:border-zinc-800 flex flex-col shadow-2xl"
              >
                <div className="h-16 px-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <LiveHospitalHeartbeatLogo size={28} />
                    <span className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                      {t('hospitalBrandShort')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label={t('close')}
                    className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 rounded-lg cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
                  {NAV_GROUPS.map((group) => (
                    <div key={group.groupKey} className="space-y-1">
                      <p className="px-3 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500">
                        {t(group.groupKey)}
                      </p>
                      {group.items.map((item) => {
                        const isActive = activeTab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setActiveTab(item.id);
                              setMobileMenuOpen(false);
                            }}
                            className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl transition-colors ${
                              isActive
                                ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold'
                                : 'text-zinc-600 dark:text-zinc-400 font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800'
                            }`}
                          >
                            <AnimatedNavIcon id={item.id} isActive={isActive} className="w-4 h-4 shrink-0" />
                            <span>{t(item.labelKey)}</span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </nav>
                <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {currentUser ? pick(currentUser.fullName, currentUser.fullNameBn) : t('sidebarUserName')}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {currentUser ? pick(currentUser.roleTitle, currentUser.roleTitleBn) : t('sidebarUserRole')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleSignOut();
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'লক' : 'Lock'}</span>
                    </button>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-zinc-100 dark:border-zinc-800">
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {t('themeLabel')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsDark((d) => !d)}
                      className="px-3 py-1.5 text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <AnimatedThemeIcon isDark={isDark} />
                      <span>{isDark ? t('lightMode') : t('darkMode')}</span>
                    </button>
                  </div>
                </div>
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 sticky top-0 z-30 bg-white/90 dark:bg-[#111114]/90 backdrop-blur-md border-b border-zinc-200/85 dark:border-zinc-800/85 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0 no-print">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0 truncate">
                <span className="text-zinc-500 dark:text-zinc-400 hidden sm:inline whitespace-nowrap">
                  {t('hospitalBrandFull')}
                </span>
                <span
                  className="text-zinc-300 dark:text-zinc-700 hidden sm:inline"
                  aria-hidden="true"
                >
                  /
                </span>
                <AnimatePresence mode="wait">
                  <motion.h1
                    key={activeNavMeta.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14 }}
                    className="font-semibold text-zinc-900 dark:text-zinc-50 truncate"
                  >
                    {t(activeNavMeta.labelKey)}
                  </motion.h1>
                </AnimatePresence>
                <div className="hidden xl:block ml-2">
                  <LiveOperationsBeacon text={lang === 'bn' ? '২৪/৭ লাইভ' : '24/7 LIVE'} />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              {/* Universal Quick Command Search Trigger */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setIsCommandOpen(true)}
                className="hidden md:inline-flex items-center gap-2.5 px-3 py-1.5 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 bg-zinc-100/90 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-700/80 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <AnimatedSearchIcon className="w-3.5 h-3.5 text-zinc-400" />
                <span>{t('commandSearchBtn')}</span>
                <kbd className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500 pl-2">
                  ⌘K
                </kbd>
              </motion.button>
              <button
                type="button"
                onClick={() => setIsCommandOpen(true)}
                aria-label={t('commandSearchBtn')}
                className="md:hidden p-2 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl"
              >
                <AnimatedSearchIcon className="w-4 h-4" />
              </button>

              {/* Animated EN / বাংলা Switcher */}
              <div
                role="group"
                aria-label="Language switcher"
                className="inline-flex items-center p-0.5 bg-zinc-100/90 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-700/80 rounded-xl"
              >
                <Languages className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 ml-2 mr-1 hidden sm:block" />
                {(['en', 'bn'] as const).map((code) => {
                  const active = lang === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setLang(code)}
                      className={`relative px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'text-zinc-900 dark:text-zinc-50'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="header-lang-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 bg-white dark:bg-zinc-800 rounded-lg shadow-xs border border-zinc-200/70 dark:border-zinc-700/70"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{code === 'en' ? 'EN' : 'বাংলা'}</span>
                    </button>
                  );
                })}
              </div>

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={{ duration: 0.14 }}
                onClick={handlePrimaryHeaderAction}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <AnimatedPlusIcon className="w-3.5 h-3.5" />
                <span>{primaryActionLabel}</span>
              </motion.button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
            {loading ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-28 bg-white dark:bg-[#151519] border border-zinc-200 dark:border-zinc-800 rounded-2xl skeleton-shimmer"
                    />
                  ))}
                </div>
                <div className="h-96 bg-white dark:bg-[#151519] border border-zinc-200 dark:border-zinc-800 rounded-2xl skeleton-shimmer" />
              </div>
            ) : loadError || !db ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-[#151519] border border-red-200 dark:border-red-900 rounded-2xl p-8 text-center"
              >
                <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                  {loadError || t('loadErrorFallback')}
                </p>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => void refreshData()}
                  className="mt-4 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500"
                >
                  {t('retryConnection')}
                </motion.button>
              </motion.div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: CLINICAL_EASE }}
                >
                  {activeTab === 'overview' && (
                    <OverviewModule
                      employees={db.employees}
                      departments={db.departments}
                      payrollRuns={db.payrollRuns}
                      leaveRequests={db.leaveRequests}
                      shiftAssignments={db.shiftAssignments}
                      patients={db.patients}
                      appointments={db.appointments}
                      beds={db.beds}
                      invoices={db.invoices}
                      onNavigate={setActiveTab}
                      onQuickLeaveDecision={handleQuickLeaveDecision}
                      onSelectEmployee={handleSelectEmployeeFromOverview}
                    />
                  )}

                  {activeTab === 'patients' && (
                    <PatientsModule
                      patients={db.patients}
                      employees={db.employees}
                      departments={db.departments}
                      beds={db.beds}
                      invoices={db.invoices}
                      onCreatePatient={handleCreatePatient}
                      onUpdatePatient={handleUpdatePatient}
                      isAddModalOpen={isAddPatientOpen}
                      onOpenAddModal={() => setIsAddPatientOpen(true)}
                      onCloseAddModal={() => setIsAddPatientOpen(false)}
                    />
                  )}

                  {activeTab === 'appointments' && (
                    <AppointmentsModule
                      appointments={db.appointments}
                      patients={db.patients}
                      employees={db.employees}
                      departments={db.departments}
                      onCreateAppointment={handleCreateAppointment}
                      onUpdateAppointment={handleUpdateAppointment}
                      isBookModalOpen={isBookAptOpen}
                      onOpenBookModal={() => setIsBookAptOpen(true)}
                      onCloseBookModal={() => setIsBookAptOpen(false)}
                    />
                  )}

                  {activeTab === 'beds' && (
                    <BedsModule
                      beds={db.beds}
                      patients={db.patients}
                      employees={db.employees}
                      departments={db.departments}
                      onCreateBed={handleCreateBed}
                      onUpdateBed={handleUpdateBed}
                      onDeleteBed={handleDeleteBed}
                      isAddBedOpen={isAddBedOpen}
                      onOpenAddBed={() => setIsAddBedOpen(true)}
                      onCloseAddBed={() => setIsAddBedOpen(false)}
                    />
                  )}

                  {activeTab === 'billing' && (
                    <BillingModule
                      invoices={db.invoices}
                      patients={db.patients}
                      onCreateInvoice={handleCreateInvoice}
                      onRecordPayment={handleRecordPayment}
                      isNewInvoiceOpen={isNewInvoiceOpen}
                      onOpenNewInvoice={() => setIsNewInvoiceOpen(true)}
                      onCloseNewInvoice={() => setIsNewInvoiceOpen(false)}
                    />
                  )}

                  {activeTab === 'directory' && (
                    <DirectoryModule
                      employees={db.employees}
                      departments={db.departments}
                      payslips={db.payslips}
                      leaveRequests={db.leaveRequests}
                      shiftAssignments={db.shiftAssignments}
                      selectedEmployee={selectedEmployee}
                      onSelectEmployee={setSelectedEmployee}
                      onCreateEmployee={handleCreateEmployee}
                      onUpdateEmployee={handleUpdateEmployee}
                      onDeleteEmployee={handleDeleteEmployee}
                      isAddModalOpen={isAddEmployeeOpen}
                      onOpenAddModal={() => setIsAddEmployeeOpen(true)}
                      onCloseAddModal={() => setIsAddEmployeeOpen(false)}
                    />
                  )}

                  {activeTab === 'payroll' && (
                    <PayrollModule
                      payrollRuns={db.payrollRuns}
                      payslips={db.payslips}
                      onCreatePayrollRun={handleCreatePayrollRun}
                      onUpdatePayslip={handleUpdatePayslip}
                      onUpdateRunStatus={handleUpdateRunStatus}
                      onDeleteRun={handleDeleteRun}
                      isNewRunModalOpen={isNewPayrollOpen}
                      onOpenNewRunModal={() => setIsNewPayrollOpen(true)}
                      onCloseNewRunModal={() => setIsNewPayrollOpen(false)}
                    />
                  )}

                  {activeTab === 'leave' && (
                    <LeaveModule
                      employees={db.employees}
                      departments={db.departments}
                      leaveRequests={db.leaveRequests}
                      onSubmitLeave={handleSubmitLeave}
                      onReviewLeave={handleReviewLeave}
                      isSubmitModalOpen={isSubmitLeaveOpen}
                      onOpenSubmitModal={() => setIsSubmitLeaveOpen(true)}
                      onCloseSubmitModal={() => setIsSubmitLeaveOpen(false)}
                    />
                  )}

                  {activeTab === 'roster' && (
                    <RosterModule
                      employees={db.employees}
                      departments={db.departments}
                      shiftAssignments={db.shiftAssignments}
                      leaveRequests={db.leaveRequests}
                      onAssignShift={handleAssignShift}
                      onDeleteShift={handleDeleteShift}
                      isAssignModalOpen={isAssignShiftOpen}
                      onOpenAssignModal={() => setIsAssignShiftOpen(true)}
                      onCloseAssignModal={() => setIsAssignShiftOpen(false)}
                    />
                  )}

                  {activeTab === 'departments' && (
                    <DepartmentsModule
                      departments={db.departments}
                      employees={db.employees}
                      onCreateDepartment={handleCreateDepartment}
                      onUpdateEmployee={handleUpdateEmployee}
                      isAddDeptOpen={isAddDeptOpen}
                      onOpenAddDept={() => setIsAddDeptOpen(true)}
                      onCloseAddDept={() => setIsAddDeptOpen(false)}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </main>
        </div>

        {db && (
          <CommandPalette
            open={isCommandOpen}
            onClose={() => setIsCommandOpen(false)}
            navItems={ALL_NAV_ITEMS}
            patients={db.patients}
            employees={db.employees}
            beds={db.beds}
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
            onNavigate={setActiveTab}
            onSelectEmployee={handleSelectEmployeeFromOverview}
            onQuickAction={(action) => {
              if (action === 'admit') {
                setActiveTab('patients');
                setIsAddPatientOpen(true);
              } else if (action === 'bed') {
                setActiveTab('beds');
                setIsAddBedOpen(true);
              } else if (action === 'payroll') {
                setActiveTab('payroll');
                setIsNewPayrollOpen(true);
              }
            }}
          />
        )}

        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.message}
              role="status"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={SPRING_SNAPPY}
              className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl text-xs font-medium shadow-xl border no-print ${
                toast.type === 'err'
                  ? 'bg-red-700 text-white border-red-800'
                  : 'bg-zinc-900 dark:bg-zinc-800 text-white border-zinc-700'
              }`}
            >
              {toast.message}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AppContent />
    </I18nProvider>
  );
}
