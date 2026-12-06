import { ArrowRight, Check, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type {
  Appointment,
  Department,
  Employee,
  HospitalBed,
  LeaveRequest,
  Patient,
  PatientInvoice,
  PayrollRun,
  ShiftAssignment,
} from '../../shared/types.ts';
import { formatCurrencyCompact, formatDate, getCredentialHealth } from '../lib/format.ts';
import { useI18n } from '../lib/i18n.tsx';
import {
  RadialGaugeSvg,
  SparklineAreaSvg,
  TrajectoryChartSvg,
  type FlowPoint,
} from './ClinicalCharts.tsx';
import { AnimatedKpiBadge } from './AnimatedIcons.tsx';
import { AnimatedNumber, AnimatedTabs, CLINICAL_EASE } from './MotionPrimitives.tsx';
import { StaffAvatar } from './StaffAvatar.tsx';

export type NavTab =
  | 'overview'
  | 'patients'
  | 'appointments'
  | 'beds'
  | 'billing'
  | 'directory'
  | 'payroll'
  | 'leave'
  | 'roster'
  | 'departments';

interface OverviewModuleProps {
  employees: Employee[];
  departments: Department[];
  payrollRuns: PayrollRun[];
  leaveRequests: LeaveRequest[];
  shiftAssignments: ShiftAssignment[];
  patients: Patient[];
  appointments: Appointment[];
  beds: HospitalBed[];
  invoices: PatientInvoice[];
  onNavigate: (tab: NavTab) => void;
  onQuickLeaveDecision: (id: string, status: 'Approved' | 'Rejected') => Promise<void>;
  onSelectEmployee: (employee: Employee) => void;
}

export function OverviewModule({
  employees,
  departments,
  payrollRuns,
  leaveRequests,
  shiftAssignments,
  patients,
  appointments,
  beds,
  invoices,
  onNavigate,
  onQuickLeaveDecision,
  onSelectEmployee,
}: OverviewModuleProps) {
  const { lang, t, pick, digits, payrollStatus, leaveType, appointmentStatus, bedStatus } =
    useI18n();
  const [hoveredDeptCode, setHoveredDeptCode] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [flowMetric, setFlowMetric] = useState<'census' | 'revenue'>('census');

  const occupiedBeds = beds.filter((b) => b.status === 'Occupied').length;
  const availableBeds = beds.filter((b) => b.status === 'Available').length;
  const occupancyPct = beds.length > 0 ? Math.round((occupiedBeds / beds.length) * 100) : 0;
  const criticalCount = patients.filter((p) => p.status === 'Critical').length;
  const todayAppointments = appointments.filter((a) => a.date === '2026-12-04');
  const completedToday = todayAppointments.filter((a) => a.status === 'Completed').length;
  const activeClinicians = employees.filter((e) => e.status === 'Active').length;
  const latestRun = payrollRuns[0];
  const pendingLeaves = leaveRequests.filter((l) => l.status === 'Pending');

  const totalBilled = invoices.reduce((s, i) => s + i.subtotal, 0);
  const totalCollected = invoices.reduce((s, i) => s + i.insuranceCovered + i.amountPaid, 0);
  const settledPct = Math.round((totalCollected / Math.max(1, totalBilled)) * 100);

  const payrollNetShare = latestRun
    ? Math.round((latestRun.totalNet / Math.max(1, latestRun.totalGross)) * 100)
    : 78;
  const payrollTaxShare = latestRun
    ? Math.round((latestRun.totalTaxes / Math.max(1, latestRun.totalGross)) * 100)
    : 12;
  const payrollDedShare = Math.max(2, 100 - payrollNetShare - payrollTaxShare);

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);

  const credentialAlerts = useMemo(
    () =>
      employees
        .map((emp) => ({ emp, health: getCredentialHealth(emp.licenseExpiryDate) }))
        .filter((item) => item.health.state !== 'Valid')
        .sort((a, b) => a.health.daysRemaining - b.health.daysRemaining),
    [employees]
  );

  // Interactive 7-day Hospital Volume & Billing chart series (BDT in Lakhs)
  const weeklyFlow = useMemo<FlowPoint[]>(
    () => [
      { day: 'Nov 28', dayBn: '২৮ নভে', admissions: 11, opd: 34, revenueL: 4.8 },
      { day: 'Nov 29', dayBn: '২৯ নভে', admissions: 13, opd: 29, revenueL: 5.2 },
      { day: 'Nov 30', dayBn: '৩০ নভে', admissions: 10, opd: 41, revenueL: 6.1 },
      { day: 'Dec 01', dayBn: '০১ ডিসে', admissions: 14, opd: 48, revenueL: 6.9 },
      { day: 'Dec 02', dayBn: '০২ ডিসে', admissions: 16, opd: 52, revenueL: 7.4 },
      { day: 'Dec 03', dayBn: '০৩ ডিসে', admissions: 15, opd: 47, revenueL: 7.0 },
      {
        day: 'Dec 04',
        dayBn: '০৪ ডিসে',
        admissions: patients.filter((p) => p.status === 'Admitted' || p.status === 'Critical').length,
        opd: todayAppointments.length + 38,
        revenueL: Math.round((totalBilled / 100000) * 1.8 * 10) / 10,
      },
    ],
    [patients, todayAppointments.length, totalBilled]
  );

  const focusedDay = useMemo(
    () => weeklyFlow.find((d) => d.day === hoveredDay) ?? weeklyFlow[weeklyFlow.length - 1],
    [weeklyFlow, hoveredDay]
  );

  const avgDailyRevenueL = useMemo(() => {
    const sum = weeklyFlow.reduce((s, d) => s + d.revenueL, 0);
    return Math.round((sum / Math.max(1, weeklyFlow.length)) * 10) / 10;
  }, [weeklyFlow]);

  // Department Payroll Allocation chart data
  const deptStats = useMemo(() => {
    return departments.map((dept) => {
      const staff = employees.filter((e) => e.departmentId === dept.id);
      const monthlyPayroll = staff.reduce((s, e) => s + e.baseSalaryAnnual / 12, 0);
      const shiftsToday = shiftAssignments.filter(
        (s) => s.departmentId === dept.id && s.date === '2026-12-04'
      ).length;
      return {
        dept,
        staffCount: staff.length,
        monthlyPayroll,
        shiftsToday,
      };
    });
  }, [departments, employees, shiftAssignments]);

  const maxMonthlyPayroll = Math.max(...deptStats.map((d) => d.monthlyPayroll), 1);

  return (
    <div className="space-y-6">
      {/* Executive 4-KPI Precision Telemetry Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Ward Occupancy + SVG Radial Arc */}
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0, ease: CLINICAL_EASE }}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => onNavigate('beds')}
          className="panel-surface group text-left bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 hover:border-blue-500/60 dark:hover:border-blue-500/50 rounded-2xl p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 mb-1.5">
                <AnimatedKpiBadge type="occupancy" />
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {t('wardOccupancyAcuity')}
                </p>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50 font-mono">
                  <AnimatedNumber value={occupancyPct} format={(v) => `${digits(v)}%`} />
                </span>
                <span className="text-xs font-mono text-blue-600 dark:text-blue-400 tabular-nums">
                  {digits(occupiedBeds)}/{digits(beds.length)} {t('bedsLabel')}
                </span>
              </div>
            </div>
            <RadialGaugeSvg
              percent={occupancyPct}
              strokeColor="#2563eb"
              centerText={`${digits(occupiedBeds)}`}
            />
          </div>
          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {digits(criticalCount)} {t('icuCritical')} · {digits(availableBeds)} {t('bedsReady')}
          </p>
        </motion.button>

        {/* KPI 2: Today's OPD + Smooth SVG Arrival Sparkline */}
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.05, ease: CLINICAL_EASE }}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => onNavigate('appointments')}
          className="panel-surface group text-left bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 hover:border-blue-500/60 dark:hover:border-blue-500/50 rounded-2xl p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 mb-1.5">
                <AnimatedKpiBadge type="appointments" />
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {t('todaysOpdConsults')}
                </p>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50 font-mono">
                  <AnimatedNumber value={todayAppointments.length} format={(v) => digits(v)} />
                </span>
                <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                  {digits(completedToday)} {t('completedLabel')}
                </span>
              </div>
            </div>
            <SparklineAreaSvg
              data={[4, 9, 13, 11, 17, 15, todayAppointments.length + 12]}
              strokeColor="#10b981"
            />
          </div>
          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {digits(patients.length)} {t('registeredCharts')} · {digits(activeClinicians)}{' '}
            {t('cliniciansActive')}
          </p>
        </motion.button>

        {/* KPI 3: Monthly Payroll + Segmented Tax/Net Split */}
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.1, ease: CLINICAL_EASE }}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => onNavigate('payroll')}
          className="panel-surface group text-left bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 hover:border-blue-500/60 dark:hover:border-blue-500/50 rounded-2xl p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 mb-1.5">
                <AnimatedKpiBadge type="payroll" />
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
                  {latestRun
                    ? `${pick(latestRun.periodLabel, latestRun.periodLabelBn)} ${t('payrollSuffix')}`
                    : t('monthlyPayroll')}
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0 mt-1">
              {latestRun ? payrollStatus(latestRun.status) : '—'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50 font-mono">
              <AnimatedNumber
                value={latestRun ? latestRun.totalNet : 0}
                format={(v) => formatCurrencyCompact(v, lang)}
              />
            </span>
            <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
              {digits(pendingLeaves.length)} {t('leavePending')}
            </span>
          </div>
          <div className="mt-3 space-y-1.5">
            <div className="h-1.5 w-full flex gap-0.5 rounded-full overflow-hidden bg-zinc-100 dark:bg-zinc-800">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.6, delay: 0.15, ease: CLINICAL_EASE }}
                style={{ width: `${payrollNetShare}%`, transformOrigin: 'left' }}
                className="h-full bg-blue-600 rounded-l-full"
              />
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.6, delay: 0.2, ease: CLINICAL_EASE }}
                style={{ width: `${payrollTaxShare}%`, transformOrigin: 'left' }}
                className="h-full bg-amber-500"
              />
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.6, delay: 0.25, ease: CLINICAL_EASE }}
                style={{ width: `${payrollDedShare}%`, transformOrigin: 'left' }}
                className="h-full bg-emerald-500 rounded-r-full"
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
              <span>
                {t('netTakeHomeShort')} {digits(payrollNetShare)}%
              </span>
              <span>
                {t('taxShort')} {digits(payrollTaxShare)}% · {t('pfBenefitsShort')}{' '}
                {digits(payrollDedShare)}%
              </span>
            </div>
          </div>
        </motion.button>

        {/* KPI 4: Billing & Claims + SVG Collection Ring */}
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.15, ease: CLINICAL_EASE }}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => onNavigate('billing')}
          className="panel-surface group text-left bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 hover:border-blue-500/60 dark:hover:border-blue-500/50 rounded-2xl p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 mb-1.5">
                <AnimatedKpiBadge type="billing" />
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {t('patientBillingClaims')}
                </p>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50 font-mono">
                  <AnimatedNumber
                    value={totalBilled}
                    format={(v) => formatCurrencyCompact(v, lang)}
                  />
                </span>
                <span className="text-xs text-blue-600 dark:text-blue-400 font-medium tabular-nums">
                  {digits(settledPct)}%
                </span>
              </div>
            </div>
            <RadialGaugeSvg
              percent={settledPct}
              strokeColor="#f59e0b"
              centerText={`${digits(settledPct)}%`}
            />
          </div>
          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {formatCurrencyCompact(totalCollected, lang)} {t('collectedLabel')} ·{' '}
            {digits(invoices.length)} {t('activeClaims')}
          </p>
        </motion.button>
      </div>

      {/* Interactive Analytics Deck: Precision SVG Trajectory + Unit Burn */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.16, ease: CLINICAL_EASE }}
          className="panel-surface lg:col-span-3 bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 rounded-2xl p-6 flex flex-col justify-between"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {t('throughputRevenueTitle')}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {t('throughputRevenueSub')}
              </p>
            </div>
            <AnimatedTabs
              layoutId="overview-flow-metric-tabs"
              size="sm"
              value={flowMetric}
              onChange={setFlowMetric}
              options={[
                { id: 'census', label: t('patientVolumeTab') },
                { id: 'revenue', label: t('billingLakhsTab') },
              ]}
            />
          </div>

          {/* Focused Day Telemetry Readout */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 mb-3 rounded-xl bg-zinc-50/90 dark:bg-zinc-900/75 border border-zinc-200/75 dark:border-zinc-800/80 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                {pick(focusedDay.day, focusedDay.dayBn)}
              </span>
              <span className="text-zinc-400 dark:text-zinc-500 font-mono tabular-nums">
                {t('avgDailyShort')}: ৳{digits(avgDailyRevenueL)}L
              </span>
            </div>
            <div className="flex items-center gap-3 text-zinc-600 dark:text-zinc-300 font-mono tabular-nums">
              <span>
                {digits(focusedDay.opd)} {t('opdVisitsLabel')}
              </span>
              <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">
                ·
              </span>
              <span>
                {digits(focusedDay.admissions)} {t('inpatientsLabel')}
              </span>
              <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">
                ·
              </span>
              <span className="text-blue-600 dark:text-blue-400 font-semibold">
                ৳{digits(focusedDay.revenueL)}L {t('billedLabel')}
              </span>
            </div>
          </div>

          <TrajectoryChartSvg
            data={weeklyFlow}
            metric={flowMetric}
            focusedDay={focusedDay.day}
            onHoverDay={setHoveredDay}
            formatLabel={(pt) => pick(pt.day, pt.dayBn)}
            formatTick={(val) =>
              flowMetric === 'census' ? digits(val) : `৳${digits(val)}L`
            }
          />
        </motion.section>

        {/* Right Chart: Monthly Payroll Allocation & Unit Readiness */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.22, ease: CLINICAL_EASE }}
          className="panel-surface lg:col-span-2 bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 rounded-2xl p-6 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {t('payrollBurnTitle')}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {t('payrollBurnSub')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('departments')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('unitsLink')}
            </button>
          </div>

          <div className="space-y-3.5">
            {deptStats.map(({ dept, staffCount, monthlyPayroll, shiftsToday }, idx) => {
              const barRatio = Math.max(0.08, monthlyPayroll / maxMonthlyPayroll);
              const isHovered = hoveredDeptCode === dept.code;
              const isDimmed = hoveredDeptCode !== null && !isHovered;

              return (
                <motion.div
                  key={dept.id}
                  onMouseEnter={() => setHoveredDeptCode(dept.code)}
                  onMouseLeave={() => setHoveredDeptCode(null)}
                  onClick={() => onNavigate('departments')}
                  animate={{ opacity: isDimmed ? 0.42 : 1 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-1.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                      {dept.code} · {pick(dept.name, dept.nameBn)}
                    </span>
                    <span className="font-mono tabular-nums text-zinc-600 dark:text-zinc-300 shrink-0 ml-2">
                      {formatCurrencyCompact(monthlyPayroll, lang)}
                      {t('perMonth')}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: barRatio }}
                      transition={{ duration: 0.55, delay: 0.12 + idx * 0.05, ease: CLINICAL_EASE }}
                      style={{ transformOrigin: 'left' }}
                      className={`h-full w-full rounded-full transition-colors ${
                        isHovered
                          ? 'bg-gradient-to-r from-blue-600 to-amber-500'
                          : 'bg-blue-600/85 dark:bg-blue-500/80'
                      }`}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                    <span>
                      {digits(staffCount)} {t('personnelLabel')}
                    </span>
                    <span>
                      {digits(shiftsToday)}/{digits(dept.minimumCoveragePerShift)}{' '}
                      {t('minShiftsToday')}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.section>
      </div>

      {/* Live Ward Bed Matrix Strip */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.25, ease: CLINICAL_EASE }}
        className="panel-surface bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 rounded-2xl p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              {t('wardMatrixTitle')}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {t('wardMatrixSub')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('beds')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 w-fit cursor-pointer"
          >
            <span>{t('viewAllBeds')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {beds.slice(0, 8).map((bed) => {
            const pat = bed.patientId ? patientMap.get(bed.patientId) : undefined;
            const topBarCls =
              bed.status === 'Occupied'
                ? 'bg-red-500'
                : bed.status === 'Available'
                  ? 'bg-emerald-500'
                  : bed.status === 'Cleaning'
                    ? 'bg-amber-500'
                    : 'bg-blue-500';
            const statusTextCls =
              bed.status === 'Occupied'
                ? 'text-red-600 dark:text-red-400'
                : bed.status === 'Available'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : bed.status === 'Cleaning'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-blue-600 dark:text-blue-400';

            return (
              <motion.button
                key={bed.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onNavigate('beds')}
                className="relative overflow-hidden text-left p-3 rounded-xl bg-zinc-50/90 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 hover:border-blue-500/50 transition-colors cursor-pointer"
              >
                <div className={`absolute top-0 inset-x-0 h-[2.5px] ${topBarCls}`} />
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {bed.bedCode}
                  </span>
                  <span className={`text-[10px] font-medium ${statusTextCls}`}>
                    {bedStatus(bed.status)}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 truncate mt-1.5">
                  {pat
                    ? pick(pat.fullName, pat.fullNameBn)
                    : pick(bed.wardName, bed.wardNameBn)}
                </p>
                {pat && (
                  <p className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                    SpO2 {digits(pat.vitals.spo2)}% · {digits(pat.vitals.hr)} bpm
                  </p>
                )}
              </motion.button>
            );
          })}
        </div>
      </motion.section>

      {/* Operational Action Queues: Pending Leave + Today's Appointments + License Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.28, ease: CLINICAL_EASE }}
          className="panel-surface lg:col-span-2 bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 rounded-2xl overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {t('leaveQueueTitle')}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {t('leaveQueueSub')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('leave')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{t('allLeaveLink')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {pendingLeaves.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              {t('allLeaveReviewed')}
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              <AnimatePresence initial={false}>
                {pendingLeaves.slice(0, 4).map((req) => {
                  const emp = empMap.get(req.employeeId);
                  const dept = emp ? deptMap.get(emp.departmentId) : undefined;
                  const cover = req.coverEmployeeId ? empMap.get(req.coverEmployeeId) : undefined;
                  if (!emp) return null;

                  return (
                    <motion.div
                      key={req.id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      transition={{ duration: 0.2, ease: CLINICAL_EASE }}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/35 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <StaffAvatar fullName={emp.fullName} avatarUrl={emp.avatarUrl} size="md" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2">
                            <button
                              type="button"
                              onClick={() => onSelectEmployee(emp)}
                              className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400 text-left truncate cursor-pointer"
                            >
                              {pick(emp.fullName, emp.fullNameBn)}
                            </button>
                            <span className="text-xs text-zinc-400">·</span>
                            <span className="text-xs text-zinc-600 dark:text-zinc-400">
                              {pick(dept?.name, dept?.nameBn)}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1 tabular-nums">
                            <span className="font-medium text-zinc-900 dark:text-zinc-100">
                              {leaveType(req.leaveType)}
                            </span>
                            <span className="mx-1.5 text-zinc-400">·</span>
                            {formatDate(req.startDate, lang)} – {formatDate(req.endDate, lang)} (
                            {digits(req.daysCount)} {t('daysShort')})
                            {cover
                              ? ` · ${t('coverLabel')}: ${pick(cover.fullName, cover.fullNameBn)}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => onQuickLeaveDecision(req.id, 'Rejected')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5 text-red-500" />
                          <span>{t('decline')}</span>
                        </motion.button>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => onQuickLeaveDecision(req.id, 'Approved')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{t('approve')}</span>
                        </motion.button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </motion.section>

        {/* Live OPD Queue & Credential Watch */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.34, ease: CLINICAL_EASE }}
          className="panel-surface bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 rounded-2xl overflow-hidden flex flex-col"
        >
          <div className="px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              {t('opdQueueAlerts')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('appointments')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {t('scheduleLink')}
            </button>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 flex-1">
            {todayAppointments.slice(0, 3).map((apt) => {
              const pat = patientMap.get(apt.patientId);
              const doc = empMap.get(apt.doctorId);
              return (
                <div
                  key={apt.id}
                  className="px-6 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {pat ? pick(pat.fullName, pat.fullNameBn) : t('colPatient')}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      <span className="font-mono">{digits(apt.timeSlot)}</span> ·{' '}
                      {doc ? pick(doc.fullName, doc.fullNameBn) : ''}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      apt.status === 'Completed'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : apt.status === 'In Consultation'
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {appointmentStatus(apt.status)}
                  </span>
                </div>
              );
            })}

            {credentialAlerts.slice(0, 2).map(({ emp, health }) => (
              <div
                key={emp.id}
                className="px-6 py-3 bg-zinc-50/70 dark:bg-zinc-900/45 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectEmployee(emp)}
                    className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400 truncate block text-left cursor-pointer"
                  >
                    {t('licenseWatch')}: {pick(emp.fullName, emp.fullNameBn)}
                  </button>
                  <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {emp.licenseNumber} · {t('expLabel')} {formatDate(emp.licenseExpiryDate, lang)}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold shrink-0 tabular-nums ${
                    health.state === 'Expired'
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {health.state === 'Expired'
                    ? t('expiredLabel')
                    : `${digits(health.daysRemaining)}${t('daysShort')}`}
                </span>
              </div>
            ))}
          </div>
        </motion.section>
      </div>
    </div>
  );
}
