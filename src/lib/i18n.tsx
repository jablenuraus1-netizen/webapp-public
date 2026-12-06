import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  AppointmentStatus,
  BedStatus,
  EmployeeStatus,
  EmploymentType,
  HospitalBed,
  InvoiceLineItem,
  InvoiceStatus,
  LeaveStatus,
  LeaveType,
  Patient,
  PatientStatus,
  PayrollStatus,
  ShiftPreference,
  ShiftType,
  StaffCategory,
} from '../../shared/types.ts';
import { localizeDigits, type AppLanguage } from './format.ts';

interface DictionaryEntry {
  en: string;
  bn: string;
}

const UI_TEXT = {
  // Brand & Shell
  hospitalBrandShort: { en: 'Dhaka Specialized', bn: 'ঢাকা স্পেশালাইজড' },
  hospitalBrandFull: { en: 'Dhaka Specialized Hospital', bn: 'ঢাকা স্পেশালাইজড হাসপাতাল' },
  hospitalLocation: { en: 'Dhanmondi, Dhaka 1205', bn: 'ধানমন্ডি, ঢাকা ১২০৫' },
  sidebarUserName: { en: 'Sabina Yasmin', bn: 'সাবিনা ইয়াসমিন' },
  sidebarUserRole: { en: 'Hospital Operations & HR', bn: 'হাসপাতাল অপারেশনস ও এইচআর' },
  themeLabel: { en: 'Theme', bn: 'থিম' },
  lightMode: { en: 'Light Mode', bn: 'লাইট মোড' },
  darkMode: { en: 'Dark Mode', bn: 'ডার্ক মোড' },
  retryConnection: { en: 'Retry Connection', bn: 'পুনরায় সংযোগ করুন' },
  loadErrorFallback: { en: 'Unable to load hospital operations database.', bn: 'হাসপাতালের ডাটাবেস লোড করা যায়নি।' },

  // Navigation Groups & Items
  navGroupClinical: { en: 'Clinical Operations', bn: 'ক্লিনিক্যাল অপারেশনস' },
  navGroupWorkforce: { en: 'Workforce & Payroll', bn: 'জনবল ও পে-রোল' },
  navOverview: { en: 'Command Overview', bn: 'কমান্ড ওভারভিউ' },
  navPatients: { en: 'Patients & EMR', bn: 'রোগী ও ইএমআর' },
  navAppointments: { en: 'Appointments (OPD)', bn: 'অ্যাপয়েন্টমেন্ট (ওপিডি)' },
  navBeds: { en: 'Wards & Bed Map', bn: 'ওয়ার্ড ও বেড ম্যাপ' },
  navBilling: { en: 'Billing & Claims', bn: 'বিলিং ও ক্লেইম' },
  navDirectory: { en: 'Employee Directory', bn: 'কর্মী তালিকা' },
  navPayroll: { en: 'Payroll & Payslips', bn: 'বেতন ও পে-স্লিপ' },
  navLeave: { en: 'Leave & Time Off', bn: 'ছুটি ব্যবস্থাপনা' },
  navRoster: { en: 'Shift Roster', bn: 'শিফট রোস্টার' },
  navDepartments: { en: 'Units & Licenses', bn: 'বিভাগ ও লাইসেন্স' },

  // Primary Header Actions
  actionAdmitPatient: { en: 'Admit Patient', bn: 'রোগী ভর্তি' },
  actionBookAppointment: { en: 'Book Appointment', bn: 'অ্যাপয়েন্টমেন্ট' },
  actionAddBed: { en: 'Add Bed', bn: 'নতুন বেড' },
  actionNewInvoice: { en: 'New Invoice', bn: 'নতুন বিল' },
  actionAddStaff: { en: 'Add Staff Member', bn: 'নতুন কর্মী' },
  actionNewPayroll: { en: 'New Payroll Run', bn: 'নতুন বেতন রান' },
  actionRequestLeave: { en: 'Request Leave', bn: 'ছুটির আবেদন' },
  actionAssignShift: { en: 'Assign Shift', bn: 'শিফট নির্ধারণ' },
  actionAddDept: { en: 'Add Department', bn: 'নতুন বিভাগ' },

  // Common Buttons & Words
  all: { en: 'All', bn: 'সকল' },
  cancel: { en: 'Cancel', bn: 'বাতিল' },
  close: { en: 'Close', bn: 'বন্ধ করুন' },
  save: { en: 'Save', bn: 'সংরক্ষণ' },
  saving: { en: 'Saving...', bn: 'সংরক্ষণ হচ্ছে...' },
  print: { en: 'Print', bn: 'প্রিন্ট' },
  approve: { en: 'Approve', bn: 'অনুমোদন' },
  decline: { en: 'Decline', bn: 'বাতিল করুন' },
  today: { en: 'Today', bn: 'আজ' },
  statusLabel: { en: 'Status', bn: 'অবস্থা' },
  actionsLabel: { en: 'Actions', bn: 'কার্যক্রম' },
  unassigned: { en: 'Unassigned', bn: 'নির্ধারিত নয়' },
  noneKnown: { en: 'None Known', bn: 'জানা নেই' },
  daysShort: { en: 'd', bn: 'দিন' },
  daysWord: { en: 'days', bn: 'দিন' },
  dayWord: { en: 'day', bn: 'দিন' },
  hoursShort: { en: 'h', bn: 'ঘণ্টা' },

  // Overview
  wardOccupancyAcuity: { en: 'Ward Occupancy & Acuity', bn: 'ওয়ার্ড বেড ও সংকটাপন্ন রোগী' },
  bedsLabel: { en: 'beds', bn: 'বেড' },
  icuCritical: { en: 'ICU critical', bn: 'আইসিইউ সংকটাপন্ন' },
  bedsReady: { en: 'beds ready', bn: 'বেড প্রস্তুত' },
  todaysOpdConsults: { en: "Today's OPD & Consults", bn: 'আজকের ওপিডি ও পরামর্শ' },
  completedLabel: { en: 'completed', bn: 'সম্পন্ন' },
  registeredCharts: { en: 'registered charts', bn: 'নিবন্ধিত চার্ট' },
  cliniciansActive: { en: 'clinicians active', bn: 'সক্রিয় চিকিৎসক ও কর্মী' },
  monthlyPayroll: { en: 'Monthly Payroll', bn: 'মাসিক বেতন' },
  payrollSuffix: { en: 'Payroll', bn: 'বেতন' },
  grossLabel: { en: 'Gross', bn: 'মোট' },
  leavePending: { en: 'leave pending', bn: 'ছুটি অপেক্ষমাণ' },
  patientBillingClaims: { en: 'Patient Billing & Claims', bn: 'রোগীর বিল ও বিমা দাবি' },
  settledLabel: { en: 'settled', bn: 'নিষ্পত্তি' },
  collectedLabel: { en: 'collected', bn: 'আদায়' },
  activeClaims: { en: 'active claims', bn: 'সক্রিয় বিল' },
  throughputRevenueTitle: { en: '7-Day Clinical Throughput & Revenue', bn: '৭ দিনের রোগী ও আয় প্রবাহ' },
  throughputRevenueSub: {
    en: 'Daily inpatient census, outpatient consultations, and gross billing volume',
    bn: 'দৈনিক ভর্তি রোগী, ওপিডি পরামর্শ এবং মোট বিলিংয়ের পরিমাণ',
  },
  patientVolumeTab: { en: 'Patient Volume', bn: 'রোগী সংখ্যা' },
  billingLakhsTab: { en: 'Billing (৳ Lakhs)', bn: 'বিলিং (৳ লাখ)' },
  payrollBurnTitle: { en: 'Payroll Burn by Unit', bn: 'বিভাগভিত্তিক বেতন ব্যয়' },
  payrollBurnSub: { en: "Monthly base compensation & today's shift coverage", bn: 'মাসিক মূল বেতন ও আজকের শিফট উপস্থিতি' },
  unitsLink: { en: 'Units', bn: 'বিভাগসমূহ' },
  perMonth: { en: '/mo', bn: '/মাস' },
  personnelLabel: { en: 'personnel', bn: 'জনবল' },
  minShiftsToday: { en: 'min shifts today', bn: 'আজকের ন্যূনতম শিফট' },
  leaveQueueTitle: { en: 'Leave Approvals & Coverage Queue', bn: 'ছুটি অনুমোদন ও বিকল্প দায়িত্ব তালিকা' },
  leaveQueueSub: {
    en: 'Approve or decline clinician time-off requests with verified colleague coverage',
    bn: 'বিকল্প সহকর্মীর দায়িত্ব নিশ্চিত করে ছুটির আবেদন অনুমোদন বা বাতিল করুন',
  },
  allLeaveLink: { en: 'All Leave', bn: 'সকল ছুটি' },
  allLeaveReviewed: { en: 'All leave requests have been reviewed.', bn: 'সকল ছুটির আবেদন পর্যালোচনা সম্পন্ন হয়েছে।' },
  coverLabel: { en: 'Cover', bn: 'বিকল্প' },
  opdQueueAlerts: { en: 'OPD Queue & Alerts', bn: 'ওপিডি সারি ও সতর্কতা' },
  scheduleLink: { en: 'Schedule', bn: 'সময়সূচি' },
  licenseWatch: { en: 'License Watch', bn: 'লাইসেন্স সতর্কতা' },
  expLabel: { en: 'Exp', bn: 'মেয়াদ' },
  expiredLabel: { en: 'Expired', bn: 'মেয়াদোত্তীর্ণ' },
  opdVisitsLabel: { en: 'OPD visits', bn: 'ওপিডি ভিজিট' },
  inpatientsLabel: { en: 'inpatients', bn: 'ভর্তি রোগী' },
  billedLabel: { en: 'billed', bn: 'বিল' },

  // Patients Module
  searchPatientsPlaceholder: { en: 'Search MRN, patient, diagnosis...', bn: 'এমআরএন, রোগী বা রোগের নাম খুঁজুন...' },
  registerPatient: { en: 'Register Patient', bn: 'রোগী নিবন্ধন' },
  electronicMedicalRecords: { en: 'electronic medical records', bn: 'ইলেকট্রনিক মেডিকেল রেকর্ড' },
  clickPatientHint: {
    en: 'Click any patient row to update vitals, clinical notes, or discharge',
    bn: 'ভাইটাল, ক্লিনিক্যাল নোট বা ছাড়পত্র আপডেট করতে যেকোনো রোগীর সারিতে ক্লিক করুন',
  },
  colPatientMrn: { en: 'Patient & MRN', bn: 'রোগী ও এমআরএন' },
  colDiagnosisAllergies: { en: 'Diagnosis & Allergies', bn: 'রোগ নির্ণয় ও অ্যালার্জি' },
  colAttendingUnit: { en: 'Attending / Unit', bn: 'চিকিৎসক / বিভাগ' },
  colBed: { en: 'Bed', bn: 'বেড' },
  colVitals: { en: 'Vitals (BP / HR / SpO2)', bn: 'ভাইটাল (বিপি / নাড়ি / SpO2)' },
  colCareStatus: { en: 'Care Status', bn: 'চিকিৎসা অবস্থা' },
  allergiesPrefix: { en: 'Allergies', bn: 'অ্যালার্জি' },
  dobPrefix: { en: 'DOB', bn: 'জন্ম' },
  bloodPrefix: { en: 'Blood', bn: 'রক্ত' },
  primaryDiagnosis: { en: 'Primary Diagnosis', bn: 'প্রাথমিক রোগ নির্ণয়' },
  updateClinicalVitals: { en: 'Update Clinical Vitals', bn: 'ক্লিনিক্যাল ভাইটাল আপডেট' },
  bloodPressure: { en: 'Blood Pressure', bn: 'রক্তচাপ (BP)' },
  heartRateBpm: { en: 'Heart Rate (bpm)', bn: 'হৃদস্পন্দন (bpm)' },
  spo2Pct: { en: 'SpO2 (%)', bn: 'অক্সিজেন SpO2 (%)' },
  progressNotes: { en: 'Physician & Nursing Progress Notes', bn: 'চিকিৎসক ও নার্সিং অগ্রগতি নোট' },
  billingSummary: { en: 'Billing Account Summary', bn: 'বিলিং হিসাব সারসংক্ষেপ' },
  noInvoicesPosted: { en: 'No invoices posted yet.', bn: 'এখনো কোনো বিল তৈরি হয়নি।' },
  dischargePatient: { en: 'Discharge Patient', bn: 'রোগী ছাড়পত্র দিন' },
  saveChart: { en: 'Save Chart', bn: 'চার্ট সংরক্ষণ' },
  registerAdmitTitle: { en: 'Register / Admit Patient', bn: 'রোগী নিবন্ধন / ভর্তি' },
  patientFullName: { en: 'Patient Full Name *', bn: 'রোগীর পূর্ণ নাম *' },
  dateOfBirth: { en: 'Date of Birth', bn: 'জন্ম তারিখ' },
  primaryDiagnosisReq: { en: 'Primary Diagnosis *', bn: 'প্রাথমিক রোগ নির্ণয় *' },
  attendingPhysicianReq: { en: 'Attending Physician *', bn: 'দায়িত্বপ্রাপ্ত চিকিৎসক *' },
  clinicalDepartment: { en: 'Clinical Department', bn: 'ক্লিনিক্যাল বিভাগ' },
  careStatus: { en: 'Care Status', bn: 'চিকিৎসা অবস্থা' },
  assignBedOptional: { en: 'Assign Available Bed (optional)', bn: 'খালি বেড বরাদ্দ (ঐচ্ছিক)' },
  noBedOpdPending: { en: 'No Bed (OPD / Pending)', bn: 'বেড প্রয়োজন নেই (ওপিডি)' },
  bloodAllergies: { en: 'Blood Group & Allergies', bn: 'রক্তের গ্রুপ ও অ্যালার্জি' },
  insurancePhoneNotes: { en: 'Insurance Provider, Phone & Notes', bn: 'বিমা প্রতিষ্ঠান, মোবাইল ও নোট' },
  savePatientRecord: { en: 'Save Patient Record', bn: 'রোগীর তথ্য সংরক্ষণ' },

  // Appointments Module
  colTimeRoom: { en: 'Time & Room', bn: 'সময় ও কক্ষ' },
  colPatient: { en: 'Patient', bn: 'রোগী' },
  colPhysicianSpecialty: { en: 'Physician & Specialty', bn: 'চিকিৎসক ও বিভাগ' },
  colVisitReason: { en: 'Visit Reason', bn: 'সাক্ষাতের কারণ' },
  colWorkflowAction: { en: 'Workflow Action', bn: 'কার্যক্রম' },
  checkIn: { en: 'Check In', bn: 'চেক-ইন' },
  startConsult: { en: 'Start Consult', bn: 'পরামর্শ শুরু' },
  completeAction: { en: 'Complete', bn: 'সম্পন্ন' },
  scheduleOpdTitle: { en: 'Schedule OPD Appointment', bn: 'ওপিডি অ্যাপয়েন্টমেন্ট নির্ধারণ' },
  patientReq: { en: 'Patient *', bn: 'রোগী *' },
  consultingPhysicianReq: { en: 'Consulting Physician *', bn: 'পরামর্শদাতা চিকিৎসক *' },
  dateReq: { en: 'Date *', bn: 'তারিখ *' },
  timeSlotReq: { en: 'Time Slot *', bn: 'সময় *' },
  visitType: { en: 'Visit Type', bn: 'সাক্ষাতের ধরন' },
  clinicRoom: { en: 'Clinic Room', bn: 'চেম্বার / কক্ষ' },
  chiefComplaintReq: { en: 'Chief Complaint *', bn: 'প্রধান উপসর্গ *' },
  bookingBtn: { en: 'Booking...', bn: 'বুকিং হচ্ছে...' },
  confirmBooking: { en: 'Confirm Booking', bn: 'বুকিং নিশ্চিত করুন' },

  // Beds Module
  totalBeds: { en: 'Total Beds', bn: 'মোট বেড' },
  occupiedLabel: { en: 'Occupied', bn: 'রোগী ভর্তি' },
  availableLabel: { en: 'Available', bn: 'খালি আছে' },
  turnoverCleaning: { en: 'Turnover / Cleaning', bn: 'পরিষ্কার হচ্ছে' },
  allWardsUnits: { en: 'All Wards & Units', bn: 'সকল ওয়ার্ড ও বিভাগ' },
  assignedRn: { en: 'Assigned RN', bn: 'দায়িত্বপ্রাপ্ত নার্স' },
  perDay: { en: '/day', bn: '/দিন' },
  admitPatientToBed: { en: 'Admit Patient to Bed', bn: 'বেডে রোগী ভর্তি করুন' },
  assignReservedBed: { en: 'Assign Reserved Bed', bn: 'সংরক্ষিত বেড বরাদ্দ করুন' },
  dischargeCleanBed: { en: 'Discharge & Clean Bed', bn: 'ছাড়পত্র ও বেড পরিষ্কার' },
  markReadyAdmission: { en: 'Mark Ready for Admission', bn: 'ভর্তির জন্য প্রস্তুত করুন' },
  addNewBedTitle: { en: 'Add New Hospital Bed', bn: 'নতুন হাসপাতালের বেড যোগ করুন' },
  bedCodeReq: { en: 'Bed Code *', bn: 'বেড কোড *' },
  dailyRateReq: { en: 'Daily Rate (৳) *', bn: 'দৈনিক ভাড়া (৳) *' },
  wardNameReq: { en: 'Ward / Unit Name *', bn: 'ওয়ার্ড / ইউনিটের নাম *' },
  departmentReq: { en: 'Department *', bn: 'বিভাগ *' },
  bedType: { en: 'Bed Type', bn: 'বেডের ধরন' },
  initialStatus: { en: 'Initial Status', bn: 'প্রাথমিক অবস্থা' },
  assignedRnOpt: { en: 'Assigned RN (optional)', bn: 'দায়িত্বপ্রাপ্ত নার্স (ঐচ্ছিক)' },
  addingBtn: { en: 'Adding...', bn: 'যোগ হচ্ছে...' },
  createBedBtn: { en: 'Create Bed', bn: 'বেড তৈরি করুন' },
  admitToBedTitle: { en: 'Admit to', bn: 'রোগী ভর্তি —' },
  selectPatientReq: { en: 'Select Patient *', bn: 'রোগী নির্বাচন করুন *' },
  assignedWardNurse: { en: 'Assigned Ward Nurse', bn: 'ওয়ার্ড নার্স নির্বাচন' },
  assigningBtn: { en: 'Assigning...', bn: 'বরাদ্দ হচ্ছে...' },
  confirmBedAdmission: { en: 'Confirm Bed Admission', bn: 'বেডে ভর্তি নিশ্চিত করুন' },

  // Billing Module
  grossClinicalBilled: { en: 'Gross Clinical Billed', bn: 'মোট ক্লিনিক্যাল বিল' },
  insuranceCovered: { en: 'Insurance Covered', bn: 'বিমা কর্তৃক পরিশোধিত' },
  patientPaid: { en: 'Patient Paid', bn: 'রোগীর পরিশোধ' },
  patientBalanceDue: { en: 'Patient Balance Due', bn: 'রোগীর বকেয়া' },
  newPatientInvoice: { en: 'New Patient Invoice', bn: 'নতুন রোগীর বিল' },
  colInvoiceNum: { en: 'Invoice #', bn: 'বিল নম্বর' },
  colTotalCharges: { en: 'Total Charges', bn: 'মোট চার্জ' },
  colInsurance: { en: 'Insurance', bn: 'বিমা' },
  colPatientDue: { en: 'Patient Due', bn: 'রোগীর প্রদেয়' },
  colBalanceLeft: { en: 'Balance Left', bn: 'বকেয়া' },
  issuedPrefix: { en: 'Issued', bn: 'ইস্যু' },
  payAction: { en: 'Pay', bn: 'জমা নিন' },
  statementAction: { en: 'Statement', bn: 'বিবরণী' },
  recordPaymentTitle: { en: 'Record Payment', bn: 'পেমেন্ট গ্রহণ' },
  paymentAmountLabel: { en: 'Payment Amount (৳)', bn: 'জমার পরিমাণ (৳)' },
  postingBtn: { en: 'Posting...', bn: 'জমা হচ্ছে...' },
  postPaymentBtn: { en: 'Post Payment', bn: 'পেমেন্ট নিশ্চিত করুন' },
  billingStatementTitle: { en: 'Patient Billing Statement', bn: 'রোগীর বিল বিবরণী' },
  billingOfficeSub: { en: 'Patient Financial Services & Pharmacy Billing · Dhaka', bn: 'রোগী হিসাব ও ফার্মেসি বিলিং · ঢাকা' },
  subtotalCharges: { en: 'Subtotal Charges', bn: 'মোট চার্জ' },
  insuranceAdjustment: { en: 'Insurance Adjustment', bn: 'বিমা সমন্বয়' },
  paymentsApplied: { en: 'Payments Applied', bn: 'পরিশোধিত অর্থ' },
  balanceDue: { en: 'Balance Due', bn: 'মোট বকেয়া' },
  createInvoiceTitle: { en: 'Create Patient Invoice', bn: 'নতুন রোগীর বিল তৈরি করুন' },
  insuranceCoveragePct: { en: 'Insurance Coverage (%)', bn: 'বিমা কভারেজ (%)' },
  lineItemsLabel: { en: 'Line Items', bn: 'বিলের আইটেমসমূহ' },
  addLineItem: { en: '+ Add Line Item', bn: '+ আইটেম যোগ করুন' },
  generatingBtn: { en: 'Generating...', bn: 'তৈরি হচ্ছে...' },
  issueInvoiceBtn: { en: 'Issue Invoice', bn: 'বিল ইস্যু করুন' },

  // Directory Module
  exportCsv: { en: 'Export CSV', bn: 'সিএসভি ডাউনলোড' },
  searchStaffPlaceholder: {
    en: 'Search by name, employee ID, role, or license...',
    bn: 'নাম, আইডি, পদবি বা লাইসেন্স নম্বর দিয়ে খুঁজুন...',
  },
  allDepartments: { en: 'All Departments', bn: 'সকল বিভাগ' },
  allStatuses: { en: 'All Statuses', bn: 'সকল অবস্থা' },
  showingStaffPrefix: { en: 'Showing', bn: 'দেখানো হচ্ছে' },
  ofStaffWord: { en: 'of', bn: 'মোট' },
  hospitalPersonnel: { en: 'hospital personnel', bn: 'জন হাসপাতাল কর্মী' },
  clickRowStaffHint: {
    en: 'Click any row to inspect credentials, compensation & leave balances',
    bn: 'লাইসেন্স, বেতন ও ছুটির হিসাব দেখতে যেকোনো কর্মীর সারিতে ক্লিক করুন',
  },
  noMatchingStaff: { en: 'No matching staff records', bn: 'কোনো কর্মী পাওয়া যায়নি' },
  resetFilters: { en: 'Reset Filters', bn: 'ফিল্টার রিসেট করুন' },
  colEmployee: { en: 'Employee', bn: 'কর্মী' },
  colId: { en: 'ID', bn: 'আইডি' },
  colDeptRole: { en: 'Department & Role', bn: 'বিভাগ ও পদবি' },
  colLicenseExpiry: { en: 'License & Expiry', bn: 'লাইসেন্স ও মেয়াদ' },
  colBaseSalary: { en: 'Base Salary', bn: 'বার্ষিক বেতন' },
  colLeaveBal: { en: 'Leave Bal', bn: 'অবশিষ্ট ছুটি' },
  annualShort: { en: 'annual', bn: 'বার্ষিক' },
  sickShort: { en: 'sick', bn: 'অসুস্থতা' },
  tabProfileCredentials: { en: 'Profile & Credentials', bn: 'প্রোফাইল ও লাইসেন্স' },
  tabCompensationPayslips: { en: 'Compensation & Payslips', bn: 'বেতন ও পে-স্লিপ' },
  tabLeaveShifts: { en: 'Leave & Shifts', bn: 'ছুটি ও শিফট' },
  editRecord: { en: 'Edit Record', bn: 'তথ্য সংশোধন' },
  workEmail: { en: 'Work Email', bn: 'কর্মক্ষেত্রের ইমেইল' },
  directPhone: { en: 'Direct Phone', bn: 'মোবাইল নম্বর' },
  hireDate: { en: 'Hire Date', bn: 'যোগদানের তারিখ' },
  shiftPreference: { en: 'Shift Preference', bn: 'পছন্দের শিফট' },
  rotationSuffix: { en: 'Rotation', bn: 'রোটেশন' },
  medicalLicensingCreds: { en: 'Medical Licensing & Board Credentials', bn: 'মেডিকেল লাইসেন্স ও বোর্ড সনদ' },
  licenseNumber: { en: 'License Number', bn: 'লাইসেন্স নম্বর' },
  licenseExpiration: { en: 'License Expiration', bn: 'লাইসেন্সের মেয়াদ' },
  credentialType: { en: 'Credential Type', bn: 'সনদের ধরন' },
  boardCertification: { en: 'Board Certification', bn: 'বোর্ড সার্টিফিকেশন' },
  emergencyContact: { en: 'Emergency Contact', bn: 'জরুরি যোগাযোগ' },
  annualBaseSalary: { en: 'Annual Base Salary', bn: 'বার্ষিক মূল বেতন' },
  overtimeHourly: { en: 'Overtime Hourly', bn: 'ওভারটাইম হার' },
  onCallStipend: { en: 'On-Call Stipend', bn: 'অন-কল ভাতা' },
  perHour: { en: '/hr', bn: '/ঘণ্টা' },
  recentPayslipHistory: { en: 'Recent Payslip History', bn: 'সাম্প্রতিক পে-স্লিপ ইতিহাস' },
  colPeriod: { en: 'Period', bn: 'সময়কাল' },
  colGross: { en: 'Gross', bn: 'মোট বেতন' },
  colNetPay: { en: 'Net Pay', bn: 'নিট বেতন' },
  annualLeave: { en: 'Annual Leave', bn: 'বার্ষিক ছুটি' },
  sickLeave: { en: 'Sick Leave', bn: 'অসুস্থতাজনিত ছুটি' },
  cmeStudy: { en: 'CME / Study', bn: 'সিএমই / শিক্ষা ছুটি' },
  leaveShiftHistory: { en: 'Leave & Shift History', bn: 'ছুটি ও শিফট ইতিহাস' },
  editStaffTitle: { en: 'Edit Staff Record', bn: 'কর্মীর তথ্য সংশোধন' },
  registerStaffTitle: { en: 'Register New Hospital Staff Member', bn: 'নতুন হাসপাতাল কর্মী নিবন্ধন' },
  fullNameReq: { en: 'Full Name *', bn: 'পূর্ণ নাম *' },
  workEmailReq: { en: 'Work Email *', bn: 'অফিস ইমেইল *' },
  roleTitleReq: { en: 'Role / Title *', bn: 'পদবি *' },
  staffCategory: { en: 'Staff Category', bn: 'কর্মী শ্রেণি' },
  employmentType: { en: 'Employment Type', bn: 'চাকরির ধরন' },
  phoneLabel: { en: 'Phone', bn: 'মোবাইল' },
  compPayrollParams: { en: 'Compensation & Payroll Parameters', bn: 'বেতন ও পে-রোল তথ্য' },
  annualSalaryBdt: { en: 'Annual Salary (৳)', bn: 'বার্ষিক বেতন (৳)' },
  overtimeRateBdt: { en: 'Overtime (৳/hr)', bn: 'ওভারটাইম (৳/ঘণ্টা)' },
  onCallRateBdt: { en: 'On-Call (৳/shift)', bn: 'অন-কল (৳/শিফট)' },
  taxRatePct: { en: 'Tax Rate (%)', bn: 'আয়কর হার (%)' },
  credsLeaveBalances: { en: 'Credentials & Leave Balances', bn: 'লাইসেন্স ও ছুটির ব্যালেন্স' },
  annualLeaveD: { en: 'Annual Leave (d)', bn: 'বার্ষিক ছুটি (দিন)' },
  sickLeaveD: { en: 'Sick Leave (d)', bn: 'অসুস্থতা ছুটি (দিন)' },
  cmeStudyD: { en: 'CME / Study (d)', bn: 'সিএমই ছুটি (দিন)' },
  saveChanges: { en: 'Save Changes', bn: 'পরিবর্তন সংরক্ষণ' },

  // Payroll Module
  exportLedgerCsv: { en: 'Export Ledger CSV', bn: 'বেতন তালিকা ডাউনলোড' },
  payrollLedgerTitle: { en: 'Payroll Ledger', bn: 'বেতন লেজার' },
  cycleLabel: { en: 'Cycle', bn: 'সময়কাল' },
  payDateLabel: { en: 'Pay Date', bn: 'প্রদানের তারিখ' },
  staffLabel: { en: 'staff', bn: 'জন কর্মী' },
  discardDraft: { en: 'Discard Draft', bn: 'খসড়া বাতিল' },
  approvePayrollRun: { en: 'Approve Payroll Run', bn: 'বেতন রান অনুমোদন' },
  reopenDraft: { en: 'Reopen Draft', bn: 'খসড়ায় ফিরিয়ে নিন' },
  disburseFunds: { en: 'Disburse Funds', bn: 'বেতন প্রদান করুন' },
  disbursedOn: { en: 'Disbursed on', bn: 'প্রদান সম্পন্ন হয়েছে' },
  totalGrossPay: { en: 'Total Gross Pay', bn: 'মোট গ্রস বেতন' },
  incomeTaxWithheld: { en: 'Income Tax Withheld', bn: 'কর্তনকৃত আয়কর' },
  benefitsPf: { en: 'Benefits & Provident Fund', bn: 'কল্যাণ ও প্রভিডেন্ট ফান্ড' },
  netDisbursement: { en: 'Net Disbursement', bn: 'নিট বেতন প্রদান' },
  filterStaffDeptPlaceholder: { en: 'Filter staff or department...', bn: 'কর্মী বা বিভাগ অনুসন্ধান...' },
  draftModeHint: {
    en: 'Draft mode: edit Overtime Hrs, On-Call Shifts, or Hazard Pay directly.',
    bn: 'খসড়া মোড: ওভারটাইম ঘণ্টা, অন-কল শিফট বা ঝুঁকি ভাতা সরাসরি পরিবর্তন করুন।',
  },
  lockedLedgerHint: {
    en: 'Locked ledger: click Payslip to view or print statements.',
    bn: 'লক করা লেজার: বিবরণী দেখতে বা প্রিন্ট করতে পে-স্লিপে ক্লিক করুন।',
  },
  colStaffMember: { en: 'Staff Member', bn: 'কর্মী' },
  colMonthlyBase: { en: 'Base Pay', bn: 'মূল বেতন' },
  colOtHrs: { en: 'OT Hrs', bn: 'ওভারটাইম' },
  colOnCall: { en: 'On-Call', bn: 'অন-কল' },
  colHazardBdt: { en: 'Hazard (৳)', bn: 'ঝুঁকি ভাতা (৳)' },
  colTaxesDed: { en: 'Taxes & Ded.', bn: 'কর ও কর্তন' },
  colStatement: { en: 'Statement', bn: 'বিবরণী' },
  payslipBtn: { en: 'Payslip', bn: 'পে-স্লিপ' },
  itemizedPayslipTitle: { en: 'Itemized Earnings Statement', bn: 'বিস্তারিত বেতন বিবরণী' },
  payrollOfficeLocation: {
    en: 'Payroll & Compensation Office · Dhanmondi, Dhaka',
    bn: 'বেতন ও হিসাব শাখা · ধানমন্ডি, ঢাকা',
  },
  directDeposit: { en: 'Bank Account', bn: 'ব্যাংক হিসাব' },
  acctPrefix: { en: 'Acct ****', bn: 'হিসাব ****' },
  earningsTitle: { en: 'Earnings', bn: 'আয়সমূহ' },
  baseMonthlySalary: { en: 'Base Monthly Salary', bn: 'মাসিক মূল বেতন' },
  overtimeWord: { en: 'Overtime', bn: 'ওভারটাইম' },
  onCallWord: { en: 'On-Call', bn: 'অন-কল' },
  shiftsWord: { en: 'shifts', bn: 'শিফট' },
  hazardAllowance: { en: 'Hazard Allowance', bn: 'ঝুঁকি ভাতা' },
  grossEarnings: { en: 'Gross Earnings', bn: 'মোট আয়' },
  taxesDeductionsTitle: { en: 'Taxes & Deductions', bn: 'আয়কর ও কর্তন' },
  incomeTax: { en: 'Income Tax', bn: 'উৎসে আয়কর' },
  healthWelfare: { en: 'Health & Welfare Fund', bn: 'স্বাস্থ্য ও কল্যাণ তহবিল' },
  providentFund: { en: 'Provident Fund (4%)', bn: 'প্রভিডেন্ট ফান্ড (৪%)' },
  totalDeductions: { en: 'Total Deductions', bn: 'মোট কর্তন' },
  netTakeHomePay: { en: 'Net Take-Home Pay', bn: 'নিট প্রাপ্য বেতন' },
  generatePayrollTitle: { en: 'Generate Monthly Payroll Run', bn: 'মাসিক বেতন রান তৈরি করুন' },
  payPeriodLabelReq: { en: 'Pay Period Label *', bn: 'বেতনের মাসের নাম *' },
  periodStartReq: { en: 'Period Start *', bn: 'শুরুর তারিখ *' },
  periodEndReq: { en: 'Period End *', bn: 'শেষের তারিখ *' },
  scheduledPayDateReq: { en: 'Scheduled Pay Date *', bn: 'প্রদানের তারিখ *' },
  generateDraftRun: { en: 'Generate Draft Run', bn: 'খসড়া রান তৈরি করুন' },

  // Leave Module
  subTabLeaveRequests: { en: 'Leave Requests', bn: 'ছুটির আবেদন' },
  subTabLeaveBalances: { en: 'Staff Leave Balances', bn: 'কর্মীদের ছুটির হিসাব' },
  subTabLeaveCalendar: { en: 'December 2026 Calendar', bn: 'ডিসেম্বর ২০২৬ ক্যালেন্ডার' },
  recordWord: { en: 'record', bn: 'টি আবেদন' },
  recordsWord: { en: 'records', bn: 'টি আবেদন' },
  coveringPrefix: { en: 'Covering', bn: 'বিকল্প' },
  reviewNotePrefix: { en: 'Review note', bn: 'মন্তব্য' },
  leaveEntitlementsTitle: { en: 'Staff Leave Entitlements & Balances', bn: 'কর্মীদের প্রাপ্য ও অবশিষ্ট ছুটি' },
  colAnnual: { en: 'Annual', bn: 'বার্ষিক' },
  colSick: { en: 'Sick', bn: 'অসুস্থতা' },
  colCme: { en: 'CME / Study', bn: 'সিএমই / শিক্ষা' },
  colTotalRemaining: { en: 'Total Remaining', bn: 'মোট অবশিষ্ট' },
  leaveCalendarTitle: { en: 'Hospital Leave Calendar · December 2026', bn: 'হাসপাতাল ছুটির ক্যালেন্ডার · ডিসেম্বর ২০২৬' },
  submitLeaveTitle: { en: 'Submit Leave Request', bn: 'ছুটির আবেদন জমা দিন' },
  staffMemberReq: { en: 'Staff Member *', bn: 'কর্মী নির্বাচন *' },
  availableBalancesPrefix: { en: 'Available', bn: 'অবশিষ্ট' },
  leaveCategoryReq: { en: 'Leave Category *', bn: 'ছুটির ধরন *' },
  coveringClinician: { en: 'Covering Clinician', bn: 'বিকল্প চিকিৎসক/কর্মী' },
  noneSpecified: { en: 'None specified', bn: 'নির্ধারিত নেই' },
  startDateReq: { en: 'Start Date *', bn: 'শুরুর তারিখ *' },
  endDateReq: { en: 'End Date *', bn: 'শেষের তারিখ *' },
  durationPrefix: { en: 'Duration', bn: 'সময়কাল' },
  calendarWord: { en: 'calendar', bn: 'দিন' },
  reasonHandoverReq: { en: 'Reason & Handover Notes *', bn: 'ছুটির কারণ ও দায়িত্ব হস্তান্তর নোট *' },
  submittingBtn: { en: 'Submitting...', bn: 'জমা হচ্ছে...' },
  submitRequestBtn: { en: 'Submit Request', bn: 'আবেদন জমা দিন' },
  approveLeaveTitle: { en: 'Approve Leave Request', bn: 'ছুটির আবেদন অনুমোদন' },
  declineLeaveTitle: { en: 'Decline Leave Request', bn: 'ছুটির আবেদন প্রত্যাখ্যান' },
  reviewNoteOptional: { en: 'Review Note (optional)', bn: 'পর্যালোচনা মন্তব্য (ঐচ্ছিক)' },
  processingBtn: { en: 'Processing...', bn: 'প্রক্রিয়াধীন...' },
  confirmApprovalBtn: { en: 'Confirm Approval', bn: 'অনুমোদন নিশ্চিত করুন' },
  confirmDeclineBtn: { en: 'Confirm Decline', bn: 'প্রত্যাখ্যান নিশ্চিত করুন' },

  // Roster Module
  allHospitalUnits: { en: 'All Hospital Units', bn: 'সকল হাসপাতাল বিভাগ' },
  shiftBlockCol: { en: 'Shift Block', bn: 'শিফট সময়' },
  leaveConflict: { en: 'Leave Conflict', bn: 'ছুটির সাথে সাংঘর্ষিক' },
  addCellBtn: { en: '+ Add', bn: '+ যোগ' },
  assignClinicalShiftTitle: { en: 'Assign Clinical Shift', bn: 'ক্লিনিক্যাল শিফট নির্ধারণ' },
  shiftBlockReq: { en: 'Shift Block *', bn: 'শিফট সময় *' },
  wardClinicalUnitReq: { en: 'Ward / Clinical Unit *', bn: 'ওয়ার্ড / ক্লিনিক্যাল ইউনিট *' },
  confirmShiftBtn: { en: 'Confirm Shift', bn: 'শিফট নিশ্চিত করুন' },

  // Departments Module
  subTabHospitalDepts: { en: 'Hospital Departments', bn: 'হাসপাতালের বিভাগসমূহ' },
  subTabLicenseCompliance: { en: 'Medical License Compliance', bn: 'মেডিকেল লাইসেন্স তদারকি' },
  deptTableTitle: { en: 'Clinical Units, Staffing Targets & Budgets', bn: 'বিভাগসমূহ, জনবল লক্ষ্যমাত্রা ও বাজেট' },
  colDepartment: { en: 'Department', bn: 'বিভাগ' },
  colLocationWing: { en: 'Location Wing', bn: 'অবস্থান ও তলা' },
  colUnitChief: { en: 'Unit Chief', bn: 'বিভাগীয় প্রধান' },
  colActiveTarget: { en: 'Active / Target', bn: 'বর্তমান / লক্ষ্যমাত্রা' },
  colMinShiftFloor: { en: 'Min Shift Floor', bn: 'ন্যূনতম শিফট' },
  colAnnualBudget: { en: 'Annual Budget', bn: 'বার্ষিক বাজেট' },
  licenseLedgerTitle: { en: 'Medical Licensing & Board Credential Ledger', bn: 'চিকিৎসা লাইসেন্স ও বোর্ড সনদ তালিকা' },
  colClinician: { en: 'Clinician', bn: 'চিকিৎসক ও কর্মী' },
  colCredentialType: { en: 'Credential Type', bn: 'সনদের ধরন' },
  colLicenseId: { en: 'License ID', bn: 'লাইসেন্স নম্বর' },
  colExpiryDate: { en: 'Expiry Date', bn: 'মেয়াদ উত্তীর্ণ' },
  colComplianceState: { en: 'Compliance State', bn: 'অবস্থা' },
  renewBtn: { en: 'Renew', bn: 'নবায়ন' },
  addClinicalDeptTitle: { en: 'Add Clinical Department', bn: 'নতুন বিভাগ যোগ করুন' },
  codeReq: { en: 'Code *', bn: 'কোড *' },
  deptNameReq: { en: 'Department Name *', bn: 'বিভাগের নাম *' },
  locationWingLabel: { en: 'Location Wing', bn: 'অবস্থান / উইং' },
  unitChiefLabel: { en: 'Unit Chief', bn: 'বিভাগীয় প্রধান' },
  budgetBdtLabel: { en: 'Budget (৳)', bn: 'বাজেট (৳)' },
  targetStaffLabel: { en: 'Target Staff', bn: 'লক্ষ্যমাত্রা' },
  minShiftLabel: { en: 'Min / Shift', bn: 'ন্যূনতম/শিফট' },
  createDeptBtn: { en: 'Create Department', bn: 'বিভাগ তৈরি করুন' },
  renewCredentialTitle: { en: 'Renew Credential', bn: 'লাইসেন্স নবায়ন' },
  newExpiryDateLabel: { en: 'New Expiration Date', bn: 'নতুন মেয়াদের তারিখ' },
  updatingBtn: { en: 'Updating...', bn: 'হালনাগাদ হচ্ছে...' },
  saveRenewalBtn: { en: 'Save Renewal', bn: 'নবায়ন সংরক্ষণ' },

  // Command Palette & Advanced Telemetry
  commandSearchBtn: { en: 'Quick search...', bn: 'দ্রুত খুঁজুন...' },
  commandSearchPlaceholder: {
    en: 'Search modules, patients, MRN, staff, or bed codes...',
    bn: 'মডিউল, রোগী, এমআরএন, কর্মী বা বেড কোড খুঁজুন...',
  },
  commandNoResults: { en: 'No matching hospital records or modules.', bn: 'কোনো মিল পাওয়া যায়নি।' },
  commandGroupModules: { en: 'Navigation Modules', bn: 'মডিউলসমূহ' },
  commandGroupPatients: { en: 'Patients & EMR', bn: 'রোগী ও চার্ট' },
  commandGroupStaff: { en: 'Clinicians & Staff', bn: 'চিকিৎসক ও কর্মী' },
  commandGroupBeds: { en: 'Ward Beds', bn: 'ওয়ার্ড বেড' },
  commandGroupActions: { en: 'Quick Actions', bn: 'দ্রুত কার্যক্রম' },
  commandToggleTheme: { en: 'Toggle Light / Dark Theme', bn: 'লাইট / ডার্ক থিম পরিবর্তন' },
  commandToggleLang: { en: 'Switch English / বাংলা', bn: 'ইংরেজি / বাংলা ভাষা পরিবর্তন' },
  wardMatrixTitle: { en: 'Live Ward Bed Matrix', bn: 'লাইভ ওয়ার্ড বেড ম্যাট্রিক্স' },
  wardMatrixSub: {
    en: 'Real-time bed readiness and inpatient acuity across wings — click to manage ward',
    bn: 'সকল উইংয়ের বেড অবস্থা ও রোগীর চাপ — বিস্তারিত দেখতে ক্লিক করুন',
  },
  viewAllBeds: { en: 'Manage Wards', bn: 'ওয়ার্ড ব্যবস্থাপনা' },
  avgDailyShort: { en: '7d Avg', bn: '৭ দিনের গড়' },
  netTakeHomeShort: { en: 'Net', bn: 'নিট' },
  taxShort: { en: 'Tax', bn: 'কর' },
  pfBenefitsShort: { en: 'PF/Benefits', bn: 'পিএফ/কল্যাণ' },
  collectionRatioLabel: { en: 'Claim Recovery Split', bn: 'বিল আদায়ের বিভাজন' },
} as const satisfies Record<string, DictionaryEntry>;

export type TranslationKey = keyof typeof UI_TEXT;

const PATIENT_STATUS_BN: Record<PatientStatus, string> = {
  Admitted: 'ভর্তি',
  Outpatient: 'বহির্বিভাগ (ওপিডি)',
  Critical: 'সংকটাপন্ন',
  Discharged: 'ছাড়পত্র প্রাপ্ত',
};

const APPOINTMENT_STATUS_BN: Record<AppointmentStatus, string> = {
  Scheduled: 'নির্ধারিত',
  'Checked In': 'চেক-ইন সম্পন্ন',
  'In Consultation': 'পরামর্শ চলছে',
  Completed: 'সম্পন্ন',
  Cancelled: 'বাতিল',
};

const BED_STATUS_BN: Record<BedStatus, string> = {
  Occupied: 'ভর্তি আছে',
  Available: 'খালি',
  Cleaning: 'পরিষ্কার হচ্ছে',
  Reserved: 'সংরক্ষিত',
};

const BED_TYPE_BN: Record<HospitalBed['bedType'], string> = {
  ICU: 'আইসিইউ',
  'General Ward': 'সাধারণ ওয়ার্ড',
  'Surgical Recovery': 'সার্জিক্যাল রিকভারি',
  'Trauma Bay': 'ট্রমা বে',
  'NICU / Peds': 'এনআইসিইউ / শিশু',
};

const INVOICE_STATUS_BN: Record<InvoiceStatus, string> = {
  Pending: 'বকেয়া',
  'Partially Paid': 'আংশিক পরিশোধিত',
  Paid: 'পরিশোধিত',
  'Insurance Review': 'বিমা যাচাই',
};

const INVOICE_CAT_BN: Record<InvoiceLineItem['category'], string> = {
  Consultation: 'পরামর্শ ফি',
  'Ward & Bed': 'ওয়ার্ড ও বেড',
  'Surgery / Procedure': 'অপারেশন / চিকিৎসা',
  Diagnostics: 'ডায়াগনস্টিক পরীক্ষা',
  Pharmacy: 'ফার্মেসি',
};

const STAFF_CATEGORY_BN: Record<StaffCategory, string> = {
  Physician: 'চিকিৎসক',
  Nursing: 'নার্সিং',
  'Allied Health': 'সহায়ক স্বাস্থ্যসেবা',
  Administration: 'প্রশাসন',
};

const EMPLOYMENT_TYPE_BN: Record<EmploymentType, string> = {
  'Full-Time': 'পূর্ণকালীন',
  'Part-Time': 'খণ্ডকালীন',
  Locum: 'চুক্তিভিত্তিক',
};

const EMPLOYEE_STATUS_BN: Record<EmployeeStatus, string> = {
  Active: 'সক্রিয়',
  'On Leave': 'ছুটিতে',
  Probation: 'শিক্ষানবিশ',
  Inactive: 'নিষ্ক্রিয়',
};

const SHIFT_PREF_BN: Record<ShiftPreference, string> = {
  Day: 'দিবাকালীন',
  Evening: 'সান্ধ্যকালীন',
  Night: 'রাত্রিকালীন',
  Rotating: 'রোটেশন',
};

const PAYROLL_STATUS_BN: Record<PayrollStatus, string> = {
  Draft: 'খসড়া',
  Approved: 'অনুমোদিত',
  Disbursed: 'প্রদান সম্পন্ন',
};

const LEAVE_TYPE_BN: Record<LeaveType, string> = {
  Annual: 'বার্ষিক ছুটি',
  Sick: 'অসুস্থতাজনিত ছুটি',
  'CME / Conference': 'সিএমই / সম্মেলন',
  Parental: 'মাতৃত্ব/পিতৃত্ব ছুটি',
  Emergency: 'জরুরি ছুটি',
};

const LEAVE_STATUS_BN: Record<LeaveStatus, string> = {
  Pending: 'অপেক্ষমাণ',
  Approved: 'অনুমোদিত',
  Rejected: 'প্রত্যাখ্যাত',
};

const SHIFT_TYPE_BN: Record<ShiftType, { label: string; time: string }> = {
  'Morning (07:00-15:00)': { label: 'সকাল শিফট', time: '০৭:০০-১৫:০০' },
  'Evening (15:00-23:00)': { label: 'বিকাল শিফট', time: '১৫:০০-২৩:০০' },
  'Night (23:00-07:00)': { label: 'রাতের শিফট', time: '২৩:০০-০৭:০০' },
  'On-Call (24h)': { label: 'অন-কল', time: '২৪ ঘণ্টা' },
};

const VISIT_TYPE_BN: Record<string, string> = {
  'OPD Consultation': 'ওপিডি পরামর্শ',
  'Follow-Up': 'ফলো-আপ',
  'Surgical Pre-Op': 'অপারেশন-পূর্ব পরীক্ষা',
  'Diagnostic Review': 'রিপোর্ট পর্যালোচনা',
  'Urgent Care': 'জরুরি চিকিৎসা',
};

const GENDER_BN: Record<Patient['gender'], string> = {
  Female: 'মহিলা',
  Male: 'পুরুষ',
  'Non-Binary': 'অন্যান্য',
};

interface I18nContextValue {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  toggleLang: () => void;
  t: (key: TranslationKey) => string;
  pick: (enValue: string | undefined, bnValue?: string) => string;
  digits: (val: string | number) => string;
  patientStatus: (s: PatientStatus) => string;
  appointmentStatus: (s: AppointmentStatus) => string;
  bedStatus: (s: BedStatus) => string;
  bedType: (t: HospitalBed['bedType']) => string;
  invoiceStatus: (s: InvoiceStatus) => string;
  invoiceCategory: (c: InvoiceLineItem['category']) => string;
  staffCategory: (c: StaffCategory) => string;
  employmentType: (e: EmploymentType) => string;
  employeeStatus: (s: EmployeeStatus) => string;
  shiftPreference: (p: ShiftPreference) => string;
  payrollStatus: (s: PayrollStatus) => string;
  payslipStatus: (s: 'Pending' | 'Paid') => string;
  leaveType: (l: LeaveType) => string;
  leaveStatus: (s: LeaveStatus) => string;
  shiftLabel: (s: ShiftType) => { label: string; time: string };
  visitType: (v: string) => string;
  gender: (g: Patient['gender']) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<AppLanguage>(() => {
    try {
      const saved = window.localStorage.getItem('hospital_lang');
      return saved === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem('hospital_lang', lang);
    } catch {
      // Ignore storage failures
    }
  }, [lang]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang: () => setLang((prev) => (prev === 'en' ? 'bn' : 'en')),
      t: (key) => UI_TEXT[key][lang],
      pick: (enValue, bnValue) => {
        if (lang === 'bn' && bnValue && bnValue.trim()) return bnValue;
        return enValue ?? '';
      },
      digits: (val) => localizeDigits(val, lang),
      patientStatus: (s) => (lang === 'bn' ? PATIENT_STATUS_BN[s] : s),
      appointmentStatus: (s) => (lang === 'bn' ? APPOINTMENT_STATUS_BN[s] : s),
      bedStatus: (s) => (lang === 'bn' ? BED_STATUS_BN[s] : s),
      bedType: (bt) => (lang === 'bn' ? BED_TYPE_BN[bt] : bt),
      invoiceStatus: (s) => (lang === 'bn' ? INVOICE_STATUS_BN[s] : s),
      invoiceCategory: (c) => (lang === 'bn' ? INVOICE_CAT_BN[c] : c),
      staffCategory: (c) => (lang === 'bn' ? STAFF_CATEGORY_BN[c] : c),
      employmentType: (e) => (lang === 'bn' ? EMPLOYMENT_TYPE_BN[e] : e),
      employeeStatus: (s) => (lang === 'bn' ? EMPLOYEE_STATUS_BN[s] : s),
      shiftPreference: (p) => (lang === 'bn' ? SHIFT_PREF_BN[p] : p),
      payrollStatus: (s) => (lang === 'bn' ? PAYROLL_STATUS_BN[s] : s),
      payslipStatus: (s) =>
        lang === 'bn' ? (s === 'Paid' ? 'পরিশোধিত' : 'অপেক্ষমাণ') : s,
      leaveType: (l) => (lang === 'bn' ? LEAVE_TYPE_BN[l] : l),
      leaveStatus: (s) => (lang === 'bn' ? LEAVE_STATUS_BN[s] : s),
      shiftLabel: (s) =>
        lang === 'bn'
          ? SHIFT_TYPE_BN[s]
          : {
              label: s.split(' (')[0],
              time: s.match(/\(([^)]+)\)/)?.[1] ?? '',
            },
      visitType: (v) => (lang === 'bn' ? VISIT_TYPE_BN[v] ?? v : v),
      gender: (g) => (lang === 'bn' ? GENDER_BN[g] : g),
    }),
    [lang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
