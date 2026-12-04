/**
 * OutroHome for YouTube™ — Pure Unit Tests for Config & Guard Logic
 * Maintainer: OutroHome Contributors
 * License: MIT
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  DEFAULT_SETTINGS,
  MIN_AD_SETTLE_MS,
  normalizeSettings
} = require('../src/defaults.js');

const {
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
} = require('../src/guard-logic.js');

function makeHappyContext(overrides = {}) {
  return {
    settings: { ...DEFAULT_SETTINGS },
    url: 'https://www.youtube.com/watch?v=exampleVideo01',
    adActive: false,
    playbackArmed: true,
    videoState: {
      paused: true,
      ended: true,
      loop: false,
      duration: 120,
      currentTime: 120,
      isLive: false
    },
    playlistActive: false,
    autoplayEnabled: false,
    userTyping: false,
    scrolledBelowPlayer: false,
    pictureInPictureActive: false,
    dialogOpen: false,
    ...overrides
  };
}

test('normalizeSettings applies defaults, freezes output, ignores prototype properties, and rejects invalid delays', () => {
  const defaulted = normalizeSettings();
  assert.deepEqual(defaulted, DEFAULT_SETTINGS);
  assert.equal(Object.isFrozen(defaulted), true);
  assert.deepEqual(normalizeSettings(null), DEFAULT_SETTINGS);

  const protoWithFalse = Object.create({ enabled: false, delaySeconds: 10 });
  const fromProto = normalizeSettings(protoWithFalse);
  assert.equal(fromProto.enabled, true);
  assert.equal(fromProto.delaySeconds, 3);

  const valid = normalizeSettings({
    enabled: false,
    delaySeconds: '5',
    pauseInPlaylist: false,
    pauseWhenAutoplayOn: 'yes',
    pauseWhileTyping: 0,
    pauseWhenScrolledDown: false
  });
  assert.deepEqual(valid, {
    enabled: false,
    delaySeconds: 5,
    pauseInPlaylist: false,
    pauseWhenAutoplayOn: true,
    pauseWhileTyping: true,
    pauseWhenScrolledDown: false
  });
  assert.equal(Object.isFrozen(valid), true);

  const invalidDelay = normalizeSettings({ delaySeconds: 42 });
  assert.equal(invalidDelay.delaySeconds, 3);

  const zeroDelay = normalizeSettings({ delaySeconds: 0 });
  assert.equal(zeroDelay.delaySeconds, 0);
});

test('isWatchPage matches only standard www.youtube.com watch URLs with a video id', () => {
  assert.equal(isWatchPage('https://www.youtube.com/watch?v=abc123'), true);
  assert.equal(isWatchPage('https://www.youtube.com/watch?v=abc123&t=45s'), true);

  assert.equal(isWatchPage('https://www.youtube.com/'), false);
  assert.equal(isWatchPage('https://www.youtube.com/shorts/abc123'), false);
  assert.equal(isWatchPage('https://www.youtube.com/watch'), false);
  assert.equal(isWatchPage('https://www.youtube.com/watch?v='), false);
  assert.equal(isWatchPage('https://music.youtube.com/watch?v=abc123'), false);
  assert.equal(isWatchPage('https://studio.youtube.com/video/abc/edit'), false);
  assert.equal(isWatchPage('https://kids.youtube.com/watch?v=abc'), false);
  assert.equal(isWatchPage('https://tv.youtube.com/watch/abc'), false);
  assert.equal(isWatchPage('https://ads.google.com/'), false);
  assert.equal(isWatchPage('https://adsense.google.com/'), false);
  assert.equal(isWatchPage('https://www.blogger.com/'), false);
  assert.equal(isWatchPage('https://gemini.google.com/'), false);
  assert.equal(isWatchPage('https://aistudio.google.com/'), false);
  assert.equal(isWatchPage('https://play.google.com/'), false);
  assert.equal(isWatchPage('https://accounts.google.com/'), false);
  assert.equal(isWatchPage('https://example.com/watch?v=abc123'), false);
  assert.equal(isWatchPage('not-a-url'), false);
});

test('hasPlaylistParam detects non-empty list parameters cleanly', () => {
  assert.equal(hasPlaylistParam('https://www.youtube.com/watch?v=abc&list=PL123'), true);
  assert.equal(hasPlaylistParam('https://www.youtube.com/watch?v=abc&list='), false);
  assert.equal(hasPlaylistParam('https://www.youtube.com/watch?v=abc'), false);
});

test('isAdClassActive detects ad-showing and ad-interrupting classes', () => {
  assert.equal(isAdClassActive(['html5-video-player', 'ad-showing']), true);
  assert.equal(isAdClassActive(['html5-video-player', 'ad-interrupting']), true);
  assert.equal(isAdClassActive(new Set(['ended-mode', 'ad-showing'])), true);
  assert.equal(isAdClassActive(['html5-video-player', 'ended-mode']), false);
  assert.equal(isAdClassActive(null), false);
});

test('shouldArmPlayback arms during active VOD playback and blocks Back-button/ad/live loops', () => {
  assert.equal(
    shouldArmPlayback({
      paused: false,
      ended: false,
      duration: 120,
      currentTime: 5,
      isLive: false,
      adActive: false
    }),
    true
  );

  // During ad playback
  assert.equal(
    shouldArmPlayback({
      paused: false,
      ended: false,
      duration: 15,
      currentTime: 2,
      isLive: false,
      adActive: true
    }),
    false
  );

  // Live stream
  assert.equal(
    shouldArmPlayback({
      paused: false,
      ended: false,
      duration: Infinity,
      currentTime: 100,
      isLive: true,
      adActive: false
    }),
    false
  );

  // Paused or already ended (e.g., browser Back navigation to finished video)
  assert.equal(
    shouldArmPlayback({
      paused: true,
      ended: true,
      duration: 120,
      currentTime: 120,
      isLive: false,
      adActive: false
    }),
    false
  );

  // Near-end Back-button restore (within final 0.5s buffer) must not falsely arm
  assert.equal(
    shouldArmPlayback({
      paused: false,
      ended: false,
      duration: 120,
      currentTime: 119.9,
      isLive: false,
      adActive: false
    }),
    false
  );

  // Negative currentTime must not arm
  assert.equal(
    shouldArmPlayback({
      paused: false,
      ended: false,
      duration: 120,
      currentTime: -1,
      isLive: false,
      adActive: false
    }),
    false
  );

  // Ultra-short VOD (<= 1.5s) arms while currentTime < duration
  assert.equal(
    shouldArmPlayback({
      paused: false,
      ended: false,
      duration: 1.0,
      currentTime: 0.4,
      isLive: false,
      adActive: false
    }),
    true
  );
});

test('isVideoNaturallyEnded validates duration, tolerance, loop, and live state', () => {
  assert.equal(
    isVideoNaturallyEnded({
      ended: true,
      loop: false,
      duration: 120,
      currentTime: 119.4,
      isLive: false
    }),
    true
  );

  assert.equal(
    isVideoNaturallyEnded({
      ended: true,
      loop: false,
      duration: 120,
      currentTime: 60,
      isLive: false
    }),
    false
  );

  assert.equal(
    isVideoNaturallyEnded({
      ended: true,
      loop: false,
      duration: 120,
      currentTime: -0.5,
      isLive: false
    }),
    false
  );

  assert.equal(
    isVideoNaturallyEnded({
      ended: true,
      loop: true,
      duration: 120,
      currentTime: 120,
      isLive: false
    }),
    false
  );
});

test('isAutoplayToggleOn handles live YouTube nested button/div DOM order and fallbacks', () => {
  // Live YouTube nests <div class="ytp-autonav-toggle-button" aria-checked="true">
  // inside <button data-tooltip-target-id="ytp-autonav-toggle-button"> (aria-checked=null).
  assert.equal(
    isAutoplayToggleOn([
      { getAttribute: () => null },
      { getAttribute: (k) => (k === 'aria-checked' ? 'true' : null) }
    ]),
    true
  );
  assert.equal(
    isAutoplayToggleOn([
      { getAttribute: () => null },
      { getAttribute: () => 'false' }
    ]),
    false
  );
  assert.equal(isAutoplayToggleOn([{ getAttribute: () => 'true' }]), true);
  assert.equal(isAutoplayToggleOn([]), false);
  assert.equal(isAutoplayToggleOn(null), false);
});

test('isUserTypingElement identifies inputs, textareas, contenteditable, and textbox roles', () => {
  assert.equal(isUserTypingElement({ tagName: 'input' }), true);
  assert.equal(isUserTypingElement({ tagName: 'TEXTAREA' }), true);
  assert.equal(isUserTypingElement({ tagName: 'SELECT' }), true);
  assert.equal(isUserTypingElement({ tagName: 'DIV', isContentEditable: true }), true);
  assert.equal(isUserTypingElement({ tagName: 'DIV', role: 'textbox' }), true);
  assert.equal(isUserTypingElement({ tagName: 'BUTTON', isContentEditable: false }), false);
  assert.equal(isUserTypingElement(null), false);
});

test('isScrolledBelowPlayer detects player scrolled past threshold or fallback scrollY', () => {
  assert.equal(isScrolledBelowPlayer({ playerBottom: 80, scrollY: 500 }), true);
  assert.equal(isScrolledBelowPlayer({ playerBottom: 420, scrollY: 40 }), false);
  assert.equal(isScrolledBelowPlayer({ scrollY: 300 }), true);
  assert.equal(isScrolledBelowPlayer({ scrollY: 120 }), false);
});

test('computeCountdownMs enforces minimum ad settle window even at 0s', () => {
  assert.equal(computeCountdownMs(0, MIN_AD_SETTLE_MS), 400);
  assert.equal(computeCountdownMs(2, MIN_AD_SETTLE_MS), 2000);
  assert.equal(computeCountdownMs(3, MIN_AD_SETTLE_MS), 3000);
  assert.equal(computeCountdownMs(10, MIN_AD_SETTLE_MS), 10000);
});

test('evaluateRedirectDecision enforces every safety guard in fail-safe priority order', () => {
  assert.deepEqual(evaluateRedirectDecision(makeHappyContext()), {
    shouldRedirect: true,
    reason: 'ok'
  });

  assert.deepEqual(
    evaluateRedirectDecision(
      makeHappyContext({
        settings: { ...DEFAULT_SETTINGS, enabled: false }
      })
    ),
    { shouldRedirect: false, reason: 'disabled' }
  );

  assert.deepEqual(
    evaluateRedirectDecision(
      makeHappyContext({ url: 'https://www.youtube.com/shorts/short123' })
    ),
    { shouldRedirect: false, reason: 'not-watch-page' }
  );

  assert.deepEqual(evaluateRedirectDecision(makeHappyContext({ adActive: true })), {
    shouldRedirect: false,
    reason: 'ad-active'
  });

  assert.deepEqual(evaluateRedirectDecision(makeHappyContext({ playbackArmed: false })), {
    shouldRedirect: false,
    reason: 'not-armed'
  });

  assert.deepEqual(
    evaluateRedirectDecision(
      makeHappyContext({
        videoState: {
          paused: true,
          ended: true,
          loop: true,
          duration: 120,
          currentTime: 120,
          isLive: false
        }
      })
    ),
    { shouldRedirect: false, reason: 'video-loop' }
  );

  assert.deepEqual(
    evaluateRedirectDecision(
      makeHappyContext({
        videoState: {
          paused: true,
          ended: true,
          loop: false,
          duration: Infinity,
          currentTime: 100,
          isLive: true
        }
      })
    ),
    { shouldRedirect: false, reason: 'live-stream' }
  );

  assert.deepEqual(
    evaluateRedirectDecision(
      makeHappyContext({
        videoState: {
          paused: false,
          ended: false,
          loop: false,
          duration: 120,
          currentTime: 40,
          isLive: false
        }
      })
    ),
    { shouldRedirect: false, reason: 'not-naturally-ended' }
  );

  // Always-on Picture-in-Picture and modal/CMP consent dialog guards
  assert.deepEqual(
    evaluateRedirectDecision(makeHappyContext({ pictureInPictureActive: true })),
    { shouldRedirect: false, reason: 'pip-active' }
  );

  assert.deepEqual(
    evaluateRedirectDecision(makeHappyContext({ dialogOpen: true })),
    { shouldRedirect: false, reason: 'dialog-open' }
  );

  // Toggleable guards: block when ON, allow when OFF
  assert.deepEqual(evaluateRedirectDecision(makeHappyContext({ playlistActive: true })), {
    shouldRedirect: false,
    reason: 'playlist-active'
  });
  assert.deepEqual(
    evaluateRedirectDecision(
      makeHappyContext({
        playlistActive: true,
        settings: { ...DEFAULT_SETTINGS, pauseInPlaylist: false }
      })
    ),
    { shouldRedirect: true, reason: 'ok' }
  );

  assert.deepEqual(evaluateRedirectDecision(makeHappyContext({ autoplayEnabled: true })), {
    shouldRedirect: false,
    reason: 'autoplay-on'
  });
  assert.deepEqual(
    evaluateRedirectDecision(
      makeHappyContext({
        autoplayEnabled: true,
        settings: { ...DEFAULT_SETTINGS, pauseWhenAutoplayOn: false }
      })
    ),
    { shouldRedirect: true, reason: 'ok' }
  );

  assert.deepEqual(evaluateRedirectDecision(makeHappyContext({ userTyping: true })), {
    shouldRedirect: false,
    reason: 'user-typing'
  });
  assert.deepEqual(
    evaluateRedirectDecision(
      makeHappyContext({
        userTyping: true,
        settings: { ...DEFAULT_SETTINGS, pauseWhileTyping: false }
      })
    ),
    { shouldRedirect: true, reason: 'ok' }
  );

  assert.deepEqual(evaluateRedirectDecision(makeHappyContext({ scrolledBelowPlayer: true })), {
    shouldRedirect: false,
    reason: 'scrolled-down'
  });
  assert.deepEqual(
    evaluateRedirectDecision(
      makeHappyContext({
        scrolledBelowPlayer: true,
        settings: { ...DEFAULT_SETTINGS, pauseWhenScrolledDown: false }
      })
    ),
    { shouldRedirect: true, reason: 'ok' }
  );
});
