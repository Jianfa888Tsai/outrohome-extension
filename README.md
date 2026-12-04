# OutroHome for YouTube™

**Maintainer:** OutroHome Contributors  
**Version:** `0.1.0`  
**Manifest:** Chrome Extension Manifest V3  
**License:** MIT (with Australian Consumer Law preservation notice)  
**Chrome Web Store:** `[CHROME_WEB_STORE_URL]` *(configured in Chrome Web Store Developer Dashboard)*  
**Privacy Policy:** [docs/PRIVACY.md](docs/PRIVACY.md) *(public policy URL `[PRIVACY_POLICY_URL]` configured in store dashboard)*

**OutroHome for YouTube™** automatically returns you to a freshly loaded YouTube™ homepage after a watch-page video finishes naturally, helping break passive autoplay loops while protecting ads, Picture-in-Picture, modals/consent overlays, playlists, and active comment drafts.

---

## Features & Default Safety Guards

- **Fresh Homepage Reload:** Uses standard full navigation (`window.location.assign('https://www.youtube.com/')`) so YouTube™ requests a fresh Home feed instead of restoring a cached SPA view, while preserving browser **Back** history.
- **Cancellable Countdown (Default `3s`):** Displays a compact, accessible bottom-right Shadow-DOM banner (`role="status"`, `aria-live="polite"`, `min-height: 32px` Cancel button with `aria-label`, and `prefers-reduced-motion` support) with a **Cancel** button and **`Esc`** shortcut. Configurable in the toolbar popup to `0s`, `2s`, `3s`, `5s`, or `10s` (`0s` still enforces a 400 ms post-roll ad settle window).
- **Always-On Core Protections (Non-Disableable):**
  - **Ad-Yield Guard:** Never blocks, skips, mutes, hides, or cuts off pre-roll, mid-roll, or post-roll ads, ad interstitials, or ad surveys (`ad-showing`, `ad-interrupting`, `.ytp-ad-player-overlay*`, `.ytp-ad-action-interstitial`, `.ytp-ad-survey`).
  - **Back-Button Loop Guard:** Arms only after observing active VOD playback in the current watch session so clicking browser Back never loops back to Home.
  - **Live Stream & Loop Guard:** Ignores live broadcasts and looped videos.
  - **Picture-in-Picture (PiP) Guard:** Pauses redirect whenever `document.pictureInPictureElement` is active.
  - **Modal, Commerce & CMP Consent Dialog Guard:** Yields whenever a YouTube™ modal, checkout/commerce dialog, or Google Funding Choices consent overlay (`tp-yt-paper-dialog`, `ytd-consent-bump-v2-lightbox`, `.fc-consent-root`, `[role="dialog"][aria-modal="true"]`) is visible.
- **Configurable Context Guards (All ON by Default):**
  - **Pause in playlists & queues** (`list=` parameter or visible playlist panel)
  - **Pause when YouTube™ Autoplay is ON**
  - **Pause while typing comments or search**
  - **Pause when scrolled below player**

### Scope & Honest Expectations

- **Strict URL Scope:** Activates redirect monitoring exclusively on top-frame standard watch pages (`https://www.youtube.com/watch?v=*`, `"all_frames": false`). Explicitly excludes YouTube Studio™ (`studio.youtube.com`), YouTube Music™ (`music.youtube.com`), YouTube Kids™ (`kids.youtube.com`), YouTube TV™ (`tv.youtube.com`), Shorts (`/shorts/*`), third-party embeds, and all other Alphabet/Google properties (`ads.google.com`, `adsense.google.com`, `www.blogger.com`, `gemini.google.com`, `aistudio.google.com`, `play.google.com`, `accounts.google.com`).
- **Server-Side Recommendations:** Navigating to `https://www.youtube.com/` requests a fresh homepage from YouTube™, though no zero-tracking extension can guarantee 100% strictly unseen thumbnails (for example, when signed out or with Watch History paused).
- **Deterministic Non-AI Logic:** Uses 100% local, deterministic DOM/HTML5 `<video>` checks with zero generative AI models, zero remote API calls, and zero external dependencies.

---

## Installation

### Option A: Chrome Web Store (Recommended)

Install the reviewed release (`$0.00` / Free) from the Chrome Web Store listing (`[CHROME_WEB_STORE_URL]`).

### Option B: Local Unpacked (Development)

1. Open `chrome://extensions` in Google Chrome™.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `outrohome-extension` directory.
4. Pin **OutroHome** from the Chrome toolbar puzzle menu to configure the countdown or safety toggles.

---

## Development, Testing, CI & Zero-PII Packaging

```bash
# Regenerate metadata-free PNG icons (Python 3 stdlib only)
python3 scripts/generate_icons.py

# Check JavaScript syntax and run pure unit tests (Node built-in test runner)
node --check src/defaults.js src/guard-logic.js src/content.js src/popup.js
node --test tests/guard-logic.test.js

# Run Zero-PII, manifest, CSP, PNG, Git-history, and URL-allowlist audit + build dist/outrohome-0.1.0.zip & dist/SHA256SUMS.txt
python3 scripts/package.py

# (macOS only) Regenerate 24-bit RGB Chrome Web Store graphics outside the release archive
python3 scripts/generate_store_assets.py
# Enable local pre-push branch protection and verify-and-audit hook
git config core.hooksPath scripts/git-hooks
git config branch.main.mergeOptions "--ff-only"
```

Automated GitHub Actions CI (`.github/workflows/ci.yml`) pins actions to immutable commit SHAs monitored weekly by Dependabot (`.github/dependabot.yml`) with least-privilege `contents: read` permissions and runs icon determinism, JavaScript syntax verification, Node unit tests, and `scripts/package.py` on every push to `main`, tag (`v*`), and pull request. Vulnerability reporting and security architecture details are documented in [SECURITY.md](SECURITY.md). Because GitHub restricts server-side branch-protection rulesets on private repositories to paid plans, local enforcement via `scripts/git-hooks/pre-push` protects `main` and release tags from accidental force-pushes or deletions while keeping the repository private and free (`$0.00`).

---

## Privacy, Legal & Alphabet Ecosystem Compliance

- **Zero User & Developer PII:** Only six local boolean/numeric settings are stored via `chrome.storage.local`. Zero browsing history, video IDs, or personal identifiers are collected, stored, or transmitted. See [docs/PRIVACY.md](docs/PRIVACY.md).
- **Australian & International Legal Compliance:** Designed to comply with Australian law (*Privacy Act 1988 (Cth)* & APPs, Australian Consumer Law under *Competition and Consumer Act 2010 (Cth)* Schedule 2, *Copyright Act 1968 (Cth)*, *Trade Marks Act 1995 (Cth)*, *Spam Act 2003 (Cth)*, *Online Safety Act 2021 (Cth)*, *Cyber Security Act 2024 (Cth)*) and international frameworks (EU/UK GDPR, ePrivacy, EU DSA, EU AI Act, CCPA/CPRA, COPPA, Singapore PDPA, Canada PIPEDA, Brazil LGPD, Japan APPI, WCAG 2.2 AA / EAA). See [docs/COMPLIANCE_CHECKLIST.md](docs/COMPLIANCE_CHECKLIST.md).
- **Non-Affiliation:** OutroHome is an independent third-party utility maintained by **OutroHome Contributors** and is not affiliated with, endorsed by, or sponsored by Alphabet Inc., Google LLC, Google DeepMind, YouTube™, YouTube Studio™, Google Chrome™, Google Antigravity™, Gemini™, Google AdSense™, Google Ads™, Blogger™, Google Play™, or any other Alphabet product or subsidiary. See [docs/TRADEMARK_AND_IP_NOTICE.md](docs/TRADEMARK_AND_IP_NOTICE.md).
