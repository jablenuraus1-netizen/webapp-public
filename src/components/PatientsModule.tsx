import { Plus, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type {
  Department,
  Employee,
  HospitalBed,
  Patient,
  PatientInvoice,
  PatientStatus,
} from '../../shared/types.ts';
import { formatCurrency, formatDate } from '../lib/format.ts';
import { useI18n } from '../lib/i18n.tsx';
import { AnimatedDrawer, AnimatedModal, AnimatedTabs, CLINICAL_EASE } from './MotionPrimitives.tsx';

interface PatientsModuleProps {
  patients: Patient[];
  employees: Employee[];
  departments: Department[];
  beds: HospitalBed[];
  invoices: PatientInvoice[];
  onCreatePatient: (payload: Partial<Patient>) => Promise<void>;
  onUpdatePatient: (id: string, payload: Partial<Patient>) => Promise<void>;
  isAddModalOpen: boolean;
  onOpenAddModal: () => void;
  onCloseAddModal: () => void;
}

const STATUS_TABS: ('All' | PatientStatus)[] = [
  'All',
  'Critical',
  'Admitted',
  'Outpatient',
  'Discharged',
];

export function PatientsModule({
  patients,
  employees,
  departments,
  beds,
  invoices,
  onCreatePatient,
  onUpdatePatient,
  isAddModalOpen,
  onOpenAddModal,
  onCloseAddModal,
}: PatientsModuleProps) {
  const { lang, t, pick, digits, patientStatus, invoiceStatus, gender } = useI18n();
  const [statusFilter, setStatusFilter] = useState<'All' | PatientStatus>('All');
  const [search, setSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [bpDraft, setBpDraft] = useState('');
  const [hrDraft, setHrDraft] = useState('');
  const [spo2Draft, setSpo2Draft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const bedMap = useMemo(() => new Map(beds.map((b) => [b.id, b])), [beds]);

  const physicians = useMemo(
    () => employees.filter((e) => e.category === 'Physician' && e.status !== 'Inactive'),
    [employees]
  );

  const availableBeds = useMemo(
    () => beds.filter((b) => b.status === 'Available'),
    [beds]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        (p.fullNameBn ?? '').toLowerCase().includes(q) ||
        p.mrn.toLowerCase().includes(q) ||
        p.primaryDiagnosis.toLowerCase().includes(q) ||
        (p.primaryDiagnosisBn ?? '').toLowerCase().includes(q) ||
        p.insuranceProvider.toLowerCase().includes(q)
      );
    });
  }, [patients, statusFilter, search]);

  const openChart = (p: Patient) => {
    setSelectedPatient(p);
    setNotesDraft(pick(p.clinicalNotes, p.clinicalNotesBn));
    setBpDraft(p.vitals.bp);
    setHrDraft(String(p.vitals.hr));
    setSpo2Draft(String(p.vitals.spo2));
  };

  const handleSaveChartUpdates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    setSubmitting(true);
    try {
      await onUpdatePatient(selectedPatient.id, {
        ...(lang === 'bn' ? { clinicalNotesBn: notesDraft } : { clinicalNotes: notesDraft }),
        vitals: {
          ...selectedPatient.vitals,
          bp: bpDraft || selectedPatient.vitals.bp,
          hr: Number(hrDraft) || selectedPatient.vitals.hr,
          spo2: Number(spo2Draft) || selectedPatient.vitals.spo2,
        },
      });
      setSelectedPatient(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    try {
      await onCreatePatient({
        fullName: String(fd.get('fullName') || ''),
        dateOfBirth: String(fd.get('dateOfBirth') || '1985-05-10'),
        gender: String(fd.get('gender') || 'Female') as Patient['gender'],
        bloodType: String(fd.get('bloodType') || 'O+') as Patient['bloodType'],
        phone: String(fd.get('phone') || ''),
        insuranceProvider: String(fd.get('insuranceProvider') || ''),
        attendingDoctorId: String(fd.get('attendingDoctorId') || physicians[0]?.id || ''),
        departmentId: String(fd.get('departmentId') || departments[0]?.id || ''),
        status: String(fd.get('status') || 'Outpatient') as PatientStatus,
        primaryDiagnosis: String(fd.get('primaryDiagnosis') || ''),
        allergies: String(fd.get('allergies') || 'None Known'),
        bedId: String(fd.get('bedId') || '') || undefined,
        clinicalNotes: String(fd.get('clinicalNotes') || ''),
      });
      onCloseAddModal();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to register patient.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <AnimatedTabs
          layoutId="patients-status-tabs"
          value={statusFilter}
          onChange={setStatusFilter}
          options={STATUS_TABS.map((tab) => ({
            id: tab,
            label: tab === 'All' ? t('all') : patientStatus(tab),
          }))}
        />

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchPatientsPlaceholder')}
              className="w-full pl-9 pr-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
            />
          </div>
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('registerPatient')}</span>
          </motion.button>
        </div>
      </div>

      {/* Patient EMR Table */}
      <div className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-3.5 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span className="tabular-nums">
            <strong className="text-zinc-900 dark:text-zinc-100">{digits(filtered.length)}</strong>{' '}
            {t('electronicMedicalRecords')}
          </span>
          <span className="hidden sm:inline">{t('clickPatientHint')}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-900/60 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                <th className="py-3 px-6">{t('colPatientMrn')}</th>
                <th className="py-3 px-4">{t('colDiagnosisAllergies')}</th>
                <th className="py-3 px-4">{t('colAttendingUnit')}</th>
                <th className="py-3 px-4">{t('colBed')}</th>
                <th className="py-3 px-4">{t('colVitals')}</th>
                <th className="py-3 px-6 text-right">{t('colCareStatus')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm">
              {filtered.map((pat, idx) => {
                const doc = empMap.get(pat.attendingDoctorId);
                const dept = deptMap.get(pat.departmentId);
                const bed = pat.bedId ? bedMap.get(pat.bedId) : undefined;
                return (
                  <motion.tr
                    key={pat.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.24), ease: CLINICAL_EASE }}
                    onClick={() => openChart(pat)}
                    className="hover:bg-zinc-50/90 dark:hover:bg-zinc-800/45 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-6">
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {pick(pat.fullName, pat.fullNameBn)}
                      </p>
                      <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                        {pat.mrn} · {pat.bloodType} · {gender(pat.gender)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-zinc-900 dark:text-zinc-100 font-medium">
                        {pick(pat.primaryDiagnosis, pat.primaryDiagnosisBn)}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {t('allergiesPrefix')}: {pick(pat.allergies, pat.allergiesBn)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-zinc-800 dark:text-zinc-200">
                        {doc ? pick(doc.fullName, doc.fullNameBn) : ''}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {dept ? pick(dept.name, dept.nameBn) : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                      {bed ? bed.bedCode : lang === 'bn' ? 'ওপিডি' : 'OPD'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-zinc-700 dark:text-zinc-300">
                      {digits(pat.vitals.bp)} · {digits(pat.vitals.hr)} bpm · {digits(pat.vitals.spo2)}%
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          pat.status === 'Critical'
                            ? 'text-red-600 dark:text-red-400'
                            : pat.status === 'Admitted'
                              ? 'text-amber-600 dark:text-amber-400'
                              : pat.status === 'Outpatient'
                                ? 'text-blue-700 dark:text-blue-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {patientStatus(pat.status)}
                      </span>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Patient Chart Slide-over Drawer */}
      <AnimatedDrawer
        open={Boolean(selectedPatient)}
        onClose={() => setSelectedPatient(null)}
        maxWidthClass="max-w-xl"
      >
        {selectedPatient && (
          <>
            <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  {pick(selectedPatient.fullName, selectedPatient.fullNameBn)}
                </h3>
                <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                  {selectedPatient.mrn} · {t('dobPrefix')} {formatDate(selectedPatient.dateOfBirth, lang)} ·{' '}
                  {t('bloodPrefix')} {selectedPatient.bloodType} ·{' '}
                  {pick(selectedPatient.insuranceProvider, selectedPatient.insuranceProviderBn)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPatient(null)}
                className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveChartUpdates} className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400">{t('primaryDiagnosis')}</span>
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mt-1">
                      {pick(selectedPatient.primaryDiagnosis, selectedPatient.primaryDiagnosisBn)}
                    </p>
                  </div>
                  <div>
                    <span className="text-zinc-500 dark:text-zinc-400">{t('allergiesPrefix')}</span>
                    <p className="text-sm font-medium text-red-600 dark:text-red-400 mt-1">
                      {pick(selectedPatient.allergies, selectedPatient.allergiesBn)}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
                  <h4 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    {t('updateClinicalVitals')}
                  </h4>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                        {t('bloodPressure')}
                      </label>
                      <input
                        value={bpDraft}
                        onChange={(e) => setBpDraft(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                        {t('heartRateBpm')}
                      </label>
                      <input
                        type="number"
                        value={hrDraft}
                        onChange={(e) => setHrDraft(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                        {t('spo2Pct')}
                      </label>
                      <input
                        type="number"
                        value={spo2Draft}
                        onChange={(e) => setSpo2Draft(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                      />
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      style={{
                        width: `${Math.min(100, Math.max(25, Number(spo2Draft) || selectedPatient.vitals.spo2))}%`,
                      }}
                      className={`h-full rounded-full transition-all ${
                        (Number(spo2Draft) || selectedPatient.vitals.spo2) < 93
                          ? 'bg-red-500'
                          : 'bg-blue-500'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-2">
                    {t('progressNotes')}
                  </label>
                  <textarea
                    rows={4}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                  />
                </div>

                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                  <h4 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    {t('billingSummary')}
                  </h4>
                  {invoices.filter((i) => i.patientId === selectedPatient.id).length === 0 ? (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('noInvoicesPosted')}</p>
                  ) : (
                    invoices
                      .filter((i) => i.patientId === selectedPatient.id)
                      .map((inv) => (
                        <div
                          key={inv.id}
                          className="flex items-center justify-between text-xs p-3 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800"
                        >
                          <span className="font-mono text-zinc-800 dark:text-zinc-200">
                            {inv.invoiceNumber} · {invoiceStatus(inv.status)}
                          </span>
                          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                            {formatCurrency(inv.subtotal, lang)}
                          </span>
                        </div>
                      ))
                  )}
                </div>
              </div>

              <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#151519]/95 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
                {selectedPatient.status !== 'Discharged' ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={async () => {
                      await onUpdatePatient(selectedPatient.id, { status: 'Discharged' });
                      setSelectedPatient(null);
                    }}
                    className="px-3.5 py-2 text-xs font-medium text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-700/60 rounded-xl hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer"
                  >
                    {t('dischargePatient')}
                  </motion.button>
                ) : (
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    {patientStatus('Discharged')}
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPatient(null)}
                    className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-xl cursor-pointer"
                  >
                    {t('close')}
                  </button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.97 }}
                    disabled={submitting}
                    className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 cursor-pointer"
                  >
                    {submitting ? t('saving') : t('saveChart')}
                  </motion.button>
                </div>
              </div>
            </form>
          </>
        )}
      </AnimatedDrawer>

      {/* Register Patient Modal */}
      <AnimatedModal open={isAddModalOpen} onClose={onCloseAddModal} maxWidthClass="max-w-2xl">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            {t('registerAdmitTitle')}
          </h3>
          <button
            type="button"
            onClick={onCloseAddModal}
            className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleRegisterSubmit} className="overflow-y-auto p-6 space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('patientFullName')}
              </label>
              <input
                name="fullName"
                required
                placeholder={lang === 'bn' ? 'রাকিবুল হাসান' : 'Rakibul Hasan'}
                className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('dateOfBirth')}
              </label>
              <input
                name="dateOfBirth"
                type="date"
                defaultValue="1986-06-15"
                className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('primaryDiagnosisReq')}
              </label>
              <input
                name="primaryDiagnosis"
                required
                placeholder={lang === 'bn' ? 'ডেঙ্গু জ্বর / বুক ব্যথা পরীক্ষা' : 'Dengue Fever / Chest Pain Eval'}
                className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('attendingPhysicianReq')}
              </label>
              <select
                name="attendingDoctorId"
                className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              >
                {physicians.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {pick(doc.fullName, doc.fullNameBn)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('clinicalDepartment')}
              </label>
              <select
                name="departmentId"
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
                {t('careStatus')}
              </label>
              <select
                name="status"
                defaultValue="Admitted"
                className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              >
                <option value="Admitted">{patientStatus('Admitted')}</option>
                <option value="Critical">{patientStatus('Critical')}</option>
                <option value="Outpatient">{patientStatus('Outpatient')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('assignBedOptional')}
              </label>
              <select
                name="bedId"
                defaultValue=""
                className="w-full px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              >
                <option value="">{t('noBedOpdPending')}</option>
                {availableBeds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bedCode} · {pick(b.wardName, b.wardNameBn)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('bloodAllergies')}
              </label>
              <div className="grid grid-cols-3 gap-2">
                <select
                  name="bloodType"
                  defaultValue="O+"
                  className="px-2 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                >
                  {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bt) => (
                    <option key={bt} value={bt}>
                      {bt}
                    </option>
                  ))}
                </select>
                <input
                  name="allergies"
                  defaultValue={t('noneKnown')}
                  placeholder={t('allergiesPrefix')}
                  className="col-span-2 px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              {t('insurancePhoneNotes')}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                name="insuranceProvider"
                defaultValue="MetLife Bangladesh"
                className="px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              />
              <input
                name="phone"
                defaultValue="+880 1711-000960"
                className="px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              />
            </div>
            <textarea
              name="clinicalNotes"
              rows={2}
              placeholder={lang === 'bn' ? 'প্রাথমিক পর্যবেক্ষণ ও নোট...' : 'Intake vitals & triage observations...'}
              className="w-full mt-3 px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
            />
          </div>

          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onCloseAddModal}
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
              {submitting ? t('saving') : t('savePatientRecord')}
            </motion.button>
          </div>
        </form>
      </AnimatedModal>
    </div>
  );
}
