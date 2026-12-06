import { Check, Plus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type {
  Department,
  Employee,
  LeaveRequest,
  LeaveStatus,
  LeaveType,
} from '../../shared/types.ts';
import { formatDate } from '../lib/format.ts';
import { useI18n } from '../lib/i18n.tsx';
import { AnimatedModal, AnimatedTabs, CLINICAL_EASE } from './MotionPrimitives.tsx';
import { StaffAvatar } from './StaffAvatar.tsx';

interface LeaveModuleProps {
  employees: Employee[];
  departments: Department[];
  leaveRequests: LeaveRequest[];
  onSubmitLeave: (payload: Partial<LeaveRequest>) => Promise<void>;
  onReviewLeave: (
    id: string,
    payload: { status: 'Approved' | 'Rejected'; reviewNote?: string }
  ) => Promise<void>;
  isSubmitModalOpen: boolean;
  onOpenSubmitModal: () => void;
  onCloseSubmitModal: () => void;
}

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

export function LeaveModule({
  employees,
  departments,
  leaveRequests,
  onSubmitLeave,
  onReviewLeave,
  isSubmitModalOpen,
  onOpenSubmitModal,
  onCloseSubmitModal,
}: LeaveModuleProps) {
  const { lang, t, pick, digits, leaveType, leaveStatus } = useI18n();

  const [subTab, setSubTab] = useState<'requests' | 'balances' | 'calendar'>('requests');
  const [statusFilter, setStatusFilter] = useState<'All' | LeaveStatus>('All');
  const [reviewTarget, setReviewTarget] = useState<{
    req: LeaveRequest;
    decision: 'Approved' | 'Rejected';
  } | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [formEmployeeId, setFormEmployeeId] = useState(employees[0]?.id ?? '');
  const [formLeaveType, setFormLeaveType] = useState<LeaveType>('Annual');
  const [formStartDate, setFormStartDate] = useState('2026-12-15');
  const [formEndDate, setFormEndDate] = useState('2026-12-17');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);

  const filteredRequests = useMemo(() => {
    return leaveRequests.filter((l) => statusFilter === 'All' || l.status === statusFilter);
  }, [leaveRequests, statusFilter]);

  const selectedFormEmployee = empMap.get(formEmployeeId) ?? employees[0];
  const computedDays = useMemo(() => {
    const s = new Date(`${formStartDate}T00:00:00Z`).getTime();
    const e = new Date(`${formEndDate}T00:00:00Z`).getTime();
    if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 0;
    return Math.round((e - s) / 86400000) + 1;
  }, [formStartDate, formEndDate]);

  const handleLeaveFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    try {
      await onSubmitLeave({
        employeeId: formEmployeeId,
        leaveType: formLeaveType,
        startDate: formStartDate,
        endDate: formEndDate,
        coverEmployeeId: String(fd.get('coverEmployeeId') || '') || undefined,
        reason: String(fd.get('reason') || ''),
      });
      onCloseSubmitModal();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'ছুটির আবেদন জমা দেওয়া যায়নি।'
            : 'Could not submit leave request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmitting(true);
    try {
      await onReviewLeave(reviewTarget.req.id, {
        status: reviewTarget.decision,
        reviewNote: reviewNote.trim() || undefined,
      });
      setReviewTarget(null);
      setReviewNote('');
    } finally {
      setSubmitting(false);
    }
  };

  const decDays = useMemo(() => Array.from({ length: 31 }, (_, i) => i + 1), []);
  const weekdayHeaders = lang === 'bn' ? WEEKDAYS_BN : WEEKDAYS_EN;

  const targetEmp = reviewTarget ? empMap.get(reviewTarget.req.employeeId) : undefined;
  const targetEmpName = targetEmp ? pick(targetEmp.fullName, targetEmp.fullNameBn) : '';

  return (
    <div className="space-y-6">
      <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <AnimatedTabs
          layoutId="leave-subtabs"
          value={subTab}
          onChange={setSubTab}
          options={[
            { id: 'requests', label: t('subTabLeaveRequests') },
            { id: 'balances', label: t('subTabLeaveBalances') },
            { id: 'calendar', label: t('subTabLeaveCalendar') },
          ]}
        />

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            if (!formEmployeeId && employees[0]) setFormEmployeeId(employees[0].id);
            onOpenSubmitModal();
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 shadow-xs whitespace-nowrap shrink-0 w-fit cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t('actionRequestLeave')}</span>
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
          {subTab === 'requests' && (
            <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-4">
                <AnimatedTabs
                  layoutId="leave-status-tabs"
                  size="sm"
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={(['All', 'Pending', 'Approved', 'Rejected'] as const).map((st) => ({
                    id: st,
                    label: st === 'All' ? t('all') : leaveStatus(st),
                  }))}
                />
                <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {digits(filteredRequests.length)}{' '}
                  {filteredRequests.length === 1 ? t('recordWord') : t('recordsWord')}
                </span>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                <AnimatePresence mode="popLayout" initial={false}>
                  {filteredRequests.map((req, idx) => {
                    const emp = empMap.get(req.employeeId);
                    const dept = emp ? deptMap.get(emp.departmentId) : undefined;
                    const cover = req.coverEmployeeId ? empMap.get(req.coverEmployeeId) : undefined;
                    if (!emp) return null;
                    const empDisplayName = pick(emp.fullName, emp.fullNameBn);

                    return (
                      <motion.div
                        key={req.id}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -16 }}
                        transition={{
                          duration: 0.2,
                          delay: Math.min(idx * 0.025, 0.2),
                          ease: CLINICAL_EASE,
                        }}
                        className="px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-zinc-50/90 dark:hover:bg-zinc-800/45 transition-colors"
                      >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <StaffAvatar fullName={empDisplayName} avatarUrl={emp.avatarUrl} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2">
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {empDisplayName}
                        </p>
                        <span className="text-xs text-zinc-400">·</span>
                        <span className="text-xs text-zinc-600 dark:text-zinc-400">
                          {pick(emp.roleTitle, emp.roleTitleBn)} ·{' '}
                          {dept ? pick(dept.name, dept.nameBn) : ''}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 mt-1 tabular-nums">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {leaveType(req.leaveType)}
                        </span>
                        <span className="mx-1.5 text-zinc-400">·</span>
                        {formatDate(req.startDate, lang)} – {formatDate(req.endDate, lang)} (
                        {digits(req.daysCount)} {t('daysShort')})
                        {cover
                          ? ` · ${t('coveringPrefix')}: ${pick(cover.fullName, cover.fullNameBn)}`
                          : ''}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                        {pick(req.reason, req.reasonBn)}
                      </p>
                      {req.reviewNote && (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 italic">
                          {t('reviewNotePrefix')} ({pick(req.reviewedBy, req.reviewedByBn)}):{' '}
                          {pick(req.reviewNote, req.reviewNoteBn)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {req.status === 'Pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setReviewNote('');
                            setReviewTarget({ req, decision: 'Rejected' });
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                        >
                          <X className="w-3.5 h-3.5 text-red-500" />
                          <span>{t('decline')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReviewNote('');
                            setReviewTarget({ req, decision: 'Approved' });
                          }}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-500"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{t('approve')}</span>
                        </button>
                      </>
                    ) : (
                      <div className="text-right">
                        <span
                          className={`text-xs font-semibold ${
                            req.status === 'Approved'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {leaveStatus(req.status)}
                        </span>
                        {req.reviewedAt && (
                          <p className="text-xs text-zinc-400 tabular-nums mt-0.5">
                            {formatDate(req.reviewedAt, lang)}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          )}

          {subTab === 'balances' && (
            <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80">
                <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                  {t('leaveEntitlementsTitle')}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-900/60 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      <th className="py-3 px-6">{t('colStaffMember')}</th>
                      <th className="py-3 px-4">{t('colDepartment')}</th>
                      <th className="py-3 px-4 text-right">{t('colAnnual')}</th>
                      <th className="py-3 px-4 text-right">{t('colSick')}</th>
                      <th className="py-3 px-4 text-right">{t('colCme')}</th>
                      <th className="py-3 px-6 text-right">{t('colTotalRemaining')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm">
                    {employees.map((emp, idx) => {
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
                      <td className="py-3.5 px-6 font-medium text-zinc-900 dark:text-zinc-100">
                        {pick(emp.fullName, emp.fullNameBn)}
                        <span className="ml-2 font-mono text-xs text-zinc-400">
                          {digits(emp.employeeCode)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-zinc-600 dark:text-zinc-400">
                        {dept ? pick(dept.name, dept.nameBn) : ''}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {digits(emp.annualLeaveBalance)} {t('daysShort')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {digits(emp.sickLeaveBalance)} {t('daysShort')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {digits(emp.cmeLeaveBalance)} {t('daysShort')}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                        {digits(
                          emp.annualLeaveBalance + emp.sickLeaveBalance + emp.cmeLeaveBalance
                        )}{' '}
                        {t('daysShort')}
                      </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {subTab === 'calendar' && (
            <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              {t('leaveCalendarTitle')}
            </h3>
            <div className="flex items-center gap-4 text-xs">
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                {leaveStatus('Approved')}
              </span>
              <span className="text-amber-600 dark:text-amber-400 font-medium">
                {leaveStatus('Pending')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 border-t border-l border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
            {weekdayHeaders.map((d) => (
              <div
                key={d}
                className="py-2 px-3 bg-zinc-50 dark:bg-zinc-900 border-r border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-500 dark:text-zinc-400"
              >
                {d}
              </div>
            ))}
            <div className="min-h-24 bg-zinc-50/40 dark:bg-zinc-900/30 border-r border-b border-zinc-200 dark:border-zinc-800" />
            <div className="min-h-24 bg-zinc-50/40 dark:bg-zinc-900/30 border-r border-b border-zinc-200 dark:border-zinc-800" />

            {decDays.map((day) => {
              const iso = `2026-12-${String(day).padStart(2, '0')}`;
              const dayLeaves = leaveRequests.filter(
                (l) => l.status !== 'Rejected' && l.startDate <= iso && l.endDate >= iso
              );
              const isToday = iso === '2026-12-04';

              return (
                <div
                  key={iso}
                  className={`min-h-24 p-2 border-r border-b border-zinc-200 dark:border-zinc-800 ${
                    isToday ? 'bg-blue-50/50 dark:bg-blue-950/30' : 'bg-white dark:bg-[#151519]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isToday
                          ? 'font-bold text-blue-700 dark:text-blue-400'
                          : 'text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {digits(day)}
                    </span>
                    {isToday && (
                      <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                        {t('today')}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1">
                    {dayLeaves.map((lv) => {
                      const emp = empMap.get(lv.employeeId);
                      if (!emp) return null;
                      const shortName = pick(emp.fullName, emp.fullNameBn).replace(
                        /^(Prof\.|Dr\.|অধ্যাপক|ডা\.)\s+/g,
                        ''
                      );
                      return (
                        <div
                          key={lv.id}
                          className={`px-1.5 py-0.5 rounded text-[11px] truncate border ${
                            lv.status === 'Approved'
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {shortName}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
                </div>
              </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Submit Leave Request Modal */}
      <AnimatedModal open={isSubmitModalOpen} onClose={onCloseSubmitModal} maxWidthClass="max-w-lg">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            {t('submitLeaveTitle')}
          </h3>
          <button
            type="button"
            onClick={onCloseSubmitModal}
            className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleLeaveFormSubmit} className="p-6 space-y-4 overflow-y-auto">
              {formError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('staffMemberReq')}
                </label>
                <select
                  value={formEmployeeId}
                  onChange={(e) => setFormEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {pick(emp.fullName, emp.fullNameBn)} ({deptMap.get(emp.departmentId)?.code})
                    </option>
                  ))}
                </select>
                {selectedFormEmployee && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 tabular-nums">
                    {t('availableBalancesPrefix')}:{' '}
                    {digits(selectedFormEmployee.annualLeaveBalance)}
                    {t('daysShort')} {t('colAnnual')} ·{' '}
                    {digits(selectedFormEmployee.sickLeaveBalance)}
                    {t('daysShort')} {t('colSick')} ·{' '}
                    {digits(selectedFormEmployee.cmeLeaveBalance)}
                    {t('daysShort')} {t('colCme')}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('leaveCategoryReq')}
                  </label>
                  <select
                    value={formLeaveType}
                    onChange={(e) => setFormLeaveType(e.target.value as LeaveType)}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  >
                    <option value="Annual">{leaveType('Annual')}</option>
                    <option value="Sick">{leaveType('Sick')}</option>
                    <option value="CME / Conference">{leaveType('CME / Conference')}</option>
                    <option value="Parental">{leaveType('Parental')}</option>
                    <option value="Emergency">{leaveType('Emergency')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('coveringClinician')}
                  </label>
                  <select
                    name="coverEmployeeId"
                    defaultValue=""
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  >
                    <option value="">{t('noneSpecified')}</option>
                    {employees
                      .filter((e) => e.id !== formEmployeeId)
                      .map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {pick(emp.fullName, emp.fullNameBn)}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('startDateReq')}
                  </label>
                  <input
                    type="date"
                    required
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('endDateReq')}
                  </label>
                  <input
                    type="date"
                    required
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
              </div>

              {computedDays > 0 && (
                <p className="text-xs text-zinc-600 dark:text-zinc-300 tabular-nums">
                  {t('durationPrefix')}: <strong>{digits(computedDays)}</strong>{' '}
                  {lang === 'bn'
                    ? t('daysWord')
                    : `${t('calendarWord')} ${computedDays === 1 ? t('dayWord') : t('daysWord')}`}
                </p>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('reasonHandoverReq')}
                </label>
                <textarea
                  name="reason"
                  required
                  rows={3}
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onCloseSubmitModal}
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
                  {submitting ? t('submittingBtn') : t('submitRequestBtn')}
                </motion.button>
              </div>
            </form>
      </AnimatedModal>

      {/* Review Decision Modal */}
      <AnimatedModal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        maxWidthClass="max-w-md"
      >
        {reviewTarget && (
          <>
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {reviewTarget.decision === 'Approved'
                  ? t('approveLeaveTitle')
                  : t('declineLeaveTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmReview} className="p-6 space-y-4">
              <p className="text-sm text-zinc-700 dark:text-zinc-300">
                {reviewTarget.decision === 'Approved'
                  ? lang === 'bn'
                    ? `${targetEmpName}-এর ${digits(reviewTarget.req.daysCount)} দিনের ছুটি অনুমোদন নিশ্চিত করবেন?`
                    : `Confirm approval for ${targetEmpName} (${reviewTarget.req.daysCount} days)?`
                  : lang === 'bn'
                    ? `${targetEmpName}-এর ছুটির আবেদন প্রত্যাখ্যান করবেন?`
                    : `Decline leave request for ${targetEmpName}?`}
              </p>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('reviewNoteOptional')}
                </label>
                <textarea
                  rows={2}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                >
                  {t('cancel')}
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={submitting}
                  className={`px-4 py-2 text-xs font-medium text-white rounded-xl cursor-pointer ${
                    reviewTarget.decision === 'Approved'
                      ? 'bg-blue-600 hover:bg-blue-500'
                      : 'bg-red-600 hover:bg-red-500'
                  }`}
                >
                  {submitting
                    ? t('processingBtn')
                    : reviewTarget.decision === 'Approved'
                      ? t('confirmApprovalBtn')
                      : t('confirmDeclineBtn')}
                </motion.button>
              </div>
            </form>
          </>
        )}
      </AnimatedModal>
    </div>
  );
}
