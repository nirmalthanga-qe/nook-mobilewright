# nook-mobilewright

Enterprise-grade **MobileWright** TypeScript end-to-end test automation suite (Page Object Model) for **Nook** (`com.personalhub.app`, updated through **v2.2.13**).

## Suite Coverage (36 Tests / 11 Specs / 17 Page Objects + Android OS Picker Helper)

- `01-login-auth.spec.ts` (`@smoke`, `@p0`, `@auth`) — Fresh 6-digit PIN setup, `FLAG_SECURE` disable, wrong PIN rejection, valid unlock, Home `Today at a Glance`, `Scratchpad`, 12-module launcher, `More` sheet, `Lock Now`
- `02-sticky-notes.spec.ts` (`@smoke`, `@regression`, `@p1`) — Sticky Notes-only board (`v2.2.10` / `v2.2.13`), CRUD, search, swipe Trash + `UNDO`
- `03-journal-reader-edit.spec.ts` (`@smoke`, `@regression`, `@p1`) — Styled Reader View vs Edit Mode (`REG-06`), `H2`/checkbox/bullet/quote/divider blocks, hyperlinks, Custom Moods
- `04-fitness-full.spec.ts` (`@smoke`, `@regression`, `@p1`) — Future dates 7-day strip (`REG-03`), Body Metrics + BMI, Daily Workout Plan, Water Intake, collapsed-by-default Weight Training (`v2.2.6`–`v2.2.7`), Mandatory Supplements + Food Logos (`v2.2.6`–`v2.2.8`), Customize modal
- `05-calendar-tasks.spec.ts` (`@smoke`, `@regression`, `@p1`) — Tasks CRUD/priorities/filters, Calendar legends (`Birthdays`, `Tamil Festivals`, `Tasks`, `Fitness`), daily recurring task single-day checkoff (`REG-01`)
- `06-documents-vault.spec.ts` (`@regression`, `@p1`) — IDs, Insurance, Banking (masked CVV), Custom Document Types, Photo Vault album creation
- `07-travel-packing.spec.ts` (`@regression`, `@p2`) — Unlimited packing items >6 (`REG-02`), Reset, Custom Categories, Trip Notes, Places to Visit & Itinerary
- `08-personal-hub-modules.spec.ts` (`@regression`, `@p2`) — `Who Am I?`, `My Favorites`, `Contacts`, `Automotive` (vehicle + Fuel/Service logs + Home `Renew Insurance` / `Service in n days` alerts + left-swipe vehicle delete `v2.2.13`)
- `09-settings-archive-trash.spec.ts` (`@smoke`, `@regression`, `@p1`) — Settings (mobile-only offline verification `v2.2.11`, Dark Mode, Palettes, Change PIN, Custom Icon Library, `.phub` Backup modals), Archive (`Unarchive`), Trash (`Restore`, `Delete Forever`, `Empty Trash` `v2.2.11` fix)
- `10-mobile-edge-security.spec.ts` (`@security`, `@regression`, `@edge`) — Cold process kill & relaunch persistence, Tamil Unicode/Emoji & long-text AES-256 round-trip, Immediate Auto-Lock on Android `HOME`, 5× wrong PIN lockout cooldown timer
- `11-os-pickers-backup-e2e.spec.ts` (`@os-picker`, `@regression`, `@e2e`) — Custom Icon Library OS Photo Picker (`REG-07` → verified in Fitness, Travel & Favorites), Photo Vault OS gallery import & lightbox caption rename, Journal & Documents PDF attachment (`sample-doc.pdf`), `.phub` Backup password validation + export/restore SAF flow (`REG-08`), Emulator Fingerprint unlock (`adb emu finger touch`)

## Enterprise QA Capabilities

- **Dynamic Test Data Factory** (`tests/data/factory.ts`) — collision-free run-scoped tokens for parallel shards and repeated runs.
- **Automatic Failure Observability** (`tests/helpers/nook-test.ts`) — attaches filtered `android-logcat.txt` crash/React Native logs alongside failure screenshots and `viewTree` accessibility snapshots.
- **Suite Tagging** — run fast `@smoke` PR gates, full `@regression`, or targeted `@security` runs.
- **Code Quality Gates** — strict TypeScript (`tsc --noEmit`), ESLint (`eslint.config.mjs`), Prettier, and weekly Dependabot updates.

---

## 1. Local Execution (macOS / Linux)

```bash
npm install
npx mobilewright doctor

# Run all 28 tests sequentially (01 -> 10)
npm test

# Run by tag
npm run test:smoke       # Fast PR smoke subset
npm run test:regression  # Full regression suite
npm run test:security    # Cold restart, Unicode, Auto-Lock & 5x PIN lockout

# Run a single module spec
npm run test:login
npm run test:fitness

# Run against a USB-connected physical Android phone
NOOK_DEVICE_TYPE=real npm test

# Static quality gates
npm run lint
npm run format:check
npm run typecheck

# View HTML report
npm run report
```

---

## 2. Docker Execution

On macOS, expose the host ADB server on TCP port `5037` in one terminal:

```bash
adb kill-server && adb -a -P 5037 nodaemon server
```

Then build and run inside Docker:

```bash
npm run docker:build
npm run docker:test

# Or against Mobile Next Cloud real devices
MOBILENEXT_API_KEY=<your-key> npm run docker:cloud
```

---

## 3. GitHub Actions CI/CD

Workflow: [.github/workflows/mobilewright.yml](.github/workflows/mobilewright.yml)

| Job                      | Trigger                                           | What It Does                                                                                                                                        |
| ------------------------ | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lint-and-typecheck`     | Every push / PR / cron                            | ESLint, Prettier check, `tsc --noEmit`, `mobilewright test --list`                                                                                  |
| `docker-build`           | Every push / PR / cron                            | Verifies `Dockerfile` builds cleanly with Buildx cache                                                                                              |
| `android-emulator-e2e`   | Push / PR / nightly cron (`02:00 UTC`) / dispatch | **3-way parallel matrix sharding** (`--shard=1/3..3/3`) on free KVM API 34 emulators (`@smoke` on PRs, full suite on `main`/nightly)                |
| `merge-emulator-reports` | After emulator shards                             | Merges blob reports via `npx mobilewright merge-reports`, publishes **JUnit PR Check summary** (`dorny/test-reporter`), uploads unified HTML report |
| `mobilenext-cloud-e2e`   | `main` / nightly / dispatch (`cloud`)             | Runs on Mobile Next Cloud real devices when `MOBILENEXT_API_KEY` secret is set                                                                      |

### Repository Secrets

- `NOOK_APK_URL` _(optional)_ — Direct download URL for `app-release.apk` (or place at `apks/app-release.apk`).
- `MOBILENEXT_API_KEY` _(optional)_ — Enables the Mobile Next Cloud real-device job (`mobilenext.ai`).
- `NOOK_TEST_PIN` _(optional)_ — Defaults to `123456`.
