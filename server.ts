import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  computePayslipNumbers,
  getDb,
  recalculateRunTotals,
  round2,
  saveDb,
} from './server/db.ts';
import type {
  Appointment,
  Department,
  Employee,
  HospitalBed,
  InvoiceLineItem,
  LeaveRequest,
  Patient,
  PatientInvoice,
  PayrollRun,
  Payslip,
  ShiftAssignment,
} from './shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'meridian-hospital-ops' });
});

app.get('/api/hospital-data', (_req, res) => {
  res.json(getDb());
});

// ================= EMPLOYEES =================
app.post('/api/employees', (req, res) => {
  const db = getDb();
  const body = req.body as Partial<Employee>;

  if (!body.fullName?.trim() || !body.email?.trim() || !body.departmentId || !body.roleTitle?.trim()) {
    res.status(400).json({ error: 'Full name, email, role title, and department are required.' });
    return;
  }

  const nextNum = 1080 + db.employees.length + Math.floor(Math.random() * 20);
  const newEmployee: Employee = {
    id: `emp_${Date.now()}`,
    employeeCode: body.employeeCode?.trim() || `DSH-${nextNum}`,
    fullName: body.fullName.trim(),
    fullNameBn: body.fullNameBn?.trim() || undefined,
    email: body.email.trim(),
    phone: body.phone?.trim() || '+880 1711-000100',
    avatarUrl: body.avatarUrl?.trim() || undefined,
    roleTitle: body.roleTitle.trim(),
    roleTitleBn: body.roleTitleBn?.trim() || undefined,
    category: body.category || 'Nursing',
    departmentId: body.departmentId,
    employmentType: body.employmentType || 'Full-Time',
    status: body.status || 'Active',
    hireDate: body.hireDate || new Date().toISOString().slice(0, 10),
    shiftPreference: body.shiftPreference || 'Day',
    baseSalaryAnnual: Number(body.baseSalaryAnnual) || 720000,
    hourlyOvertimeRate: Number(body.hourlyOvertimeRate) || 500,
    onCallStipendPerShift: Number(body.onCallStipendPerShift) || 1800,
    taxBracketPercent: Number(body.taxBracketPercent) || 10,
    benefitsDeductionMonthly: Number(body.benefitsDeductionMonthly) || 1800,
    bankAccountLast4: body.bankAccountLast4?.trim() || '0042',
    licenseNumber: body.licenseNumber?.trim() || `BMDC-${nextNum}`,
    licenseType: body.licenseType?.trim() || 'Clinical Practice License',
    licenseExpiryDate: body.licenseExpiryDate || '2027-12-31',
    boardCertification: body.boardCertification?.trim() || 'Hospital Credentialed',
    annualLeaveBalance: Number(body.annualLeaveBalance ?? 15),
    sickLeaveBalance: Number(body.sickLeaveBalance ?? 10),
    cmeLeaveBalance: Number(body.cmeLeaveBalance ?? 4),
    emergencyContactName: body.emergencyContactName?.trim() || 'Pending Contact',
    emergencyContactPhone: body.emergencyContactPhone?.trim() || '+880 1711-000199',
  };

  db.employees.unshift(newEmployee);
  saveDb(db);
  res.status(201).json(newEmployee);
});

app.patch('/api/employees/:id', (req, res) => {
  const db = getDb();
  const idx = db.employees.findIndex((e) => e.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Employee not found.' });
    return;
  }

  const current = db.employees[idx];
  const updates = req.body as Partial<Employee>;
  const updated: Employee = {
    ...current,
    ...updates,
    id: current.id,
    baseSalaryAnnual:
      updates.baseSalaryAnnual !== undefined ? Number(updates.baseSalaryAnnual) : current.baseSalaryAnnual,
    hourlyOvertimeRate:
      updates.hourlyOvertimeRate !== undefined ? Number(updates.hourlyOvertimeRate) : current.hourlyOvertimeRate,
    onCallStipendPerShift:
      updates.onCallStipendPerShift !== undefined
        ? Number(updates.onCallStipendPerShift)
        : current.onCallStipendPerShift,
    taxBracketPercent:
      updates.taxBracketPercent !== undefined ? Number(updates.taxBracketPercent) : current.taxBracketPercent,
    benefitsDeductionMonthly:
      updates.benefitsDeductionMonthly !== undefined
        ? Number(updates.benefitsDeductionMonthly)
        : current.benefitsDeductionMonthly,
    annualLeaveBalance:
      updates.annualLeaveBalance !== undefined ? Number(updates.annualLeaveBalance) : current.annualLeaveBalance,
    sickLeaveBalance:
      updates.sickLeaveBalance !== undefined ? Number(updates.sickLeaveBalance) : current.sickLeaveBalance,
    cmeLeaveBalance:
      updates.cmeLeaveBalance !== undefined ? Number(updates.cmeLeaveBalance) : current.cmeLeaveBalance,
  };

  db.employees[idx] = updated;
  saveDb(db);
  res.json(updated);
});

app.delete('/api/employees/:id', (req, res) => {
  const db = getDb();
  if (!db.employees.some((e) => e.id === req.params.id)) {
    res.status(404).json({ error: 'Employee not found.' });
    return;
  }
  db.employees = db.employees.filter((e) => e.id !== req.params.id);
  db.shiftAssignments = db.shiftAssignments.filter((s) => s.employeeId !== req.params.id);
  db.leaveRequests = db.leaveRequests.filter((l) => l.employeeId !== req.params.id);
  saveDb(db);
  res.json({ deleted: true });
});

// ================= DEPARTMENTS =================
app.post('/api/departments', (req, res) => {
  const db = getDb();
  const body = req.body as Partial<Department>;
  if (!body.name?.trim() || !body.code?.trim()) {
    res.status(400).json({ error: 'Department name and code are required.' });
    return;
  }
  const dept: Department = {
    id: `dept_${Date.now()}`,
    code: body.code.trim().toUpperCase(),
    name: body.name.trim(),
    locationWing: body.locationWing?.trim() || 'Main Clinical Wing',
    headEmployeeId: body.headEmployeeId || db.employees[0]?.id || '',
    annualBudget: Number(body.annualBudget) || 1200000,
    targetHeadcount: Number(body.targetHeadcount) || 4,
    minimumCoveragePerShift: Number(body.minimumCoveragePerShift) || 2,
  };
  db.departments.push(dept);
  saveDb(db);
  res.status(201).json(dept);
});

// ================= PAYROLL =================
app.post('/api/payroll/runs', (req, res) => {
  const db = getDb();
  const { periodLabel, periodStart, periodEnd, payDate } = req.body as {
    periodLabel?: string;
    periodStart?: string;
    periodEnd?: string;
    payDate?: string;
  };

  if (!periodLabel?.trim() || !periodStart || !periodEnd || !payDate) {
    res.status(400).json({ error: 'Period label, start date, end date, and pay date are required.' });
    return;
  }

  if (db.payrollRuns.some((r) => r.periodLabel.toLowerCase() === periodLabel.trim().toLowerCase())) {
    res.status(409).json({ error: `A payroll run for "${periodLabel}" already exists.` });
    return;
  }

  const runId = `run_${Date.now()}`;
  const deptMap = new Map(db.departments.map((d) => [d.id, d]));
  const eligible = db.employees.filter((e) => e.status !== 'Inactive');

  const createdSlips: Payslip[] = eligible.map((emp) => {
    const hazard = emp.departmentId === 'dept_emer' || emp.departmentId === 'dept_icu' ? 5000 : 0;
    const defaultOt = emp.hourlyOvertimeRate > 0 && emp.category === 'Nursing' ? 4 : 0;
    const dept = deptMap.get(emp.departmentId);
    return computePayslipNumbers(
      emp,
      dept?.name || 'Hospital Operations',
      runId,
      defaultOt,
      0,
      hazard,
      'Pending',
      dept?.nameBn
    );
  });

  db.payslips.push(...createdSlips);
  const newRun = recalculateRunTotals(
    {
      id: runId,
      periodLabel: periodLabel.trim(),
      periodStart,
      periodEnd,
      payDate,
      status: 'Draft',
      totalGross: 0,
      totalTaxes: 0,
      totalDeductions: 0,
      totalNet: 0,
      employeeCount: 0,
      createdAt: new Date().toISOString(),
    },
    db.payslips
  );

  db.payrollRuns.unshift(newRun);
  saveDb(db);
  res.status(201).json({ run: newRun, payslips: createdSlips });
});

app.patch('/api/payroll/payslips/:id', (req, res) => {
  const db = getDb();
  const slipIdx = db.payslips.findIndex((p) => p.id === req.params.id);
  if (slipIdx === -1) {
    res.status(404).json({ error: 'Payslip not found.' });
    return;
  }
  const existingSlip = db.payslips[slipIdx];
  const runIdx = db.payrollRuns.findIndex((r) => r.id === existingSlip.payrollRunId);
  if (runIdx === -1) {
    res.status(404).json({ error: 'Parent payroll run not found.' });
    return;
  }
  if (db.payrollRuns[runIdx].status === 'Disbursed') {
    res.status(400).json({ error: 'Disbursed payroll runs are locked and cannot be edited.' });
    return;
  }

  const emp = db.employees.find((e) => e.id === existingSlip.employeeId);
  if (!emp) {
    res.status(404).json({ error: 'Employee not found.' });
    return;
  }

  const overtimeHours =
    req.body.overtimeHours !== undefined ? Math.max(0, Number(req.body.overtimeHours)) : existingSlip.overtimeHours;
  const onCallShifts =
    req.body.onCallShifts !== undefined ? Math.max(0, Number(req.body.onCallShifts)) : existingSlip.onCallShifts;
  const hazardAllowance =
    req.body.hazardAllowance !== undefined
      ? Math.max(0, Number(req.body.hazardAllowance))
      : existingSlip.hazardAllowance;

  const updatedSlip = computePayslipNumbers(
    emp,
    existingSlip.departmentName,
    existingSlip.payrollRunId,
    overtimeHours,
    onCallShifts,
    hazardAllowance,
    existingSlip.status,
    existingSlip.departmentNameBn
  );

  db.payslips[slipIdx] = updatedSlip;
  db.payrollRuns[runIdx] = recalculateRunTotals(db.payrollRuns[runIdx], db.payslips);
  saveDb(db);
  res.json({ payslip: updatedSlip, run: db.payrollRuns[runIdx] });
});

app.patch('/api/payroll/runs/:id/status', (req, res) => {
  const db = getDb();
  const runIdx = db.payrollRuns.findIndex((r) => r.id === req.params.id);
  if (runIdx === -1) {
    res.status(404).json({ error: 'Payroll run not found.' });
    return;
  }
  const targetStatus = req.body.status as PayrollRun['status'];
  if (!['Draft', 'Approved', 'Disbursed'].includes(targetStatus)) {
    res.status(400).json({ error: 'Invalid payroll status.' });
    return;
  }

  const currentRun = db.payrollRuns[runIdx];
  const updatedRun: PayrollRun = {
    ...currentRun,
    status: targetStatus,
    disbursedAt: targetStatus === 'Disbursed' ? new Date().toISOString() : currentRun.disbursedAt,
  };
  db.payrollRuns[runIdx] = updatedRun;
  db.payslips = db.payslips.map((slip) =>
    slip.payrollRunId === updatedRun.id
      ? { ...slip, status: targetStatus === 'Disbursed' ? 'Paid' : 'Pending' }
      : slip
  );

  saveDb(db);
  res.json({
    run: updatedRun,
    payslips: db.payslips.filter((s) => s.payrollRunId === updatedRun.id),
  });
});

app.delete('/api/payroll/runs/:id', (req, res) => {
  const db = getDb();
  const run = db.payrollRuns.find((r) => r.id === req.params.id);
  if (!run) {
    res.status(404).json({ error: 'Payroll run not found.' });
    return;
  }
  if (run.status === 'Disbursed') {
    res.status(400).json({ error: 'Disbursed payroll runs cannot be deleted.' });
    return;
  }
  db.payrollRuns = db.payrollRuns.filter((r) => r.id !== req.params.id);
  db.payslips = db.payslips.filter((p) => p.payrollRunId !== req.params.id);
  saveDb(db);
  res.json({ deleted: true });
});

// ================= LEAVE =================
app.post('/api/leave', (req, res) => {
  const db = getDb();
  const body = req.body as Partial<LeaveRequest>;
  if (!body.employeeId || !body.leaveType || !body.startDate || !body.endDate || !body.reason?.trim()) {
    res.status(400).json({ error: 'Employee, leave type, dates, and reason are required.' });
    return;
  }

  const start = new Date(`${body.startDate}T00:00:00Z`);
  const end = new Date(`${body.endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    res.status(400).json({ error: 'End date must be on or after start date.' });
    return;
  }

  const daysCount = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
  const leaveReq: LeaveRequest = {
    id: `lv_${Date.now()}`,
    employeeId: body.employeeId,
    leaveType: body.leaveType,
    startDate: body.startDate,
    endDate: body.endDate,
    daysCount,
    reason: body.reason.trim(),
    coverEmployeeId: body.coverEmployeeId || undefined,
    status: 'Pending',
    submittedAt: new Date().toISOString(),
  };

  db.leaveRequests.unshift(leaveReq);
  saveDb(db);
  res.status(201).json(leaveReq);
});

app.patch('/api/leave/:id', (req, res) => {
  const db = getDb();
  const idx = db.leaveRequests.findIndex((l) => l.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Leave request not found.' });
    return;
  }

  const existing = db.leaveRequests[idx];
  const { status, reviewedBy, reviewNote } = req.body as {
    status: 'Approved' | 'Rejected';
    reviewedBy?: string;
    reviewNote?: string;
  };

  if (status !== 'Approved' && status !== 'Rejected') {
    res.status(400).json({ error: 'Status must be Approved or Rejected.' });
    return;
  }

  if (existing.status === 'Pending' && status === 'Approved') {
    const empIdx = db.employees.findIndex((e) => e.id === existing.employeeId);
    if (empIdx !== -1) {
      const emp = db.employees[empIdx];
      if (existing.leaveType === 'Annual') {
        emp.annualLeaveBalance = Math.max(0, emp.annualLeaveBalance - existing.daysCount);
      } else if (existing.leaveType === 'Sick') {
        emp.sickLeaveBalance = Math.max(0, emp.sickLeaveBalance - existing.daysCount);
      } else if (existing.leaveType === 'CME / Conference') {
        emp.cmeLeaveBalance = Math.max(0, emp.cmeLeaveBalance - existing.daysCount);
      }
      const today = '2026-12-04';
      if (existing.startDate <= today && existing.endDate >= today) {
        emp.status = 'On Leave';
      }
      db.employees[empIdx] = emp;
    }
  }

  const updated: LeaveRequest = {
    ...existing,
    status,
    reviewedBy: reviewedBy?.trim() || 'Sabina Yasmin',
    reviewedByBn: 'সাবিনা ইয়াসমিন',
    reviewedAt: new Date().toISOString(),
    reviewNote: reviewNote?.trim() || existing.reviewNote,
  };

  db.leaveRequests[idx] = updated;
  saveDb(db);
  res.json(updated);
});

// ================= SHIFTS =================
app.post('/api/shifts', (req, res) => {
  const db = getDb();
  const body = req.body as Partial<ShiftAssignment>;
  if (!body.employeeId || !body.departmentId || !body.date || !body.shiftType || !body.wardUnit?.trim()) {
    res.status(400).json({ error: 'Employee, department, date, shift type, and ward/unit are required.' });
    return;
  }

  const leaveConflict = db.leaveRequests.find(
    (l) =>
      l.employeeId === body.employeeId &&
      l.status === 'Approved' &&
      l.startDate <= body.date! &&
      l.endDate >= body.date!
  );
  if (leaveConflict) {
    res.status(409).json({
      error: `Cannot assign shift: staff member has approved ${leaveConflict.leaveType} leave on ${body.date}.`,
    });
    return;
  }

  const duplicateShift = db.shiftAssignments.find(
    (s) => s.employeeId === body.employeeId && s.date === body.date && s.shiftType === body.shiftType
  );
  if (duplicateShift) {
    res.status(409).json({ error: 'Staff member is already scheduled for this shift on that date.' });
    return;
  }

  const shift: ShiftAssignment = {
    id: `sh_${Date.now()}`,
    employeeId: body.employeeId,
    departmentId: body.departmentId,
    date: body.date,
    shiftType: body.shiftType,
    wardUnit: body.wardUnit.trim(),
    notes: body.notes?.trim() || undefined,
  };

  db.shiftAssignments.push(shift);
  saveDb(db);
  res.status(201).json(shift);
});

app.delete('/api/shifts/:id', (req, res) => {
  const db = getDb();
  if (!db.shiftAssignments.some((s) => s.id === req.params.id)) {
    res.status(404).json({ error: 'Shift assignment not found.' });
    return;
  }
  db.shiftAssignments = db.shiftAssignments.filter((s) => s.id !== req.params.id);
  saveDb(db);
  res.json({ deleted: true });
});

// ================= PATIENTS =================
app.post('/api/patients', (req, res) => {
  const db = getDb();
  const body = req.body as Partial<Patient>;
  if (!body.fullName?.trim() || !body.primaryDiagnosis?.trim() || !body.attendingDoctorId) {
    res.status(400).json({ error: 'Patient name, attending physician, and primary diagnosis are required.' });
    return;
  }

  const mrnNum = 884210 + db.patients.length + Math.floor(Math.random() * 50);
  const patient: Patient = {
    id: `pat_${Date.now()}`,
    mrn: `MRN-BD-${mrnNum}`,
    fullName: body.fullName.trim(),
    fullNameBn: body.fullNameBn?.trim() || undefined,
    dateOfBirth: body.dateOfBirth || '1985-05-10',
    gender: body.gender || 'Female',
    bloodType: body.bloodType || 'O+',
    phone: body.phone?.trim() || '+880 1711-000950',
    insuranceProvider: body.insuranceProvider?.trim() || 'MetLife Bangladesh',
    attendingDoctorId: body.attendingDoctorId,
    departmentId: body.departmentId || 'dept_emer',
    status: body.status || 'Outpatient',
    primaryDiagnosis: body.primaryDiagnosis.trim(),
    allergies: body.allergies?.trim() || 'None Known',
    vitals: body.vitals || { bp: '120/78', hr: 76, spo2: 98, tempF: 98.6 },
    admittedDate: body.admittedDate || '2026-12-04',
    bedId: body.bedId || undefined,
    clinicalNotes: body.clinicalNotes?.trim() || 'Initial intake completed.',
  };

  if (patient.bedId) {
    const bedIdx = db.beds.findIndex((b) => b.id === patient.bedId);
    if (bedIdx !== -1) {
      db.beds[bedIdx] = {
        ...db.beds[bedIdx],
        status: 'Occupied',
        patientId: patient.id,
      };
    }
  }

  db.patients.unshift(patient);
  saveDb(db);
  res.status(201).json(patient);
});

app.patch('/api/patients/:id', (req, res) => {
  const db = getDb();
  const idx = db.patients.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Patient not found.' });
    return;
  }
  const current = db.patients[idx];
  const updates = req.body as Partial<Patient>;
  const updated: Patient = {
    ...current,
    ...updates,
    id: current.id,
    vitals: updates.vitals ? { ...current.vitals, ...updates.vitals } : current.vitals,
  };

  if (updates.status === 'Discharged' && current.bedId) {
    const bedIdx = db.beds.findIndex((b) => b.id === current.bedId);
    if (bedIdx !== -1) {
      db.beds[bedIdx] = { ...db.beds[bedIdx], status: 'Cleaning', patientId: undefined };
    }
    updated.bedId = undefined;
  }

  db.patients[idx] = updated;
  saveDb(db);
  res.json(updated);
});

// ================= APPOINTMENTS =================
app.post('/api/appointments', (req, res) => {
  const db = getDb();
  const body = req.body as Partial<Appointment>;
  if (!body.patientId || !body.doctorId || !body.date || !body.timeSlot || !body.chiefComplaint?.trim()) {
    res.status(400).json({ error: 'Patient, physician, date, time slot, and complaint are required.' });
    return;
  }
  const doctor = db.employees.find((e) => e.id === body.doctorId);
  const apt: Appointment = {
    id: `apt_${Date.now()}`,
    patientId: body.patientId,
    doctorId: body.doctorId,
    departmentId: body.departmentId || doctor?.departmentId || 'dept_card',
    date: body.date,
    timeSlot: body.timeSlot,
    visitType: body.visitType || 'OPD Consultation',
    status: 'Scheduled',
    chiefComplaint: body.chiefComplaint.trim(),
    roomNumber: body.roomNumber?.trim() || 'Clinic Room 1A',
  };
  db.appointments.unshift(apt);
  saveDb(db);
  res.status(201).json(apt);
});

app.patch('/api/appointments/:id', (req, res) => {
  const db = getDb();
  const idx = db.appointments.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }
  db.appointments[idx] = { ...db.appointments[idx], ...(req.body as Partial<Appointment>), id: db.appointments[idx].id };
  saveDb(db);
  res.json(db.appointments[idx]);
});

// ================= BEDS & WARDS =================
app.post('/api/beds', (req, res) => {
  const db = getDb();
  const body = req.body as Partial<HospitalBed>;
  if (!body.bedCode?.trim() || !body.wardName?.trim() || !body.departmentId) {
    res.status(400).json({ error: 'Bed code, ward name, and department are required.' });
    return;
  }
  const normalizedCode = body.bedCode.trim().toUpperCase();
  if (db.beds.some((b) => b.bedCode.toUpperCase() === normalizedCode)) {
    res.status(409).json({ error: `Bed ${normalizedCode} already exists.` });
    return;
  }
  const bed: HospitalBed = {
    id: `bed_${Date.now()}`,
    bedCode: normalizedCode,
    wardName: body.wardName.trim(),
    departmentId: body.departmentId,
    bedType: body.bedType || 'General Ward',
    dailyRate: Math.max(0, Number(body.dailyRate) || 6000),
    status: body.status === 'Reserved' ? 'Reserved' : 'Available',
    assignedNurseId: body.assignedNurseId || undefined,
  };
  db.beds.push(bed);
  saveDb(db);
  res.status(201).json(bed);
});

app.delete('/api/beds/:id', (req, res) => {
  const db = getDb();
  const bed = db.beds.find((b) => b.id === req.params.id);
  if (!bed) {
    res.status(404).json({ error: 'Bed not found.' });
    return;
  }
  if (bed.status === 'Occupied' && bed.patientId) {
    res.status(400).json({ error: 'Discharge the patient before removing this bed.' });
    return;
  }
  db.beds = db.beds.filter((b) => b.id !== req.params.id);
  saveDb(db);
  res.json({ deleted: true });
});

app.patch('/api/beds/:id', (req, res) => {
  const db = getDb();
  const idx = db.beds.findIndex((b) => b.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Bed not found.' });
    return;
  }
  const current = db.beds[idx];
  const body = req.body as Partial<HospitalBed>;

  // If vacating or changing status to Available/Cleaning, clear old patient's bedId
  if (current.patientId && (body.status === 'Available' || body.status === 'Cleaning')) {
    const pIdx = db.patients.findIndex((p) => p.id === current.patientId);
    if (pIdx !== -1) {
      db.patients[pIdx] = {
        ...db.patients[pIdx],
        bedId: undefined,
        status: body.status === 'Cleaning' ? 'Discharged' : db.patients[pIdx].status,
      };
    }
  }

  // If assigning a patient to this bed
  if (body.patientId) {
    const pIdx = db.patients.findIndex((p) => p.id === body.patientId);
    if (pIdx !== -1) {
      // Clear any previous bed held by that patient
      if (db.patients[pIdx].bedId && db.patients[pIdx].bedId !== current.id) {
        const oldBedIdx = db.beds.findIndex((b) => b.id === db.patients[pIdx].bedId);
        if (oldBedIdx !== -1) {
          db.beds[oldBedIdx] = { ...db.beds[oldBedIdx], status: 'Available', patientId: undefined };
        }
      }
      db.patients[pIdx] = {
        ...db.patients[pIdx],
        bedId: current.id,
        departmentId: current.departmentId,
        status: current.bedType === 'ICU' ? 'Critical' : 'Admitted',
      };
    }
  }

  db.beds[idx] = {
    ...current,
    ...body,
    id: current.id,
    patientId: body.status === 'Available' || body.status === 'Cleaning' ? undefined : body.patientId ?? current.patientId,
  };
  saveDb(db);
  res.json(db.beds[idx]);
});

// ================= BILLING & INVOICES =================
app.post('/api/invoices', (req, res) => {
  const db = getDb();
  const body = req.body as {
    patientId?: string;
    items?: InvoiceLineItem[];
    insuranceCoverPercent?: number;
    dueDate?: string;
  };
  if (!body.patientId || !body.items || body.items.length === 0) {
    res.status(400).json({ error: 'Patient and at least one billing line item are required.' });
    return;
  }

  const subtotal = round2(body.items.reduce((sum, i) => sum + Number(i.amount || 0), 0));
  const coverPct = Math.min(100, Math.max(0, Number(body.insuranceCoverPercent ?? 80)));
  const insuranceCovered = round2(subtotal * (coverPct / 100));
  const patientResponsibility = round2(subtotal - insuranceCovered);

  const invoice: PatientInvoice = {
    id: `inv_${Date.now()}`,
    invoiceNumber: `INV-BD-2026-${4405 + db.invoices.length}`,
    patientId: body.patientId,
    issuedDate: '2026-12-04',
    dueDate: body.dueDate || '2026-12-18',
    items: body.items.map((i) => ({ ...i, amount: round2(Number(i.amount || 0)) })),
    subtotal,
    insuranceCovered,
    patientResponsibility,
    amountPaid: 0,
    status: patientResponsibility === 0 ? 'Paid' : 'Pending',
  };

  db.invoices.unshift(invoice);
  saveDb(db);
  res.status(201).json(invoice);
});

app.patch('/api/invoices/:id/payment', (req, res) => {
  const db = getDb();
  const idx = db.invoices.findIndex((inv) => inv.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Invoice not found.' });
    return;
  }
  const current = db.invoices[idx];
  const payment = Math.max(0, Number(req.body.amount || 0));
  const newPaid = round2(Math.min(current.patientResponsibility, current.amountPaid + payment));
  const newStatus: PatientInvoice['status'] =
    newPaid >= current.patientResponsibility
      ? 'Paid'
      : newPaid > 0
        ? 'Partially Paid'
        : current.status;

  db.invoices[idx] = {
    ...current,
    amountPaid: newPaid,
    status: newStatus,
  };
  saveDb(db);
  res.json(db.invoices[idx]);
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian Health server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
