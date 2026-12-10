# Contributing to BullBridge

Welcome, and thank you for contributing to **BullBridge**! Whether this is your very first open-source pull request or you are a seasoned React Native / FastAPI engineer, this guide will help you get started smoothly without stepping on other contributors' work.

---

## 1. Before You Start: Read These Guardrails

1. **SEBI & Educational Compliance (Mandatory)**
   - BullBridge is an **educational stock-intelligence platform**, not a SEBI-registered investment advisor.
   - AI outputs must display directional signals (`BULLISH`, `BEARISH`, `NEUTRAL`) and educational context — **never** `"BUY"` or `"SELL"` financial advice.
2. **Never Commit Secrets or Machine-Specific Paths**
   - Never commit `.env`, API tokens, Google OAuth secrets, `*.jks` / `*.keystore` signing files, or personal local paths (e.g. `/Users/<name>/...`).
3. **Follow the Code of Conduct**
   - All participation is governed by our [Code of Conduct](./CODE_OF_CONDUCT.md).

---

## 2. Finding an Issue (Beginner-Friendly!)

If you are new to open source or this codebase:
1. Browse issues labeled [`good first issue`](https://github.com/Tarun4201/BullBridge/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) and `status:ready`.
2. Check the **Milestone** roadmap (`M1` through `M9`) at [Milestones](https://github.com/Tarun4201/BullBridge/milestones):
   - Avoid issues marked `status:blocked` until their listed dependency issue lands.
   - Read the **"Owned Files (Collision Avoidance)"** section in the issue description. **Only modify the files listed for your issue** (unless discussed with a maintainer) so parallel contributors never get merge conflicts.
3. Comment on the issue (e.g., *"I'd like to work on this!"*) so it can be assigned and marked `status:in-progress`.

### Label Guide
- **Type**: `type:bug`, `type:feature`, `type:enhancement`, `type:refactor`, `type:security`, `type:docs`, `type:chore`
- **Area**: `area:frontend`, `area:ui`, `area:api`, `area:backend`, `area:cli`
- **Priority**: `priority:critical`, `priority:high`, `priority:medium`, `priority:low`
- **Status**: `status:ready` (open to claim), `status:in-progress`, `status:blocked`, `status:needs-info`

---

## 3. Local Development Setup

### Prerequisites
- **Node.js** `>= 20` and **npm**
- **Git**
- **Expo Go** app on your Android/iOS phone, **or** **Android Studio** with an Android Emulator

### Step-by-Step Setup
1. **Fork** `Tarun4201/BullBridge` on GitHub, then clone your fork:
   ```bash
   git clone https://github.com/<your-username>/BullBridge.git
   cd BullBridge
   ```
2. **Add upstream remote** so you can stay synced:
   ```bash
   git remote add upstream https://github.com/Tarun4201/BullBridge.git
   ```
3. **Install dependencies**:
   ```bash
   npm install
   ```
4. **Start the Expo dev server**:
   ```bash
   npx expo start
   ```
   - Press `a` to open on Android Emulator, or scan the QR code with **Expo Go**.

---

## 4. Branching & Commit Conventions

1. Always branch off an up-to-date `main`:
   ```bash
   git checkout main
   git pull upstream main
   git checkout -b fix/issue-11-legal-headers
   ```
2. Use clear branch prefixes:
   - `feat/issue-<num>-<short-slug>` — new features or enhancements
   - `fix/issue-<num>-<short-slug>` — bug fixes
   - `docs/issue-<num>-<short-slug>` — documentation updates
   - `refactor/issue-<num>-<short-slug>` — code restructuring
   - `chore/issue-<num>-<short-slug>` — tooling, CI, dependencies
3. Write clear commit messages (Conventional Commits recommended):
   - `fix: show navigation header back button on legal screens (#11)`
   - `feat: persist watchlist tickers per user in AsyncStorage (#6)`

---

## 5. Project Architecture Overview

- `app/` — Expo Router screens (`(auth)/`, `(tabs)/`, `stock/[ticker].tsx`, `legal/`)
- `components/` — Reusable UI (`ui/`, `charts/`, `reasoning/`)
- `constants/` — Theme palettes, typography/spacing, NSE symbols, mock baseline data
- `hooks/` — Custom hooks (`useReasoning.ts`)
- `services/` — Market data, health checks, and reasoning services
- `stores/` — Zustand state stores (`authStore.ts`, `stockStore.ts`, `watchlistStore.ts`)
- `theme/` — Light/Dark `ThemeProvider`
- `types/` — Shared TypeScript interfaces
- `utils/` — Pure helpers (`predictionGenerator.ts`, `stockInsights.ts`, `permissionHandler.ts`)

---

## 6. Submitting a Pull Request & Mandatory CI/CD Workflow

Every change to `main` must go through a Pull Request. Direct pushes, force pushes, and branch deletions on `main` are blocked by GitHub branch protection.

### Local Checks Before Pushing
1. Run all static quality and unit/integration checks locally:
   ```bash
   npm run typecheck
   npm run lint
   npm run test:coverage
   npx expo install --check
   ```
2. Test your changes on **Android** (Emulator or Expo Go) in **both Dark and Light themes** if touching UI.
3. Keep your diff focused strictly on the linked issue's **Owned Files**.
4. Open a PR against `Tarun4201/BullBridge:main`, fill out the Pull Request template completely, include `Closes #<issue-number>`, and attach **before/after screenshots** for UI changes.

### What Happens When You Open a PR
GitHub Actions automatically runs the BullBridge CI/CD workflows—no repository secrets are required, so PRs from forks run the full pipeline:

1. **`BullBridge CI` (`.github/workflows/ci.yml`)**
   - **`detect-changes`**: Inspects changed files on PRs. Docs-only (`*.md`) or `engine/`-only PRs skip the ~16-minute Android emulator job (`skipped` is permitted by `required-gate` only when intentionally filtered), whereas **every `push` to `main`** and every PR touching app/native/E2E files runs the full suite.
   - **`quality-checks`**: `npm ci`, `npx expo install --check`, `npx --yes expo-doctor`, `npm run typecheck`, `npm run lint` (`0` TypeScript/ESLint errors required).
   - **`unit-integration-tests`**: Jest + `jest-expo` + React Native Testing Library (`npm run test:coverage -- --runInBand`), enforcing [jest.config.js](./jest.config.js) thresholds (`70%` global lines/functions/statements, `55%` branches; `80%`/`65%` in `services/` & `stores/`; `85%`/`70%` in `utils/`), uploading `test-coverage-report`.
   - **`android-build-and-emulator`**: `expo prebuild --platform android`, `./gradlew assembleDebug`, Android API 34 emulator boot, APK installation, `.maestro/smoke-flow.yaml` runtime smoke tests under `EXPO_PUBLIC_E2E_MODE=1`, and `adb logcat` crash scan (fails on any `FATAL EXCEPTION` or `AndroidRuntime: FATAL`), uploading `android-e2e-artifacts`.
   - **`required-gate` (`BullBridge CI / required-gate`)**: Ruleset-required aggregator; fails if any required job fails, is cancelled, or is skipped unexpectedly.
2. **`Repository Safety & Hygiene` (`.github/workflows/repo-safety.yml`)**
   - **`Secret & Sensitive File Guard`** *(Ruleset-required)*: Blocks committed `.env` (except `.env.example`), keystores, APKs/AABs, Firebase configs, SQLite `.db`/`.sqlite*` files, private keys, leaked token patterns (`ghp_`, `ExponentPushToken[...]`), hardcoded machine paths (`/Users/...`, `C:\Users\...`), and newly added `"BUY"`/`"SELL"` recommendation literals in non-test source files.
   - **`Dependency Security Review`**: Fails PRs introducing dependencies with severity `high` or above.
3. **`BullBridge Engine CI` (`.github/workflows/engine-ci.yml`)** *(for `engine/**` & `scripts/install-engine.*`)*
   - Runs Python `3.10` & `3.12` `ruff check`, `ruff format --check`, `mypy` (when configured), `pytest` (offline with sockets disabled when `pytest-socket` is installed), and installer syntax checks.
4. **`Docs Link & Hygiene Check` (`.github/workflows/docs-check.yml`)**, **`PR Hygiene Check` (`.github/workflows/pr-hygiene.yml`)**, and **`PR Auto-Labeler` (`.github/workflows/pr-labeler.yml`)**
   - Validates relative links across tracked Markdown files, checks for `Closes #<issue>` in PR descriptions, and auto-applies `area:*` labels from changed file paths.

### Rules for Contributors & Autonomous Agents
- **Only pick `status:ready` issues**: Never start a `status:blocked` issue until all listed `Blocked by #N` issues are closed (closing an issue automatically triggers `.github/workflows/issue-unblocker.yml` to promote newly unblocked issues).
- **Zero live network calls in tests/E2E**: App UI tests and Maestro E2E runs must work deterministically via `EXPO_PUBLIC_E2E_MODE=1` (`services/e2eFixtures.ts`), and Python `engine/` tests must mock external Yahoo/NSE HTTP calls with saved fixtures.
- **Stay within `Owned Files`**: Do not modify files outside your linked issue's `Owned Files (Collision Avoidance)` section.

### Debugging CI Failures
- **Test / Coverage failures**: Run `npm run test:coverage` locally or download the `test-coverage-report` artifact from the GitHub Actions run summary.
- **Android Build / Emulator failures**: Download `android-e2e-artifacts` from the failed workflow run to inspect `metro.log`, `logcat.txt`, and `maestro-debug/` failure screenshots.
- **Running Maestro locally**:
  ```bash
  EXPO_PUBLIC_E2E_MODE=1 npx expo prebuild --platform android --no-install
  cd android && EXPO_PUBLIC_E2E_MODE=1 ./gradlew assembleDebug --no-daemon && cd ..
  adb reverse tcp:8081 tcp:8081
  EXPO_PUBLIC_E2E_MODE=1 npx expo start --port 8081
  adb install -r android/app/build/outputs/apk/debug/app-debug.apk
  maestro test .maestro/smoke-flow.yaml
  ```
  *(Note: `EXPO_PUBLIC_E2E_MODE=1` enables isolated test fixtures in `services/e2eFixtures.ts` for deterministic emulator runs and is never enabled by default.)*

### Review, Approval & Squash Merging
- **Human Review Required**: Passing CI is necessary but does **not** replace human review.
- **Independent Approval**: Main branch protection requires at least **1 approving review from someone other than the PR author** (GitHub does not permit PR authors to approve their own PRs — when the repository owner opens a PR, an independent collaborator review is required).
- **Strict Merge Rules**: Stale approvals are dismissed on new commits, all review threads must be resolved, the PR branch must be up to date with `main`, linear history is enforced, and only **manual squash merging** is enabled.
- **Post-Merge Verification**: Every squash-merged commit on `main` re-runs `BullBridge CI` automatically. No automatic APK/AAB release or Play Store publishing is enabled.

Thank you for helping build BullBridge!
