# BullBridge

**BullBridge** is an open-source, AI-assisted Indian stock market intelligence and portfolio analytics mobile application built with **React Native**, **Expo (SDK 55)**, **Expo Router**, and **TypeScript**. Designed primarily for Android with cross-platform support for iOS and Web, BullBridge combines live NSE/BSE market tracking, interactive TradingView charting, multi-model directional forecasts, and structured multi-factor technical reasoning in a clean Dark/Light themed interface.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Features](#features)
3. [Architecture and Data Flow](#architecture-and-data-flow)
4. [Technology Stack](#technology-stack)
5. [Project Structure](#project-structure)
6. [Prerequisites](#prerequisites)
7. [Android Studio Setup (macOS)](#android-studio-setup-macos)
8. [Android Studio Setup (Windows)](#android-studio-setup-windows)
9. [Installation and Running the App](#installation-and-running-the-app)
10. [Troubleshooting Android Builds](#troubleshooting-android-builds)
11. [Contributing and Open-Source Governance](#contributing-and-open-source-governance)
12. [License and Regulatory Disclaimer](#license-and-regulatory-disclaimer)

---

## Project Overview

BullBridge bridges traditional Indian equity market metrics with machine-learning-inspired analytical tooling for educational exploration:

- **Target Markets**: Indian equities listed on the National Stock Exchange (`.NS`) and Bombay Stock Exchange (`.BO`), along with major benchmark indices (`NIFTY 50`, `SENSEX`, and `NIFTY Bank`).
- **Dual-Mode Data Pipeline**: Fetches live quotes, OHLCV candles, screeners, and news directly from public Yahoo Finance endpoints with automatic fallback support and optional integration with a companion FastAPI ML backend.
- **Educational Compliance Boundary**: Model outputs strictly express directional bias (`BULLISH` / `BEARISH`) and educational risk context rather than actionable brokerage execution.

---

## Features

- **Home Market Dashboard (`app/(tabs)/index.tsx`)**
  - Animated index ticker bar (`NIFTY 50`, `SENSEX`, `NIFTY Bank`) built with React Native Reanimated.
  - Interactive 30-day SVG trend chart (`SimpleLineChart`) toggling between `NIFTY 50` and `BANK NIFTY`.
  - Market news carousel (`NewsCarousel`) filtered for Indian equity market relevance.
  - Live Market Trends tabs for Top Gainers, Top Losers, and Most Active NSE/BSE stocks with pull-to-refresh and 60-second refresh intervals.
  - Quick Market Basics reference cards and AI model overview.

- **Comprehensive Stock Search (`app/(tabs)/search.tsx`)**
  - Debounced auto-suggest search across NSE (`.NS`) and BSE (`.BO`) equities.
  - Persistent recent search chips and trending stock discovery.

- **Watchlist (`app/(tabs)/watchlist.tsx`)**
  - Save and monitor selected Indian stocks with live price updates on screen focus.

- **Detailed Stock Analytics (`app/stock/[ticker].tsx`)**
  - Embedded interactive candlestick chart via `TradingViewWidget` (WebView) for equities and `SimpleLineChart` for indices, with timeframe selection (`1D`, `1W`, `1M`, `3M`, `6M`, `1Y`, `5Y`).
  - Fundamental metrics grid: Open, Previous Close, Day Range, 52-Week Range, Market Cap, P/E Ratio, P/B Ratio, EPS, Volume, and Dividend Yield.
  - **AI Predictions Panel**: T+1 directional outlook (`BULLISH` / `BEARISH`), target price, confidence bar, historical accuracy, and factor tags across three models (`LSTM`, `XGBoost`, and `Ensemble`).
  - **Multi-Factor AI Reasoning Panel (`components/reasoning/ReasoningPanel.tsx`)**: Isolated via `ReasoningErrorBoundary` and `useReasoning`, evaluating Price Trend, Volatility, Recent Movement, AI Prediction Consensus, and Valuation with timeout protection.
  - Company Profile (About & History), Pros & Cons breakdown, Sector Peer Comparison table, Yearly Profit & Loss table, Shareholding Pattern breakdown, and Stock-Specific News.

- **Authentication, Profile & Legal (`app/(auth)/`, `app/(tabs)/profile.tsx`, `app/legal/`)**
  - Email/Password sign-up and sign-in, plus Google OAuth flow (`expo-auth-session` + `expo-web-browser`).
  - Dynamic Dark and Light theme switching (`ThemeProvider`), experience level selection (`Beginner`, `Intermediate`, `Advanced`), and sector interest preferences.
  - First-launch Risk Disclaimer modal (`DisclaimerModal`) and dedicated Privacy Policy, Terms of Service, and SEBI Disclaimer screens.

---

## Architecture and Data Flow

- **Routing**: File-based navigation using **Expo Router** (`app/_layout.tsx` -> `(auth)`, `(tabs)`, `stock/[ticker]`, `legal/*`).
- **State Management**: **Zustand** stores (`authStore.ts`, `stockStore.ts`, `watchlistStore.ts`) with `AsyncStorage` persistence for user sessions, cached market snapshots, and recent searches.
- **API & Health Layer (`services/api.ts`, `services/apiHealth.ts`)**:
  - Queries Yahoo Finance `v7/finance/quote`, `v8/finance/chart`, `v1/finance/screener`, and `v1/finance/search` endpoints with `AbortController` timeouts, staggered batching, and 60-second in-memory caching across `NIFTY_500_SYMBOLS`.
  - Probes an optional FastAPI backend (`/api/health`) with a 30-second cached health check (`checkBackendHealth`). When healthy, `PredictionAPI`, `NewsAPI.getByTicker`, and `ReasoningService` query the backend; when unreachable, the app falls back transparently to local Yahoo Finance data and client-side computation (`utils/predictionGenerator.ts`, `services/reasoningService.ts`).

---

## Technology Stack

| Layer | Technology | Version |
| :--- | :--- | :--- |
| Framework | React Native / Expo | `0.83.4` / `~55.0.32` |
| UI Runtime | React | `19.2.4` |
| Navigation | Expo Router | `~55.0.10` |
| Language | TypeScript (strict mode) | `~5.9.2` |
| State Management | Zustand + AsyncStorage | `^5.1.0` / `2.2.0` |
| Animations & Gestures | Reanimated / Gesture Handler | `4.2.1` / `~2.30.0` |
| Charting | React Native WebView / React Native SVG | `13.16.0` / `15.15.3` |
| Auth & Browser | `expo-auth-session` / `expo-web-browser` | `~55.0.12` |
| Icons & Gradients | `@expo/vector-icons` / `expo-linear-gradient` | `^15.0.2` / `~55.0.11` |

---

## Project Structure

```text
BullBridge/
├── .github/                  # Issue forms, PR template, CODEOWNERS, Dependabot, safety workflows
├── app/                      # Expo Router screens and layouts
│   ├── (auth)/               # Login and Sign Up screens
│   ├── (tabs)/               # Bottom tabs: Home, Search, Watchlist, Notifications, Profile
│   ├── legal/                # SEBI Disclaimer, Privacy Policy, Terms of Service
│   ├── stock/[ticker].tsx    # Stock detail analytics screen
│   ├── _layout.tsx           # Root stack navigator and disclaimer gate
│   └── index.tsx             # Auth-based entry redirect
├── assets/                   # App icons, Android adaptive icons, splash assets
├── components/
│   ├── charts/               # SimpleLineChart (SVG) and TradingViewWidget (WebView)
│   ├── reasoning/            # Collapsible ReasoningPanel UI
│   └── ui/                   # DisclaimerModal, NewsCarousel, PressableScale, Skeleton
├── constants/                # Theme colors, typography/spacing tokens, NSE symbols, mock baseline
├── hooks/                    # useReasoning hook
├── services/                 # Market data API, backend health check, reasoning engine
├── stores/                   # Zustand stores (auth, stock, watchlist)
├── theme/                    # Light/Dark ThemeProvider
├── types/                    # Shared TypeScript interfaces
├── utils/                    # Prediction generator, stock insights, permission handler
├── app.json                  # Expo app configuration
├── package.json              # Scripts and dependencies
├── tsconfig.json             # TypeScript strict configuration
├── CONTRIBUTING.md           # Contributor workflow and guidelines
├── CODE_OF_CONDUCT.md        # Community standards
├── DISCLAIMER.md             # Financial & SEBI compliance notice
├── SECURITY.md               # Vulnerability reporting & security standards
└── LICENSE                   # MIT License
```

---

## Prerequisites

Before setting up Android Studio, ensure the following tools are installed:

- **Git**
- **Node.js** `20.x` LTS or newer (and `npm`)
- **Java Development Kit (JDK) 17** (required by Android Gradle / React Native 0.83)
- **Android Studio** (for Android SDK, Platform Tools, and Android Emulator)
- Optional: **Expo Go** on a physical Android device for rapid JS-only testing

---

## Android Studio Setup (macOS)

### 1. Install Homebrew, Node.js, JDK 17, and Watchman

```bash
# Install Node.js 20+ and Watchman
brew install node@20 watchman

# Install JDK 17 (if not using Android Studio's bundled JBR)
brew install --cask temurin@17
```

Verify installations:

```bash
node -v
npm -v
java -version
```

### 2. Install Android Studio and SDK Components

1. Download and install [Android Studio](https://developer.android.com/studio) (or via Homebrew: `brew install --cask android-studio`).
2. Open **Android Studio** and complete the first-time setup wizard.
3. Open **Settings** (`Cmd + ,`) -> **Languages & Frameworks** -> **Android SDK**:
   - Under **SDK Platforms**, check **Android 15.0 (API 35)** (and optionally **Android 14.0 (API 34)**).
   - Under **SDK Tools**, check:
     - **Android SDK Build-Tools**
     - **Android SDK Command-line Tools (latest)**
     - **Android Emulator**
     - **Android SDK Platform-Tools**
   - Click **Apply** and accept all licenses to install.

### 3. Configure Environment Variables (`~/.zshrc`)

Add the Android SDK and Java paths to `~/.zshrc`:

```bash
cat << 'EOF' >> ~/.zshrc

# Android Studio & SDK
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$PATH:$ANDROID_HOME/emulator"
export PATH="$PATH:$ANDROID_HOME/platform-tools"
export PATH="$PATH:$ANDROID_HOME/cmdline-tools/latest/bin"

# JDK 17 (if using Temurin 17; or point to Android Studio JBR)
export JAVA_HOME=$(/usr/libexec/java_home -v 17)
EOF

source ~/.zshrc
```

Verify `adb` and `emulator`:

```bash
echo $ANDROID_HOME
adb --version
emulator -list-avds
```

### 4. Create and Launch an Android Virtual Device (AVD)

Via **Android Studio UI**:
- Open **Device Manager** -> **Create Virtual Device** -> select **Pixel 7** (or **Pixel 8**) -> select a system image (API 35, `arm64-v8a` on Apple Silicon or `x86_64` on Intel) -> **Finish**.

Via **CLI**:

```bash
# Accept Android SDK licenses
yes | sdkmanager --licenses

# Download system image (Apple Silicon arm64-v8a; replace with x86_64 on Intel Macs)
sdkmanager "system-images;android-35;google_apis;arm64-v8a"

# Create AVD
avdmanager create avd -n Pixel_7_API_35 -k "system-images;android-35;google_apis;arm64-v8a" -d "pixel_7"

# Start the emulator
emulator -avd Pixel_7_API_35
```

---

## Android Studio Setup (Windows)

### 1. Install Node.js, Git, and JDK 17

Run the following in **Windows PowerShell** (using `winget`):

```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
winget install EclipseAdoptium.Temurin.17.JDK
```

Restart PowerShell and verify:

```powershell
node -v
npm -v
java -version
```

### 2. Install Android Studio and SDK Components

1. Download and install [Android Studio for Windows](https://developer.android.com/studio) (or `winget install Google.AndroidStudio`).
2. Launch **Android Studio** and complete the setup wizard.
3. Open **File** -> **Settings** (`Ctrl + Alt + S`) -> **Languages & Frameworks** -> **Android SDK**:
   - Under **SDK Platforms**, select **Android 15.0 (API 35)** (or **API 34**).
   - Under **SDK Tools**, select:
     - **Android SDK Build-Tools**
     - **Android SDK Command-line Tools (latest)**
     - **Android Emulator**
     - **Android SDK Platform-Tools**
     - Note: On AMD/Intel CPUs, ensure **Android Emulator hypervisor driver** or Windows Hypervisor Platform is enabled for hardware acceleration.
   - Click **Apply** to download and install.

### 3. Configure Environment Variables (PowerShell)

Run the following in **PowerShell** to permanently set `ANDROID_HOME`, `JAVA_HOME`, and `PATH` for your user account:

```powershell
$androidSdk = "$env:LOCALAPPDATA\Android\Sdk"
[Environment]::SetEnvironmentVariable("ANDROID_HOME", $androidSdk, "User")

# Set JAVA_HOME to Android Studio's bundled JBR or Temurin 17
$javaHome = "C:\Program Files\Android\Android Studio\jbr"
if (-not (Test-Path $javaHome)) {
    $javaHome = (Get-ChildItem "C:\Program Files\Eclipse Adoptium\jdk-17*" | Select-Object -First 1).FullName
}
[Environment]::SetEnvironmentVariable("JAVA_HOME", $javaHome, "User")

# Append Android SDK tools to User PATH
$currentPath = [Environment]::GetEnvironmentVariable("PATH", "User")
$pathsToAdd = @(
    "$androidSdk\platform-tools",
    "$androidSdk\emulator",
    "$androidSdk\cmdline-tools\latest\bin"
)
foreach ($p in $pathsToAdd) {
    if ($currentPath -notlike "*$p*") {
        $currentPath = "$currentPath;$p"
    }
}
[Environment]::SetEnvironmentVariable("PATH", $currentPath, "User")
```

**Close and reopen PowerShell**, then verify:

```powershell
echo $env:ANDROID_HOME
echo $env:JAVA_HOME
adb --version
emulator -list-avds
```

### 4. Create and Launch an Android Virtual Device (AVD)

Via **Android Studio UI**:
- Open **Device Manager** -> **Create Virtual Device** -> select **Pixel 7** -> choose **API 35 (`x86_64`)** -> **Finish**.

Via **PowerShell**:

```powershell
sdkmanager --licenses
sdkmanager "system-images;android-35;google_apis;x86_64"
avdmanager create avd -n Pixel_7_API_35 -k "system-images;android-35;google_apis;x86_64" -d "pixel_7"

# Start the emulator
emulator -avd Pixel_7_API_35
```

---

## Installation and Running the App

### 1. Clone and Install Dependencies

**macOS / Linux / Windows PowerShell:**

```bash
git clone https://github.com/Tarun4201/BullBridge.git
cd BullBridge
npm install
```

### 2. Option A — Run on Android Emulator via Expo Go

1. Start your AVD (`emulator -avd Pixel_7_API_35`) or launch it from Android Studio Device Manager.
2. Start the Metro bundler and open on Android:

```bash
npx expo start --android
```

Or start the bundler and press `a` in the terminal:

```bash
npx expo start
```

### 3. Option B — Run Native Android Build (`expo run:android`)

Use this when testing native modules, custom icons/splash screens, or building a standalone debug APK locally:

```bash
# Generate native android/ project files (if needed) and compile + install onto emulator/device
npx expo run:android
```

To regenerate native Android directories from `app.json`:

```bash
npx expo prebuild --platform android --clean
npm run android
```

### 4. Option C — Run on a Physical Android Device (USB)

1. Enable **Developer Options** and **USB Debugging** on your Android phone.
2. Connect via USB and confirm your device is recognized:

```bash
adb devices
```

3. Forward Metro bundler port `8081` over USB (helpful if Wi-Fi blocks local traffic):

```bash
adb reverse tcp:8081 tcp:8081
```

4. Launch with `npx expo start` (scan QR in Expo Go) or `npx expo run:android`.

### 5. Web and iOS (Optional)

```bash
# Web browser
npm run web

# iOS Simulator (macOS with Xcode only)
npm run ios
```

### 6. Automated Quality Checks and Local Testing

Run all local verification commands before opening a pull request:

```bash
# Verify clean lockfile install
npm ci

# Expo SDK dependency compatibility and project diagnostics
npx expo install --check
npx --yes expo-doctor

# TypeScript strict check and ESLint
npm run typecheck
npm run lint

# Jest + React Native Testing Library unit/integration tests with coverage thresholds
npm run test:coverage
```

### 7. Android Emulator Smoke Tests (Maestro)

BullBridge includes an end-to-end Android UI smoke suite in `.maestro/smoke-flow.yaml` covering clean installation, Sign Up/Login, SEBI disclaimer acceptance, 5-tab navigation, stock search (missing and populated states), Stock Detail analytics, Watchlist add/remove, Profile theme switching, and back navigation stability.

Deterministic test data is strictly isolated behind `EXPO_PUBLIC_E2E_MODE=1` (`services/e2eFixtures.ts`) and is never active in default or production builds.

```bash
# 1. Generate Android project and build debug APK in E2E mode
EXPO_PUBLIC_E2E_MODE=1 npx expo prebuild --platform android --no-install
cd android && EXPO_PUBLIC_E2E_MODE=1 ./gradlew assembleDebug --no-daemon && cd ..

# 2. With an Android emulator booted and adb connected:
adb reverse tcp:8081 tcp:8081
EXPO_PUBLIC_E2E_MODE=1 npx expo start --port 8081
adb install -r android/app/build/outputs/apk/debug/app-debug.apk

# 3. Execute Maestro smoke tests
maestro test .maestro/smoke-flow.yaml
```

---

## CI/CD Quality Gate and Branch Protection

Every pull request targeting `main` (and every push merged to `main`) automatically triggers the **BullBridge CI** workflow (`.github/workflows/ci.yml`), without requiring repository secrets so forked PRs remain fully testable:

1. **`quality-checks`**: Clean `npm ci`, `expo install --check`, `expo-doctor`, `tsc --noEmit`, and `expo lint`.
2. **`unit-integration-tests`**: Jest + `jest-expo` + React Native Testing Library suite with enforced coverage thresholds and uploaded `test-coverage-report` artifacts.
3. **`android-build-and-emulator`**: Real `expo prebuild --platform android`, Gradle `./gradlew assembleDebug`, Android emulator boot on KVM, APK installation, Maestro smoke tests, logcat fatal-crash scan, and `android-e2e-artifacts` upload.
4. **`required-gate` (`BullBridge CI / required-gate`)**: Aggregation gate that succeeds only when all required jobs succeed (failing if any check fails, is cancelled, or is skipped).

### Pull Request and Merge Governance

- Direct pushes, force pushes, and deletions on `main` are blocked.
- All changes must enter via a pull request against `main` with `BullBridge CI / required-gate` and `Secret & Sensitive File Guard` passing.
- Branches must be up to date with `main` (linear history enforced, squash-only merges enabled).
- At least one approving review from someone **other than the PR author** is required (GitHub does not permit authors to approve their own PRs), stale approvals are dismissed on new commits, and all review conversations must be resolved.
- **Passing CI is necessary but never replaces human code review.** Maintainers review diffs, test evidence, and UI screenshots before approving and manually squash-merging.
- Post-merge pushes to `main` re-run `BullBridge CI` automatically against the merged commit; no automatic APK/AAB publishing or Play Store release is configured.

---

## Troubleshooting Android Builds

- **`adb: command not found`**: Verify `$ANDROID_HOME/platform-tools` is in your `PATH` and open a new terminal session.
- **Metro cannot connect to emulator/device**: Run `adb reverse tcp:8081 tcp:8081` and restart Metro with cache cleared:
  ```bash
  npx expo start -c
  ```
- **Gradle Java version errors**: Ensure `JAVA_HOME` points to **JDK 17** (React Native `0.83.x` / Gradle requires JDK 17; JDK 21+ or 11 may fail unless Gradle supports it).
- **Windows path length limits**: Keep the repository close to drive root (e.g., `C:\dev\BullBridge`) and enable Git long paths if needed:
  ```powershell
  git config --system core.longpaths true
  ```
- **Emulator slow or fails to boot**: Verify hardware virtualization (Intel HAXM/AEHD or Windows Hypervisor Platform on Windows; Apple Hypervisor on macOS).

---

## Contributing and Open-Source Governance

Contributions are welcome from both experienced developers and first-time open-source contributors.

- **[Contributing Guide (`CONTRIBUTING.md`)](./CONTRIBUTING.md)**: Local workflow, branch conventions, collision-free issue ownership, and PR checklist.
- **[Good First Issues](https://github.com/Tarun4201/BullBridge/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)**: Beginner-friendly issues scoped to individual files/components.
- **[Project Milestones](https://github.com/Tarun4201/BullBridge/milestones)**: Sequential roadmap (`M1` through `M9`) covering core fixes, Android UX, and FastAPI backend integration.
- **[Code of Conduct (`CODE_OF_CONDUCT.md`)](./CODE_OF_CONDUCT.md)**: Community behavior standards.
- **[Security Policy (`SECURITY.md`)](./SECURITY.md)**: Instructions for reporting vulnerabilities privately via GitHub Security Advisories.

---

## License and Regulatory Disclaimer

- **License**: Released under the [MIT License](./LICENSE).
- **Disclaimer**: See [DISCLAIMER.md](./DISCLAIMER.md). All market metrics, charts, and AI/ML model outputs in BullBridge are strictly for **educational and informational purposes only**. BullBridge is not a SEBI-registered investment advisor or broker-dealer. Always conduct independent research or consult a certified financial advisor before making investment decisions.
