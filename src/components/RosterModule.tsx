import { ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type {
  Department,
  Employee,
  LeaveRequest,
  ShiftAssignment,
  ShiftType,
} from '../../shared/types.ts';
import { formatDate } from '../lib/format.ts';
import { useI18n } from '../lib/i18n.tsx';
import { AnimatedModal, SPRING_SNAPPY } from './MotionPrimitives.tsx';

interface RosterModuleProps {
  employees: Employee[];
  departments: Department[];
  shiftAssignments: ShiftAssignment[];
  leaveRequests: LeaveRequest[];
  onAssignShift: (payload: Partial<ShiftAssignment>) => Promise<void>;
  onDeleteShift: (id: string) => Promise<void>;
  isAssignModalOpen: boolean;
  onOpenAssignModal: () => void;
  onCloseAssignModal: () => void;
}

const SHIFT_TYPES: ShiftType[] = [
  'Morning (07:00-15:00)',
  'Evening (15:00-23:00)',
  'Night (23:00-07:00)',
  'On-Call (24h)',
];

function addDaysIso(baseIso: string, delta: number): string {
  const d = new Date(`${baseIso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export function RosterModule({
  employees,
  departments,
  shiftAssignments,
  leaveRequests,
  onAssignShift,
  onDeleteShift,
  isAssignModalOpen,
  onOpenAssignModal,
  onCloseAssignModal,
}: RosterModuleProps) {
  const { lang, t, pick, shiftLabel } = useI18n();

  const [weekStart, setWeekStart] = useState('2026-12-01');
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');
  const [prefillDate, setPrefillDate] = useState('2026-12-04');
  const [prefillShiftType, setPrefillShiftType] = useState<ShiftType>('Morning (07:00-15:00)');
  const [prefillDeptId, setPrefillDeptId] = useState(departments[0]?.id ?? '');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);

  const weekDays = useMemo(() => {
    const locale = lang === 'bn' ? 'bn-BD' : 'en-US';
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDaysIso(weekStart, i);
      const d = new Date(`${iso}T00:00:00Z`);
      return {
        iso,
        weekday: d.toLocaleDateString(locale, { weekday: 'short', timeZone: 'UTC' }),
        dayNum: d.toLocaleDateString(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      };
    });
  }, [weekStart, lang]);

  const filteredShifts = useMemo(() => {
    return shiftAssignments.filter(
      (s) => departmentFilter === 'All' || s.departmentId === departmentFilter
    );
  }, [shiftAssignments, departmentFilter]);

  const openModalWithSlot = (dateIso: string, shiftType: ShiftType) => {
    setPrefillDate(dateIso);
    setPrefillShiftType(shiftType);
    if (departmentFilter !== 'All') {
      setPrefillDeptId(departmentFilter);
    } else if (departments[0]) {
      setPrefillDeptId(departments[0].id);
    }
    setFormError(null);
    onOpenAssignModal();
  };

  const handleAssignSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    try {
      await onAssignShift({
        employeeId: String(fd.get('employeeId') || ''),
        departmentId: String(fd.get('departmentId') || prefillDeptId),
        date: String(fd.get('date') || prefillDate),
        shiftType: String(fd.get('shiftType') || prefillShiftType) as ShiftType,
        wardUnit: String(fd.get('wardUnit') || ''),
        notes: String(fd.get('notes') || '') || undefined,
      });
      onCloseAssignModal();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'শিফট নির্ধারণ করা যায়নি।'
            : 'Unable to schedule shift.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center border border-zinc-200 dark:border-zinc-700 rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-900">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setWeekStart(addDaysIso(weekStart, -7))}
              aria-label="Previous week"
              className="p-2 text-zinc-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-800 border-r border-zinc-200 dark:border-zinc-700 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </motion.button>
            <span className="px-4 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 tabular-nums whitespace-nowrap">
              {formatDate(weekStart, lang)} – {formatDate(addDaysIso(weekStart, 6), lang)}
            </span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setWeekStart(addDaysIso(weekStart, 7))}
              aria-label="Next week"
              className="p-2 text-zinc-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-800 border-l border-zinc-200 dark:border-zinc-700 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          </div>

          <select
            aria-label={t('allHospitalUnits')}
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-zinc-700 dark:text-zinc-200"
          >
            <option value="All">{t('allHospitalUnits')}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {pick(d.name, d.nameBn)}
              </option>
            ))}
          </select>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => openModalWithSlot('2026-12-04', 'Morning (07:00-15:00)')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 shadow-xs whitespace-nowrap shrink-0 w-fit cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t('actionAssignShift')}</span>
        </motion.button>
      </div>

      <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[960px]">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60">
                <th className="py-3 px-4 text-xs font-medium text-zinc-500 dark:text-zinc-400 w-44">
                  {t('shiftBlockCol')}
                </th>
                {weekDays.map((day) => {
                  const isToday = day.iso === '2026-12-04';
                  return (
                    <th
                      key={day.iso}
                      className={`py-3 px-3 text-xs border-l border-zinc-200 dark:border-zinc-800 ${
                        isToday
                          ? 'bg-blue-50/60 dark:bg-blue-950/30 text-blue-900 dark:text-blue-300'
                          : 'text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      <div className="font-semibold">{day.weekday}</div>
                      <div className="font-normal text-zinc-500 dark:text-zinc-400 tabular-nums mt-0.5">
                        {day.dayNum}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {SHIFT_TYPES.map((shiftType) => {
                const sInfo = shiftLabel(shiftType);
                return (
                  <tr key={shiftType} className="align-top">
                    <td className="py-4 px-4 bg-zinc-50/40 dark:bg-zinc-900/30">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {sInfo.label}
                      </p>
                      <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {sInfo.time}
                      </p>
                    </td>
                    {weekDays.map((day) => {
                      const cellShifts = filteredShifts.filter(
                        (s) => s.date === day.iso && s.shiftType === shiftType
                      );
                      const isToday = day.iso === '2026-12-04';

                      return (
                        <td
                          key={`${shiftType}-${day.iso}`}
                          className={`p-2.5 border-l border-zinc-200 dark:border-zinc-800 min-w-[130px] ${
                            isToday
                              ? 'bg-blue-50/20 dark:bg-blue-950/15'
                              : 'bg-white dark:bg-[#151519]'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <AnimatePresence mode="popLayout" initial={false}>
                              {cellShifts.map((sh) => {
                                const emp = empMap.get(sh.employeeId);
                                const dept = deptMap.get(sh.departmentId);
                                const hasLeave = leaveRequests.some(
                                  (l) =>
                                    l.employeeId === sh.employeeId &&
                                    l.status === 'Approved' &&
                                    l.startDate <= sh.date &&
                                    l.endDate >= sh.date
                                );
                                if (!emp) return null;

                                return (
                                  <motion.div
                                    key={sh.id}
                                    layout
                                    initial={{ opacity: 0, scale: 0.94 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.92 }}
                                    transition={SPRING_SNAPPY}
                                    whileHover={{ y: -1 }}
                                    className="group p-2 rounded-xl border border-zinc-200/90 dark:border-zinc-700/80 bg-zinc-50/80 dark:bg-zinc-900/75 hover:bg-white dark:hover:bg-zinc-800 transition-colors"
                                  >
                                    <div className="flex items-start justify-between gap-1">
                                      <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 leading-tight">
                                        {pick(emp.fullName, emp.fullNameBn)}
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() => onDeleteShift(sh.id)}
                                        aria-label={`Remove ${emp.fullName} from shift`}
                                        className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-red-500 transition-opacity p-0.5 cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                                      {dept?.code} · {pick(sh.wardUnit, sh.wardUnitBn)}
                                    </p>
                                    {hasLeave && (
                                      <p className="text-[10px] font-medium text-red-600 dark:text-red-400 mt-0.5">
                                        {t('leaveConflict')}
                                      </p>
                                    )}
                                  </motion.div>
                                );
                              })}
                            </AnimatePresence>

                            <button
                              type="button"
                              onClick={() => openModalWithSlot(day.iso, shiftType)}
                              className="w-full py-1 text-[11px] text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded border border-dashed border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 transition-colors"
                            >
                              {t('addCellBtn')}
                            </button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatedModal
        open={isAssignModalOpen}
        onClose={() => {
          setFormError(null);
          onCloseAssignModal();
        }}
        maxWidthClass="max-w-md"
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            {t('assignClinicalShiftTitle')}
          </h3>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              onCloseAssignModal();
            }}
            className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleAssignSubmit} className="p-6 space-y-4 overflow-y-auto">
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
                  name="employeeId"
                  required
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                >
                  {employees
                    .filter((e) => e.status !== 'Inactive')
                    .map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {pick(emp.fullName, emp.fullNameBn)} — {pick(emp.roleTitle, emp.roleTitleBn)}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('departmentReq')}
                </label>
                <select
                  name="departmentId"
                  defaultValue={prefillDeptId}
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {pick(d.name, d.nameBn)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('dateReq')}
                  </label>
                  <input
                    name="date"
                    type="date"
                    required
                    defaultValue={prefillDate}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {t('shiftBlockReq')}
                  </label>
                  <select
                    name="shiftType"
                    defaultValue={prefillShiftType}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  >
                    {SHIFT_TYPES.map((st) => {
                      const info = shiftLabel(st);
                      return (
                        <option key={st} value={st}>
                          {info.label} ({info.time})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('wardClinicalUnitReq')}
                </label>
                <input
                  name="wardUnit"
                  required
                  defaultValue={lang === 'bn' ? 'পদ্মা জরুরি ট্রমা বে ১–৪' : 'Emergency Trauma Bay 1-4'}
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onCloseAssignModal}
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
                  {submitting ? t('assigningBtn') : t('confirmShiftBtn')}
                </motion.button>
              </div>
            </form>
      </AnimatedModal>
    </div>
  );
}
