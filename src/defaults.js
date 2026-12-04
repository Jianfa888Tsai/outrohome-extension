/**
 * OutroHome for YouTube™ — Shared Extension Configuration & Defaults
 * Maintainer: OutroHome Contributors
 * License: MIT
 */

(function attachConfig(rootScope, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  rootScope.OutroHomeConfig = api;
})(typeof globalThis !== 'undefined' ? globalThis : self, function buildConfig() {
  'use strict';

  const STORAGE_KEY = 'outrohomeSettings';
  const HOME_URL = 'https://www.youtube.com/';
  const MIN_AD_SETTLE_MS = 400;
  const ALLOWED_DELAYS = Object.freeze([0, 2, 3, 5, 10]);

  const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    delaySeconds: 3,
    pauseInPlaylist: true,
    pauseWhenAutoplayOn: true,
    pauseWhileTyping: true,
    pauseWhenScrolledDown: true
  });

  function coerceBoolean(value, fallback) {
    return typeof value === 'boolean' ? value : fallback;
  }

  function normalizeDelaySeconds(value) {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && ALLOWED_DELAYS.includes(parsed)) {
      return parsed;
    }
    return DEFAULT_SETTINGS.delaySeconds;
  }

  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function normalizeSettings(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    return Object.freeze({
      enabled: hasOwn(source, 'enabled')
        ? coerceBoolean(source.enabled, DEFAULT_SETTINGS.enabled)
        : DEFAULT_SETTINGS.enabled,
      delaySeconds: hasOwn(source, 'delaySeconds')
        ? normalizeDelaySeconds(source.delaySeconds)
        : DEFAULT_SETTINGS.delaySeconds,
      pauseInPlaylist: hasOwn(source, 'pauseInPlaylist')
        ? coerceBoolean(source.pauseInPlaylist, DEFAULT_SETTINGS.pauseInPlaylist)
        : DEFAULT_SETTINGS.pauseInPlaylist,
      pauseWhenAutoplayOn: hasOwn(source, 'pauseWhenAutoplayOn')
        ? coerceBoolean(source.pauseWhenAutoplayOn, DEFAULT_SETTINGS.pauseWhenAutoplayOn)
        : DEFAULT_SETTINGS.pauseWhenAutoplayOn,
      pauseWhileTyping: hasOwn(source, 'pauseWhileTyping')
        ? coerceBoolean(source.pauseWhileTyping, DEFAULT_SETTINGS.pauseWhileTyping)
        : DEFAULT_SETTINGS.pauseWhileTyping,
      pauseWhenScrolledDown: hasOwn(source, 'pauseWhenScrolledDown')
        ? coerceBoolean(source.pauseWhenScrolledDown, DEFAULT_SETTINGS.pauseWhenScrolledDown)
        : DEFAULT_SETTINGS.pauseWhenScrolledDown
    });
  }

  return Object.freeze({
    STORAGE_KEY,
    HOME_URL,
    MIN_AD_SETTLE_MS,
    ALLOWED_DELAYS,
    DEFAULT_SETTINGS,
    normalizeSettings
  });
});
