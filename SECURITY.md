# Security Policy — OutroHome for YouTube™

**Maintainer:** OutroHome Contributors  
**Last Reviewed:** 4 December 2026

---

## Supported Versions

| Version | Supported |
| ------- | --------- |
| `0.1.x` | Yes       |

---

## Security Architecture

**OutroHome for YouTube™** is built on a minimal, deterministic, Zero-PII Manifest V3 security posture:

- **Strict Manifest V3 & CSP:** Enforces `script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none';` with zero remotely hosted executable code, zero dynamic code evaluation, zero unsafe HTML DOM sinks, and zero external runtime dependencies.
- **Least-Privilege Permissions:** Requests only `"storage"` (`chrome.storage.local`) for six local preference flags under `outrohomeSettings`, and restricts its top-frame-only content script (`"all_frames": false`) to `https://www.youtube.com/*` (activating redirect monitoring solely on `/watch?v=*` URLs).
- **Process & UI Isolation:** Enforces `"incognito": "split"` to isolate regular and Incognito contexts and isolates injected countdown banner UI inside a Shadow DOM root.
- **Zero Telemetry & Zero Network Calls:** Performs zero outbound network requests, never reads authentication cookies or credentials, and collects zero personal identifying information (PII).
- **Supply-Chain & Repository Hygiene:** GitHub Actions workflows pin actions to immutable commit SHAs monitored weekly by Dependabot (`.github/dependabot.yml`), run with least-privilege `contents: read` token permissions, and execute automated Zero-PII, manifest, CSP, icon-determinism, and unit-test verification (`scripts/package.py`) on every push and pull request.

---

## Reporting a Vulnerability

If you discover a security vulnerability, manifest/CSP issue, privacy regression, or accidental PII exposure:

1. **Do not** disclose the issue publicly before coordinated remediation.
2. Submit a private report via the verified publisher support channel listed on the official Chrome Web Store listing (`[SUPPORT_EMAIL]`), or open a private Security Advisory if you have repository access.
3. Include affected extension version, browser version, reproduction steps, and expected vs. observed behavior—omitting unnecessary personal data or account tokens.

Reports are triaged in alignment with the Australian *Cyber Security Act 2024 (Cth)*, the *Privacy Act 1988 (Cth)*, and ISO/IEC 29147 coordinated vulnerability disclosure practices.
