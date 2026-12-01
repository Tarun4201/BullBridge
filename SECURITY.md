# Security Policy

Thank you for helping keep **BullBridge** and its users safe.

## Supported Versions

Security updates are applied to the active development branch (`main`) and the latest release:

| Version / Branch | Supported |
| :--- | :--- |
| `main` (active) | Yes |
| Older snapshots | No |

## Reporting a Vulnerability

**Please do NOT open a public GitHub issue for security vulnerabilities.**

Instead, report security issues privately using **GitHub Private Vulnerability Reporting**:

- Open a private advisory at: https://github.com/Tarun4201/BullBridge/security/advisories/new

Please include:
1. A clear description of the vulnerability and potential impact.
2. Affected file paths, endpoints, or Android/Expo build configuration.
3. Step-by-step reproduction instructions or a minimal proof of concept.
4. Any suggested remediation (optional).

### Response Timeline
- **Acknowledgement**: Within 48 hours
- **Initial Triage & Severity Assessment**: Within 5–7 business days
- **Fix & Coordinated Disclosure**: Prioritized based on severity (`priority:critical` / `priority:high`)

## Security & Privacy Rules for Contributors

All pull requests are expected to adhere to these security safeguards:

1. **No Committed Secrets or Keystores**
   - Never commit `.env` files, API keys, Google OAuth Client Secrets, `google-services.json`, `GoogleService-Info.plist`, or Android signing keys (`*.jks`, `*.keystore`, `*.p12`, `*.pem`).
   - Use `EXPO_PUBLIC_*` environment variables (documented in `.env.example`) for public client config only; private secrets belong strictly on the backend.
2. **Safe Client Storage (Android)**
   - Never store passwords in plaintext or authentication tokens in unencrypted `AsyncStorage`.
   - Use `expo-secure-store` (backed by Android Keystore) for sensitive session tokens.
3. **Network & WebView Hardening**
   - Production builds must use `https://` / `wss://` endpoints (no cleartext `http://` LAN IPs).
   - Untrusted strings (such as ticker route params or deep links `bullbridge://...`) must be validated and serialized safely (`JSON.stringify`) before passing into `WebView` HTML or navigation routes.
4. **SEBI & Financial Safety Guardrails**
   - BullBridge is strictly an **educational analytics** platform. Do not introduce `"BUY"` or `"SELL"` actionable investment advice, brokerage execution, or unverified third-party tracking scripts.

## Out of Scope

- Upstream Yahoo Finance API rate limits or the standard 15–20 minute delayed market quote feed.
- Accuracy of educational ML/statistical predictions against real market movements.
- Vulnerabilities requiring physical access to an unlocked, rooted Android device without prior app-level flaw.
