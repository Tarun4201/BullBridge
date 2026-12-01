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

## 6. Submitting a Pull Request

Before pushing your branch:
1. Run TypeScript check:
   ```bash
   npx tsc --noEmit
   ```
2. Test your changes on **Android** (Emulator or Expo Go) in **both Dark and Light themes** if touching UI.
3. Keep your diff focused strictly on the linked issue's **Owned Files**.
4. Open a PR against `Tarun4201/BullBridge:main`, fill out the Pull Request template completely, include `Closes #<issue-number>`, and attach **before/after screenshots** for UI changes.

Thank you for helping build BullBridge!
