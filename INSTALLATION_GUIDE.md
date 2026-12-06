# DHAKA SPECIALIZED HOSPITAL (DSH)
## Windows Local Setup & Operational Installation Guide

This document provides complete, reproducible instructions for running the Dhaka Specialized Hospital Workstation independently on a local Windows 10/11 environment without reliance on Google AI Studio.

---

## 1. System Prerequisites

| Requirement | Minimum Specification | Recommended Specification |
|---|---|---|
| **Operating System** | Windows 10 (Build 19041+) / Windows 11 | Windows 11 64-bit |
| **Runtime Environment** | Node.js v20.12.0+ (LTS) | Node.js v22.x (LTS) |
| **Package Manager** | npm v10.x+ | npm v10.8+ (or bun 1.1+) |
| **Command Shell** | Windows PowerShell 5.1 | PowerShell 7 (pwsh) or Windows Terminal |
| **Hardware** | 4 GB RAM, 2 CPU Cores, 500 MB Disk | 8 GB RAM, 4 CPU Cores, SSD |
| **Network** | None required (Runs 100% offline) | Localhost loopback (Port 3000) |

---

## 2. Fast-Track Automated Startup (PowerShell)

The project includes an automated startup script `start-dsh.ps1` that verifies dependencies, checks database integrity, runs static type checks, and launches the server.

### Step 1: Open PowerShell as Administrator (or standard user with script execution rights)
```powershell
Set-ExecutionPolicy -Scope Process Bypass -Force
```

### Step 2: Navigate to Project Directory & Run
```powershell
cd C:\Path\To\hospital-workforce-payroll-final
.\start-dsh.ps1
```

### Step 3: Access the Workstation in your Browser
Open your browser to:
```text
http://localhost:3000
```

### Optional Script Flags:
- **Run in Production Mode:** `.\start-dsh.ps1 -Mode prod`
- **Run on a Custom Port (e.g. 3005):** `.\start-dsh.ps1 -Port 3005`
- **Build Only:** `.\start-dsh.ps1 -Mode build`
- **Lint Only:** `.\start-dsh.ps1 -Mode lint`

---

## 3. Manual Step-by-Step Installation

If you prefer to run commands manually, follow these steps:

### Step 1: Install Dependencies
```powershell
npm install
```

### Step 2: Verify Static Types
Ensure there are 0 compiler errors:
```powershell
npm run lint
# Equivalent to: npx tsc --noEmit
```

### Step 3: Build the Production Bundle
Compiles the React frontend, Tailwind CSS styles, and bundles assets into `./dist`:
```powershell
npm run build
```

### Step 4: Start the Server
- **Development Mode (with TypeScript execution via tsx):**
  ```powershell
  npm run dev
  ```
- **Production Mode (Node runtime):**
  ```powershell
  npm run start
  ```

---

## 4. Workstation Accounts & Authentication

When the workstation loads, select any clinical leader card for instant 1-click access, or use the manual login form:

| Staff Member | Employee Code | Department & Clinical Role | Default PIN |
|---|---|---|---|
| **Dr. Farhana Rahman** | `EMP-01` | Cardiology — Head of Department | `1234` |
| **Dr. Nasir Uddin** | `EMP-02` | General Surgery — Chief Surgeon | `1234` |
| **Sister Rebeka Sultana** | `EMP-03` | Nursing Services — Director of Nursing | `1234` |
| **Dr. Tariqul Islam** | `EMP-04` | Emergency & Trauma — Lead Physician | `1234` |
| **Farhan Chowdhury** | `EMP-15` | Administration — Hospital Administrator | `1234` |

---

## 5. Verifying Operational Health & Endpoints

Once the application is running, you can test connectivity from another terminal window or browser tab:

### 1. Health Probe
```powershell
Invoke-RestMethod -Uri http://localhost:3000/api/health
# Expected Output: @{ok=$true; service="meridian-hospital-ops"}
```

### 2. Database Load Probe
```powershell
$data = Invoke-RestMethod -Uri http://localhost:3000/api/hospital-data
Write-Host "Departments:" $data.departments.Count
Write-Host "Staff:"       $data.employees.Count
Write-Host "Patients:"    $data.patients.Count
Write-Host "Beds:"        $data.beds.Count
Write-Host "Invoices:"    $data.invoices.Count
```

---

## 6. Database Persistence & Backup Management

- **Database File:** `.data/hospital-db.json`
- **Standalone Backup Copy:** `DATABASE_BACKUP/hospital-db-verified-backup.json`

### Creating an Ad-hoc Backup:
```powershell
Copy-Item .data\hospital-db.json "DATABASE_BACKUP\hospital-db-$(Get-Date -Format 'yyyyMMdd-HHmmss').json"
```

### Restoring from Backup:
```powershell
Copy-Item DATABASE_BACKUP\hospital-db-verified-backup.json .data\hospital-db.json -Force
```

---

## 7. Troubleshooting

| Symptom | Cause | Resolution |
|---|---|---|
| `Port 3000 already in use` | Another service is using port 3000 | Run on a different port: `$env:PORT="3005"; npm run dev` or `.\start-dsh.ps1 -Port 3005` |
| `Execution of scripts is disabled` | PowerShell ExecutionPolicy restriction | Run `Set-ExecutionPolicy -Scope Process Bypass -Force` in your session |
| `Cannot find module 'tsx'` | Missing local dev dependencies | Run `npm install` |
| `Database file missing` | `.data/` directory deleted | Restore `.data/hospital-db.json` from `DATABASE_BACKUP/` |
| `Blank screen on browser load` | Production build not created | Run `npm run build` |
