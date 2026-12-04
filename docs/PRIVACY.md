# Privacy Policy — OutroHome for YouTube™

**Effective Date:** 4 December 2026  
**Extension Name:** OutroHome for YouTube™  
**Maintainer:** OutroHome Contributors  
**Chrome Web Store Listing:** `[CHROME_WEB_STORE_URL]` *(managed in Chrome Web Store Developer Dashboard)*  
**Published Policy URL:** `[PRIVACY_POLICY_URL]` *(managed in Chrome Web Store Developer Dashboard)*

---

## 1. Zero-Data Architecture Summary

**OutroHome for YouTube™** operates 100% locally inside your browser on a strict **Zero Data Collected** basis. The extension does not collect, log, store, sell, share, profile, or transmit any personal identifying information (PII), browsing history, watched video URLs, video IDs, video titles, search queries, comments, authentication tokens, cookies, device identifiers, IP addresses, or analytics/telemetry to OutroHome Contributors or any third party.

---

## 2. Information Stored Locally on Your Device

The extension requests only Chrome's `storage` permission (`chrome.storage.local`) to persist your six local preference values under the key `outrohomeSettings`:

- `enabled` (boolean) — Master on/off toggle
- `delaySeconds` (number) — Countdown duration (`0`, `2`, `3`, `5`, or `10` seconds)
- `pauseInPlaylist` (boolean) — Pause redirect when watching a playlist or queue
- `pauseWhenAutoplayOn` (boolean) — Pause redirect when YouTube™ Autoplay is turned on
- `pauseWhileTyping` (boolean) — Pause redirect when typing in comments or search
- `pauseWhenScrolledDown` (boolean) — Pause redirect when scrolled below the player

No other data is written to `chrome.storage`, cookies, `localStorage`, IndexedDB, or external servers. All locally stored preferences are deleted automatically when you uninstall the extension or clear extension storage.

---

## 3. Scoped Page Access, Security & Incognito Isolation

- **Scoped Host Access & Top-Frame Only:** The content script is restricted to `https://www.youtube.com/*` with `"all_frames": false` (never running in subframes, ad iframes, or third-party embeds) and activates redirect monitoring exclusively on `/watch?v=*` URLs. It does not execute on YouTube Studio™ (`studio.youtube.com`), YouTube Music™ (`music.youtube.com`), YouTube Kids™ (`kids.youtube.com`), YouTube TV™ (`tv.youtube.com`), Shorts (`/shorts/*`), Google Ads™, Google AdSense™, Blogger™, Gemini™, Google AI Studio™, Google Play™, Google Accounts, or any other Alphabet/Google product.
- **Volatile In-Memory State Only:** Inspection of player state (`ended`, ad playback/interstitials, Picture-in-Picture, visible modal/consent dialogs, playlists, autoplay state, focus state, and scroll position) occurs strictly in volatile browser memory and is discarded immediately upon navigation or tab closure.
- **Split Incognito Mode:** Manifest `"incognito": "split"` ensures regular and Incognito browsing contexts remain strictly isolated.
- **Strict CSP & Zero Network Requests:** Extension pages enforce `content_security_policy` (`script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none';`), bundle 100% of executable code locally (zero remotely hosted code), perform zero outbound network requests, and run purely deterministic non-AI logic.

---

## 4. Alphabet & Google Ecosystem Separation (AdSense, Blogger, Ads, YouTube, Gemini)

- **Zero Advertising Interference:** The extension never blocks, skips, mutes, hides, injects, or alters ads or measurement scripts on YouTube™, Google Ads™, Google AdSense™, or Google AdMob™, and automatically yields when ad overlays, ad interstitials, ad surveys, or Google Funding Choices Consent Management Platform (CMP) dialogs (`.fc-consent-root`, `ytd-consent-bump-v2-lightbox`) are visible.
- **Companion Website / Blogger™ Separation:** If this privacy policy or supporting release documentation is hosted on an independent companion website or Blogger.com page using Google AdSense, third-party vendors (including Google) may use cookies on that external webpage to serve ads based on visits to that site or other websites. Visitors to such external pages may manage or opt out of personalized advertising through Google Ads Settings (`https://adssettings.google.com`), and EEA/UK/Switzerland visitors are presented with a Google-certified CMP consent choice before non-essential ad cookies are set. None of that external website processing runs inside, interacts with, or receives any data from the OutroHome Chrome extension.
- **Zero AI / Model Data Collection:** OutroHome does not invoke Gemini™, Gemma™, Google AI Studio™, or any external AI service and never collects or feeds user data into AI training or inference pipelines.

---

## 5. Australian & International Privacy and Legal Compliance

OutroHome is engineered to satisfy privacy, consumer, safety, and transparency obligations across Australian and international jurisdictions:

- **Australia:** Complies with the *Privacy Act 1988 (Cth)* and all 13 Australian Privacy Principles (APPs — zero personal information collected under APP 3/5/6/8/11), the *Competition and Consumer Act 2010 (Cth)* Schedule 2 (Australian Consumer Law — preserving all non-excludable consumer guarantees), the *Spam Act 2003 (Cth)*, the *Online Safety Act 2021 (Cth)*, and the *Cyber Security Act 2024 (Cth)*.
- **European Union & United Kingdom:** Complies with the EU General Data Protection Regulation (GDPR), the ePrivacy Directive (2002/58/EC — strictly necessary local user-configured settings only; zero tracking cookies), UK GDPR and the *Data Protection Act 2018*, the EU Digital Services Act (DSA — statutory publisher/trader disclosures are maintained solely in the Chrome Web Store Developer Dashboard and never collected from end users), the EU AI Act (Regulation (EU) 2024/1689 — deterministic rule-based utility, not an AI system), and the European Accessibility Act (Directive (EU) 2019/882) / WCAG 2.2 AA accessibility practices.
- **United States & Global Privacy Frameworks:** Complies with the California Consumer Privacy Act / California Privacy Rights Act (CCPA/CPRA — zero personal information collected, sold, or shared), the US Children's Online Privacy Protection Act (COPPA — zero data collected from any user and `kids.youtube.com` is explicitly excluded), Singapore's Personal Data Protection Act (PDPA), Canada's PIPEDA, Brazil's LGPD, and Japan's APPI.
- **Chrome Web Store User Data Privacy & Limited Use:** Because zero user data is collected, accessed for transmission, or stored off-device, no external user dataset exists to access, port, sell, or delete.

---

## 6. Support Contact & Anti-Spam Notice

Support and privacy inquiries for **OutroHome for YouTube™** are handled via the verified publisher contact listed on the official Chrome Web Store listing (`[SUPPORT_EMAIL]`).

In strict compliance with the Australian *Spam Act 2003 (Cth)* and international anti-spam laws, publisher contact channels are used solely to respond directly to user-initiated support or privacy inquiries and never to send unsolicited commercial electronic messages.
