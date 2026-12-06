import { Download, Plus, Search, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type {
  Department,
  Employee,
  EmployeeStatus,
  EmploymentType,
  LeaveRequest,
  Payslip,
  ShiftAssignment,
  ShiftPreference,
  StaffCategory,
} from '../../shared/types.ts';
import {
  downloadCsv,
  formatCurrency,
  formatCurrencyCompact,
  formatDate,
  getCredentialHealth,
} from '../lib/format.ts';
import { useI18n } from '../lib/i18n.tsx';
import { AnimatedDrawer, AnimatedModal, AnimatedTabs, CLINICAL_EASE } from './MotionPrimitives.tsx';
import { StaffAvatar } from './StaffAvatar.tsx';

interface DirectoryModuleProps {
  employees: Employee[];
  departments: Department[];
  payslips: Payslip[];
  leaveRequests: LeaveRequest[];
  shiftAssignments: ShiftAssignment[];
  selectedEmployee: Employee | null;
  onSelectEmployee: (emp: Employee | null) => void;
  onCreateEmployee: (payload: Partial<Employee>) => Promise<void>;
  onUpdateEmployee: (id: string, payload: Partial<Employee>) => Promise<void>;
  onDeleteEmployee: (id: string) => Promise<void>;
  isAddModalOpen: boolean;
  onCloseAddModal: () => void;
  onOpenAddModal: () => void;
}

const CATEGORIES: ('All' | StaffCategory)[] = [
  'All',
  'Physician',
  'Nursing',
  'Allied Health',
  'Administration',
];

export function DirectoryModule({
  employees,
  departments,
  payslips,
  leaveRequests,
  shiftAssignments,
  selectedEmployee,
  onSelectEmployee,
  onCreateEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
  isAddModalOpen,
  onCloseAddModal,
  onOpenAddModal,
}: DirectoryModuleProps) {
  const {
    lang,
    t,
    pick,
    digits,
    staffCategory,
    employmentType,
    employeeStatus,
    shiftPreference,
    payslipStatus,
    leaveType,
    leaveStatus,
    shiftLabel,
  } = useI18n();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | StaffCategory>('All');
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | EmployeeStatus>('All');
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [drawerTab, setDrawerTab] = useState<'profile' | 'compensation' | 'leave'>('profile');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      if (categoryFilter !== 'All' && emp.category !== categoryFilter) return false;
      if (departmentFilter !== 'All' && emp.departmentId !== departmentFilter) return false;
      if (statusFilter !== 'All' && emp.status !== statusFilter) return false;
      if (!q) return true;
      const dept = deptMap.get(emp.departmentId);
      const deptNameEn = dept?.name.toLowerCase() ?? '';
      const deptNameBn = dept?.nameBn?.toLowerCase() ?? '';
      return (
        emp.fullName.toLowerCase().includes(q) ||
        (emp.fullNameBn?.toLowerCase().includes(q) ?? false) ||
        emp.employeeCode.toLowerCase().includes(q) ||
        emp.roleTitle.toLowerCase().includes(q) ||
        (emp.roleTitleBn?.toLowerCase().includes(q) ?? false) ||
        emp.licenseNumber.toLowerCase().includes(q) ||
        deptNameEn.includes(q) ||
        deptNameBn.includes(q)
      );
    });
  }, [employees, searchQuery, categoryFilter, departmentFilter, statusFilter, deptMap]);

  const handleExportCsv = () => {
    downloadCsv(
      'dhaka-specialized-staff-directory.csv',
      [
        t('colId'),
        t('colEmployee'),
        t('roleTitleReq').replace(' *', ''),
        t('staffCategory'),
        t('colDepartment'),
        t('employmentType'),
        t('statusLabel'),
        t('colBaseSalary'),
        t('licenseNumber'),
        t('licenseExpiration'),
        t('annualLeaveD'),
        t('sickLeaveD'),
      ],
      filteredEmployees.map((e) => [
        e.employeeCode,
        pick(e.fullName, e.fullNameBn),
        pick(e.roleTitle, e.roleTitleBn),
        staffCategory(e.category),
        pick(deptMap.get(e.departmentId)?.name, deptMap.get(e.departmentId)?.nameBn),
        employmentType(e.employmentType),
        employeeStatus(e.status),
        e.baseSalaryAnnual,
        e.licenseNumber,
        e.licenseExpiryDate,
        e.annualLeaveBalance,
        e.sickLeaveBalance,
      ])
    );
  };

  const activeModalEmployee = editingEmployee;
  const showFormModal = isAddModalOpen || Boolean(editingEmployee);

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const payload: Partial<Employee> = {
      fullName: String(fd.get('fullName') || ''),
      email: String(fd.get('email') || ''),
      phone: String(fd.get('phone') || ''),
      roleTitle: String(fd.get('roleTitle') || ''),
      category: String(fd.get('category') || 'Nursing') as StaffCategory,
      departmentId: String(fd.get('departmentId') || departments[0]?.id || ''),
      employmentType: String(fd.get('employmentType') || 'Full-Time') as EmploymentType,
      status: String(fd.get('status') || 'Active') as EmployeeStatus,
      shiftPreference: String(fd.get('shiftPreference') || 'Day') as ShiftPreference,
      hireDate: String(fd.get('hireDate') || '2026-12-04'),
      baseSalaryAnnual: Number(fd.get('baseSalaryAnnual') || 720000),
      hourlyOvertimeRate: Number(fd.get('hourlyOvertimeRate') || 500),
      onCallStipendPerShift: Number(fd.get('onCallStipendPerShift') || 1800),
      taxBracketPercent: Number(fd.get('taxBracketPercent') || 10),
      benefitsDeductionMonthly: Number(fd.get('benefitsDeductionMonthly') || 1800),
      bankAccountLast4: String(fd.get('bankAccountLast4') || '4201'),
      licenseNumber: String(fd.get('licenseNumber') || ''),
      licenseType: String(fd.get('licenseType') || ''),
      licenseExpiryDate: String(fd.get('licenseExpiryDate') || '2027-12-31'),
      boardCertification: String(fd.get('boardCertification') || ''),
      annualLeaveBalance: Number(fd.get('annualLeaveBalance') ?? 18),
      sickLeaveBalance: Number(fd.get('sickLeaveBalance') ?? 14),
      cmeLeaveBalance: Number(fd.get('cmeLeaveBalance') ?? 5),
      emergencyContactName: String(fd.get('emergencyContactName') || ''),
      emergencyContactPhone: String(fd.get('emergencyContactPhone') || ''),
    };

    try {
      if (activeModalEmployee) {
        await onUpdateEmployee(activeModalEmployee.id, payload);
        setEditingEmployee(null);
      } else {
        await onCreateEmployee(payload);
        onCloseAddModal();
      }
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'কর্মীর তথ্য সংরক্ষণ করা যায়নি।'
            : 'Unable to save employee record.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-4 space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <AnimatedTabs
            layoutId="directory-category-tabs"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={CATEGORIES.map((cat) => ({
              id: cat,
              label: cat === 'All' ? t('all') : staffCategory(cat),
            }))}
          />

          <div className="flex flex-wrap items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('exportCsv')}</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('actionAddStaff')}</span>
            </motion.button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-1 border-t border-zinc-100 dark:border-zinc-800">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchStaffPlaceholder')}
              className="w-full pl-9 pr-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
            />
          </div>

          <select
            aria-label={t('allDepartments')}
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-700 dark:text-zinc-200"
          >
            <option value="All">{t('allDepartments')}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {pick(d.name, d.nameBn)}
              </option>
            ))}
          </select>

          <select
            aria-label={t('allStatuses')}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | EmployeeStatus)}
            className="px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-700 dark:text-zinc-200"
          >
            <option value="All">{t('allStatuses')}</option>
            <option value="Active">{employeeStatus('Active')}</option>
            <option value="On Leave">{employeeStatus('On Leave')}</option>
            <option value="Probation">{employeeStatus('Probation')}</option>
            <option value="Inactive">{employeeStatus('Inactive')}</option>
          </select>
        </div>
      </div>

      {/* Employee Records Table */}
      <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 gap-4 flex-wrap">
          <span className="tabular-nums">
            {t('showingStaffPrefix')}{' '}
            <strong className="text-zinc-900 dark:text-zinc-100">
              {digits(filteredEmployees.length)}
            </strong>{' '}
            {t('ofStaffWord')} {digits(employees.length)} {t('hospitalPersonnel')}
          </span>
          <span>{t('clickRowStaffHint')}</span>
        </div>

        {filteredEmployees.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              {t('noMatchingStaff')}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('All');
                setDepartmentFilter('All');
                setStatusFilter('All');
              }}
              className="mt-4 px-4 py-2 text-xs font-medium text-blue-600 dark:text-blue-400 border border-blue-500/30 rounded-lg"
            >
              {t('resetFilters')}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  <th className="py-3 px-6">{t('colEmployee')}</th>
                  <th className="py-3 px-4">{t('colId')}</th>
                  <th className="py-3 px-4">{t('colDeptRole')}</th>
                  <th className="py-3 px-4">{t('colLicenseExpiry')}</th>
                  <th className="py-3 px-4 text-right">{t('colBaseSalary')}</th>
                  <th className="py-3 px-4 text-right">{t('colLeaveBal')}</th>
                  <th className="py-3 px-6 text-right">{t('statusLabel')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm">
                {filteredEmployees.map((emp, idx) => {
                  const dept = deptMap.get(emp.departmentId);
                  const cred = getCredentialHealth(emp.licenseExpiryDate);
                  const displayName = pick(emp.fullName, emp.fullNameBn);

                  return (
                    <motion.tr
                      key={emp.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.2,
                        delay: Math.min(idx * 0.025, 0.22),
                        ease: CLINICAL_EASE,
                      }}
                      onClick={() => {
                        setDrawerTab('profile');
                        onSelectEmployee(emp);
                      }}
                      className="hover:bg-zinc-50/90 dark:hover:bg-zinc-800/45 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3">
                          <StaffAvatar fullName={displayName} avatarUrl={emp.avatarUrl} size="md" />
                          <div className="min-w-0">
                            <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                              {displayName}
                            </p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                              {staffCategory(emp.category)} · {employmentType(emp.employmentType)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-zinc-600 dark:text-zinc-400 tabular-nums whitespace-nowrap">
                        {digits(emp.employeeCode)}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-zinc-900 dark:text-zinc-100 font-medium">
                          {pick(emp.roleTitle, emp.roleTitleBn)}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {dept ? pick(dept.name, dept.nameBn) : t('unassigned')}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-mono text-xs text-zinc-800 dark:text-zinc-200">
                          {digits(emp.licenseNumber)}
                        </p>
                        <p
                          className={`text-xs mt-0.5 tabular-nums ${
                            cred.state === 'Expired'
                              ? 'text-red-600 dark:text-red-400 font-medium'
                              : cred.state === 'Expiring Soon'
                                ? 'text-amber-600 dark:text-amber-400 font-medium'
                                : 'text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {cred.state === 'Expired'
                            ? `${t('expiredLabel')} ${formatDate(emp.licenseExpiryDate, lang)}`
                            : `${t('expLabel')} ${formatDate(emp.licenseExpiryDate, lang)}`}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-zinc-900 dark:text-zinc-100 tabular-nums">
                        {formatCurrencyCompact(emp.baseSalaryAnnual, lang)}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                          {digits(emp.annualLeaveBalance)}
                          {t('daysShort')}
                        </span>{' '}
                        {t('annualShort')} · {digits(emp.sickLeaveBalance)}
                        {t('daysShort')} {t('sickShort')}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            emp.status === 'Active'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : emp.status === 'On Leave'
                                ? 'text-red-600 dark:text-red-400'
                                : emp.status === 'Probation'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {employeeStatus(emp.status)}
                        </span>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Employee Detail Slide-Over Drawer */}
      <AnimatedDrawer
        open={Boolean(selectedEmployee)}
        onClose={() => onSelectEmployee(null)}
        maxWidthClass="max-w-2xl"
      >
        {selectedEmployee && (
          <>
            <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-start justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <StaffAvatar
                  fullName={pick(selectedEmployee.fullName, selectedEmployee.fullNameBn)}
                  avatarUrl={selectedEmployee.avatarUrl}
                  size="lg"
                />
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 truncate">
                    {pick(selectedEmployee.fullName, selectedEmployee.fullNameBn)}
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-300">
                    {pick(selectedEmployee.roleTitle, selectedEmployee.roleTitleBn)} ·{' '}
                    {pick(
                      deptMap.get(selectedEmployee.departmentId)?.name,
                      deptMap.get(selectedEmployee.departmentId)?.nameBn
                    )}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5 tabular-nums">
                    {digits(selectedEmployee.employeeCode)} ·{' '}
                    {employmentType(selectedEmployee.employmentType)} ·{' '}
                    {employeeStatus(selectedEmployee.status)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectEmployee(null)}
                aria-label={t('close')}
                className="p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-3 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 bg-zinc-50/70 dark:bg-zinc-900/50">
              <AnimatedTabs
                layoutId="directory-drawer-tabs"
                size="sm"
                value={drawerTab}
                onChange={setDrawerTab}
                options={[
                  { id: 'profile', label: t('tabProfileCredentials') },
                  { id: 'compensation', label: t('tabCompensationPayslips') },
                  { id: 'leave', label: t('tabLeaveShifts') },
                ]}
              />
              <div className="flex items-center gap-2 shrink-0">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setEditingEmployee(selectedEmployee)}
                  className="px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  {t('editRecord')}
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={async () => {
                    await onDeleteEmployee(selectedEmployee.id);
                    onSelectEmployee(null);
                  }}
                  aria-label="Remove employee"
                  className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </motion.button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={drawerTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: CLINICAL_EASE }}
                  className="space-y-6"
                >
                  {drawerTab === 'profile' && (
                    <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('workEmail')}</p>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mt-1">
                        {selectedEmployee.email}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('directPhone')}</p>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
                        {digits(selectedEmployee.phone)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('hireDate')}</p>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
                        {formatDate(selectedEmployee.hireDate, lang)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {t('shiftPreference')}
                      </p>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mt-1">
                        {shiftPreference(selectedEmployee.shiftPreference)} {t('rotationSuffix')}
                      </p>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                      {t('medicalLicensingCreds')}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {t('licenseNumber')}
                        </p>
                        <p className="text-sm font-mono font-medium text-zinc-900 dark:text-zinc-100 mt-1">
                          {digits(selectedEmployee.licenseNumber)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {t('licenseExpiration')}
                        </p>
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
                          {formatDate(selectedEmployee.licenseExpiryDate, lang)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {t('credentialType')}
                        </p>
                        <p className="text-sm text-zinc-800 dark:text-zinc-200 mt-1">
                          {pick(selectedEmployee.licenseType, selectedEmployee.licenseTypeBn)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {t('boardCertification')}
                        </p>
                        <p className="text-sm text-zinc-800 dark:text-zinc-200 mt-1">
                          {pick(
                            selectedEmployee.boardCertification,
                            selectedEmployee.boardCertificationBn
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                      {t('emergencyContact')}
                    </h4>
                    <p className="text-sm text-zinc-700 dark:text-zinc-300">
                      {pick(
                        selectedEmployee.emergencyContactName,
                        selectedEmployee.emergencyContactNameBn
                      )}{' '}
                      · <span className="font-mono">{digits(selectedEmployee.emergencyContactPhone)}</span>
                    </p>
                  </div>
                </>
              )}

              {drawerTab === 'compensation' && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {t('annualBaseSalary')}
                      </p>
                      <p className="text-base font-semibold font-mono text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
                        {formatCurrencyCompact(selectedEmployee.baseSalaryAnnual, lang)}
                      </p>
                    </div>
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {t('overtimeHourly')}
                      </p>
                      <p className="text-base font-semibold font-mono text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
                        {formatCurrency(selectedEmployee.hourlyOvertimeRate, lang)}
                        {t('perHour')}
                      </p>
                    </div>
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {t('onCallStipend')}
                      </p>
                      <p className="text-base font-semibold font-mono text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
                        {formatCurrency(selectedEmployee.onCallStipendPerShift, lang)}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 mb-3">
                      {t('recentPayslipHistory')}
                    </h4>
                    <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                            <th className="py-2.5 px-4">{t('colPeriod')}</th>
                            <th className="py-2.5 px-4 text-right">{t('colGross')}</th>
                            <th className="py-2.5 px-4 text-right">{t('colNetPay')}</th>
                            <th className="py-2.5 px-4 text-right">{t('statusLabel')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                          {payslips
                            .filter((p) => p.employeeId === selectedEmployee.id)
                            .map((slip) => (
                              <tr key={slip.id}>
                                <td className="py-2.5 px-4 font-mono text-zinc-700 dark:text-zinc-300">
                                  {digits(slip.payrollRunId.replace('run_', '').replace('_', '-'))}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                                  {formatCurrency(slip.grossPay, lang)}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                                  {formatCurrency(slip.netPay, lang)}
                                </td>
                                <td
                                  className={`py-2.5 px-4 text-right font-medium ${
                                    slip.status === 'Paid'
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-amber-600 dark:text-amber-400'
                                  }`}
                                >
                                  {payslipStatus(slip.status)}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}

              {drawerTab === 'leave' && (
                <>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {t('annualLeave')}
                      </p>
                      <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
                        {digits(selectedEmployee.annualLeaveBalance)} {t('daysWord')}
                      </p>
                    </div>
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {t('sickLeave')}
                      </p>
                      <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
                        {digits(selectedEmployee.sickLeaveBalance)} {t('daysWord')}
                      </p>
                    </div>
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('cmeStudy')}</p>
                      <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
                        {digits(selectedEmployee.cmeLeaveBalance)} {t('daysWord')}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                      {t('leaveShiftHistory')}
                    </h4>
                    <div className="divide-y divide-zinc-100 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-lg">
                      {leaveRequests
                        .filter((l) => l.employeeId === selectedEmployee.id)
                        .map((lv) => (
                          <div key={lv.id} className="p-3.5 flex items-center justify-between gap-4">
                            <div>
                              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                {leaveType(lv.leaveType)} ({digits(lv.daysCount)}
                                {t('daysShort')})
                              </p>
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums mt-0.5">
                                {formatDate(lv.startDate, lang)} – {formatDate(lv.endDate, lang)}
                              </p>
                            </div>
                            <span
                              className={`text-xs font-medium ${
                                lv.status === 'Approved'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : lv.status === 'Rejected'
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {leaveStatus(lv.status)}
                            </span>
                          </div>
                        ))}
                      {shiftAssignments
                        .filter((s) => s.employeeId === selectedEmployee.id)
                        .map((sh) => {
                          const sInfo = shiftLabel(sh.shiftType);
                          return (
                            <div key={sh.id} className="p-3.5 flex items-center justify-between text-xs">
                              <div>
                                <p className="font-medium text-zinc-900 dark:text-zinc-100">
                                  {sInfo.label} ({sInfo.time})
                                </p>
                                <p className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                                  {pick(sh.wardUnit, sh.wardUnitBn)}
                                </p>
                              </div>
                              <span className="font-mono text-zinc-700 dark:text-zinc-300 tabular-nums">
                                {formatDate(sh.date, lang)}
                              </span>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </>
        )}
      </AnimatedDrawer>

      {/* Add / Edit Employee Modal */}
      <AnimatedModal
        open={showFormModal}
        onClose={() => {
          setEditingEmployee(null);
          onCloseAddModal();
          setFormError(null);
        }}
        maxWidthClass="max-w-3xl"
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            {activeModalEmployee
              ? `${t('editStaffTitle')} · ${pick(
                  activeModalEmployee.fullName,
                  activeModalEmployee.fullNameBn
                )}`
              : t('registerStaffTitle')}
          </h3>
          <button
            type="button"
            onClick={() => {
              setEditingEmployee(null);
              onCloseAddModal();
              setFormError(null);
            }}
            className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="overflow-y-auto p-6 space-y-5">
              {formError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('fullNameReq')}
                  </label>
                  <input
                    name="fullName"
                    required
                    defaultValue={activeModalEmployee?.fullName ?? ''}
                    placeholder={lang === 'bn' ? 'ডা. ফারহানা রহমান' : 'Dr. Farhana Rahman'}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('workEmailReq')}
                  </label>
                  <input
                    name="email"
                    type="email"
                    required
                    defaultValue={activeModalEmployee?.email ?? ''}
                    placeholder="f.rahman@dhakaspecialized.org.bd"
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('roleTitleReq')}
                  </label>
                  <input
                    name="roleTitle"
                    required
                    defaultValue={activeModalEmployee?.roleTitle ?? ''}
                    placeholder={
                      lang === 'bn' ? 'কনসালট্যান্ট অ্যানেসথেসিওলজিস্ট' : 'Consultant Anesthesiologist'
                    }
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('departmentReq')}
                  </label>
                  <select
                    name="departmentId"
                    defaultValue={activeModalEmployee?.departmentId ?? departments[0]?.id}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {pick(d.name, d.nameBn)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('staffCategory')}
                  </label>
                  <select
                    name="category"
                    defaultValue={activeModalEmployee?.category ?? 'Nursing'}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  >
                    <option value="Physician">{staffCategory('Physician')}</option>
                    <option value="Nursing">{staffCategory('Nursing')}</option>
                    <option value="Allied Health">{staffCategory('Allied Health')}</option>
                    <option value="Administration">{staffCategory('Administration')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('employmentType')}
                  </label>
                  <select
                    name="employmentType"
                    defaultValue={activeModalEmployee?.employmentType ?? 'Full-Time'}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  >
                    <option value="Full-Time">{employmentType('Full-Time')}</option>
                    <option value="Part-Time">{employmentType('Part-Time')}</option>
                    <option value="Locum">{employmentType('Locum')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('statusLabel')}
                  </label>
                  <select
                    name="status"
                    defaultValue={activeModalEmployee?.status ?? 'Active'}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  >
                    <option value="Active">{employeeStatus('Active')}</option>
                    <option value="On Leave">{employeeStatus('On Leave')}</option>
                    <option value="Probation">{employeeStatus('Probation')}</option>
                    <option value="Inactive">{employeeStatus('Inactive')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('phoneLabel')}
                  </label>
                  <input
                    name="phone"
                    defaultValue={activeModalEmployee?.phone ?? '+880 1711-000100'}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                <h4 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-3">
                  {t('compPayrollParams')}
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                      {t('annualSalaryBdt')}
                    </label>
                    <input
                      name="baseSalaryAnnual"
                      type="number"
                      min={120000}
                      defaultValue={activeModalEmployee?.baseSalaryAnnual ?? 720000}
                      className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                      {t('overtimeRateBdt')}
                    </label>
                    <input
                      name="hourlyOvertimeRate"
                      type="number"
                      min={0}
                      defaultValue={activeModalEmployee?.hourlyOvertimeRate ?? 500}
                      className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                      {t('onCallRateBdt')}
                    </label>
                    <input
                      name="onCallStipendPerShift"
                      type="number"
                      min={0}
                      defaultValue={activeModalEmployee?.onCallStipendPerShift ?? 1800}
                      className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                      {t('taxRatePct')}
                    </label>
                    <input
                      name="taxBracketPercent"
                      type="number"
                      min={0}
                      max={40}
                      defaultValue={activeModalEmployee?.taxBracketPercent ?? 10}
                      className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                <h4 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-3">
                  {t('credsLeaveBalances')}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                      {t('licenseNumber')}
                    </label>
                    <input
                      name="licenseNumber"
                      defaultValue={activeModalEmployee?.licenseNumber ?? ''}
                      placeholder="BMDC-A-48210"
                      className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                      {t('licenseExpiration')}
                    </label>
                    <input
                      name="licenseExpiryDate"
                      type="date"
                      defaultValue={activeModalEmployee?.licenseExpiryDate ?? '2027-12-31'}
                      className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                      {t('boardCertification')}
                    </label>
                    <input
                      name="boardCertification"
                      defaultValue={activeModalEmployee?.boardCertification ?? ''}
                      placeholder="FCPS / BSN-RN"
                      className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 mt-3">
                  <div>
                    <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                      {t('annualLeaveD')}
                    </label>
                    <input
                      name="annualLeaveBalance"
                      type="number"
                      min={0}
                      defaultValue={activeModalEmployee?.annualLeaveBalance ?? 18}
                      className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                      {t('sickLeaveD')}
                    </label>
                    <input
                      name="sickLeaveBalance"
                      type="number"
                      min={0}
                      defaultValue={activeModalEmployee?.sickLeaveBalance ?? 14}
                      className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                      {t('cmeStudyD')}
                    </label>
                    <input
                      name="cmeLeaveBalance"
                      type="number"
                      min={0}
                      defaultValue={activeModalEmployee?.cmeLeaveBalance ?? 5}
                      className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingEmployee(null);
                    onCloseAddModal();
                  }}
                  className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                >
                  {t('cancel')}
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? t('saving')
                    : activeModalEmployee
                      ? t('saveChanges')
                      : t('actionAddStaff')}
                </motion.button>
              </div>
            </form>
      </AnimatedModal>
    </div>
  );
}
