import { Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type {
  Department,
  Employee,
  HospitalBed,
  Patient,
} from '../../shared/types.ts';
import { formatCurrencyCompact } from '../lib/format.ts';
import { useI18n } from '../lib/i18n.tsx';
import { RadialGaugeSvg } from './ClinicalCharts.tsx';
import { AnimatedModal, AnimatedNumber, CLINICAL_EASE, SPRING_GENTLE } from './MotionPrimitives.tsx';

interface BedsModuleProps {
  beds: HospitalBed[];
  patients: Patient[];
  employees: Employee[];
  departments: Department[];
  onCreateBed: (payload: Partial<HospitalBed>) => Promise<void>;
  onUpdateBed: (id: string, payload: Partial<HospitalBed>) => Promise<void>;
  onDeleteBed: (id: string) => Promise<void>;
  isAddBedOpen: boolean;
  onOpenAddBed: () => void;
  onCloseAddBed: () => void;
}

export function BedsModule({
  beds,
  patients,
  employees,
  departments,
  onCreateBed,
  onUpdateBed,
  onDeleteBed,
  isAddBedOpen,
  onOpenAddBed,
  onCloseAddBed,
}: BedsModuleProps) {
  const { lang, t, pick, digits, bedStatus, bedType } = useI18n();
  const [wardFilter, setWardFilter] = useState<string>('All');
  const [admitBed, setAdmitBed] = useState<HospitalBed | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const nurses = useMemo(
    () => employees.filter((e) => e.category === 'Nursing' && e.status !== 'Inactive'),
    [employees]
  );
  const unbeddedPatients = useMemo(
    () => patients.filter((p) => !p.bedId && p.status !== 'Discharged'),
    [patients]
  );

  const filteredBeds = useMemo(
    () => beds.filter((b) => wardFilter === 'All' || b.departmentId === wardFilter),
    [beds, wardFilter]
  );

  const occupiedCount = beds.filter((b) => b.status === 'Occupied').length;
  const availableCount = beds.filter((b) => b.status === 'Available').length;
  const cleaningCount = beds.filter((b) => b.status === 'Cleaning').length;
  const occupancyPct = beds.length > 0 ? Math.round((occupiedCount / beds.length) * 100) : 0;

  const handleAdmitSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!admitBed) return;
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    try {
      await onUpdateBed(admitBed.id, {
        status: 'Occupied',
        patientId: String(fd.get('patientId') || ''),
        assignedNurseId: String(fd.get('assignedNurseId') || '') || undefined,
      });
      setAdmitBed(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddBedSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAddError(null);
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    try {
      await onCreateBed({
        bedCode: String(fd.get('bedCode') || ''),
        wardName: String(fd.get('wardName') || ''),
        departmentId: String(fd.get('departmentId') || departments[0]?.id || ''),
        bedType: String(fd.get('bedType') || 'General Ward') as HospitalBed['bedType'],
        dailyRate: Number(fd.get('dailyRate') || 6000),
        status: String(fd.get('status') || 'Available') as HospitalBed['status'],
        assignedNurseId: String(fd.get('assignedNurseId') || '') || undefined,
      });
      onCloseAddBed();
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Unable to add bed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Occupancy Summary Strip */}
      <div className="panel-surface bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-5 text-xs">
          <RadialGaugeSvg
            percent={occupancyPct}
            size={42}
            strokeWidth={4}
            strokeColor="#2563eb"
            centerText={`${digits(occupancyPct)}%`}
          />
          <div>
            <span className="text-zinc-500 dark:text-zinc-400">{t('totalBeds')}</span>
            <span className="ml-2 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
              <AnimatedNumber value={beds.length} format={(v) => digits(v)} />
            </span>
          </div>
          <div>
            <span className="text-red-600 dark:text-red-400 font-medium">{t('occupiedLabel')}</span>
            <span className="ml-2 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
              <AnimatedNumber value={occupiedCount} format={(v) => digits(v)} />
            </span>
          </div>
          <div>
            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
              {t('availableLabel')}
            </span>
            <span className="ml-2 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
              <AnimatedNumber value={availableCount} format={(v) => digits(v)} />
            </span>
          </div>
          <div>
            <span className="text-amber-600 dark:text-amber-400 font-medium">
              {t('turnoverCleaning')}
            </span>
            <span className="ml-2 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
              <AnimatedNumber value={cleaningCount} format={(v) => digits(v)} />
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label={t('allWardsUnits')}
            value={wardFilter}
            onChange={(e) => setWardFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-zinc-800 dark:text-zinc-200"
          >
            <option value="All">{t('allWardsUnits')}</option>
            {departments
              .filter((d) => beds.some((b) => b.departmentId === d.id))
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {pick(d.name, d.nameBn)}
                </option>
              ))}
          </select>

          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setAddError(null);
              onOpenAddBed();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('actionAddBed')}</span>
          </motion.button>
        </div>
      </div>

      {/* Live Bed Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <AnimatePresence mode="popLayout">
          {filteredBeds.map((bed, idx) => {
            const patient = bed.patientId ? patientMap.get(bed.patientId) : undefined;
            const nurse = bed.assignedNurseId ? empMap.get(bed.assignedNurseId) : undefined;
            const dept = deptMap.get(bed.departmentId);

            const topStripe =
              bed.status === 'Occupied'
                ? 'bg-red-500'
                : bed.status === 'Available'
                  ? 'bg-emerald-500'
                  : bed.status === 'Cleaning'
                    ? 'bg-amber-500'
                    : 'bg-blue-500';

            return (
              <motion.div
                key={bed.id}
                layout
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{
                  layout: SPRING_GENTLE,
                  duration: 0.22,
                  delay: Math.min(idx * 0.025, 0.25),
                  ease: CLINICAL_EASE,
                }}
                whileHover={{ y: -2 }}
                className="panel-surface relative overflow-hidden bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 hover:border-blue-500/50 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className={`absolute top-0 inset-x-0 h-[3px] ${topStripe}`} />
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                        {bed.bedCode}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {pick(bed.wardName, bed.wardNameBn)} · {dept?.code}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          bed.status === 'Occupied'
                            ? 'text-red-600 dark:text-red-400'
                            : bed.status === 'Available'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {bedStatus(bed.status)}
                      </span>
                      {bed.status !== 'Occupied' && (
                        <button
                          type="button"
                          onClick={() => onDeleteBed(bed.id)}
                          aria-label={`Remove bed ${bed.bedCode}`}
                          className="p-1 text-zinc-400 hover:text-red-500 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2">
                    {bed.status === 'Occupied' && patient ? (
                      <>
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {pick(patient.fullName, patient.fullNameBn)}
                        </p>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-1">
                          {pick(patient.primaryDiagnosis, patient.primaryDiagnosisBn)}
                        </p>
                        <div className="pt-1 space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                            <span>{patient.mrn}</span>
                            <span
                              className={
                                patient.vitals.spo2 < 93
                                  ? 'text-red-600 dark:text-red-400 font-semibold'
                                  : 'text-blue-600 dark:text-blue-400 font-medium'
                              }
                            >
                              SpO2 {digits(patient.vitals.spo2)}% · {digits(patient.vitals.hr)} bpm
                            </span>
                          </div>
                          <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${Math.min(100, Math.max(20, patient.vitals.spo2))}%` }}
                              className={`h-full rounded-full ${
                                patient.vitals.spo2 < 93 ? 'bg-red-500' : 'bg-blue-600'
                              }`}
                            />
                          </div>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {bedType(bed.bedType)} · {formatCurrencyCompact(bed.dailyRate, lang)}
                        {t('perDay')}
                      </p>
                    )}
                    {nurse && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {t('assignedRn')}: {pick(nurse.fullName, nurse.fullNameBn)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  {bed.status === 'Available' && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setAdmitBed(bed)}
                      className="w-full py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 transition-colors cursor-pointer"
                    >
                      {t('admitPatientToBed')}
                    </motion.button>
                  )}
                  {bed.status === 'Reserved' && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setAdmitBed(bed)}
                      className="w-full py-2 text-xs font-medium text-blue-600 dark:text-blue-300 border border-blue-300 dark:border-blue-700 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                    >
                      {t('assignReservedBed')}
                    </motion.button>
                  )}
                  {bed.status === 'Occupied' && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onUpdateBed(bed.id, { status: 'Cleaning' })}
                      className="w-full py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      {t('dischargeCleanBed')}
                    </motion.button>
                  )}
                  {bed.status === 'Cleaning' && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onUpdateBed(bed.id, { status: 'Available' })}
                      className="w-full py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-700/70 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
                    >
                      {t('markReadyAdmission')}
                    </motion.button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Add New Bed Modal */}
      <AnimatedModal open={isAddBedOpen} onClose={onCloseAddBed} maxWidthClass="max-w-md">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            {t('addNewBedTitle')}
          </h3>
          <button
            type="button"
            onClick={onCloseAddBed}
            className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleAddBedSubmit} className="p-6 space-y-4 overflow-y-auto min-h-0 flex-1">
          {addError && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300">
              {addError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('bedCodeReq')}
              </label>
              <input
                name="bedCode"
                required
                placeholder="ICU-505"
                className="w-full px-3 py-2 text-sm font-mono uppercase bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('dailyRateReq')}
              </label>
              <input
                name="dailyRate"
                type="number"
                min={500}
                required
                defaultValue={6500}
                className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              {t('wardNameReq')}
            </label>
            <input
              name="wardName"
              required
              placeholder={lang === 'bn' ? 'মেঘনা এইচডিইউ পড' : 'Meghna HDU Pod'}
              className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('departmentReq')}
              </label>
              <select
                name="departmentId"
                required
                className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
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
                {t('bedType')}
              </label>
              <select
                name="bedType"
                defaultValue="General Ward"
                className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              >
                <option value="ICU">{bedType('ICU')}</option>
                <option value="General Ward">{bedType('General Ward')}</option>
                <option value="Surgical Recovery">{bedType('Surgical Recovery')}</option>
                <option value="Trauma Bay">{bedType('Trauma Bay')}</option>
                <option value="NICU / Peds">{bedType('NICU / Peds')}</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('initialStatus')}
              </label>
              <select
                name="status"
                defaultValue="Available"
                className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              >
                <option value="Available">{bedStatus('Available')}</option>
                <option value="Reserved">{bedStatus('Reserved')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('assignedRnOpt')}
              </label>
              <select
                name="assignedNurseId"
                defaultValue=""
                className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              >
                <option value="">{t('unassigned')}</option>
                {nurses.map((n) => (
                  <option key={n.id} value={n.id}>
                    {pick(n.fullName, n.fullNameBn)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onCloseAddBed}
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
              {submitting ? t('addingBtn') : t('createBedBtn')}
            </motion.button>
          </div>
        </form>
      </AnimatedModal>

      {/* Admit Patient to Bed Modal */}
      <AnimatedModal
        open={Boolean(admitBed)}
        onClose={() => setAdmitBed(null)}
        maxWidthClass="max-w-md"
      >
        {admitBed && (
          <>
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {t('admitToBedTitle')} {admitBed.bedCode} ({pick(admitBed.wardName, admitBed.wardNameBn)})
              </h3>
              <button
                type="button"
                onClick={() => setAdmitBed(null)}
                className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdmitSubmit} className="p-6 space-y-4 overflow-y-auto min-h-0 flex-1">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('selectPatientReq')}
                </label>
                <select
                  name="patientId"
                  required
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                >
                  {(unbeddedPatients.length > 0 ? unbeddedPatients : patients).map((p) => (
                    <option key={p.id} value={p.id}>
                      {pick(p.fullName, p.fullNameBn)} ({p.mrn})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('assignedWardNurse')}
                </label>
                <select
                  name="assignedNurseId"
                  className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                >
                  {nurses.map((n) => (
                    <option key={n.id} value={n.id}>
                      {pick(n.fullName, n.fullNameBn)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAdmitBed(null)}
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
                  {submitting ? t('assigningBtn') : t('confirmBedAdmission')}
                </motion.button>
              </div>
            </form>
          </>
        )}
      </AnimatedModal>
    </div>
  );
}
