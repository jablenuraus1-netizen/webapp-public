import type {
  Appointment,
  Department,
  Employee,
  HospitalBed,
  HospitalDatabase,
  InvoiceLineItem,
  LeaveRequest,
  Patient,
  PatientInvoice,
  PayrollRun,
  Payslip,
  ShiftAssignment,
} from '../../shared/types.ts';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const hospitalApi = {
  fetchDatabase: () => requestJson<HospitalDatabase>('/api/hospital-data'),

  // Employees
  createEmployee: (payload: Partial<Employee>) =>
    requestJson<Employee>('/api/employees', { method: 'POST', body: JSON.stringify(payload) }),
  updateEmployee: (id: string, payload: Partial<Employee>) =>
    requestJson<Employee>(`/api/employees/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteEmployee: (id: string) =>
    requestJson<{ deleted: boolean }>(`/api/employees/${id}`, { method: 'DELETE' }),

  // Departments
  createDepartment: (payload: Partial<Department>) =>
    requestJson<Department>('/api/departments', { method: 'POST', body: JSON.stringify(payload) }),

  // Payroll
  createPayrollRun: (payload: {
    periodLabel: string;
    periodStart: string;
    periodEnd: string;
    payDate: string;
  }) =>
    requestJson<{ run: PayrollRun; payslips: Payslip[] }>('/api/payroll/runs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updatePayslip: (
    id: string,
    payload: { overtimeHours?: number; onCallShifts?: number; hazardAllowance?: number }
  ) =>
    requestJson<{ payslip: Payslip; run: PayrollRun }>(`/api/payroll/payslips/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updatePayrollRunStatus: (id: string, status: PayrollRun['status']) =>
    requestJson<{ run: PayrollRun; payslips: Payslip[] }>(`/api/payroll/runs/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deletePayrollRun: (id: string) =>
    requestJson<{ deleted: boolean }>(`/api/payroll/runs/${id}`, { method: 'DELETE' }),

  // Leave
  submitLeaveRequest: (payload: Partial<LeaveRequest>) =>
    requestJson<LeaveRequest>('/api/leave', { method: 'POST', body: JSON.stringify(payload) }),
  reviewLeaveRequest: (
    id: string,
    payload: { status: 'Approved' | 'Rejected'; reviewedBy?: string; reviewNote?: string }
  ) =>
    requestJson<LeaveRequest>(`/api/leave/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Shifts
  assignShift: (payload: Partial<ShiftAssignment>) =>
    requestJson<ShiftAssignment>('/api/shifts', { method: 'POST', body: JSON.stringify(payload) }),
  deleteShift: (id: string) =>
    requestJson<{ deleted: boolean }>(`/api/shifts/${id}`, { method: 'DELETE' }),

  // Patients
  createPatient: (payload: Partial<Patient>) =>
    requestJson<Patient>('/api/patients', { method: 'POST', body: JSON.stringify(payload) }),
  updatePatient: (id: string, payload: Partial<Patient>) =>
    requestJson<Patient>(`/api/patients/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // Appointments
  createAppointment: (payload: Partial<Appointment>) =>
    requestJson<Appointment>('/api/appointments', { method: 'POST', body: JSON.stringify(payload) }),
  updateAppointment: (id: string, payload: Partial<Appointment>) =>
    requestJson<Appointment>(`/api/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Beds & Wards
  createBed: (payload: Partial<HospitalBed>) =>
    requestJson<HospitalBed>('/api/beds', { method: 'POST', body: JSON.stringify(payload) }),
  updateBed: (id: string, payload: Partial<HospitalBed>) =>
    requestJson<HospitalBed>(`/api/beds/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteBed: (id: string) =>
    requestJson<{ deleted: boolean }>(`/api/beds/${id}`, { method: 'DELETE' }),

  // Billing & Invoices
  createInvoice: (payload: {
    patientId: string;
    items: InvoiceLineItem[];
    insuranceCoverPercent: number;
    dueDate?: string;
  }) =>
    requestJson<PatientInvoice>('/api/invoices', { method: 'POST', body: JSON.stringify(payload) }),
  recordInvoicePayment: (id: string, amount: number) =>
    requestJson<PatientInvoice>(`/api/invoices/${id}/payment`, {
      method: 'PATCH',
      body: JSON.stringify({ amount }),
    }),
};
