# Dhaka Specialized Hospital (DSH)
### Clinical Operations, Workforce & Payroll Management System

A production-grade, bilingual (English & Bengali) hospital operational workstation built with **React 19**, **Express 4.21**, **Tailwind CSS v4**, and **Motion (Framer Motion v12)**. Features comprehensive electronic medical records (EMR), OPD appointment booking, ward & ICU bed allocation, itemized BDT billing & tax receipts, clinical workforce credential tracking, monthly payroll ledgers with payslip adjustments, leave approval pipelines, 7-day multi-shift rostering, and interactive clinical telemetry animations.

---

## 🏥 Key Features

- **Workstation Security & Authentication:**
  - Fast quick-pass selection for clinical leaders (Cardiology Head, Surgery Chief, Nursing Director, Emergency Lead, Hospital Administrator).
  - Manual Staff ID and 4-digit PIN verification (`1234`) with simulated biometric authentication.
  - Workstation lock & session persistence in `localStorage`.
- **Interactive Clinical Telemetry & Dancing Cursor:**
  - Real-time ECG heartbeat pulse branding with expanding radar beacons.
  - Dual-spring mouse follower (`DancingMouseEffect`) with orbiting micro-particles and reactive dancing micro-bounces on interactive targets.
  - Animated numerical counters with cubic ease-out tweening.
- **Clinical Operations:**
  - **Patient Care (EMR):** Triage acuity indicators, live vitals telemetry (BP, HR, SpO2, Temp), clinical history tabs, and bed assignment drawers.
  - **OPD Consultations:** Outpatient appointment booking, doctor queue management, and status lifecycle tracking.
  - **Ward & ICU Beds:** Interactive visual bed matrix across General Ward, ICU, Surgical Recovery, Trauma Bay, and NICU, with real-time occupancy rates.
  - **BDT Invoices & Claims:** Itemized Bangladeshi Taka billing, insurance co-pay splits, partial payment recording, and printable thermal/A4 tax invoices.
- **Workforce & Payroll Operations:**
  - **Staff Directory:** BMDC licensing compliance matrix, expiration alert badges (Valid, Expiring Soon, Expired), and credential audits.
  - **Payroll Ledger:** Automated monthly salary disbursement, overtime & on-call stipend calculations, tax deductions, and individual printable payslips.
  - **Leave Management:** Annual, sick, and CME leave request pipelines with supervisor approval and review notes.
  - **Shift Rostering:** 7-day multi-shift hospital duty grid (Morning, Evening, Night, On-Call) with department filtering and conflict prevention.
  - **Hospital Departments:** Capacity planning, annual budget burn tracking, and minimum shift coverage ratios.
- **Bilingual Bengali & English Localization:**
  - Dynamic language toggle (`EN` / `বাংলা`) with Noto Sans Bengali typography and localized Bengali numerals (`০-৯`).

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend Framework** | React 19.0.1, React DOM 19.0.1 |
| **Bundler & Build Tool** | Vite 8.3.0, `@vitejs/plugin-react` 6.1.1 |
| **Styling & Design Tokens** | Tailwind CSS v4.3.3 (`@tailwindcss/vite`), Custom Clinical Canvas Grid |
| **Motion & Physics** | `motion` (Framer Motion) 12.23.24 (Spring physics, SVG telemetry) |
| **Icons** | `lucide-react` 0.546.0 |
| **Backend Server** | Express 4.21.2 running via `tsx` (TypeScript Execution Engine) |
| **Data Persistence** | Atomic JSON database engine at `.data/hospital-db.json` |
| **Type Safety** | TypeScript 7.0.2 with strict type validation (`tsc --noEmit`) |

---

## 📁 Directory Structure

```text
├── .data/
│   └── hospital-db.json            # Local JSON database pre-seeded with Bangladeshi records
├── public/
│   └── assets/
│       └── aistudio/               # Platform UI assets and screenshots
├── server/
│   └── db.ts                       # Database controller & CRUD methods for 10 entities
├── shared/
│   └── types.ts                    # Canonical TypeScript interfaces and types
├── src/
│   ├── assets/
│   │   └── images/                 # Photographic portraits of key department heads
│   ├── components/
│   │   ├── AnimatedIcons.tsx       # Pulsing ECG wave, radar rings, live acuity beacons
│   │   ├── AppointmentsModule.tsx  # OPD consultation schedule & queue
│   │   ├── BedsModule.tsx          # Ward & ICU bed management
│   │   ├── BillingModule.tsx       # BDT patient invoicing & payment recording
│   │   ├── ClinicalCharts.tsx      # SVG radial gauges, sparklines, trajectory flow charts
│   │   ├── CommandPalette.tsx      # Global ⌘K search overlay
│   │   ├── DancingMouseEffect.tsx  # Fluid spring-physics cursor follower & particles
│   │   ├── DepartmentsModule.tsx   # Departmental budget and headcount tracker
│   │   ├── DirectoryModule.tsx     # Workforce credentials and license expiration
│   │   ├── LeaveModule.tsx         # Annual, sick, and CME leave approval workflow
│   │   ├── LoginModule.tsx         # Workstation login portal and biometric simulation
│   │   ├── MotionPrimitives.tsx    # Reusable animation primitives (Tabs, Modal, Drawer)
│   │   ├── OverviewModule.tsx      # Executive clinical analytics dashboard
│   │   ├── PatientsModule.tsx      # Electronic Medical Records & admission drawer
│   │   ├── PayrollModule.tsx       # Monthly payroll runs & line-item payslips
│   │   ├── RosterModule.tsx        # 7-day shift duty roster matrix
│   │   └── StaffAvatar.tsx         # Staff portrait avatar with fallback initials
│   ├── lib/
│   │   ├── api.ts                  # Typed client for Express REST API
│   │   ├── format.ts               # BDT currency, date, initials, and CSV generators
│   │   └── i18n.tsx                # Complete bilingual English & Bengali dictionary
│   ├── App.tsx                     # Main workstation application shell
│   ├── index.css                   # Tailwind v4 styles, custom scrollbars, animations
│   └── main.tsx                    # React DOM entry point
├── .env.example                    # Environment configuration template
├── index.html                      # HTML entry with preloaded fonts and metadata
├── metadata.json                   # App identity & capability descriptors
├── package.json                    # Scripts and dependencies
├── server.ts                       # Express backend server with Vite integration
├── tsconfig.json                   # TypeScript configuration
└── vite.config.ts                  # Vite build configuration
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: `v20.x` or `v22.x` (LTS recommended)
- **npm**: `v10.x` or higher (or `bun` / `pnpm`)

### 1. Installation
Clone or extract the repository, then install dependencies:

```bash
npm install
```

### 2. Running in Development Mode
Starts the Express server with Vite middleware on port 3000:

```bash
npm run dev
```

Open your browser to [http://localhost:3000](http://localhost:3000).

### 3. Production Build
Compile client assets into the `dist/` directory:

```bash
npm run build
```

### 4. Running the Production Server
Start the production server:

```bash
npm run start
```

### 5. Type Checking and Linting
Verify code integrity with zero TypeScript errors:

```bash
npm run lint
```

---

## 🔑 Quick Login Credentials

For testing and demonstration, use the quick-login buttons on the login portal, or enter any of the following credentials (default PIN: `1234`):

| Staff Member | Employee Code | Department & Role | Access Level |
|---|---|---|---|
| **Dr. Farhana Rahman** | `EMP-01` | Cardiology — Department Head | Clinical Leadership |
| **Dr. Nasir Uddin** | `EMP-02` | General Surgery — Chief Surgeon | Surgical Director |
| **Sister Rebeka Sultana** | `EMP-03` | Nursing Services — Director of Nursing | Nursing & Wards |
| **Dr. Tariqul Islam** | `EMP-04` | Emergency & Trauma — Lead Physician | Emergency Operations |
| **Farhan Chowdhury** | `EMP-15` | Administration — Hospital Administrator | Full Financial & Admin |

---

## 🗄️ REST API Endpoints

All backend endpoints are prefixed with `/api` and persist changes directly to `.data/hospital-db.json`:

- `GET /api/health` — Service health check and uptime.
- `GET /api/hospital-data` — Fetches complete database payload.
- `POST/PATCH/DELETE /api/employees` — Clinical workforce management.
- `POST /api/departments` — Department registration and budget allocation.
- `POST/PATCH/DELETE /api/payroll/runs` — Monthly payroll calculations and status updates.
- `PATCH /api/payroll/payslips/:id` — Payslip overtime, on-call, and hazard pay adjustments.
- `POST/PATCH /api/leave` — Employee leave submission and supervisor reviews.
- `POST/DELETE /api/shifts` — Ward shift assignment and removal.
- `POST/PATCH /api/patients` — Patient admission, vitals, and diagnosis updates.
- `POST/PATCH /api/appointments` — OPD consultation booking and queue management.
- `POST/PATCH/DELETE /api/beds` — Bed allocation and status tracking.
- `POST/PATCH /api/invoices` — Patient invoice generation and payment recording.

---

## 📄 License
Dhaka Specialized Hospital Workstation. All rights reserved.
