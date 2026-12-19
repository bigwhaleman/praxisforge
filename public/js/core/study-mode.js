// 求是天枢 · PraxisForge — Global Learning Mode ('explore' | 'train')

import { SITE_CONFIG } from './site-config.js';

export const LEARNING_MODE_STORAGE_KEY = `${SITE_CONFIG.storagePrefix}_learning_mode_v1`;
export const LEARNING_MODE_EVENT = `${SITE_CONFIG.eventPrefix}:learningmodechange`;

const listeners = new Set();

export function normalizeLearningMode(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'train' || s === 'training' || s === 'dojo') {
    return 'train';
  }
  return 'explore';
}

function readPersistedMode() {
  try {
    if (typeof localStorage === 'undefined') return 'explore';
    return normalizeLearningMode(localStorage.getItem(LEARNING_MODE_STORAGE_KEY));
  } catch {
    return 'explore';
  }
}

function syncDomDataset(mode) {
  try {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.dataset.learningMode = mode;
    }
  } catch {
    // ignore in non-DOM environments
  }
}

let currentMode = readPersistedMode();
syncDomDataset(currentMode);

export function getLearningMode() {
  return currentMode;
}

export function setLearningMode(mode, opts = {}) {
  const next = normalizeLearningMode(mode);
  const prev = currentMode;
  const { persist = true, silent = false, source = 'api' } = opts || {};

  currentMode = next;
  syncDomDataset(next);

  if (persist) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LEARNING_MODE_STORAGE_KEY, next);
      }
    } catch {
      // ignore storage errors
    }
  }

  if (!silent && next !== prev) {
    const detail = { mode: next, prevMode: prev, source };
    for (const fn of listeners) {
      try {
        fn(next, detail);
      } catch {
        // isolate subscriber errors
      }
    }
    try {
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent(LEARNING_MODE_EVENT, { detail }));
      }
    } catch {
      // ignore in headless env
    }
  }

  return currentMode;
}

export function toggleLearningMode(opts = {}) {
  return setLearningMode(currentMode === 'train' ? 'explore' : 'train', {
    source: 'toggle',
    ...opts,
  });
}

export function onLearningModeChange(fn) {
  if (typeof fn !== 'function') return () => {};
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/**
 * Optional legacy mount helper kept exported for static-import compatibility.
 * V2.4 removes the topbar explore/train switcher in favor of free reading.
 */
export function mountStudyModeToggle(hostEl) {
  if (!hostEl || typeof document === 'undefined') return () => {};

  const wrap = document.createElement('div');
  wrap.className = 'fp-mode-pill';
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', '研习视角');

  wrap.innerHTML = `
    <button type="button" class="fp-mode-btn" data-mode="explore" aria-pressed="false" title="自由阅览原著、批注与方法论沙盒">
      <span class="fp-mode-lbl">阅览</span>
    </button>
    <button type="button" class="fp-mode-btn" data-mode="train" aria-pressed="false" title="深入研读与对照">
      <span class="fp-mode-lbl">精研</span>
    </button>
  `;

  const btns = Array.from(wrap.querySelectorAll('.fp-mode-btn'));

  const syncButtons = (mode) => {
    wrap.dataset.mode = mode;
    for (const btn of btns) {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  };

  const handleClick = (e) => {
    const btn = e.target?.closest?.('.fp-mode-btn');
    if (!btn) return;
    const targetMode = btn.dataset.mode;
    if (targetMode) {
      setLearningMode(targetMode, { source: 'topbar-pill' });
    }
  };

  wrap.addEventListener('click', handleClick);
  syncButtons(getLearningMode());

  hostEl.innerHTML = '';
  hostEl.appendChild(wrap);

  const unsub = onLearningModeChange((mode) => syncButtons(mode));

  return () => {
    unsub();
    wrap.removeEventListener('click', handleClick);
    if (wrap.parentNode === hostEl) {
      hostEl.removeChild(wrap);
    }
  };
}
