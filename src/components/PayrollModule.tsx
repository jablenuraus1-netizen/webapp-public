import { Download, FileText, Plus, Printer, Search, Trash2, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { PayrollRun, Payslip } from '../../shared/types.ts';
import { downloadCsv, formatCurrency, formatDate } from '../lib/format.ts';
import { useI18n } from '../lib/i18n.tsx';
import { AnimatedModal, AnimatedNumber, AnimatedTabs, CLINICAL_EASE } from './MotionPrimitives.tsx';

interface PayrollModuleProps {
  payrollRuns: PayrollRun[];
  payslips: Payslip[];
  onCreatePayrollRun: (payload: {
    periodLabel: string;
    periodStart: string;
    periodEnd: string;
    payDate: string;
  }) => Promise<PayrollRun>;
  onUpdatePayslip: (
    id: string,
    payload: { overtimeHours?: number; onCallShifts?: number; hazardAllowance?: number }
  ) => Promise<void>;
  onUpdateRunStatus: (id: string, status: PayrollRun['status']) => Promise<void>;
  onDeleteRun: (id: string) => Promise<void>;
  isNewRunModalOpen: boolean;
  onOpenNewRunModal: () => void;
  onCloseNewRunModal: () => void;
}

export function PayrollModule({
  payrollRuns,
  payslips,
  onCreatePayrollRun,
  onUpdatePayslip,
  onUpdateRunStatus,
  onDeleteRun,
  isNewRunModalOpen,
  onOpenNewRunModal,
  onCloseNewRunModal,
}: PayrollModuleProps) {
  const { lang, t, pick, digits, payrollStatus, payslipStatus } = useI18n();

  const [selectedRunId, setSelectedRunId] = useState<string>(payrollRuns[0]?.id ?? '');
  const [searchQuery, setSearchQuery] = useState('');
  const [activePayslip, setActivePayslip] = useState<Payslip | null>(null);
  const [savingSlipId, setSavingSlipId] = useState<string | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [creatingRun, setCreatingRun] = useState(false);

  const activeRun = useMemo(
    () => payrollRuns.find((r) => r.id === selectedRunId) ?? payrollRuns[0] ?? null,
    [payrollRuns, selectedRunId]
  );

  const runPayslips = useMemo(() => {
    if (!activeRun) return [];
    const q = searchQuery.trim().toLowerCase();
    return payslips.filter((s) => {
      if (s.payrollRunId !== activeRun.id) return false;
      if (!q) return true;
      return (
        s.employeeName.toLowerCase().includes(q) ||
        (s.employeeNameBn?.toLowerCase().includes(q) ?? false) ||
        s.employeeCode.toLowerCase().includes(q) ||
        s.departmentName.toLowerCase().includes(q) ||
        (s.departmentNameBn?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [payslips, activeRun, searchQuery]);

  const handleExportRunCsv = () => {
    if (!activeRun) return;
    downloadCsv(
      `dhaka-specialized-payroll-${activeRun.periodLabel.toLowerCase().replace(/\s+/g, '-')}.csv`,
      [
        t('colId'),
        t('colStaffMember'),
        t('colDepartment'),
        t('roleTitleReq').replace(' *', ''),
        t('colMonthlyBase'),
        t('colOtHrs'),
        t('overtimeWord'),
        t('colOnCall'),
        t('onCallWord'),
        t('hazardAllowance'),
        t('colGross'),
        t('incomeTax'),
        t('healthWelfare'),
        t('providentFund'),
        t('colNetPay'),
        t('statusLabel'),
      ],
      runPayslips.map((s) => [
        s.employeeCode,
        pick(s.employeeName, s.employeeNameBn),
        pick(s.departmentName, s.departmentNameBn),
        pick(s.roleTitle, s.roleTitleBn),
        s.basePay,
        s.overtimeHours,
        s.overtimePay,
        s.onCallShifts,
        s.onCallPay,
        s.hazardAllowance,
        s.grossPay,
        s.incomeTax,
        s.benefitsDeduction,
        s.retirementContribution,
        s.netPay,
        payslipStatus(s.status),
      ])
    );
  };

  const handleSlipFieldCommit = async (
    slip: Payslip,
    field: 'overtimeHours' | 'onCallShifts' | 'hazardAllowance',
    rawValue: string
  ) => {
    const val = Math.max(0, Number(rawValue) || 0);
    if (slip[field] === val) return;
    setSavingSlipId(slip.id);
    try {
      await onUpdatePayslip(slip.id, { [field]: val });
    } finally {
      setSavingSlipId(null);
    }
  };

  const handleCreateRunSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setRunError(null);
    setCreatingRun(true);
    const fd = new FormData(e.currentTarget);
    try {
      const created = await onCreatePayrollRun({
        periodLabel: String(fd.get('periodLabel') || ''),
        periodStart: String(fd.get('periodStart') || ''),
        periodEnd: String(fd.get('periodEnd') || ''),
        payDate: String(fd.get('payDate') || ''),
      });
      setSelectedRunId(created.id);
      onCloseNewRunModal();
    } catch (err) {
      setRunError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'বেতন রান তৈরি করা যায়নি।'
            : 'Unable to create payroll run.'
      );
    } finally {
      setCreatingRun(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <AnimatedTabs
          layoutId="payroll-run-tabs"
          value={activeRun?.id ?? ''}
          onChange={setSelectedRunId}
          options={payrollRuns.map((run) => ({
            id: run.id,
            label: `${pick(run.periodLabel, run.periodLabelBn)} · ${payrollStatus(run.status)}`,
          }))}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          {activeRun && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleExportRunCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('exportLedgerCsv')}</span>
            </motion.button>
          )}
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onOpenNewRunModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('actionNewPayroll')}</span>
          </motion.button>
        </div>
      </div>

      {activeRun && (
        <>
          <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-6 space-y-5 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                    {pick(activeRun.periodLabel, activeRun.periodLabelBn)} · {t('payrollLedgerTitle')}
                  </h2>
                  <span
                    className={`text-xs font-semibold ${
                      activeRun.status === 'Disbursed'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : activeRun.status === 'Approved'
                          ? 'text-blue-700 dark:text-blue-400'
                          : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {payrollStatus(activeRun.status)}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 tabular-nums">
                  {t('cycleLabel')} {formatDate(activeRun.periodStart, lang)} –{' '}
                  {formatDate(activeRun.periodEnd, lang)} · {t('payDateLabel')}{' '}
                  {formatDate(activeRun.payDate, lang)} · {digits(activeRun.employeeCount)}{' '}
                  {t('staffLabel')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {activeRun.status === 'Draft' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onDeleteRun(activeRun.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/70 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('discardDraft')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateRunStatus(activeRun.id, 'Approved')}
                      className="px-4 py-2 text-xs font-medium text-white bg-zinc-900 dark:bg-zinc-700 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-600 whitespace-nowrap shrink-0"
                    >
                      {t('approvePayrollRun')}
                    </button>
                  </>
                )}
                {activeRun.status === 'Approved' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onUpdateRunStatus(activeRun.id, 'Draft')}
                      className="px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 rounded-lg whitespace-nowrap shrink-0"
                    >
                      {t('reopenDraft')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateRunStatus(activeRun.id, 'Disbursed')}
                      className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-500 whitespace-nowrap shrink-0"
                    >
                      {t('disburseFunds')}
                    </button>
                  </>
                )}
                {activeRun.status === 'Disbursed' && activeRun.disbursedAt && (
                  <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                    {t('disbursedOn')} {formatDate(activeRun.disbursedAt, lang)}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('totalGrossPay')}</p>
                <p className="text-xl font-semibold font-mono text-zinc-900 dark:text-zinc-50 mt-1 tabular-nums">
                  <AnimatedNumber
                    value={activeRun.totalGross}
                    format={(n) => formatCurrency(n, lang)}
                  />
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {t('incomeTaxWithheld')}
                </p>
                <p className="text-xl font-semibold font-mono text-zinc-900 dark:text-zinc-50 mt-1 tabular-nums">
                  <AnimatedNumber
                    value={activeRun.totalTaxes}
                    format={(n) => formatCurrency(n, lang)}
                  />
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('benefitsPf')}</p>
                <p className="text-xl font-semibold font-mono text-zinc-900 dark:text-zinc-50 mt-1 tabular-nums">
                  <AnimatedNumber
                    value={activeRun.totalDeductions}
                    format={(n) => formatCurrency(n, lang)}
                  />
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {t('netDisbursement')}
                </p>
                <p className="text-xl font-semibold font-mono text-blue-700 dark:text-blue-400 mt-1 tabular-nums">
                  <AnimatedNumber
                    value={activeRun.totalNet}
                    format={(n) => formatCurrency(n, lang)}
                  />
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative max-w-sm w-full">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('filterStaffDeptPlaceholder')}
                  className="w-full pl-9 pr-3 py-1.5 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {activeRun.status === 'Draft' ? t('draftModeHint') : t('lockedLedgerHint')}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <th className="py-3 px-6">{t('colStaffMember')}</th>
                    <th className="py-3 px-3 text-right">{t('colMonthlyBase')}</th>
                    <th className="py-3 px-3 text-right">{t('colOtHrs')}</th>
                    <th className="py-3 px-3 text-right">{t('colOnCall')}</th>
                    <th className="py-3 px-3 text-right">{t('colHazardBdt')}</th>
                    <th className="py-3 px-3 text-right">{t('colGross')}</th>
                    <th className="py-3 px-3 text-right">{t('colTaxesDed')}</th>
                    <th className="py-3 px-3 text-right">{t('colNetPay')}</th>
                    <th className="py-3 px-6 text-right">{t('colStatement')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm">
                  {runPayslips.map((slip, idx) => {
                    const isDraft = activeRun.status === 'Draft';
                    return (
                      <motion.tr
                        key={slip.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.2,
                          delay: Math.min(idx * 0.025, 0.22),
                          ease: CLINICAL_EASE,
                        }}
                        className={`hover:bg-zinc-50/90 dark:hover:bg-zinc-800/45 transition-colors ${
                          savingSlipId === slip.id ? 'opacity-60' : ''
                        }`}
                      >
                        <td className="py-3 px-6">
                          <p className="font-medium text-zinc-900 dark:text-zinc-100">
                            {pick(slip.employeeName, slip.employeeNameBn)}
                          </p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            <span className="font-mono">{digits(slip.employeeCode)}</span> ·{' '}
                            {pick(slip.departmentName, slip.departmentNameBn)}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs text-zinc-700 dark:text-zinc-300 tabular-nums">
                          {formatCurrency(slip.basePay, lang)}
                        </td>
                        <td className="py-3 px-3 text-right">
                          {isDraft ? (
                            <input
                              type="number"
                              min={0}
                              max={120}
                              defaultValue={slip.overtimeHours}
                              onBlur={(e) =>
                                handleSlipFieldCommit(slip, 'overtimeHours', e.target.value)
                              }
                              className="w-16 px-2 py-1 text-right font-mono text-xs border border-zinc-200 dark:border-zinc-700 rounded bg-white dark:bg-zinc-900 tabular-nums"
                            />
                          ) : (
                            <span className="font-mono text-xs text-zinc-700 dark:text-zinc-300 tabular-nums">
                              {digits(slip.overtimeHours)} {t('hoursShort')}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          {isDraft ? (
                            <input
                              type="number"
                              min={0}
                              max={20}
                              defaultValue={slip.onCallShifts}
                              onBlur={(e) =>
                                handleSlipFieldCommit(slip, 'onCallShifts', e.target.value)
                              }
                              className="w-14 px-2 py-1 text-right font-mono text-xs border border-zinc-200 dark:border-zinc-700 rounded bg-white dark:bg-zinc-900 tabular-nums"
                            />
                          ) : (
                            <span className="font-mono text-xs text-zinc-700 dark:text-zinc-300 tabular-nums">
                              {digits(slip.onCallShifts)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          {isDraft ? (
                            <input
                              type="number"
                              min={0}
                              step={500}
                              defaultValue={slip.hazardAllowance}
                              onBlur={(e) =>
                                handleSlipFieldCommit(slip, 'hazardAllowance', e.target.value)
                              }
                              className="w-24 px-2 py-1 text-right font-mono text-xs border border-zinc-200 dark:border-zinc-700 rounded bg-white dark:bg-zinc-900 tabular-nums"
                            />
                          ) : (
                            <span className="font-mono text-xs text-zinc-700 dark:text-zinc-300 tabular-nums">
                              {formatCurrency(slip.hazardAllowance, lang)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs text-zinc-900 dark:text-zinc-100 font-medium tabular-nums">
                          {formatCurrency(slip.grossPay, lang)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                          {formatCurrency(
                            slip.incomeTax + slip.benefitsDeduction + slip.retirementContribution,
                            lang
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">
                          {formatCurrency(slip.netPay, lang)}
                        </td>
                        <td className="py-3 px-6 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setActivePayslip(slip)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-md"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>{t('payslipBtn')}</span>
                          </button>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Itemized Payslip Modal */}
      <AnimatedModal
        open={Boolean(activePayslip && activeRun)}
        onClose={() => setActivePayslip(null)}
        maxWidthClass="max-w-2xl"
        printContainer
      >
        {activePayslip && activeRun && (
          <>
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between no-print">
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {t('itemizedPayslipTitle')} · {pick(activeRun.periodLabel, activeRun.periodLabelBn)}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 rounded-xl cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t('print')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePayslip(null)}
                  className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
                <div>
                  <p className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                    {t('hospitalBrandFull')}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {t('payrollOfficeLocation')}
                  </p>
                </div>
                <div className="sm:text-right text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {pick(activeRun.periodLabel, activeRun.periodLabelBn)}
                  </p>
                  <p>
                    {t('colPeriod')}: {formatDate(activeRun.periodStart, lang)} –{' '}
                    {formatDate(activeRun.periodEnd, lang)}
                  </p>
                  <p>
                    {t('payDateLabel')}: {formatDate(activeRun.payDate, lang)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <p className="text-zinc-500 dark:text-zinc-400">{t('colEmployee')}</p>
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {pick(activePayslip.employeeName, activePayslip.employeeNameBn)}
                  </p>
                </div>
                <div>
                  <p className="text-zinc-500 dark:text-zinc-400">{t('colId')}</p>
                  <p className="font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {digits(activePayslip.employeeCode)}
                  </p>
                </div>
                <div>
                  <p className="text-zinc-500 dark:text-zinc-400">{t('colDepartment')}</p>
                  <p className="text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {pick(activePayslip.departmentName, activePayslip.departmentNameBn)}
                  </p>
                </div>
                <div>
                  <p className="text-zinc-500 dark:text-zinc-400">{t('directDeposit')}</p>
                  <p className="font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {t('acctPrefix')}
                    {digits(activePayslip.bankAccountLast4)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                <div>
                  <h4 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-3">
                    {t('earningsTitle')}
                  </h4>
                  <div className="space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-zinc-600 dark:text-zinc-400">
                        {t('baseMonthlySalary')}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(activePayslip.basePay, lang)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-600 dark:text-zinc-400">
                        {t('overtimeWord')} ({digits(activePayslip.overtimeHours)}{t('hoursShort')})
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(activePayslip.overtimePay, lang)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-600 dark:text-zinc-400">
                        {t('onCallWord')} ({digits(activePayslip.onCallShifts)} {t('shiftsWord')})
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(activePayslip.onCallPay, lang)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-600 dark:text-zinc-400">
                        {t('hazardAllowance')}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(activePayslip.hazardAllowance, lang)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex justify-between font-semibold">
                      <span>{t('grossEarnings')}</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(activePayslip.grossPay, lang)}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-3">
                    {t('taxesDeductionsTitle')}
                  </h4>
                  <div className="space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-zinc-600 dark:text-zinc-400">
                        {t('incomeTax')} ({digits(activePayslip.taxBracketPercent)}%)
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(activePayslip.incomeTax, lang)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-600 dark:text-zinc-400">
                        {t('healthWelfare')}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(activePayslip.benefitsDeduction, lang)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-600 dark:text-zinc-400">
                        {t('providentFund')}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(activePayslip.retirementContribution, lang)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex justify-between font-semibold">
                      <span>{t('totalDeductions')}</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(
                          activePayslip.incomeTax +
                            activePayslip.benefitsDeduction +
                            activePayslip.retirementContribution,
                          lang
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {t('netTakeHomePay')}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {t('statusLabel')}:{' '}
                    <span
                      className={
                        activePayslip.status === 'Paid'
                          ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                          : 'text-amber-600 dark:text-amber-400 font-semibold'
                      }
                    >
                      {payslipStatus(activePayslip.status)}
                    </span>
                  </p>
                </div>
                <p className="text-2xl font-bold font-mono text-blue-700 dark:text-blue-400 tabular-nums">
                  {formatCurrency(activePayslip.netPay, lang)}
                </p>
              </div>
            </div>
          </>
        )}
      </AnimatedModal>

      {/* New Payroll Run Modal */}
      <AnimatedModal
        open={isNewRunModalOpen}
        onClose={() => {
          setRunError(null);
          onCloseNewRunModal();
        }}
        maxWidthClass="max-w-md"
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            {t('generatePayrollTitle')}
          </h3>
          <button
            type="button"
            onClick={() => {
              setRunError(null);
              onCloseNewRunModal();
            }}
            className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleCreateRunSubmit} className="p-6 space-y-4 overflow-y-auto">
              {runError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
                  {runError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('payPeriodLabelReq')}
                </label>
                <input
                  name="periodLabel"
                  required
                  defaultValue="January 2027"
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('periodStartReq')}
                  </label>
                  <input
                    name="periodStart"
                    type="date"
                    required
                    defaultValue="2027-01-01"
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('periodEndReq')}
                  </label>
                  <input
                    name="periodEnd"
                    type="date"
                    required
                    defaultValue="2027-01-31"
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('scheduledPayDateReq')}
                </label>
                <input
                  name="payDate"
                  type="date"
                  required
                  defaultValue="2027-01-29"
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onCloseNewRunModal}
                  className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                >
                  {t('cancel')}
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={creatingRun}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 cursor-pointer"
                >
                  {creatingRun ? t('generatingBtn') : t('generateDraftRun')}
                </motion.button>
              </div>
            </form>
      </AnimatedModal>
    </div>
  );
}
