import { Banknote, FileText, Plus, Printer, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type {
  InvoiceLineItem,
  InvoiceStatus,
  Patient,
  PatientInvoice,
} from '../../shared/types.ts';
import { formatCurrency, formatDate } from '../lib/format.ts';
import { useI18n } from '../lib/i18n.tsx';
import { AnimatedModal, AnimatedNumber, AnimatedTabs, CLINICAL_EASE } from './MotionPrimitives.tsx';

interface BillingModuleProps {
  invoices: PatientInvoice[];
  patients: Patient[];
  onCreateInvoice: (payload: {
    patientId: string;
    items: InvoiceLineItem[];
    insuranceCoverPercent: number;
    dueDate?: string;
  }) => Promise<void>;
  onRecordPayment: (id: string, amount: number) => Promise<void>;
  isNewInvoiceOpen: boolean;
  onOpenNewInvoice: () => void;
  onCloseNewInvoice: () => void;
}

export function BillingModule({
  invoices,
  patients,
  onCreateInvoice,
  onRecordPayment,
  isNewInvoiceOpen,
  onOpenNewInvoice,
  onCloseNewInvoice,
}: BillingModuleProps) {
  const { lang, t, pick, invoiceStatus, invoiceCategory } = useI18n();
  const [statusFilter, setStatusFilter] = useState<'All' | InvoiceStatus>('All');
  const [activeInvoice, setActiveInvoice] = useState<PatientInvoice | null>(null);
  const [paymentModalInv, setPaymentModalInv] = useState<PatientInvoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [itemsDraft, setItemsDraft] = useState<InvoiceLineItem[]>([
    { description: 'Specialist Consultation', category: 'Consultation', amount: 1500 },
    { description: 'Diagnostic Blood Panel & Imaging', category: 'Diagnostics', amount: 4500 },
  ]);
  const [submitting, setSubmitting] = useState(false);

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);

  const filtered = useMemo(
    () => invoices.filter((i) => statusFilter === 'All' || i.status === statusFilter),
    [invoices, statusFilter]
  );

  const totalBilled = invoices.reduce((s, i) => s + i.subtotal, 0);
  const totalInsurance = invoices.reduce((s, i) => s + i.insuranceCovered, 0);
  const totalCollected = invoices.reduce((s, i) => s + i.amountPaid, 0);
  const totalOutstanding = invoices.reduce(
    (s, i) => s + Math.max(0, i.patientResponsibility - i.amountPaid),
    0
  );

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalInv) return;
    setSubmitting(true);
    try {
      await onRecordPayment(paymentModalInv.id, Number(paymentAmount) || 0);
      setPaymentModalInv(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateInvoiceSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    try {
      await onCreateInvoice({
        patientId: String(fd.get('patientId') || ''),
        insuranceCoverPercent: Number(fd.get('insuranceCoverPercent') || 80),
        dueDate: String(fd.get('dueDate') || '2026-12-20'),
        items: itemsDraft.filter((i) => i.description.trim() && i.amount > 0),
      });
      onCloseNewInvoice();
    } finally {
      setSubmitting(false);
    }
  };

  const billingKpis = [
    {
      label: t('grossClinicalBilled'),
      value: totalBilled,
      color: 'text-zinc-900 dark:text-zinc-50',
    },
    {
      label: t('insuranceCovered'),
      value: totalInsurance,
      color: 'text-blue-600 dark:text-blue-400',
    },
    {
      label: t('patientPaid'),
      value: totalCollected,
      color: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: t('patientBalanceDue'),
      value: totalOutstanding,
      color: 'text-amber-600 dark:text-amber-400',
    },
  ];

  const insuranceRatio = Math.round((totalInsurance / Math.max(1, totalBilled)) * 100);
  const collectedRatio = Math.round((totalCollected / Math.max(1, totalBilled)) * 100);
  const outstandingRatio = Math.max(0, 100 - insuranceRatio - collectedRatio);

  return (
    <div className="space-y-6">
      {/* Billing KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {billingKpis.map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: idx * 0.04, ease: CLINICAL_EASE }}
            whileHover={{ y: -2 }}
            className="panel-surface bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 rounded-2xl p-5"
          >
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{kpi.label}</p>
            <p className={`mt-1.5 text-xl font-semibold font-mono ${kpi.color}`}>
              <AnimatedNumber value={kpi.value} format={(v) => formatCurrency(v, lang)} />
            </p>
          </motion.div>
        ))}
      </div>

      {/* Claim Recovery Split Bar */}
      <div className="panel-surface bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 rounded-2xl p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">
            {t('collectionRatioLabel')}
          </span>
          <div className="flex items-center gap-4 font-mono text-[11px] tabular-nums text-zinc-600 dark:text-zinc-400">
            <span className="text-blue-600 dark:text-blue-400">
              {t('colInsurance')} {insuranceRatio}%
            </span>
            <span className="text-emerald-700 dark:text-emerald-400">
              {t('patientPaid')} {collectedRatio}%
            </span>
            <span className="text-amber-600 dark:text-amber-400">
              {t('colBalanceLeft')} {outstandingRatio}%
            </span>
          </div>
        </div>
        <div className="h-2 w-full flex gap-0.5 rounded-full overflow-hidden bg-zinc-100 dark:bg-zinc-800">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.65, ease: CLINICAL_EASE }}
            style={{ width: `${insuranceRatio}%`, transformOrigin: 'left' }}
            className="h-full bg-blue-600"
          />
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.65, delay: 0.08, ease: CLINICAL_EASE }}
            style={{ width: `${collectedRatio}%`, transformOrigin: 'left' }}
            className="h-full bg-emerald-500"
          />
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.65, delay: 0.16, ease: CLINICAL_EASE }}
            style={{ width: `${outstandingRatio}%`, transformOrigin: 'left' }}
            className="h-full bg-amber-500"
          />
        </div>
      </div>

      {/* Filter & Create Bar */}
      <div className="panel-surface bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <AnimatedTabs
          layoutId="billing-status-tabs"
          value={statusFilter}
          onChange={setStatusFilter}
          options={(['All', 'Pending', 'Partially Paid', 'Insurance Review', 'Paid'] as const).map(
            (st) => ({
              id: st,
              label: st === 'All' ? t('all') : invoiceStatus(st),
            })
          )}
        />

        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          onClick={onOpenNewInvoice}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 whitespace-nowrap shrink-0 w-fit cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t('newPatientInvoice')}</span>
        </motion.button>
      </div>

      {/* Invoices Table */}
      <div className="panel-surface bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/85 dark:border-zinc-800/90 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-900/60 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                <th className="py-3 px-4">{t('colInvoiceNum')}</th>
                <th className="py-3 px-3">{t('colPatient')}</th>
                <th className="py-3 px-3 text-right">{t('colTotalCharges')}</th>
                <th className="py-3 px-3 text-right">{t('colInsurance')}</th>
                <th className="py-3 px-3 text-right">{t('colBalanceLeft')}</th>
                <th className="py-3 px-3">{t('statusLabel')}</th>
                <th className="py-3 px-4 text-right sticky right-0 bg-zinc-50/90 dark:bg-zinc-900/90 backdrop-blur-xs z-10 shadow-[-4px_0_8px_rgba(0,0,0,0.05)]">
                  {t('actionsLabel')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm">
              {filtered.map((inv, idx) => {
                const pat = patientMap.get(inv.patientId);
                const balance = Math.max(0, inv.patientResponsibility - inv.amountPaid);
                return (
                  <motion.tr
                    key={inv.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.24), ease: CLINICAL_EASE }}
                    className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                      {inv.invoiceNumber}
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-sans mt-0.5 tabular-nums whitespace-nowrap">
                        {t('issuedPrefix')} {formatDate(inv.issuedDate, lang)}
                      </div>
                    </td>
                    <td className="py-3 px-3 min-w-[130px]">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100 leading-tight">
                        {pat ? pick(pat.fullName, pat.fullNameBn) : ''}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                        {pat ? pick(pat.insuranceProvider, pat.insuranceProviderBn) : ''}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                      {formatCurrency(inv.subtotal, lang)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                      {formatCurrency(inv.insuranceCovered, lang)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-zinc-900 dark:text-zinc-50 whitespace-nowrap">
                      <div>{formatCurrency(balance, lang)}</div>
                      <div className="text-[10px] text-zinc-400 dark:text-zinc-500 font-sans font-normal tabular-nums mt-0.5">
                        {balance === 0
                          ? (lang === 'bn' ? 'পরিশোধিত' : 'Settled')
                          : `${t('colPatientDue')}: ${formatCurrency(inv.patientResponsibility, lang)}`}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          inv.status === 'Paid'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : inv.status === 'Partially Paid'
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {invoiceStatus(inv.status)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap sticky right-0 bg-white/95 dark:bg-[#151519]/95 backdrop-blur-xs z-10 shadow-[-4px_0_8px_rgba(0,0,0,0.05)]">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        {balance > 0 && (
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => {
                              setPaymentModalInv(inv);
                              setPaymentAmount(String(balance));
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-500 cursor-pointer shadow-xs shrink-0"
                          >
                            <Banknote className="w-3 h-3" />
                            <span>{t('payAction')}</span>
                          </motion.button>
                        )}
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setActiveInvoice(inv)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer shadow-xs shrink-0"
                        >
                          <FileText className="w-3 h-3" />
                          <span>{t('statementAction')}</span>
                        </motion.button>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      <AnimatedModal
        open={Boolean(paymentModalInv)}
        onClose={() => setPaymentModalInv(null)}
        maxWidthClass="max-w-sm"
      >
        {paymentModalInv && (
          <>
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {t('recordPaymentTitle')} · {paymentModalInv.invoiceNumber}
              </h3>
              <button
                type="button"
                onClick={() => setPaymentModalInv(null)}
                className="p-1.5 text-zinc-400 hover:text-zinc-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePaymentSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {t('paymentAmountLabel')}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalInv(null)}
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
                  {submitting ? t('postingBtn') : t('postPaymentBtn')}
                </motion.button>
              </div>
            </form>
          </>
        )}
      </AnimatedModal>

      {/* Printable Patient Invoice Statement Modal */}
      <AnimatedModal
        open={Boolean(activeInvoice)}
        onClose={() => setActiveInvoice(null)}
        maxWidthClass="max-w-xl"
        printContainer
      >
        {activeInvoice && (
          <>
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between no-print">
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {t('billingStatementTitle')} · {activeInvoice.invoiceNumber}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t('print')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInvoice(null)}
                  className="p-1.5 text-zinc-400 hover:text-zinc-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              <div className="flex justify-between items-start pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <div>
                  <p className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                    {t('hospitalBrandFull')}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {t('billingOfficeSub')}
                  </p>
                </div>
                <div className="text-right text-xs tabular-nums">
                  <p className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                    {activeInvoice.invoiceNumber}
                  </p>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    {t('colPatient')}:{' '}
                    {(() => {
                      const p = patientMap.get(activeInvoice.patientId);
                      return p ? pick(p.fullName, p.fullNameBn) : '';
                    })()}
                  </p>
                </div>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm">
                {activeInvoice.items.map((item, idx) => (
                  <div key={idx} className="py-2.5 flex justify-between gap-4">
                    <div>
                      <p className="text-zinc-900 dark:text-zinc-100">
                        {pick(item.description, item.descriptionBn)}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {invoiceCategory(item.category)}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                      {formatCurrency(item.amount, lang)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-600 dark:text-zinc-400">{t('subtotalCharges')}</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(activeInvoice.subtotal, lang)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-600 dark:text-zinc-400">
                    {t('insuranceAdjustment')}
                  </span>
                  <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                    -{formatCurrency(activeInvoice.insuranceCovered, lang)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-600 dark:text-zinc-400">{t('paymentsApplied')}</span>
                  <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    -{formatCurrency(activeInvoice.amountPaid, lang)}
                  </span>
                </div>
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex justify-between font-bold text-base">
                  <span>{t('balanceDue')}</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(
                      Math.max(0, activeInvoice.patientResponsibility - activeInvoice.amountPaid),
                      lang
                    )}
                  </span>
                </div>
              </div>
            </div>
          </>
        )}
      </AnimatedModal>

      {/* New Invoice Modal */}
      <AnimatedModal
        open={isNewInvoiceOpen}
        onClose={onCloseNewInvoice}
        maxWidthClass="max-w-lg"
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            {t('createInvoiceTitle')}
          </h3>
          <button
            type="button"
            onClick={onCloseNewInvoice}
            className="p-1.5 text-zinc-400 hover:text-zinc-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleCreateInvoiceSubmit} className="p-6 space-y-4 overflow-y-auto min-h-0 flex-1">
          <div className="grid grid-cols-2 gap-3">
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
                    {pick(p.fullName, p.fullNameBn)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {t('insuranceCoveragePct')}
              </label>
              <input
                name="insuranceCoverPercent"
                type="number"
                min={0}
                max={100}
                defaultValue={80}
                className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {t('lineItemsLabel')}
              </label>
              <button
                type="button"
                onClick={() =>
                  setItemsDraft((prev) => [
                    ...prev,
                    { description: 'Pharmacy Medication Pack', category: 'Pharmacy', amount: 1800 },
                  ])
                }
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                {t('addLineItem')}
              </button>
            </div>
            {itemsDraft.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input
                  value={item.description}
                  onChange={(e) => {
                    const val = e.target.value;
                    setItemsDraft((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, description: val } : it))
                    );
                  }}
                  className="col-span-6 px-2.5 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                />
                <select
                  value={item.category}
                  onChange={(e) => {
                    const val = e.target.value as InvoiceLineItem['category'];
                    setItemsDraft((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, category: val } : it))
                    );
                  }}
                  className="col-span-3 px-2 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                >
                  <option value="Consultation">{invoiceCategory('Consultation')}</option>
                  <option value="Ward & Bed">{invoiceCategory('Ward & Bed')}</option>
                  <option value="Surgery / Procedure">{invoiceCategory('Surgery / Procedure')}</option>
                  <option value="Diagnostics">{invoiceCategory('Diagnostics')}</option>
                  <option value="Pharmacy">{invoiceCategory('Pharmacy')}</option>
                </select>
                <input
                  type="number"
                  min={0}
                  value={item.amount}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setItemsDraft((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, amount: val } : it))
                    );
                  }}
                  className="col-span-3 px-2.5 py-1.5 text-xs font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                />
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onCloseNewInvoice}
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
              {submitting ? t('generatingBtn') : t('issueInvoiceBtn')}
            </motion.button>
          </div>
        </form>
      </AnimatedModal>
    </div>
  );
}
