/**
 * OutroHome for YouTube™ — Content Script (SPA Lifecycle, Guards & Safe Home Redirect)
 * Maintainer: OutroHome Contributors
 * License: MIT
 */

(function initOutroHomeContent() {
  'use strict';

  if (globalThis.__outrohomeContentInitialized) {
    return;
  }
  globalThis.__outrohomeContentInitialized = true;

  const config = globalThis.OutroHomeConfig;
  const guard = globalThis.OutroHomeGuard;
  if (!config || !guard) {
    return;
  }

  const { STORAGE_KEY, HOME_URL, MIN_AD_SETTLE_MS, normalizeSettings } = config;
  const {
    isWatchPage,
    hasPlaylistParam,
    isAdClassActive,
    shouldArmPlayback,
    isAutoplayToggleOn,
    isUserTypingElement,
    isScrolledBelowPlayer,
    computeCountdownMs,
    evaluateRedirectDecision
  } = guard;

  const TOAST_HOST_ID = 'outrohome-toast-host';

  let settings = normalizeSettings();
  let lastRouteKey = '';
  let playbackArmed = false;

  let boundVideo = null;
  let boundPlayer = null;
  let videoBindAbort = null;
  let mountObserver = null;

  let countdownTimerId = null;
  let countdownIntervalId = null;
  let countdownAbort = null;
  let adWatcher = null;
  let toastHost = null;

  function getRouteKey() {
    return `${window.location.pathname}${window.location.search}`;
  }

  function isElementVisible(el) {
    if (!el || el.hasAttribute('hidden')) {
      return false;
    }
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') {
      return false;
    }
    if (typeof el.getClientRects === 'function' && el.getClientRects().length === 0) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function getPlayerElements() {
    const player = document.getElementById('movie_player');
    if (!player) {
      return { player: null, video: null };
    }
    const video = player.querySelector('video.html5-main-video');
    return { player, video };
  }

  function isAdActive(player) {
    if (!player) {
      return false;
    }
    if (isAdClassActive(player.classList)) {
      return true;
    }
    const overlays = player.querySelectorAll(
      '.ytp-ad-player-overlay, .ytp-ad-player-overlay-layout, .ytp-ad-action-interstitial, .ytp-ad-survey'
    );
    for (const overlay of overlays) {
      if (isElementVisible(overlay)) {
        return true;
      }
    }
    return false;
  }

  function isLiveStream(player, video) {
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) {
      return true;
    }
    if (player && player.classList.contains('ytp-live')) {
      return true;
    }
    if (player) {
      const badge = player.querySelector('.ytp-live-badge');
      if (badge && isElementVisible(badge)) {
        return true;
      }
    }
    return false;
  }

  function isPlaylistActive() {
    if (hasPlaylistParam(window.location.href)) {
      return true;
    }
    const panels = document.querySelectorAll('ytd-playlist-panel-renderer:not([hidden])');
    for (const panel of panels) {
      if (isElementVisible(panel) && panel.querySelector('#items > *')) {
        return true;
      }
    }
    return false;
  }

  function isAutoplayEnabled(player) {
    const scope = player || document;
    const toggles = scope.querySelectorAll(
      '.ytp-autonav-toggle-button, button[data-tooltip-target-id="ytp-autonav-toggle-button"]'
    );
    if (isAutoplayToggleOn(toggles)) {
      return true;
    }
    const endscreenOverlay = scope.querySelector('.ytp-autonav-endscreen-countdown-overlay');
    return Boolean(endscreenOverlay && isElementVisible(endscreenOverlay));
  }

  function isUserTyping() {
    let active = document.activeElement;
    while (active && active.shadowRoot && active.shadowRoot.activeElement) {
      active = active.shadowRoot.activeElement;
    }
    if (!active) {
      return false;
    }
    return isUserTypingElement({
      tagName: active.tagName || '',
      isContentEditable: Boolean(active.isContentEditable),
      role: typeof active.getAttribute === 'function' ? active.getAttribute('role') || '' : ''
    });
  }

  function isPlayerScrolledOut(player) {
    const rect = player && typeof player.getBoundingClientRect === 'function'
      ? player.getBoundingClientRect()
      : null;
    return isScrolledBelowPlayer({
      playerBottom: rect ? rect.bottom : undefined,
      scrollY: window.scrollY
    });
  }

  function isPictureInPictureActive(video) {
    return Boolean(
      document.pictureInPictureElement &&
        (!video || document.pictureInPictureElement === video)
    );
  }

  function isDialogOrConsentOpen() {
    const dialogs = document.querySelectorAll(
      'tp-yt-paper-dialog:not([hidden]), ytd-consent-bump-v2-lightbox, .fc-consent-root, [role="dialog"][aria-modal="true"]'
    );
    for (const dialog of dialogs) {
      if (isElementVisible(dialog)) {
        return true;
      }
    }
    return false;
  }

  function readContext(player, video) {
    const adActive = isAdActive(player);
    const isLive = isLiveStream(player, video);
    const videoState = video
      ? {
          paused: Boolean(video.paused),
          ended: Boolean(video.ended),
          loop: Boolean(video.loop),
          duration: Number(video.duration),
          currentTime: Number(video.currentTime),
          isLive
        }
      : {
          paused: true,
          ended: false,
          loop: false,
          duration: NaN,
          currentTime: 0,
          isLive: false
        };

    return {
      settings,
      url: window.location.href,
      adActive,
      playbackArmed,
      videoState,
      pictureInPictureActive: isPictureInPictureActive(video),
      dialogOpen: isDialogOrConsentOpen(),
      playlistActive: isPlaylistActive(),
      autoplayEnabled: isAutoplayEnabled(player),
      userTyping: isUserTyping(),
      scrolledBelowPlayer: isPlayerScrolledOut(player)
    };
  }

  function removeToast() {
    if (toastHost && toastHost.parentNode) {
      toastHost.parentNode.removeChild(toastHost);
    }
    toastHost = null;
    const stray = document.getElementById(TOAST_HOST_ID);
    if (stray && stray.parentNode) {
      stray.parentNode.removeChild(stray);
    }
  }

  function cancelCountdown() {
    if (countdownTimerId !== null) {
      window.clearTimeout(countdownTimerId);
      countdownTimerId = null;
    }
    if (countdownIntervalId !== null) {
      window.clearInterval(countdownIntervalId);
      countdownIntervalId = null;
    }
    if (countdownAbort) {
      countdownAbort.abort();
      countdownAbort = null;
    }
    if (adWatcher) {
      adWatcher.disconnect();
      adWatcher = null;
    }
    removeToast();
  }

  function showCountdownToast(totalMs) {
    removeToast();

    const mountTarget = document.fullscreenElement || document.body || document.documentElement;
    if (!mountTarget) {
      return;
    }

    const host = document.createElement('div');
    host.id = TOAST_HOST_ID;
    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      .outrohome-toast {
        position: fixed;
        right: 20px;
        bottom: 20px;
        z-index: 2147483647;
        min-width: 268px;
        max-width: 340px;
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid #1e293b;
        border-radius: 10px;
        box-shadow: 0 12px 28px rgba(2, 6, 23, 0.45);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        font-size: 13px;
        line-height: 1.4;
        overflow: hidden;
      }
      .outrohome-body {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 11px 14px;
      }
      .outrohome-copy {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .outrohome-title {
        font-weight: 600;
        color: #f0fdfa;
      }
      .outrohome-hint {
        font-size: 11px;
        color: #94a3b8;
      }
      .outrohome-cancel-btn {
        appearance: none;
        border: 1px solid #0f766e;
        background: #0f766e;
        color: #f0fdfa;
        border-radius: 6px;
        min-height: 32px;
        padding: 6px 11px;
        font-family: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        flex-shrink: 0;
      }
      .outrohome-cancel-btn:hover {
        background: #115e59;
      }
      .outrohome-cancel-btn:focus-visible {
        outline: 2px solid #5eead4;
        outline-offset: 2px;
      }
      .outrohome-progress {
        height: 3px;
        width: 100%;
        background: #1e293b;
      }
      .outrohome-progress-bar {
        height: 100%;
        width: 100%;
        background: #14b8a6;
        transform-origin: left center;
      }
      @media (prefers-reduced-motion: reduce) {
        .outrohome-progress-bar {
          transition: none !important;
        }
      }
    `;

    const card = document.createElement('div');
    card.className = 'outrohome-toast';
    card.setAttribute('role', 'status');
    card.setAttribute('aria-live', 'polite');

    const body = document.createElement('div');
    body.className = 'outrohome-body';

    const copy = document.createElement('div');
    copy.className = 'outrohome-copy';

    const title = document.createElement('span');
    title.className = 'outrohome-title';

    const hint = document.createElement('span');
    hint.className = 'outrohome-hint';
    hint.textContent = 'OutroHome · Press Esc to stay';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'outrohome-cancel-btn';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.setAttribute('aria-label', 'Cancel homepage redirect');
    cancelBtn.addEventListener('click', cancelCountdown);

    const progress = document.createElement('div');
    progress.className = 'outrohome-progress';
    const progressBar = document.createElement('div');
    progressBar.className = 'outrohome-progress-bar';
    const safeMs = Math.max(0, Math.trunc(totalMs));
    progressBar.style.transition = 'transform ' + safeMs + 'ms linear';
    progress.appendChild(progressBar);

    const updateRemainingText = (msLeft) => {
      const seconds = Math.max(1, Math.ceil(msLeft / 1000));
      title.textContent = `Returning to YouTube Home in ${seconds}s…`;
    };

    const deadline = Date.now() + safeMs;
    updateRemainingText(safeMs);

    copy.appendChild(title);
    copy.appendChild(hint);
    body.appendChild(copy);
    body.appendChild(cancelBtn);
    card.appendChild(body);
    card.appendChild(progress);
    shadow.appendChild(style);
    shadow.appendChild(card);
    mountTarget.appendChild(host);
    toastHost = host;

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        progressBar.style.transform = 'scaleX(0)';
      });
    });

    countdownIntervalId = window.setInterval(() => {
      const current = getPlayerElements();
      if (
        isAdActive(current.player) ||
        isPictureInPictureActive(current.video) ||
        isDialogOrConsentOpen() ||
        (settings.pauseWhenAutoplayOn && isAutoplayEnabled(current.player))
      ) {
        cancelCountdown();
        return;
      }
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        if (countdownIntervalId !== null) {
          window.clearInterval(countdownIntervalId);
          countdownIntervalId = null;
        }
        return;
      }
      updateRemainingText(remaining);
    }, 250);
  }

  function startCountdown(player, video) {
    cancelCountdown();

    const totalMs = computeCountdownMs(settings.delaySeconds, MIN_AD_SETTLE_MS);
    countdownAbort = new AbortController();
    const { signal } = countdownAbort;

    if (player) {
      adWatcher = new MutationObserver(() => {
        if (isAdActive(player)) {
          cancelCountdown();
        }
      });
      adWatcher.observe(player, {
        attributes: true,
        attributeFilter: ['class']
      });
    }

    document.addEventListener(
      'fullscreenchange',
      () => {
        if (!toastHost) {
          return;
        }
        const nextTarget = document.fullscreenElement || document.body || document.documentElement;
        if (nextTarget && toastHost.parentNode !== nextTarget) {
          nextTarget.appendChild(toastHost);
        }
      },
      { signal }
    );

    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') {
          cancelCountdown();
        }
      },
      { capture: true, signal }
    );

    window.addEventListener(
      'focusin',
      () => {
        if (settings.pauseWhileTyping && isUserTyping()) {
          cancelCountdown();
        }
      },
      { capture: true, signal }
    );

    window.addEventListener(
      'scroll',
      () => {
        if (settings.pauseWhenScrolledDown && isPlayerScrolledOut(player)) {
          cancelCountdown();
        }
      },
      { passive: true, signal }
    );

    if (settings.delaySeconds > 0) {
      showCountdownToast(totalMs);
    }

    countdownTimerId = window.setTimeout(() => {
      const current = getPlayerElements();
      const decision = evaluateRedirectDecision(readContext(current.player, current.video));
      cancelCountdown();
      if (decision.shouldRedirect) {
        playbackArmed = false;
        window.location.assign(HOME_URL);
      }
    }, totalMs);
  }

  function detachVideo() {
    if (videoBindAbort) {
      videoBindAbort.abort();
      videoBindAbort = null;
    }
    boundVideo = null;
    boundPlayer = null;
  }

  function stopMountObserver() {
    if (mountObserver) {
      mountObserver.disconnect();
      mountObserver = null;
    }
  }

  function handlePlaybackProgress(player, video) {
    if (countdownTimerId !== null && !video.ended) {
      cancelCountdown();
    }
    const adActive = isAdActive(player);
    const live = isLiveStream(player, video);
    if (
      shouldArmPlayback({
        paused: Boolean(video.paused),
        ended: Boolean(video.ended),
        duration: Number(video.duration),
        currentTime: Number(video.currentTime),
        isLive: live,
        adActive
      })
    ) {
      playbackArmed = true;
    }
  }

  function handleVideoEnded(player, video) {
    const decision = evaluateRedirectDecision(readContext(player, video));
    if (decision.shouldRedirect) {
      startCountdown(player, video);
    }
  }

  function attachVideo(player, video) {
    if (boundVideo === video && boundPlayer === player) {
      return;
    }
    detachVideo();
    boundPlayer = player;
    boundVideo = video;
    videoBindAbort = new AbortController();
    const { signal } = videoBindAbort;

    const onProgress = () => handlePlaybackProgress(player, video);
    video.addEventListener('playing', onProgress, { signal });
    video.addEventListener('timeupdate', onProgress, { signal });
    video.addEventListener('seeking', () => {
      if (countdownTimerId !== null) {
        cancelCountdown();
      }
    }, { signal });
    video.addEventListener('ended', () => handleVideoEnded(player, video), { signal });

    // Arm immediately if the video is already playing when the script attaches.
    onProgress();
  }

  function ensurePlayerBound() {
    if (!isWatchPage(window.location.href)) {
      stopMountObserver();
      detachVideo();
      return;
    }

    const { player, video } = getPlayerElements();
    if (player && video) {
      stopMountObserver();
      attachVideo(player, video);
      return;
    }

    if (mountObserver || !document.body) {
      return;
    }

    mountObserver = new MutationObserver(() => {
      if (!isWatchPage(window.location.href)) {
        stopMountObserver();
        return;
      }
      const mounted = getPlayerElements();
      if (mounted.player && mounted.video) {
        stopMountObserver();
        attachVideo(mounted.player, mounted.video);
      }
    });

    mountObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  function handleNavigationChange(resetArm) {
    const nextRouteKey = getRouteKey();
    if (resetArm || nextRouteKey !== lastRouteKey) {
      lastRouteKey = nextRouteKey;
      playbackArmed = false;
      cancelCountdown();
    }
    ensurePlayerBound();
  }

  function loadInitialSettings() {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      return;
    }
    try {
      chrome.storage.local.get(STORAGE_KEY, (stored) => {
        if (chrome.runtime && chrome.runtime.lastError) {
          return;
        }
        settings = normalizeSettings(stored ? stored[STORAGE_KEY] : undefined);
        if (!settings.enabled) {
          cancelCountdown();
        }
      });

      if (chrome.storage.onChanged) {
        chrome.storage.onChanged.addListener((changes, areaName) => {
          if (areaName !== 'local' || !changes[STORAGE_KEY]) {
            return;
          }
          settings = normalizeSettings(changes[STORAGE_KEY].newValue);
          if (!settings.enabled) {
            cancelCountdown();
          }
        });
      }
    } catch {
      // Extension context may be invalidated during an extension reload/update.
    }
  }

  loadInitialSettings();
  lastRouteKey = getRouteKey();

  document.addEventListener('yt-navigate-start', () => {
    playbackArmed = false;
    cancelCountdown();
  });

  document.addEventListener('yt-navigate-finish', () => {
    handleNavigationChange(false);
  });

  document.addEventListener('yt-player-updated', () => {
    ensurePlayerBound();
  });

  window.addEventListener('popstate', () => {
    handleNavigationChange(true);
  });

  window.addEventListener('pagehide', () => {
    cancelCountdown();
    stopMountObserver();
    detachVideo();
  });

  ensurePlayerBound();
})();
