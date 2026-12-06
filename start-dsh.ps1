# ==============================================================================
# Dhaka Specialized Hospital (DSH) — Local Windows Startup Script
# Environment: Windows PowerShell 5.1+ / PowerShell Core 7+
# Port: 3000 (configurable via $env:PORT)
# ==============================================================================

[CmdletBinding()]
param(
    [ValidateSet('dev', 'prod', 'build', 'lint', 'audit')]
    [string]$Mode = 'dev',
    [int]$Port = 3000
)

$ErrorActionPreference = 'Stop'

Write-Host ""
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "   DHAKA SPECIALIZED HOSPITAL (DSH) — WORKSTATION ENGINE              " -ForegroundColor White
Write-Host "   Clinical Operations, EMR, Workforce, Rosters & BDT Payroll        " -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Environment & Node.js Engine Verification
Write-Host "[1/6] Checking runtime environment..." -ForegroundColor Yellow
try {
    $nodeVer = node --version
    $npmVer = npm --version
    Write-Host "  ✓ Node.js detected: $nodeVer" -ForegroundColor Green
    Write-Host "  ✓ npm detected:     $npmVer" -ForegroundColor Green

    $majorVer = [int]($nodeVer -replace '^v(\d+)\..*$', '$1')
    if ($majorVer -lt 20) {
        Write-Warning "Node.js v20+ is recommended. Detected: $nodeVer"
    }
} catch {
    Write-Error "Node.js is not found in PATH. Please install Node.js 20+ from https://nodejs.org/"
    exit 1
}

# 2. Dependency Verification
Write-Host "`n[2/6] Verifying project dependencies..." -ForegroundColor Yellow
if (-not (Test-Path ".\node_modules")) {
    Write-Host "  node_modules missing. Running npm install..." -ForegroundColor Cyan
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Error "npm install failed. Please inspect error logs."
        exit 1
    }
} else {
    Write-Host "  ✓ node_modules is present." -ForegroundColor Green
}

# 3. Database Persistence Verification
Write-Host "`n[3/6] Verifying database persistence..." -ForegroundColor Yellow
$dbDir = ".\.data"
$dbFile = "$dbDir\hospital-db.json"
if (-not (Test-Path $dbDir)) {
    New-Item -ItemType Directory -Path $dbDir -Force | Out-Null
}

if (-not (Test-Path $dbFile)) {
    if (Test-Path "$dbFile.bak") {
        Write-Host "  Restoring database from backup..." -ForegroundColor Yellow
        Copy-Item "$dbFile.bak" $dbFile -Force
    } else {
        Write-Error "Database file $dbFile is missing. Please restore from original repository archive."
        exit 1
    }
}
$dbSize = (Get-Item $dbFile).Length
Write-Host "  ✓ Active database present: $dbFile ($([math]::Round($dbSize / 1KB, 1)) KB)" -ForegroundColor Green

# 4. TypeScript Integrity Validation
Write-Host "`n[4/6] Running TypeScript type check..." -ForegroundColor Yellow
npx tsc --noEmit
if ($LASTEXITCODE -ne 0) {
    Write-Error "TypeScript validation failed. Check compile errors above."
    exit 1
}
Write-Host "  ✓ TypeScript validation passed: 0 errors." -ForegroundColor Green

# 5. Build Artifact Verification
if ($Mode -eq 'build' -or $Mode -eq 'prod') {
    Write-Host "`n[5/6] Building production bundle..." -ForegroundColor Yellow
    npm run build
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Vite build failed."
        exit 1
    }
    Write-Host "  ✓ Production bundle built in .\dist" -ForegroundColor Green
    if ($Mode -eq 'build') {
        Write-Host "`nBuild complete. Exiting." -ForegroundColor Green
        exit 0
    }
}

# 6. Service Launch
Write-Host "`n[6/6] Launching Dhaka Specialized Hospital Workstation..." -ForegroundColor Yellow
$env:PORT = $Port.ToString()
Write-Host "  Target Port: $Port" -ForegroundColor Cyan
Write-Host "  Local URL:   http://localhost:$Port" -ForegroundColor Green
Write-Host "  Press Ctrl+C to stop the workstation server.`n" -ForegroundColor Gray

if ($Mode -eq 'prod') {
    node server.ts
} else {
    npx tsx server.ts
}
