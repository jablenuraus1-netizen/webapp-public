import { Plus, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type {
  Appointment,
  AppointmentStatus,
  Department,
  Employee,
  Patient,
} from '../../shared/types.ts';
import { formatDate } from '../lib/format.ts';
import { useI18n } from '../lib/i18n.tsx';
import { AnimatedModal, AnimatedTabs, CLINICAL_EASE } from './MotionPrimitives.tsx';

interface AppointmentsModuleProps {
  appointments: Appointment[];
  patients: Patient[];
  employees: Employee[];
  departments: Department[];
  onCreateAppointment: (payload: Partial<Appointment>) => Promise<void>;
  onUpdateAppointment: (id: string, payload: Partial<Appointment>) => Promise<void>;
  isBookModalOpen: boolean;
  onOpenBookModal: () => void;
  onCloseBookModal: () => void;
}

export function AppointmentsModule({
  appointments,
  patients,
  employees,
  departments,
  onCreateAppointment,
  onUpdateAppointment,
  isBookModalOpen,
  onOpenBookModal,
  onCloseBookModal,
}: AppointmentsModuleProps) {
  const { lang, t, pick, digits, appointmentStatus, visitType } = useI18n();
  const [statusFilter, setStatusFilter] = useState<'All' | AppointmentStatus>('All');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const physicians = useMemo(
    () => employees.filter((e) => e.category === 'Physician' && e.status !== 'Inactive'),
    [employees]
  );

  const filtered = useMemo(() => {
    return appointments.filter((a) => statusFilter === 'All' || a.status === statusFilter);
  }, [appointments, statusFilter]);

  const handleBookSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    try {
      await onCreateAppointment({
        patientId: String(fd.get('patientId') || ''),
        doctorId: String(fd.get('doctorId') || ''),
        date: String(fd.get('date') || '2026-12-04'),
        timeSlot: String(fd.get('timeSlot') || '15:00'),
        visitType: String(fd.get('visitType') || 'OPD Consultation') as Appointment['visitType'],
        roomNumber: String(fd.get('roomNumber') || 'OPD Chamber 2B'),
        chiefComplaint: String(fd.get('chiefComplaint') || ''),
      });
      onCloseBookModal();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="panel-surface bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <AnimatedTabs
          layoutId="appointments-status-tabs"
          value={statusFilter}
          onChange={setStatusFilter}
          options={(['All', 'Scheduled', 'Checked In', 'In Consultation', 'Completed', 'Cancelled'] as const).map(
            (st) => ({
              id: st,
              label: st === 'All' ? t('all') : appointmentStatus(st),
            })
          )}
        />

        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          onClick={onOpenBookModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 whitespace-nowrap shrink-0 w-fit cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t('actionBookAppointment')}</span>
        </motion.button>
      </div>

      <div className="panel-surface bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-900/60 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                <th className="py-3 px-6">{t('colTimeRoom')}</th>
                <th className="py-3 px-4">{t('colPatient')}</th>
                <th className="py-3 px-4">{t('colPhysicianSpecialty')}</th>
                <th className="py-3 px-4">{t('colVisitReason')}</th>
                <th className="py-3 px-4">{t('statusLabel')}</th>
                <th className="py-3 px-6 text-right">{t('colWorkflowAction')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm">
              {filtered.map((apt, idx) => {
                const pat = patientMap.get(apt.patientId);
                const doc = empMap.get(apt.doctorId);
                const dept = deptMap.get(apt.departmentId);
                return (
                  <motion.tr
                    key={apt.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.24), ease: CLINICAL_EASE }}
                    className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-6 whitespace-nowrap">
                      <p className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                        {formatDate(apt.date, lang)} · {digits(apt.timeSlot)}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {pick(apt.roomNumber, apt.roomNumberBn)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">
                        {pat ? pick(pat.fullName, pat.fullNameBn) : t('colPatient')}
                      </p>
                      <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                        {pat?.mrn}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-zinc-900 dark:text-zinc-100">
                        {doc ? pick(doc.fullName, doc.fullNameBn) : ''}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {dept ? pick(dept.name, dept.nameBn) : ''} · {visitType(apt.visitType)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-zinc-600 dark:text-zinc-300 max-w-xs">
                      {pick(apt.chiefComplaint, apt.chiefComplaintBn)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          apt.status === 'Completed'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : apt.status === 'In Consultation'
                              ? 'text-blue-600 dark:text-blue-400'
                              : apt.status === 'Cancelled'
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {appointmentStatus(apt.status)}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {apt.status === 'Scheduled' && (
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => onUpdateAppointment(apt.id, { status: 'Checked In' })}
                            className="px-2.5 py-1 text-xs font-medium text-blue-600 dark:text-blue-300 border border-blue-300 dark:border-blue-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                          >
                            {t('checkIn')}
                          </motion.button>
                        )}
                        {apt.status === 'Checked In' && (
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => onUpdateAppointment(apt.id, { status: 'In Consultation' })}
                            className="px-2.5 py-1 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-500 cursor-pointer"
                          >
                            {t('startConsult')}
                          </motion.button>
                        )}
                        {apt.status === 'In Consultation' && (
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => onUpdateAppointment(apt.id, { status: 'Completed' })}
                            className="px-2.5 py-1 text-xs font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 cursor-pointer"
                          >
                            {t('completeAction')}
                          </motion.button>
                        )}
                        {(apt.status === 'Scheduled' || apt.status === 'Checked In') && (
                          <button
                            type="button"
                            onClick={() => onUpdateAppointment(apt.id, { status: 'Cancelled' })}
                            className="px-2.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                          >
                            {t('cancel')}
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Book Appointment Modal */}
      <AnimatedModal open={isBookModalOpen} onClose={onCloseBookModal} maxWidthClass="max-w-md">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            {t('scheduleOpdTitle')}
          </h3>
          <button
            type="button"
            onClick={onCloseBookModal}
            className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleBookSubmit} className="p-6 space-y-4 overflow-y-auto min-h-0 flex-1">
          {formError && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              {t('patientReq')}
            </label>
            <select
              name="patientId"
              required
              className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {pick(p.fullName, p.fullNameBn)} ({p.mrn})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              {t('consultingPhysicianReq')}
            </label>
            <select
              name="doctorId"
              required
              className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
            >
              {physicians.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {pick(doc.fullName, doc.fullNameBn)} — {deptMap.get(doc.departmentId)?.code}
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
                defaultValue="2026-12-04"
                className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('timeSlotReq')}
              </label>
              <input
                name="timeSlot"
                type="time"
                required
                defaultValue="15:30"
                className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('visitType')}
              </label>
              <select
                name="visitType"
                className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              >
                <option value="OPD Consultation">{visitType('OPD Consultation')}</option>
                <option value="Follow-Up">{visitType('Follow-Up')}</option>
                <option value="Surgical Pre-Op">{visitType('Surgical Pre-Op')}</option>
                <option value="Diagnostic Review">{visitType('Diagnostic Review')}</option>
                <option value="Urgent Care">{visitType('Urgent Care')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('clinicRoom')}
              </label>
              <input
                name="roomNumber"
                defaultValue={lang === 'bn' ? 'চেম্বার ৪০৪' : 'Chamber 404'}
                className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              {t('chiefComplaintReq')}
            </label>
            <input
              name="chiefComplaint"
              required
              placeholder={lang === 'bn' ? 'বুকে ব্যথা ও ইসিজি পরীক্ষা' : 'Chest tightness & ECG evaluation'}
              className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
            />
          </div>
          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onCloseBookModal}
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
              {submitting ? t('bookingBtn') : t('confirmBooking')}
            </motion.button>
          </div>
        </form>
      </AnimatedModal>
    </div>
  );
}
