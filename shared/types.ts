export type StaffCategory = 'Physician' | 'Nursing' | 'Allied Health' | 'Administration';
export type EmploymentType = 'Full-Time' | 'Part-Time' | 'Locum';
export type EmployeeStatus = 'Active' | 'On Leave' | 'Probation' | 'Inactive';
export type ShiftPreference = 'Day' | 'Evening' | 'Night' | 'Rotating';

export interface Department {
  id: string;
  code: string;
  name: string;
  nameBn?: string;
  locationWing: string;
  locationWingBn?: string;
  headEmployeeId: string;
  annualBudget: number;
  targetHeadcount: number;
  minimumCoveragePerShift: number;
}

export interface Employee {
  id: string;
  employeeCode: string;
  fullName: string;
  fullNameBn?: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  roleTitle: string;
  roleTitleBn?: string;
  category: StaffCategory;
  departmentId: string;
  employmentType: EmploymentType;
  status: EmployeeStatus;
  hireDate: string;
  shiftPreference: ShiftPreference;
  baseSalaryAnnual: number;
  hourlyOvertimeRate: number;
  onCallStipendPerShift: number;
  taxBracketPercent: number;
  benefitsDeductionMonthly: number;
  bankAccountLast4: string;
  licenseNumber: string;
  licenseType: string;
  licenseTypeBn?: string;
  licenseExpiryDate: string;
  boardCertification: string;
  boardCertificationBn?: string;
  annualLeaveBalance: number;
  sickLeaveBalance: number;
  cmeLeaveBalance: number;
  emergencyContactName: string;
  emergencyContactNameBn?: string;
  emergencyContactPhone: string;
}

export type PayrollStatus = 'Draft' | 'Approved' | 'Disbursed';

export interface PayrollRun {
  id: string;
  periodLabel: string;
  periodLabelBn?: string;
  periodStart: string;
  periodEnd: string;
  payDate: string;
  status: PayrollStatus;
  totalGross: number;
  totalTaxes: number;
  totalDeductions: number;
  totalNet: number;
  employeeCount: number;
  createdAt: string;
  disbursedAt?: string;
}

export interface Payslip {
  id: string;
  payrollRunId: string;
  employeeId: string;
  employeeName: string;
  employeeNameBn?: string;
  employeeCode: string;
  departmentName: string;
  departmentNameBn?: string;
  roleTitle: string;
  roleTitleBn?: string;
  bankAccountLast4: string;
  basePay: number;
  overtimeHours: number;
  overtimeRate: number;
  overtimePay: number;
  onCallShifts: number;
  onCallRate: number;
  onCallPay: number;
  hazardAllowance: number;
  grossPay: number;
  taxBracketPercent: number;
  incomeTax: number;
  benefitsDeduction: number;
  retirementContribution: number;
  netPay: number;
  status: 'Pending' | 'Paid';
}

export type LeaveType = 'Annual' | 'Sick' | 'CME / Conference' | 'Parental' | 'Emergency';
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected';

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  daysCount: number;
  reason: string;
  reasonBn?: string;
  coverEmployeeId?: string;
  status: LeaveStatus;
  submittedAt: string;
  reviewedBy?: string;
  reviewedByBn?: string;
  reviewedAt?: string;
  reviewNote?: string;
  reviewNoteBn?: string;
}

export type ShiftType =
  | 'Morning (07:00-15:00)'
  | 'Evening (15:00-23:00)'
  | 'Night (23:00-07:00)'
  | 'On-Call (24h)';

export interface ShiftAssignment {
  id: string;
  employeeId: string;
  departmentId: string;
  date: string;
  shiftType: ShiftType;
  wardUnit: string;
  wardUnitBn?: string;
  notes?: string;
}

// Clinical Operations Entities
export type PatientStatus = 'Admitted' | 'Outpatient' | 'Critical' | 'Discharged';

export interface Patient {
  id: string;
  mrn: string;
  fullName: string;
  fullNameBn?: string;
  dateOfBirth: string;
  gender: 'Female' | 'Male' | 'Non-Binary';
  bloodType: 'O+' | 'O-' | 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-';
  phone: string;
  insuranceProvider: string;
  insuranceProviderBn?: string;
  attendingDoctorId: string;
  departmentId: string;
  status: PatientStatus;
  primaryDiagnosis: string;
  primaryDiagnosisBn?: string;
  allergies: string;
  allergiesBn?: string;
  vitals: {
    bp: string;
    hr: number;
    spo2: number;
    tempF: number;
  };
  admittedDate: string;
  bedId?: string;
  clinicalNotes: string;
  clinicalNotesBn?: string;
}

export type AppointmentStatus =
  | 'Scheduled'
  | 'Checked In'
  | 'In Consultation'
  | 'Completed'
  | 'Cancelled';

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  departmentId: string;
  date: string;
  timeSlot: string;
  visitType: 'OPD Consultation' | 'Follow-Up' | 'Surgical Pre-Op' | 'Diagnostic Review' | 'Urgent Care';
  status: AppointmentStatus;
  chiefComplaint: string;
  chiefComplaintBn?: string;
  roomNumber: string;
  roomNumberBn?: string;
}

export type BedStatus = 'Occupied' | 'Available' | 'Cleaning' | 'Reserved';

export interface HospitalBed {
  id: string;
  bedCode: string;
  wardName: string;
  wardNameBn?: string;
  departmentId: string;
  bedType: 'ICU' | 'General Ward' | 'Surgical Recovery' | 'Trauma Bay' | 'NICU / Peds';
  dailyRate: number;
  status: BedStatus;
  patientId?: string;
  assignedNurseId?: string;
}

export interface InvoiceLineItem {
  description: string;
  descriptionBn?: string;
  category: 'Consultation' | 'Ward & Bed' | 'Surgery / Procedure' | 'Diagnostics' | 'Pharmacy';
  amount: number;
}

export type InvoiceStatus = 'Pending' | 'Partially Paid' | 'Paid' | 'Insurance Review';

export interface PatientInvoice {
  id: string;
  invoiceNumber: string;
  patientId: string;
  issuedDate: string;
  dueDate: string;
  items: InvoiceLineItem[];
  subtotal: number;
  insuranceCovered: number;
  patientResponsibility: number;
  amountPaid: number;
  status: InvoiceStatus;
}

export interface HospitalDatabase {
  schemaVersion?: number;
  departments: Department[];
  employees: Employee[];
  payrollRuns: PayrollRun[];
  payslips: Payslip[];
  leaveRequests: LeaveRequest[];
  shiftAssignments: ShiftAssignment[];
  patients: Patient[];
  appointments: Appointment[];
  beds: HospitalBed[];
  invoices: PatientInvoice[];
}
