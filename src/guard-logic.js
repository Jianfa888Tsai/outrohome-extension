/**
 * OutroHome for YouTube™ — Pure Redirect & Safety Guard Logic
 * Maintainer: OutroHome Contributors
 * License: MIT
 */

(function attachGuardLogic(rootScope, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  rootScope.OutroHomeGuard = api;
})(typeof globalThis !== 'undefined' ? globalThis : self, function buildGuardLogic() {
  'use strict';

  const YOUTUBE_ORIGIN = 'https://www.youtube.com';
  const AD_CLASSES = new Set(['ad-showing', 'ad-interrupting']);
  const TYPING_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
  const END_TOLERANCE_SECONDS = 1.5;

  function parseUrlSafe(urlString) {
    if (typeof urlString !== 'string' || !urlString) {
      return null;
    }
    try {
      return new URL(urlString);
    } catch {
      return null;
    }
  }

  function isWatchPage(urlString) {
    const parsed = parseUrlSafe(urlString);
    if (!parsed) {
      return false;
    }
    if (parsed.origin !== YOUTUBE_ORIGIN || parsed.pathname !== '/watch') {
      return false;
    }
    const videoId = parsed.searchParams.get('v');
    return typeof videoId === 'string' && videoId.trim().length > 0;
  }

  function hasPlaylistParam(urlString) {
    const parsed = parseUrlSafe(urlString);
    if (!parsed) {
      return false;
    }
    const listId = parsed.searchParams.get('list');
    return typeof listId === 'string' && listId.trim().length > 0;
  }

  function isAdClassActive(classNames) {
    if (!classNames) {
      return false;
    }
    if (typeof classNames.contains === 'function') {
      for (const cls of AD_CLASSES) {
        if (classNames.contains(cls)) {
          return true;
        }
      }
      return false;
    }
    if (typeof classNames[Symbol.iterator] === 'function') {
      for (const cls of classNames) {
        if (AD_CLASSES.has(cls)) {
          return true;
        }
      }
    }
    return false;
  }

  function isVideoNaturallyEnded(videoState) {
    if (!videoState || typeof videoState !== 'object') {
      return false;
    }
    const { ended, loop, duration, currentTime, isLive } = videoState;
    if (loop || isLive || ended !== true) {
      return false;
    }
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(currentTime) || currentTime < 0) {
      return false;
    }
    return Math.abs(duration - currentTime) <= END_TOLERANCE_SECONDS;
  }

  function shouldArmPlayback(state) {
    if (!state || typeof state !== 'object') {
      return false;
    }
    const { paused, ended, duration, currentTime, isLive, adActive } = state;
    if (adActive || isLive || paused || ended) {
      return false;
    }
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(currentTime) || currentTime < 0) {
      return false;
    }
    return duration > 1.5 ? duration - currentTime > 0.5 : currentTime < duration;
  }

  function isAutoplayToggleOn(toggleNodes) {
    if (!toggleNodes || typeof toggleNodes[Symbol.iterator] !== 'function') {
      return false;
    }
    for (const node of toggleNodes) {
      if (!node || typeof node !== 'object') {
        continue;
      }
      const ariaChecked =
        typeof node.getAttribute === 'function'
          ? node.getAttribute('aria-checked')
          : node.ariaChecked;
      if (ariaChecked === 'true' || ariaChecked === true) {
        return true;
      }
    }
    return false;
  }

  function isUserTypingElement(elementInfo) {
    if (!elementInfo || typeof elementInfo !== 'object') {
      return false;
    }
    const tag = typeof elementInfo.tagName === 'string' ? elementInfo.tagName.toUpperCase() : '';
    const role = typeof elementInfo.role === 'string' ? elementInfo.role.toLowerCase() : '';
    return Boolean(
      TYPING_TAGS.has(tag) || elementInfo.isContentEditable === true || role === 'textbox'
    );
  }

  function isScrolledBelowPlayer(scrollInfo) {
    if (!scrollInfo || typeof scrollInfo !== 'object') {
      return false;
    }
    const { playerBottom, scrollY } = scrollInfo;
    if (typeof playerBottom === 'number' && Number.isFinite(playerBottom)) {
      return playerBottom < 120;
    }
    return typeof scrollY === 'number' && Number.isFinite(scrollY) && scrollY > 240;
  }

  function computeCountdownMs(delaySeconds, minAdSettleMs = 400) {
    const floorMs = Number.isFinite(minAdSettleMs) && minAdSettleMs >= 0 ? minAdSettleMs : 400;
    const parsedDelay = Number(delaySeconds);
    const delayMs = Number.isFinite(parsedDelay) && parsedDelay > 0 ? Math.round(parsedDelay * 1000) : 0;
    return Math.max(floorMs, delayMs);
  }

  function evaluateRedirectDecision(ctx) {
    const context = ctx && typeof ctx === 'object' ? ctx : {};
    const settings = context.settings && typeof context.settings === 'object' ? context.settings : {};
    const videoState = context.videoState && typeof context.videoState === 'object' ? context.videoState : {};

    if (!settings.enabled) {
      return { shouldRedirect: false, reason: 'disabled' };
    }
    if (!isWatchPage(context.url)) {
      return { shouldRedirect: false, reason: 'not-watch-page' };
    }
    if (context.adActive) {
      return { shouldRedirect: false, reason: 'ad-active' };
    }
    if (!context.playbackArmed) {
      return { shouldRedirect: false, reason: 'not-armed' };
    }
    if (videoState.loop) {
      return { shouldRedirect: false, reason: 'video-loop' };
    }
    if (videoState.isLive) {
      return { shouldRedirect: false, reason: 'live-stream' };
    }
    if (!isVideoNaturallyEnded(videoState)) {
      return { shouldRedirect: false, reason: 'not-naturally-ended' };
    }
    if (context.pictureInPictureActive) {
      return { shouldRedirect: false, reason: 'pip-active' };
    }
    if (context.dialogOpen) {
      return { shouldRedirect: false, reason: 'dialog-open' };
    }
    if (settings.pauseInPlaylist && context.playlistActive) {
      return { shouldRedirect: false, reason: 'playlist-active' };
    }
    if (settings.pauseWhenAutoplayOn && context.autoplayEnabled) {
      return { shouldRedirect: false, reason: 'autoplay-on' };
    }
    if (settings.pauseWhileTyping && context.userTyping) {
      return { shouldRedirect: false, reason: 'user-typing' };
    }
    if (settings.pauseWhenScrolledDown && context.scrolledBelowPlayer) {
      return { shouldRedirect: false, reason: 'scrolled-down' };
    }

    return { shouldRedirect: true, reason: 'ok' };
  }

  return Object.freeze({
    isWatchPage,
    hasPlaylistParam,
    isAdClassActive,
    isVideoNaturallyEnded,
    shouldArmPlayback,
    isAutoplayToggleOn,
    isUserTypingElement,
    isScrolledBelowPlayer,
    computeCountdownMs,
    evaluateRedirectDecision
  });
});
