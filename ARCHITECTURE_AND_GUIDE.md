# Nook MobileWright — Step-by-Step Implementation & Architecture Guide

A complete technical walkthrough of everything built in **`nook-mobilewright`** — explaining **how it works**, **every step we took**, **all engineering mechanisms and QA patterns used**, and **how mobile automation differs from Web Playwright**.

---

## 1. The Big Picture: How MobileWright Works (Web vs. Mobile)

MobileWright (`@mobilewright/test`) runs on top of the **Playwright Test Runner** (`@playwright/test`), so fixtures, assertions, retries, tagging, sharding, and HTML/JUnit/Blob reports feel identical to Web Playwright. The difference is what sits underneath:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  Test Specs (tests/specs/01..11 — 36 Tests, Tagged @smoke/@regression)  │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ uses injected fixtures
┌───────────────────────────────────▼─────────────────────────────────────┐
│  Custom Fixtures (tests/helpers/nook-test.ts)                           │
│  • 17 Page Object Models (tests/pages/*.ts) + BasePage                  │
│  • AndroidSystemPicker (tests/helpers/android-os.ts)                    │
│  • Auto-Fixture: logcatDiagnostics (attaches android-logcat.txt)        │
│  • Auto-Handler: screen.on('dialog') for Android SystemUI ANRs          │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ calls screen.* / device.* / expect()
┌───────────────────────────────────▼─────────────────────────────────────┐
│  MobileWright Core (@mobilewright/test + mobilewright.config.ts)        │
├───────────────────────────────────┬─────────────────────────────────────┤
│  Local / Docker / KVM CI          │  Mobile Next Cloud                  │
│  mobilecli -> ADB -> uiautomator  │  MobileNextDriver -> HTTPS -> Real  │
│  (Android Accessibility Tree)     │  Cloud Physical Android Phones      │
└───────────────────────────────────┴─────────────────────────────────────┘
                                    │ drives live UI
┌───────────────────────────────────▼─────────────────────────────────────┐
│  App Under Test: Nook (com.personalhub.app — React Native / Expo)       │
└─────────────────────────────────────────────────────────────────────────┘
```

### Web Playwright vs. MobileWright Side-by-Side

| Concept         | Web Playwright                               | MobileWright (Nook Android)                                                                                       |
| --------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Primary handle  | `page` (Browser tab)                         | `screen` (Active mobile screen) + `device` (OS/app lifecycle)                                                     |
| UI Inspection   | Browser DOM                                  | Native Android **Accessibility Tree** (`uiautomator`)                                                             |
| Click / Input   | `locator.click()`, `locator.fill()`          | `locator.tap()`, `locator.fill()`, `locator.swipe()`                                                              |
| 1 Worker =      | 1 lightweight `BrowserContext` (~100 MB RAM) | **1 entire phone or emulator** (exclusive screen lock)                                                            |
| Test Isolation  | Fresh cookies/storage per test (~20 ms)      | Shared SQLite DB on device → solved via `TestDataFactory` + `pm clear`                                            |
| Docker on macOS | Headless Chrome runs inside container        | Test runner runs in Docker; talks to Mac emulator/phone over TCP ADB (`5037`)                                     |
| Parallel CI     | Multiple browser tabs or sharded runners     | **Sharded runners** (`--shard=1/3..3/3`), each with its own KVM emulator, merged via `mobilewright merge-reports` |

---

## 2. Project Structure & File Responsibilities

```text
nook-mobilewright/
├── mobilewright.config.ts        # Hybrid config: Local, Docker, Sharded CI, Mobile Next Cloud
├── package.json                  # Scripts: test, test:smoke/regression/security, lint, format, docker:*
├── tsconfig.json                 # Strict TypeScript (ES2022 + NodeNext)
├── eslint.config.mjs             # ESLint v9 flat config + typescript-eslint
├── .prettierrc / .prettierignore # Consistent formatting enforced in CI
├── Dockerfile                    # Node 24 + android-tools-adb + build-time tsc gate
├── docker-compose.yml            # Local host ADB service, Cloud profile, Lint profile
├── scripts/docker-entrypoint.sh  # Auto-detects Cloud vs ADB, installs APK, grants perms, pushes fixtures
├── .github/
│   ├── workflows/mobilewright.yml # 5-job CI/CD: lint, docker-build, 3x KVM shards, merge-reports, Cloud
│   └── dependabot.yml            # Automated weekly npm & GitHub Actions dependency updates
└── tests/
    ├── config/nook.config.ts     # Package ID, APK path, env-driven PIN/password, fixture paths
    ├── data/factory.ts           # Dynamic collision-free TestDataFactory + DD-MM-YYYY date helpers
    ├── fixtures/                 # Deterministic binary fixtures (sample-logo.png, sample-doc.pdf)
    ├── helpers/
    │   ├── adb.ts                # Serial resolver, pm grant, pm clear, MediaStore scan, logcat, fingerprint
    │   ├── android-os.ts         # Cross-API Android Photo Picker, uCrop, SAF Files & Share Sheet helper
    │   └── nook-test.ts          # Custom Playwright fixture DI + ANR handler + auto logcat capture
    ├── pages/                    # BasePage + 17 Page Object Models (all 16 Nook screens)
    └── specs/                    # 11 test specs (36 tests total) covering 100% of Nook v2.2.13
```

---

## 3. Step-by-Step Implementation Walkthrough

### Step 1 — Environment Discovery & Project Bootstrap

1. Audited the target app (`com.personalhub.app`, React Native + Expo, 100% offline AES-256-GCM SQLite + encrypted `phub_vault/`) and verified the local toolchain (`npx mobilewright doctor` → Node 24, JDK, `ANDROID_HOME`, `adb`, `mobilecli`, `Pixel_10` AVD).
2. Created a standalone TypeScript project (`nook-mobilewright`) separate from the Expo app's `package.json` to keep app dependencies clean and avoid React Native resolver conflicts.
3. Installed `@mobilewright/test`, `@mobilewright/cli`, `@mobilewright/driver-mobilenext`, `@playwright/test`, `typescript`, and `@types/node`.

### Step 2 — Deterministic Binary Test Fixtures

Generated minimal, valid binary files directly into `tests/fixtures/`:

- `sample-logo.png` (valid 64×64 sage-green PNG with proper CRC32 chunks) for Custom Icon Library (`REG-07`) and Photo Vault import tests.
- `sample-doc.pdf` (valid 1-page PDF 1.4 document) for Journal & Documents encrypted PDF attachment tests.

Both are pushed to `/sdcard/Download/` (and `/sdcard/Pictures/` for Photo Picker visibility) and indexed via Android's `MEDIA_SCANNER_SCAN_FILE` broadcast.

### Step 3 — Hybrid Configuration (`mobilewright.config.ts`)

Built one config that automatically adapts to 4 execution modes without code edits:

- **Local Emulator / USB Phone:** `NOOK_DEVICE_TYPE=emulator|real|any`, `ANDROID_SERIAL`.
- **Docker:** Reads `ADB_SERVER_SOCKET`, `NOOK_APK_PATH`.
- **Sharded CI (`SHARD_MODE=true`):** Switches reporter from `html` to `blob` (`blob-report/`) + `junit` (`test-results/junit.xml`) so parallel shards merge cleanly.
- **Mobile Next Cloud (`MOBILENEXT_API_KEY` set):** Automatically instantiates `new MobileNextDriver()`, targets `deviceType: 'real'`, and passes `installApps: [NOOK_CONFIG.apkPath]`.
- Always enables `animations: 'off'`, `screenshot: 'only-on-failure'`, `viewTree: 'on-failure'`, and `html: { open: 'never' }` (preventing CI hangs).

### Step 4 — Core Abstraction Layer (`BasePage` + `adb.ts` + `android-os.ts`)

- **`BasePage`**: Shared primitives (`scrollToText`, `hideKeyboardIfVisible`, `goBack`) inherited by all 17 Page Objects.
- **`adb.ts`**: Wraps ADB safely with `resolveAdbSerial()` (solving the mismatch where `mobilecli` reports `device.id = "Pixel_10"` while `adb -s` requires `"emulator-5554"`), plus `grantNookPermissions`, `resetNookAppState`, `pushTestFixtures`, `clearAdbLogcat`, `captureAdbLogcat`, and `triggerEmulatorFingerprint`.
- **`android-os.ts`**: Encapsulates Android system dialogs (runtime permission prompts, Android 13–17 Photo Picker, uCrop, DocumentsUI SAF file browser, Share Sheet dismissal).

### Step 5 — Page Object Model (17 POMs Covering All 16 Screens)

Inspected the actual React Native JSX across every screen of **Nook v2.2.13** (`877e091`) to map exact visible labels, placeholders, and modal actions into 17 clean classes:

- **Core:** `LockPage`, `HomePage`, `SettingsPage`, `ArchivePage`, `TrashPage`
- **12 Feature Modules:** `StickyNotesPage`, `JournalPage`, `FitnessPage`, `TasksPage`, `CalendarPage`, `DocumentsPage`, `VaultPage`, `TravelPage`, `WhoAmIPage`, `FavoritesPage`, `ContactsPage`, `AutomotivePage`

### Step 6 — Custom Fixture Injection & Auto-Observability (`nook-test.ts`)

Extended `@mobilewright/test` via `base.extend<NookFixtures>()`:

- Injects all 17 POMs + `osPicker` directly into every `test(async ({ lockPage, homePage, ... }) => {})`.
- Registers a `screen.on('dialog', ...)` listener to auto-dismiss transient Android emulator `"System UI isn't responding"` ANR dialogs.
- Registers an **`{ auto: true }` fixture `logcatDiagnostics`**: clears logcat before every test, and on failure automatically filters Android/React Native crash logs and attaches `android-logcat.txt` to the HTML report.

### Step 7 — Dynamic Test Data Factory (`tests/data/factory.ts`)

Replaced hardcoded strings with `TestDataFactory` (generating run-scoped tokens like `STK-9K2A1`, `TRV-9K2A2`, plus dynamic `futureDateDDMMYYYY(10)` dates). This guarantees:

- Re-running tests locally never collides with leftover SQLite records.
- Parallel CI shards never interfere with each other.

### Step 8 — Complete 11-Spec Test Suite (36 Tests, 100% UI & Regression Coverage)

Organized specs sequentially from P0 Login through OS-level integrations, tagged with `@smoke`, `@regression`, `@security`, `@os-picker`, `@p0`/`@p1`/`@p2`:

1. `01-login-auth.spec.ts` — Fresh PIN setup, `FLAG_SECURE` disable, wrong PIN, valid unlock, Home `Today at a Glance`, `Scratchpad`, Home Edit mode (`Reset`), Quick-jump pills, `Lock Now`.
2. `02-sticky-notes.spec.ts` — Sticky-only board (`v2.2.10`), expanded colors (`v2.2.13`), CRUD, search, `Make Full Note` check, Archive toggle, swipe Trash + `UNDO`.
3. `03-journal-reader-edit.spec.ts` — Option 3 Styled Reader vs Edit Mode (`REG-06`), `H2`/checkbox/bullet/quote/divider, interactive checkbox in Reader View, `🔗 Anchor`, `🕒 Time`, `📓 Link Journal`, Custom Moods, filter & search.
4. `04-fitness-full.spec.ts` — Future dates 7-day strip (`REG-03`), Body Metrics + BMI, Daily Plan (AM/PM toggles & additions), Water increment/decrement, collapsed-by-default Weight Training (`v2.2.6–v2.2.7`), Mandatory Supplements + Food Logos (`v2.2.6–v2.2.8`), Customize modal.
5. `05-calendar-tasks.spec.ts` — Tasks CRUD/edit/complete/`Completed` filter, Calendar month nav, legends (`Birthdays`, `Tamil Festivals`, `Tasks`, `Fitness`), quick `+ Task`, daily recurring task single-day checkoff (`REG-01`).
6. `06-documents-vault.spec.ts` — IDs, Insurance, Banking credit card (masked CVV → eye icon reveal), Banking Account (`IFSC`/`UPI`), Custom Document Type, Photo Vault album + secondary 6-digit Vault PIN lock/unlock/disable.
7. `07-travel-packing.spec.ts` — Unlimited 7+ belongings (`REG-02`), check & `Reset`, Custom Category, Trip Notes, Places to Visit (visited toggle), Itinerary.
8. `08-personal-hub-modules.spec.ts` — `Who Am I?`, `My Favorites`, `Contacts` (CRUD/edit/search), `Automotive` (add vehicle, edit odometer, Fuel/Service/Expense logs, Home `Renew Insurance` / `Service in n days` alerts `v2.2.5`, left-swipe vehicle delete `v2.2.13`).
9. `09-settings-archive-trash.spec.ts` — Mobile-only offline verification (`v2.2.11`), Greeting Name, Dark Mode & Palettes, full Change Vault PIN round-trip (`123456 → 246810 → 123456`), Custom Icon Library, Backup modals, Archive (`Unarchive` & `Archive → Trash`), Trash (`Restore`, `Delete Forever`, `Empty Trash` `v2.2.11` fix).
10. `10-mobile-edge-security.spec.ts` — Cold process kill & relaunch persistence, Tamil Unicode (`வணக்கம்`) + Emoji + long-text AES-256 round-trip, Immediate Auto-Lock on Android `HOME`, 5× wrong PIN lockout cooldown timer.
11. `11-os-pickers-backup-e2e.spec.ts` — Custom Icon Library OS Photo Picker (`REG-07` → verified in Fitness/Travel/Favorites), Vault OS photo import & lightbox rename, Journal & Documents PDF attachment (`sample-doc.pdf`), `.phub` Backup password validation + export/restore SAF (`REG-08`), emulator Fingerprint touch (`adb emu finger touch 1`).

### Step 9 — Docker Containerization

- **`Dockerfile`:** `node:24-bookworm-slim` + `android-tools-adb`, deterministic `npm ci`, runs `npx tsc --noEmit` during image build so broken TypeScript can never ship.
- **`scripts/docker-entrypoint.sh`:** Checks `MOBILENEXT_API_KEY` (cloud mode) vs local/wireless/host ADB, optionally installs `app-release.apk`, grants permissions, pushes fixtures, and runs the test command.
- **`docker-compose.yml`:** Provides `nook-tests` (bridges Mac host ADB via `host.docker.internal:5037`), `--profile cloud`, and `--profile lint`, mounting `test-results/` and `mobilewright-report/` directly to host.

### Step 10 — Enterprise GitHub Actions CI/CD & Quality Gates

- **`.github/workflows/mobilewright.yml`:**
  1. `lint-and-typecheck`: ESLint + Prettier check + `tsc --noEmit` + test discovery.
  2. `docker-build`: Verifies `Dockerfile` with Docker Buildx cache.
  3. `android-emulator-e2e`: **3-way parallel matrix sharding** (`--shard=1/3..3/3`) on free KVM `ubuntu-latest` runners (`@smoke` on PRs, full suite on `main` & nightly `02:00 UTC` cron).
  4. `merge-emulator-reports`: Downloads all shard blobs, runs `npx mobilewright merge-reports --reporter=html`, publishes **JUnit PR Test Summary** via `dorny/test-reporter@v1`, uploads unified HTML report.
  5. `mobilenext-cloud-e2e`: Runs on Mobile Next Cloud real devices when `MOBILENEXT_API_KEY` secret is configured (with fork/Dependabot secret protection).
- **`.github/dependabot.yml`:** Weekly automated PRs for npm & GitHub Actions security updates.

---

## 4. Key Mechanisms, Patterns & Real Android Challenges Solved

| Mechanism / Concept                              | Why We Used It                                                                                                                                                                                                                   | Where It Lives                                            |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **Page Object Model (POM) + `BasePage`**         | Separates UI locators from business assertions; changing one label updates 1 file instead of 36 tests                                                                                                                            | `tests/pages/*.ts`                                        |
| **Fixture Dependency Injection (`base.extend`)** | Zero boilerplate in specs, automatic teardown, clean scoping                                                                                                                                                                     | `tests/helpers/nook-test.ts`                              |
| **Auto-Fixtures (`{ auto: true }`)**             | Runs `logcatDiagnostics` automatically for every test without specs opting in                                                                                                                                                    | `tests/helpers/nook-test.ts`                              |
| **Idempotent Auth (`ensureUnlocked`)**           | Uses `expect.poll()` to detect fresh setup vs launch screen vs PIN pad vs already unlocked so any spec or shard can run standalone                                                                                               | `tests/pages/LockPage.ts`                                 |
| **Secret Masking (`{ mask: true }`)**            | Prevents PINs and backup passwords from leaking into Playwright/MobileWright step titles & CI reports                                                                                                                            | `tests/pages/SettingsPage.ts`                             |
| **`FLAG_SECURE` Handling**                       | Nook enables Android `FLAG_SECURE` by default (which causes black screenshots). Test 1 disables `Block Screenshots & Recents` so failure screenshots are crisp                                                                   | `tests/specs/01-login-auth.spec.ts`                       |
| **Reduce Motion vs `uiautomator` Idle Bug**      | React Native's `Animated.loop(..., useNativeDriver: true)` ignores Android's `animator_duration_scale=0`, stalling `uiautomator dump` for 10–28s. Honoring `AccessibilityInfo.isReduceMotionEnabled()` fixes idle dumps to `<1s` | `nook/src/hooks/useReduceMotion.ts` (when applied to APK) |
| **ADB Serial Normalization**                     | `mobilecli` identifies devices by AVD name (`Pixel_10`), while `adb -s` requires serial (`emulator-5554`). `resolveAdbSerial()` bridges both cleanly                                                                             | `tests/helpers/adb.ts`                                    |
| **Test Data Factory**                            | Eliminates stateful collisions on shared mobile SQLite databases                                                                                                                                                                 | `tests/data/factory.ts`                                   |
| **Blob Reporter + Sharded Merge**                | Splits 36 mobile tests across 3 parallel CI emulators and stitches them back into 1 unified HTML report                                                                                                                          | `mobilewright.config.ts` & `mobilewright.yml`             |
| **Tag-Based Test Pyramids**                      | Fast `@smoke` (10 tests) on PRs; full `@regression` + `@security` + `@os-picker` (36 tests) on `main` & nightly cron                                                                                                             | `tests/specs/*.spec.ts`                                   |

---

## 5. Tomorrow's Emulator Runbook (Quick Checklist)

1. **Boot your emulator** (or plug in a physical Android phone via USB):
   ```bash
   ~/Library/Android/sdk/emulator/emulator -avd Pixel_10
   ```
2. **Verify device & install the latest Nook APK:**
   ```bash
   adb devices -l
   adb install -r /Users/nirmal-macbook/.gemini/antigravity/scratch/nook/android/app/build/outputs/apk/release/app-release.apk
   ```
3. **Run MobileWright doctor:**
   ```bash
   cd /Users/nirmal-macbook/.gemini/antigravity/scratch/nook-mobilewright
   npm run doctor
   ```
4. **Start with Login & Smoke first, then run the full suite:**
   ```bash
   npm run test:login     # Verify PIN setup, lock/unlock, FLAG_SECURE disable
   npm run test:smoke     # Fast 10-test smoke pass across core modules
   npm test               # Full 36-test suite (01 -> 11)
   ```
5. **Inspect results (screenshots, accessibility `viewTree`, and `android-logcat.txt` on any failure):**
   ```bash
   npm run report
   ```

> **Reminder:** If you see `ERROR: could not get idle state` / slow dumps on the emulator, check that Nook's `Animated.loop` components (`NookTargetLogo` & `MinimalistAnimations`) honor `AccessibilityInfo.isReduceMotionEnabled()`, or run against a physical Android phone via USB (`NOOK_DEVICE_TYPE=real npm test`) or Mobile Next Cloud (`MOBILENEXT_API_KEY=<key> npm test`).
