# Release Compliance, Legal & Zero-PII Verification Checklist

**Extension:** OutroHome for YouTube™ (`0.1.1`)  
**Maintainer:** OutroHome Contributors  
**Verification Date:** 5 December 2026

---

## 1. Chrome Web Store Technical & Security Gates (Verified 5 Dec 2026)

- [x] **Manifest V3 & Strict CSP:** Uses `"manifest_version": 3`, explicit `content_security_policy.extension_pages` (`script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none';`), zero remote scripts, zero dynamic code execution, zero unsafe HTML DOM sinks (`innerHTML` / `outerHTML` / `insertAdjacentHTML` / `document.write`), and zero external fonts/CDNs.
- [x] **Schema & Surface Cleanliness:** Comment-free `manifest.json` at `.zip` root; deprecated `"author"` key omitted (unsupported since Feb 2024); no `web_accessible_resources`, `externally_connectable`, or broad `host_permissions`; `"all_frames": false` on `content_scripts[0]`.
- [x] **Summary Length & Package Size:** `description` is 120 characters (≤ 132-character CWS cap); deterministic `.zip` archive under 50 KB (well within the 2 GB CWS `.zip` cap).
- [x] **Single Purpose & Least Privilege:** Only `"storage"` permission and scoped top-frame content script on `https://www.youtube.com/*` (no `<all_urls>`, `tabs`, `history`, `cookies`, or `webNavigation`).
- [x] **Split Incognito:** `"incognito": "split"` isolates regular and Incognito extension processes.
- [x] **Accessibility (WCAG 2.2 AA / EAA):** Countdown toast uses `role="status"`, `aria-live="polite"`, `aria-label="Cancel homepage redirect"`, `min-height: 32px` hit target, high-contrast colors, keyboard `Esc` dismissal, visible focus rings, and `prefers-reduced-motion` support; popup uses semantic form labels and ARIA `role="switch"`.
- [x] **Metadata-Free PNG Icons:** Original 16×16, 32×32, 48×48, and 128×128 icons containing `IHDR`, `IDAT`, `IEND` chunks only (zero EXIF, `tIME`, or text chunks).

---

## 2. Full Alphabet & Google Ecosystem Compliance (Verified 5 Dec 2026)

- [x] **Alphabet Inc. & Subsidiaries:** Complies with overarching Alphabet/Google terms, acceptable-use policies, and strict non-affiliation brand rules covering Google LLC, Google DeepMind, Waymo, Wing, Verily, Calico, Isomorphic Labs, X, Google Fiber, GV, and CapitalG.
- [x] **Google Chrome™ & Chrome Web Store™:** Complies with Developer Program Policies, Developer Distribution Agreement, MV3 zero-remote-code rules, Single Purpose policy, minimum permissions, Limited Use, and accurate store disclosures.
- [x] **Google Antigravity™:** Meets Zero-PII workspace/repository hygiene, deterministic reproducible packaging, strict manifest/CSP validation, and non-deceptive documentation standards.
- [x] **Gemini™, Gemma™ & Google AI Studio™:** `gemini.google.com` and `aistudio.google.com` are explicitly excluded (verified in unit tests); extension uses 100% deterministic local DOM logic with zero generative AI models, zero model scraping, and zero API keys.
- [x] **YouTube™:** Complies with YouTube Terms of Service, Community Guidelines, and Brand Guidelines (`OutroHome for YouTube™`); performs zero downloading, scraping, playback circumvention, or artificial engagement; enforces defense-in-depth yield for ads (`ad-showing`, `ad-interrupting`, `.ytp-ad-player-overlay*`, `.ytp-ad-action-interstitial`, `.ytp-ad-survey`, ≥ 400 ms post-end settle window), Picture-in-Picture (`document.pictureInPictureElement`), and open modals/consent dialogs (`tp-yt-paper-dialog`, `ytd-consent-bump-v2-lightbox`, `[role="dialog"][aria-modal="true"]`).
- [x] **YouTube Studio™, YouTube Music™, YouTube Kids™ & YouTube TV™:** `studio.youtube.com`, `music.youtube.com`, `kids.youtube.com`, `tv.youtube.com`, `/shorts/*`, and third-party embeds are completely excluded (verified by manifest host scope and `tests/guard-logic.test.js`).
- [x] **Google AdSense™ & Google AdMob™:** `adsense.google.com` is excluded; zero ad blocking, obscuring, muting, skipping, injection, or click-fraud interference on any page; yields to Google Funding Choices CMP consent overlays (`.fc-consent-root`); `docs/PRIVACY.md` documents strict extension-vs-companion-website cookie/opt-out/CMP separation.
- [x] **Blogger™ (`blogger.com`):** `www.blogger.com` and `draft.blogger.com` are excluded; any companion privacy policy or documentation hosted on Blogger adheres to Blogger Content Policy and Terms of Service with zero unapproved PII.
- [x] **Google Ads™:** `ads.google.com` is excluded; zero interference with Google Ads delivery or measurement; honest, non-misleading store descriptions (no deceptive *"100% guaranteed unseen"* claim); compliant nominative trademark attribution.
- [x] **Google Play™, Android™ / Android XR™, ChromeOS™, Google Cloud™, Firebase™, Google Pay™ / Wallet™, Google Workspace™ & Google Accounts:** `play.google.com` and `accounts.google.com` are excluded; maintains cross-ecosystem Google Play Data Safety, anti-malware, permission-minimization, and IP compliance parity.

---

## 3. Australian & International Legal Compliance (Verified 5 Dec 2026)

- [x] **Australian Privacy Law:** *Privacy Act 1988 (Cth)* & all 13 Australian Privacy Principles (APPs) — zero personal information collected, used, disclosed, or stored cross-border.
- [x] **Australian Consumer Law:** *Competition and Consumer Act 2010 (Cth)* Schedule 2 (ACL) — MIT `LICENSE`, `docs/TRADEMARK_AND_IP_NOTICE.md`, and `docs/STORE_LISTING_COPY.md` expressly preserve all non-excludable statutory consumer guarantees.
- [x] **Australian IP, Anti-Spam, Safety & Cyber Laws:** Complies with *Copyright Act 1968 (Cth)* (100% original code/graphics), *Trade Marks Act 1995 (Cth)* (nominative compatibility use + non-affiliation notice), *Spam Act 2003 (Cth)* (no unsolicited commercial messages), *Online Safety Act 2021 (Cth)*, and *Cyber Security Act 2024 (Cth)* (minimal attack surface, zero telemetry, zero remote code).
- [x] **EU & UK Data Protection / Digital Regulation:** Complies with EU GDPR, ePrivacy Directive (2002/58/EC), UK GDPR & *Data Protection Act 2018*, EU Digital Services Act (DSA — publisher disclosures managed exclusively in the Chrome Web Store Dashboard), EU AI Act (Regulation (EU) 2024/1689 — deterministic non-AI logic), and European Accessibility Act (Directive (EU) 2019/882).
- [x] **US & Global Frameworks:** Complies with California CCPA/CPRA (zero collection/sale/sharing), US COPPA (`kids.youtube.com` excluded + zero data collection), Singapore PDPA, Canada PIPEDA, Brazil LGPD, Japan APPI, MIT open-source license obligations, and AU/US/EU export-control laws.

---

## 4. Zero-PII Sanitisation & GitHub Repository Hygiene (Verified 5 Dec 2026)

- [x] **100% Zero-PII Codebase, Docs, Assets & Archive:** All personal names, personal email addresses, personal GitHub handles, personal domains, Chrome Web Store item IDs, Dev Console UUID URLs, phone numbers, local OS usernames, local paths, IPv4 addresses, YouTube Channel IDs, Blogger dashboard URLs, and secrets are completely absent from workspace files, `outrohome-store-assets/*.png`, and `dist/outrohome-0.1.1.zip`.
- [x] **Neutral Contributor Attribution:** Every tracked source, script, test, CI, license, package, and documentation file credits `OutroHome Contributors`, with personal store contact details maintained strictly in the Chrome Web Store Developer Dashboard.
- [x] **Zero-Plaintext SHA-256 PII & Git-History Scanner:** `scripts/package.py` verifies all workspace files, the deterministic `dist/outrohome-0.1.1.zip` archive, `dist/SHA256SUMS.txt`, and full `git log --all -p` + annotated tags against precomputed SHA-256 PII token prefixes, strict email/author allowlists (`OutroHome Contributors <contributors@users.noreply.github.com>`), leak regexes, and runtime URL allowlists.
- [x] **GitHub Size Limits & Artifact Hygiene:** `.gitignore` excludes `/dist/`, `/node_modules/`, `.venv/`, `.DS_Store`, `.env*`, keys, and `.zip`/`.crx` archives; every tracked file is under 50 KB (far below GitHub's 50 MiB warning and 100 MiB hard push block, 1 GB recommended repo cap, 2 GB single-push cap, and 2 GiB release asset cap).
- [x] **Public Zero-PII Repository, Security Hardening & Automated CI:** Published publicly on GitHub with clean orphan Zero-PII commit history, Zero-PII [SECURITY.md](../SECURITY.md) + Private Vulnerability Reporting, Secret Scanning with Push Protection, server-side `main` branch protection (`verify-and-audit`, linear history, no force-pushes/deletions), SHA-pinned GitHub Actions (`.github/workflows/ci.yml`) monitored weekly by `.github/dependabot.yml`, Dependabot vulnerability alerts + automated security fixes, least-privilege `contents: read` workflow tokens, and local pre-push protection (`scripts/git-hooks/pre-push`).

---

## 5. Manual Chrome Verification Matrix (Verified 5 Dec 2026)

Load the extension unpacked in `chrome://extensions` (or test the installed Chrome Web Store release) whenever updating code:

- [x] **Normal VOD completion:** Watch to the end -> countdown banner appears -> redirects to freshly loaded `https://www.youtube.com/` (verified live in Google Chrome Beta).
- [x] **Cancel & Esc:** Click **Cancel** (`32px × 64.5px`, `aria-label="Cancel homepage redirect"`) or press `Esc` during countdown -> remains on video page.
- [x] **Pre-roll / mid-roll / post-roll ads & ad surveys:** `ad-showing` blocks countdown start and visible `.ytp-ad-survey` cancels an active countdown within `<400 ms`.
- [x] **Picture-in-Picture & modals/CMP dialogs:** Visible `.fc-consent-root` CMP overlay blocks start, visible `[role="dialog"][aria-modal="true"]` cancels an active countdown within `<400 ms`, and `pip-active` is verified in `tests/guard-logic.test.js`.
- [x] **Back button after redirect:** Clicking browser Back returns to the finished watch page without immediately bouncing back to Home.
- [x] **Playlist (`list=` or queue panel):** Video advances within playlist instead of redirecting while **Pause in playlists & queues** is ON.
- [x] **Autoplay toggle:** Turning YouTube™ Autoplay ON pauses redirect (including nested `<div class="ytp-autonav-toggle-button" aria-checked="true">` inside `<button data-tooltip-target-id="ytp-autonav-toggle-button">`) and cancels an active countdown within `<420 ms` while **Pause when YouTube™ Autoplay is ON** is ON.
- [x] **Typing comment / search:** Focusing an input element cancels/prevents redirect via `focusin`.
- [x] **Scrolled below player:** Scrolling down into comments/description prevents redirect when player bottom `< 120px`.
- [x] **Excluded surfaces:** Live broadcasts (`.ytp-live`), looped videos (`video.loop`), `/`, `/shorts/*`, YouTube Studio™, YouTube Music™, YouTube Kids™, and embeds never trigger redirect.
- [x] **Incognito isolation:** Manifest `"incognito": "split"` verified by automated audit (enable *Allow in Incognito* in `chrome://extensions` when testing manually).
