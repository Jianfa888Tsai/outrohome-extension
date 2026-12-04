# Chrome Web Store Listing & Privacy Practices Copy

**Maintainer:** OutroHome Contributors  
**Package Version:** `0.1.0`  
**Chrome Web Store URL:** `[CHROME_WEB_STORE_URL]` *(entered in Chrome Web Store Developer Dashboard)*  
**Privacy Policy URL:** `[PRIVACY_POLICY_URL]` *(entered in Chrome Web Store Developer Dashboard)*  
**Publisher Support Contact:** `[SUPPORT_EMAIL]` *(configured in Chrome Web Store Developer Dashboard)*  
**Last Verified:** 4 December 2026

> **Repository Zero-PII Policy:** Personal publisher details, private Developer Console UUIDs, and account-specific URLs are intentionally omitted from this Git repository and maintained solely inside the Chrome Web Store Developer Dashboard.

---

## 1. Store Listing Tab

- **Extension Name:** `OutroHome for YouTube™`
- **Category:** `Productivity`
- **Language:** `English`
- **Short Summary (120 of 132 characters max):**
  ```text
  Returns you to a freshly loaded YouTube™ homepage after a video ends, with safe guards for ads, playlists, and comments.
  ```

- **Detailed Description:**
  ```text
  OutroHome automatically returns you to a freshly loaded YouTube™ homepage after a video finishes playing, helping you break out of passive autoplay rabbit holes without disrupting ads, Picture-in-Picture, playlists, or active comments.

  HOW IT WORKS
  • Fresh Homepage Redirect: Once a watch-page video finishes naturally, OutroHome navigates to https://www.youtube.com/ so YouTube loads a fresh homepage feed while keeping your browser Back button history intact.
  • Cancellable Countdown Banner: Displays a clean, accessible bottom-right banner with a Cancel button and Esc key shortcut (default 3 seconds; configurable from 0s to 10s).
  • Built-In Ad Protection: Always yields to pre-roll, mid-roll, and post-roll ads, ad interstitials, and ad surveys, and enforces a minimum 400 ms post-end ad check even when delay is set to 0s.
  • Picture-in-Picture & Dialog Yield: Automatically pauses whenever Picture-in-Picture is active or a YouTube modal, commerce dialog, or consent overlay is open.
  • Back-Button Loop Guard: Only triggers after active video playback is observed in the current watch session, so pressing Back never bounces you straight back to Home.
  • Smart Safety Toggles (ON by Default): Automatically pauses redirect when watching a playlist or queue, when YouTube Autoplay is enabled, while typing a comment or search query, or when scrolled down below the player.

  SCOPE & HONEST EXPECTATIONS
  • YouTube's homepage feed is generated server-side. A full homepage navigation prompts YouTube to fetch fresh recommendations, though YouTube may still surface previously seen items depending on your account and history settings.
  • Applies only to standard top-frame YouTube watch pages (/watch). Shorts, YouTube Studio, YouTube Music, YouTube Kids, YouTube TV, and third-party embeds are left untouched.

  PRIVACY BY DESIGN (ZERO DATA COLLECTED)
  • Zero analytics, zero tracking, zero ads, zero AI/external network requests, and zero cross-pollination with website advertising.
  • Top-frame content script only (never runs in ad frames or third-party iframes), with strict extension CSP and split Incognito isolation.
  • Only your six local toggle/countdown preferences are stored on your device via chrome.storage.local.

  MAINTAINER & SUPPORT
  Maintainer: OutroHome Contributors
  Support: Use the verified publisher support contact listed on this Chrome Web Store page ([SUPPORT_EMAIL]).

  LEGAL & TRADEMARK NOTICE
  OutroHome is an independent third-party extension maintained by OutroHome Contributors and is not affiliated with, endorsed by, or sponsored by Alphabet Inc., Google LLC, YouTube, YouTube Studio, Gemini, Google AdSense, Google Ads, or Blogger. YouTube™ and Google Chrome™ are trademarks of Google LLC.
  To the maximum extent permitted by applicable law, this software is provided "AS IS" without warranties of any kind; nothing in this notice excludes or limits any non-excludable consumer guarantee under the Australian Consumer Law (Schedule 2 to the Competition and Consumer Act 2010 (Cth)) or other applicable law.
  ```

---

## 2. Privacy Practices Tab

- **Single Purpose Statement:**
  ```text
  Automatically redirects a YouTube™ watch page to the YouTube™ homepage after a video finishes playing, with user-configurable safety guards and countdown controls.
  ```

- **Permission Justifications:**
  - **`storage`:** Used strictly with `chrome.storage.local` to persist the user's six local extension preferences (master on/off switch, countdown delay seconds, and four safety guard booleans) under the key `outrohomeSettings`.
  - **Content Script (`https://www.youtube.com/*`, `all_frames: false`):** Required because YouTube™ operates as a Single-Page Application (SPA) where navigation from the Home feed to `/watch` occurs without full page reloads. The script runs only in the top frame, activates monitoring exclusively on `/watch?v=*` URLs to observe the HTML5 `<video>` `ended` event and check player safety states (ads, ad interstitials, Picture-in-Picture, open modal/CMP consent dialogs, playlists, autoplay toggle, active comment focus, and scroll position), and never executes remote code or external network requests.

- **Data Usage Disclosures:**
  - Declare **No user data collected / transmitted / sold**.
  - Certify all **Limited Use** and **Chrome Web Store Developer Program Policy** compliance checkboxes.
  - Configure the live **Privacy Policy URL** (`[PRIVACY_POLICY_URL]`) and any statutory **EU DSA** trader/publisher fields strictly inside the Chrome Web Store Developer Dashboard.
