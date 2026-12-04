/**
 * OutroHome for YouTube™ — Toolbar Popup Controller
 * Maintainer: OutroHome Contributors
 * License: MIT
 */

(function initOutroHomePopup() {
  'use strict';

  const config = globalThis.OutroHomeConfig;
  if (!config) {
    return;
  }

  const { STORAGE_KEY, normalizeSettings } = config;
  const CHECKBOX_KEYS = [
    'enabled',
    'pauseInPlaylist',
    'pauseWhenAutoplayOn',
    'pauseWhileTyping',
    'pauseWhenScrolledDown'
  ];

  const controlsSection = document.getElementById('outrohome-controls');
  const delaySelect = document.getElementById('delaySeconds');
  const inputs = {};
  for (const key of CHECKBOX_KEYS) {
    inputs[key] = document.getElementById(key);
  }

  function applySettingsToUi(settings) {
    const normalized = normalizeSettings(settings);
    for (const key of CHECKBOX_KEYS) {
      if (inputs[key]) {
        inputs[key].checked = normalized[key];
      }
    }
    if (delaySelect) {
      delaySelect.value = String(normalized.delaySeconds);
    }
    updateDisabledAppearance(normalized.enabled);
  }

  function updateDisabledAppearance(enabled) {
    if (controlsSection) {
      controlsSection.classList.toggle('is-disabled', !enabled);
    }
    const subControls = [
      delaySelect,
      inputs.pauseInPlaylist,
      inputs.pauseWhenAutoplayOn,
      inputs.pauseWhileTyping,
      inputs.pauseWhenScrolledDown
    ];
    for (const el of subControls) {
      if (el) {
        el.disabled = !enabled;
      }
    }
  }

  function readSettingsFromUi() {
    return normalizeSettings({
      enabled: inputs.enabled ? inputs.enabled.checked : true,
      delaySeconds: delaySelect ? Number(delaySelect.value) : 3,
      pauseInPlaylist: inputs.pauseInPlaylist ? inputs.pauseInPlaylist.checked : true,
      pauseWhenAutoplayOn: inputs.pauseWhenAutoplayOn ? inputs.pauseWhenAutoplayOn.checked : true,
      pauseWhileTyping: inputs.pauseWhileTyping ? inputs.pauseWhileTyping.checked : true,
      pauseWhenScrolledDown: inputs.pauseWhenScrolledDown
        ? inputs.pauseWhenScrolledDown.checked
        : true
    });
  }

  function saveCurrentSettings() {
    const nextSettings = readSettingsFromUi();
    updateDisabledAppearance(nextSettings.enabled);
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      try {
        chrome.storage.local.set({ [STORAGE_KEY]: nextSettings }, () => {
          void (chrome.runtime && chrome.runtime.lastError);
        });
      } catch {
        // Ignore storage errors if extension context is reloading.
      }
    }
  }

  function init() {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      try {
        chrome.storage.local.get(STORAGE_KEY, (stored) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            applySettingsToUi();
            return;
          }
          applySettingsToUi(stored ? stored[STORAGE_KEY] : undefined);
        });
        if (chrome.storage.onChanged) {
          chrome.storage.onChanged.addListener((changes, areaName) => {
            if (areaName === 'local' && changes[STORAGE_KEY]) {
              applySettingsToUi(changes[STORAGE_KEY].newValue);
            }
          });
        }
      } catch {
        applySettingsToUi();
      }
    } else {
      applySettingsToUi();
    }

    for (const key of CHECKBOX_KEYS) {
      if (inputs[key]) {
        inputs[key].addEventListener('change', saveCurrentSettings);
      }
    }
    if (delaySelect) {
      delaySelect.addEventListener('change', saveCurrentSettings);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
