import { Plus, RefreshCw, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { Department, Employee } from '../../shared/types.ts';
import { formatCurrencyCompact, formatDate, getCredentialHealth } from '../lib/format.ts';
import { useI18n } from '../lib/i18n.tsx';
import { AnimatedModal, AnimatedTabs, CLINICAL_EASE } from './MotionPrimitives.tsx';

interface DepartmentsModuleProps {
  departments: Department[];
  employees: Employee[];
  onCreateDepartment: (payload: Partial<Department>) => Promise<void>;
  onUpdateEmployee: (id: string, payload: Partial<Employee>) => Promise<void>;
  isAddDeptOpen: boolean;
  onOpenAddDept: () => void;
  onCloseAddDept: () => void;
}

export function DepartmentsModule({
  departments,
  employees,
  onCreateDepartment,
  onUpdateEmployee,
  isAddDeptOpen,
  onOpenAddDept,
  onCloseAddDept,
}: DepartmentsModuleProps) {
  const { lang, t, pick, digits } = useI18n();

  const [subTab, setSubTab] = useState<'departments' | 'compliance'>('departments');
  const [renewTarget, setRenewTarget] = useState<Employee | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);

  const sortedCredentials = useMemo(() => {
    return [...employees]
      .map((emp) => ({ emp, health: getCredentialHealth(emp.licenseExpiryDate) }))
      .sort((a, b) => a.health.daysRemaining - b.health.daysRemaining);
  }, [employees]);

  const handleAddDepartmentSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    try {
      await onCreateDepartment({
        code: String(fd.get('code') || ''),
        name: String(fd.get('name') || ''),
        locationWing: String(fd.get('locationWing') || ''),
        headEmployeeId: String(fd.get('headEmployeeId') || ''),
        annualBudget: Number(fd.get('annualBudget') || 16000000),
        targetHeadcount: Number(fd.get('targetHeadcount') || 4),
        minimumCoveragePerShift: Number(fd.get('minimumCoveragePerShift') || 2),
      });
      onCloseAddDept();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'বিভাগ যোগ করা যায়নি।'
            : 'Unable to add department.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRenewSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!renewTarget) return;
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    try {
      await onUpdateEmployee(renewTarget.id, {
        licenseNumber: String(fd.get('licenseNumber') || renewTarget.licenseNumber),
        licenseExpiryDate: String(fd.get('licenseExpiryDate') || renewTarget.licenseExpiryDate),
        boardCertification: String(
          fd.get('boardCertification') || renewTarget.boardCertification
        ),
      });
      setRenewTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <AnimatedTabs
          layoutId="dept-subtabs"
          value={subTab}
          onChange={setSubTab}
          options={[
            { id: 'departments', label: t('subTabHospitalDepts') },
            { id: 'compliance', label: t('subTabLicenseCompliance') },
          ]}
        />

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onOpenAddDept}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 shadow-xs whitespace-nowrap shrink-0 w-fit cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t('actionAddDept')}</span>
        </motion.button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={subTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: CLINICAL_EASE }}
        >
          {subTab === 'departments' ? (
            <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                  {t('deptTableTitle')}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-900/60 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      <th className="py-3 px-6">{t('colDepartment')}</th>
                      <th className="py-3 px-4">{t('colLocationWing')}</th>
                      <th className="py-3 px-4">{t('colUnitChief')}</th>
                      <th className="py-3 px-4 text-right">{t('colActiveTarget')}</th>
                      <th className="py-3 px-4 text-right">{t('colMinShiftFloor')}</th>
                      <th className="py-3 px-6 text-right">{t('colAnnualBudget')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm">
                    {departments.map((dept, idx) => {
                      const head = empMap.get(dept.headEmployeeId);
                      const currentCount = employees.filter((e) => e.departmentId === dept.id).length;
                      return (
                        <motion.tr
                          key={dept.id}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.2,
                            delay: Math.min(idx * 0.03, 0.2),
                            ease: CLINICAL_EASE,
                          }}
                          className="hover:bg-zinc-50/90 dark:hover:bg-zinc-800/45 transition-colors"
                        >
                          <td className="py-3.5 px-6">
                            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {pick(dept.name, dept.nameBn)}
                            </p>
                            <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                              {dept.code}
                            </p>
                          </td>
                      <td className="py-3.5 px-4 text-zinc-600 dark:text-zinc-400">
                        {pick(dept.locationWing, dept.locationWingBn)}
                      </td>
                      <td className="py-3.5 px-4 text-zinc-800 dark:text-zinc-200">
                        {head ? pick(head.fullName, head.fullNameBn) : t('unassigned')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                        {digits(currentCount)} / {digits(dept.targetHeadcount)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                        {digits(dept.minimumCoveragePerShift)} {t('staffLabel')}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono tabular-nums font-medium text-zinc-900 dark:text-zinc-100">
                        {formatCurrencyCompact(dept.annualBudget, lang)}
                      </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                  {t('licenseLedgerTitle')}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-900/60 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      <th className="py-3 px-6">{t('colClinician')}</th>
                      <th className="py-3 px-4">{t('colCredentialType')}</th>
                      <th className="py-3 px-4">{t('colLicenseId')}</th>
                      <th className="py-3 px-4">{t('colExpiryDate')}</th>
                      <th className="py-3 px-4">{t('colComplianceState')}</th>
                      <th className="py-3 px-6 text-right">{t('actionsLabel')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm">
                    {sortedCredentials.map(({ emp, health }, idx) => {
                      const dept = deptMap.get(emp.departmentId);
                      return (
                        <motion.tr
                          key={emp.id}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.2,
                            delay: Math.min(idx * 0.025, 0.2),
                            ease: CLINICAL_EASE,
                          }}
                          className="hover:bg-zinc-50/90 dark:hover:bg-zinc-800/45 transition-colors"
                        >
                      <td className="py-3.5 px-6">
                        <p className="font-medium text-zinc-900 dark:text-zinc-100">
                          {pick(emp.fullName, emp.fullNameBn)}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {dept ? pick(dept.name, dept.nameBn) : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-zinc-800 dark:text-zinc-200">
                          {pick(emp.licenseType, emp.licenseTypeBn)}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {pick(emp.boardCertification, emp.boardCertificationBn)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-zinc-800 dark:text-zinc-200">
                        {digits(emp.licenseNumber)}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums text-zinc-700 dark:text-zinc-300">
                        {formatDate(emp.licenseExpiryDate, lang)}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums">
                        <span
                          className={`text-xs font-semibold ${
                            health.state === 'Expired'
                              ? 'text-red-600 dark:text-red-400'
                              : health.state === 'Expiring Soon'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {health.state === 'Expired'
                            ? lang === 'bn'
                              ? `মেয়াদোত্তীর্ণ (${digits(Math.abs(health.daysRemaining))} দিন আগে)`
                              : `Expired (${Math.abs(health.daysRemaining)}d ago)`
                            : health.state === 'Expiring Soon'
                              ? lang === 'bn'
                                ? `${digits(health.daysRemaining)} দিনের মধ্যে মেয়াদ শেষ`
                                : `Expiring in ${health.daysRemaining}d`
                              : lang === 'bn'
                                ? `বৈধ (${digits(health.daysRemaining)} দিন বাকি)`
                                : `Valid (${health.daysRemaining}d)`}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setRenewTarget(emp)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>{t('renewBtn')}</span>
                        </button>
                      </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatedModal open={isAddDeptOpen} onClose={onCloseAddDept} maxWidthClass="max-w-md">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            {t('addClinicalDeptTitle')}
          </h3>
          <button
            type="button"
            onClick={onCloseAddDept}
            className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleAddDepartmentSubmit} className="p-6 space-y-4 overflow-y-auto">
              {formError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('codeReq')}
                  </label>
                  <input
                    name="code"
                    required
                    placeholder="NEURO"
                    className="w-full px-3 py-2 text-sm font-mono uppercase bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('deptNameReq')}
                  </label>
                  <input
                    name="name"
                    required
                    placeholder={
                      lang === 'bn' ? 'নিউরোলজি ও স্ট্রোক ইউনিট' : 'Neurology & Stroke Unit'
                    }
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('locationWingLabel')}
                </label>
                <input
                  name="locationWing"
                  defaultValue={lang === 'bn' ? 'উত্তর ব্লক · ৪র্থ তলা' : 'North Block · Floor 4'}
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('unitChiefLabel')}
                </label>
                <select
                  name="headEmployeeId"
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                >
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {pick(e.fullName, e.fullNameBn)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                    {t('budgetBdtLabel')}
                  </label>
                  <input
                    name="annualBudget"
                    type="number"
                    defaultValue={16000000}
                    className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                    {t('targetStaffLabel')}
                  </label>
                  <input
                    name="targetHeadcount"
                    type="number"
                    defaultValue={4}
                    className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                    {t('minShiftLabel')}
                  </label>
                  <input
                    name="minimumCoveragePerShift"
                    type="number"
                    defaultValue={2}
                    className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
              </div>
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onCloseAddDept}
                  className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                >
                  {t('cancel')}
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 cursor-pointer"
                >
                  {submitting ? t('addingBtn') : t('createDeptBtn')}
                </motion.button>
              </div>
            </form>
      </AnimatedModal>

      <AnimatedModal
        open={Boolean(renewTarget)}
        onClose={() => setRenewTarget(null)}
        maxWidthClass="max-w-md"
      >
        {renewTarget && (
          <>
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {t('renewCredentialTitle')} · {pick(renewTarget.fullName, renewTarget.fullNameBn)}
              </h3>
              <button
                type="button"
                onClick={() => setRenewTarget(null)}
                className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRenewSubmit} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('licenseNumber')}
                </label>
                <input
                  name="licenseNumber"
                  required
                  defaultValue={renewTarget.licenseNumber}
                  className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('newExpiryDateLabel')}
                </label>
                <input
                  name="licenseExpiryDate"
                  type="date"
                  required
                  defaultValue="2028-12-31"
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('boardCertification')}
                </label>
                <input
                  name="boardCertification"
                  required
                  defaultValue={renewTarget.boardCertification}
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRenewTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                >
                  {t('cancel')}
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 cursor-pointer"
                >
                  {submitting ? t('updatingBtn') : t('saveRenewalBtn')}
                </motion.button>
              </div>
            </form>
          </>
        )}
      </AnimatedModal>
    </div>
  );
}
