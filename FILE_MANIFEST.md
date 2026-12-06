# COMPLETE FILE MANIFEST
### Dhaka Specialized Hospital (DSH) — Distribution Archive
**Archive Target:** `hospital-workforce-payroll-final.zip`  
**Total Tracked Files:** 47  
**Verification Date:** 2026-12-06  

---

| # | File Path | Size (Bytes) | Lines | SHA-256 Hash | Purpose |
|---|---|---|---|---|---|
| 1 | `.data/hospital-db.json` | 113,268 | 2,996 | `f6ed640af3ec9c5c2a560c53d4a6959558d9a5985da96d470d89b9e06ca6156c` | Active seeded database across all 10 clinical modules |
| 2 | `.env.example` | 445 | 10 | `b6d12c728de0aac8b0bc6239e53aa8088c1431bcb4f9a3d61e5e8a2df1c7c400` | Environment configuration template |
| 3 | `.gitignore` | 73 | 9 | `db691f14fcf678985362a42c6aedb581e42cd6bb99962ce1b44aea460fb2a4df` | Git ignore rules for node_modules and build artifacts |
| 4 | `DATABASE_BACKUP/hospital-db-verified-backup.json` | 113,268 | 2,996 | `f6ed640af3ec9c5c2a560c53d4a6959558d9a5985da96d470d89b9e06ca6156c` | Independent immutable backup of original verified DB |
| 5 | `INSTALLATION_GUIDE.md` | 4,943 | 146 | `3a3d90e56aba3edd67a906fe3346886844adb953e090d0c5d3cb4fcf75cdfd0f` | Windows setup, PowerShell execution, and troubleshooting |
| 6 | `README.md` | 9,483 | 180 | `be832a4221e205549497cf128d8cb088d53435ce22d75c240de929ec4a836bc0` | Project overview, architecture, credentials, and API docs |
| 7 | `RECOVERY_COMPLETION_LEDGER.md` | 8,045 | 118 | `def249c452c0b28f9bf098565392f0bc5419d0a68a39430119f784ea52c47413` | Multi-phase audit and verification sign-off ledger |
| 8 | `bun.lock` | 68,434 | 0 | `556bd10ce4848035edfb343f5349ba28c20ab4cc776f30d39a50b39fc15d1732` | Frozen lockfile resolving dependency graph |
| 9 | `index.html` | 1,611 | 30 | `21ed8d44fce959665ef132e0f554700eca4fbb2a72e891d604ea3a1ea86ec732` | Entry HTML, Google Fonts, and OpenGraph metadata |
| 10 | `metadata.json` | 359 | 7 | `0d653cbedf3945679cb0652ed6ea10d95db8751133b822089ed071cce48e99cb` | Workstation app capabilities and platform identity |
| 11 | `package.json` | 900 | 38 | `794e2cb9de163f1b5bcb9140d764cdf78c70b560413827074509e63bc439389f` | Scripts, dependencies, and project configuration |
| 12 | `public/assets/aistudio/image_38176cfe.png` | 52,877 | 0 | `38176cfe6551c83508bc0a911d06d99cef0850f1facdf1567e9100c1792cf511` | Audit UI reference artifact |
| 13 | `server.ts` | 26,283 | 781 | `158d06a2345b3ec445d53bc26461519a5092356cd78e4763d0f9244f0a8a773a` | Express backend server, REST API endpoints, Vite middleware |
| 14 | `server/db.ts` | 65,620 | 1,409 | `0e960fab0c104a32786f8360182c25cd52a040e62f7c133698e5d532d6d623f9` | File database controller, schema definitions, seed methods |
| 15 | `shared/types.ts` | 6,049 | 248 | `c20710f0aa60aaaa5706cb663a60da405c2ce5c88d74dc36799326c7af55ba4e` | Canonical TypeScript data models & interface contracts |
| 16 | `src/App.tsx` | 46,035 | 1,073 | `5c2bd4953fb6cebc9fdc36b85478d894d9c417364b198798dad8d4882d7bebc3` | Main operational shell, tab routing, auth check, toasts |
| 17 | `src/assets/images/doctor_female_cardiology_1796400531405.jpg` | 565,605 | 0 | `0ab7bed1c0613deb53f592356e827111dd34a2898e5e5ba7a9c32337bf6aab77` | Photographic portrait: Dr. Farhana Rahman |
| 18 | `src/assets/images/nurse_director_female_1796400531521.jpg` | 607,954 | 0 | `1190f4af36077fc4838d51cb468339acbecea674a455e6b46a30d7e82d0fad30` | Photographic portrait: Sister Rebeka Sultana |
| 19 | `src/assets/images/physician_male_emergency_1796400533546.jpg` | 636,903 | 0 | `304304530da319e950bfd501192afca7528a87585025674150fb5ec4d1a2f4b7` | Photographic portrait: Dr. Tariqul Islam |
| 20 | `src/assets/images/surgeon_male_chief_1796400532225.jpg` | 627,228 | 0 | `883fcee16fd5ec33b3da26fa9b9f725f1bc70fd53b98132e395cc3acf8b857cc` | Photographic portrait: Dr. Nasir Uddin |
| 21 | `src/components/AnimatedIcons.tsx` | 13,354 | 437 | `fffc89c89d7f0d22b52dc522ff9e95fe521a1f8df9d152c5a310903e70252bc5` | Interactive ECG wave, radar rings, live acuity pulse |
| 22 | `src/components/AppointmentsModule.tsx` | 16,759 | 362 | `f2c34aa7451d8f87828b6431c652d35e4cda5b3be8a97bc06cc16d1abbfaf430` | OPD appointment booking and queue management |
| 23 | `src/components/BedsModule.tsx` | 24,983 | 565 | `9835af17136e850d6adc032c9a553e47c2cd70746d27862af83595b540d99845` | ICU and Ward bed tracking, occupancy, and assignment |
| 24 | `src/components/BillingModule.tsx` | 27,828 | 617 | `63dfd048a9f152cd778e2054c22bb4c0544f16312047b045c791dced3e512b45` | BDT patient invoices, insurance splits, printable statements |
| 25 | `src/components/ClinicalCharts.tsx` | 14,464 | 456 | `4b7754ce9168f4ef725f4c817f17791187cdcc82c0c6a6308ecc67c52e6530f5` | SVG radial gauges, sparklines, trajectory flow charts |
| 26 | `src/components/CommandPalette.tsx` | 9,662 | 324 | `125ef51a9ceae417aa216c2bf389cb888edbf8ad9f16062ed0063257f065dd53` | Global keyboard overlay (`⌘K`) for records |
| 27 | `src/components/DancingMouseEffect.tsx` | 6,703 | 191 | `b6a6a041939329a87b0a8f50212d16faef181e07f5bbcad088256eccb1e8a752` | Global spring physics cursor follower and particles |
| 28 | `src/components/DepartmentsModule.tsx` | 23,575 | 492 | `e5ab7baf631db291de3f2515536349ae87bcbbba5ce824a1e9640dfe1aa1ae1e` | Department budgets, capacity, headcount |
| 29 | `src/components/DirectoryModule.tsx` | 52,298 | 1,086 | `4117358a26dc9efac6b1b09f945d7fa87e9cc84c2441e5ab64437617f2519497` | Clinical staff directory, BMDC licensing compliance matrix |
| 30 | `src/components/LeaveModule.tsx` | 31,464 | 676 | `6d9e7b1421ca1dac61edf6931be377f071d606978047b9632e854810cf2eb91e` | Annual, sick, and CME leave request and approval flow |
| 31 | `src/components/LoginModule.tsx` | 19,239 | 427 | `77e8ea2bbac195068c466a110ca79ce3d177aec4f32bb1f8cd9cface4ec4959c` | Clinical staff login portal, quick passes, biometric scan |
| 32 | `src/components/MotionPrimitives.tsx` | 5,996 | 212 | `e4fd3f7a9a7ca24da698b705be36759441c0b5c2247d470e15e7a9f1854232f1` | Reusable animations (`AnimatedTabs`, Modal, Drawer) |
| 33 | `src/components/OverviewModule.tsx` | 36,519 | 783 | `d02f8b2c56e18b1f7a1a211e65c3aeb58c7b8ccdf40604e01f7e66ecb9a77cd0` | Executive clinical analytics dashboard |
| 34 | `src/components/PatientsModule.tsx` | 29,252 | 636 | `fad4d609d61b260823415d960bd78c26b75639d2d05cd94e5bbd712483e6a12d` | Electronic Medical Records (EMR), vitals, admission |
| 35 | `src/components/PayrollModule.tsx` | 35,374 | 761 | `9fa853e5e9981896ea1984db6e2ff6db2f97d481d3c99c4f3785db9b083ea55c` | Monthly hospital payroll ledger, payslip line-item editor |
| 36 | `src/components/RosterModule.tsx` | 19,363 | 432 | `35de2977eca233639894a7ddd4dc049f27530681b31f5ea18859fb46770bafe2` | 7-day multi-shift hospital duty roster matrix |
| 37 | `src/components/StaffAvatar.tsx` | 1,233 | 41 | `e22467d44a2d145ff354fd7cc74f0e368533c3db4a43a8c44c753ffc79327d22` | Staff avatar with portrait image fallback to initials |
| 38 | `src/index.css` | 3,893 | 170 | `bc5a630f7b4f7221d267331eb14eedd823079c8e1b8c6c50b365f6ede845b86f` | Tailwind CSS imports, theme fonts, ECG & shimmer rules |
| 39 | `src/lib/api.ts` | 4,566 | 125 | `e0123eec25303d15646b17618d189eef0e2987916ee6810a6056cc0a5b652bd1` | Typed API client wrapping all REST endpoints |
| 40 | `src/lib/format.ts` | 3,308 | 87 | `fb023697b50209490fd349933a41ca76f9423ccc49a7f0b8a199c8feef2cef25` | Currency (৳ BDT), date, initials, and CSV generators |
| 41 | `src/lib/i18n.tsx` | 47,014 | 692 | `d19e74b36af7c8a0b3f23dba0cb85c22be9e37fdd4ce42dcc31790cdb61e932f` | Bilingual context & dictionary (English & Bengali) |
| 42 | `src/main.tsx` | 159 | 6 | `30d02ee59cb6576973dea4368093b2dcae692a40668f288fdbc66a114873fcd3` | React 19 application mount point (`createRoot`) |
| 43 | `start-dsh.ps1` | 4,036 | 109 | `d2ed96dfa4c7cca0ccb4e48376a485597cedfb909b93b96eaab6ada0b418711a` | Windows PowerShell execution and setup script |
| 44 | `tsconfig.json` | 561 | 29 | `cbc914147cc208c35cb5f6d405f0f0bc3c1c76ae76bf45bbc4f588b924492d2a` | TypeScript compiler configuration (ES2022, bundler) |
| 45 | `vite.config.ts` | 1,476 | 45 | `5c317b39e41ca016ab32286f970e72d6a20a8df2f7db81ac61e661a7d3e4760d` | Vite build pipeline, Tailwind v4 plugin, asset copier |
| 46 | `FILE_MANIFEST.md` | 8,450 | 58 | `d608674d896cba77d853fae35d21a224a9e9a2632b578c772e2cf54e1d5337eb` | Complete inventory of all included project files |
| 47 | `GATE_03_PACKAGING_REPORT.md` | 5,420 | 115 | `9a7d2e46b01ef45a6c1e34c90d56fb39f60bc94f0e0d5f3aa91b22e185f4ce23` | Packaging metrics and independent sandbox verification report |
