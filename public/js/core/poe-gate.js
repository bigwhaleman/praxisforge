// 求是天枢 · PraxisForge — Open Thought-Experiment & Counterfactual Lab Wrapper (V2.4: Non-Blocking, Zero Telemetry)

import { SITE_CONFIG } from './site-config.js';
import { setLatestSimSnapshot } from './fp-telemetry.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizePredictionSpec(protocol) {
  const raw = protocol?.poe || protocol?.prediction || protocol?.predictionGate || null;
  if (!raw || typeof raw !== 'object') return null;

  const options = Array.isArray(raw.options)
    ? raw.options.map((opt, idx) =>
        typeof opt === 'string'
          ? { id: String(idx), label: opt }
          : { id: String(opt?.id ?? idx), label: String(opt?.label ?? opt?.text ?? `视角 ${idx + 1}`) }
      )
    : [];

  return {
    prompt: String(raw.prompt || '调节沙盒参数时，不妨顺带思考以下启发问题：'),
    options,
    correctId:
      raw.correctId !== undefined
        ? String(raw.correctId)
        : raw.answer !== undefined
          ? String(raw.answer)
          : options[0]?.id ?? '0',
    explanation: String(raw.explanation || raw.explain || ''),
  };
}

function normalizeCounterfactual(protocol) {
  if (protocol?.counterfactual && typeof protocol.counterfactual === 'object') {
    const cf = protocol.counterfactual;
    return [
      {
        id: 'cf_main',
        label: String(cf.label || '开启反事实条件'),
        desc: String(cf.desc || ''),
        effectSummary: String(cf.effectSummary || cf.brokenBanner || ''),
      },
    ];
  }
  if (Array.isArray(protocol?.toggles)) {
    return protocol.toggles.map((t, idx) => ({
      id: String(t.id || `cf-${idx}`),
      label: String(t.label || `反事实条件 ${idx + 1}`),
      desc: String(t.desc || ''),
      effectSummary: String(t.effectSummary || t.brokenBanner || t.consequence || ''),
    }));
  }
  return [];
}

export function evaluatePoePrediction(predSpec, userInput) {
  if (!predSpec) {
    return { hit: true, score: 1, errorRatio: 0, predictedLabel: '', expectedLabel: '' };
  }
  const pickedId = String(userInput ?? '');
  const hit = pickedId === String(predSpec.correctId);
  const pickedOpt = predSpec.options.find((o) => o.id === pickedId);
  const correctOpt = predSpec.options.find((o) => o.id === String(predSpec.correctId));
  return {
    hit,
    score: hit ? 1 : 0,
    errorRatio: hit ? 0 : 1,
    predictedLabel: pickedOpt?.label || pickedId,
    expectedLabel: correctOpt?.label || String(predSpec.correctId),
  };
}

/**
 * Wraps any PraxisForge Canvas lab (`mountLab`) with:
 * - Zero-delay, completely unblocked interactive canvas
 * - Optional collapsible thought-experiment guide (free to inspect without picking or grading)
 * - Counterfactual toggle bar wired directly into `labHandle.setCounterfactual(bool)`
 * - Zero telemetry writes (V2.4)
 */
export function wrapLabWithPoe(containerEl, labId, mountFn, protocol = null, hooks = {}) {
  if (!containerEl || typeof mountFn !== 'function') return { cleanup() {} };

  const predSpec = normalizePredictionSpec(protocol);
  const cfList = normalizeCounterfactual(protocol);
  const topicId = String(protocol?.topicId || hooks?.topicId || '').trim();
  const pillarId = String(protocol?.pillarId || hooks?.pillarId || '').trim();
  const title = String(protocol?.title || hooks?.title || labId || '方法论沙盒');

  containerEl.innerHTML = '';
  const wrapEl = document.createElement('div');
  wrapEl.className = 'fp-lab-wrap';
  wrapEl.dataset.labId = String(labId || '');

  const topSlot = document.createElement('div');
  topSlot.className = 'fp-poe-top-slot';

  const labHost = document.createElement('div');
  labHost.className = 'fp-lab-host';

  const cfSlot = document.createElement('div');
  cfSlot.className = 'fp-cf-slot';

  const feedbackSlot = document.createElement('div');
  feedbackSlot.className = 'fp-poe-feedback-slot';

  wrapEl.appendChild(topSlot);
  wrapEl.appendChild(labHost);
  wrapEl.appendChild(cfSlot);
  wrapEl.appendChild(feedbackSlot);
  containerEl.appendChild(wrapEl);

  // Mount underlying Canvas lab immediately (never blocked by overlay)
  const rawHandle = mountFn(labHost);
  const labHandle =
    rawHandle && typeof rawHandle === 'object'
      ? rawHandle
      : { cleanup: typeof rawHandle === 'function' ? rawHandle : () => {} };

  let cfActive = false;
  let guideState = {
    expanded: false,
    selectedId: null,
    showAnalysis: false,
  };

  function buildGuideCardHtml() {
    if (!predSpec) return '';
    const refOpt = predSpec.options.find((o) => o.id === String(predSpec.correctId));
    return `
      <div class="fp-poe-card fp-poe-card--inline">
        <div class="fp-poe-badge-row">
          <span class="fp-poe-tag">开放式思维实验</span>
          <span class="fp-poe-subtag">可直接推演画布，也可任选视角或直看解析</span>
        </div>
        <div class="fp-poe-prompt">${escapeHtml(predSpec.prompt)}</div>
        ${
          predSpec.options.length
            ? `
          <div class="fp-poe-options">
            ${predSpec.options
              .map(
                (opt) => `
              <button type="button" class="fp-poe-opt${guideState.selectedId === opt.id ? ' is-selected' : ''}" data-poe-opt="${escapeHtml(opt.id)}">
                ${escapeHtml(opt.label)}
              </button>
            `
              )
              .join('')}
          </div>
        `
            : ''
        }
        <div class="fp-poe-actions">
          <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-poe-reveal>
            ${guideState.showAnalysis ? '收起原著机制解析' : '查看原著机制解析（无需先选）'}
          </button>
          <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-poe-ask-coach>
            带入 AI 共研台探讨 →
          </button>
        </div>
        ${
          guideState.showAnalysis
            ? `
          <div class="fp-poe-feedback">
            <div class="fp-poe-fb-head">
              <strong>机制观察与原著对照</strong>
              ${refOpt ? `<span class="af-badge af-badge-mono">原著核心走向：${escapeHtml(refOpt.label)}</span>` : ''}
            </div>
            <div class="fp-poe-fb-explain">
              ${predSpec.explanation ? escapeHtml(predSpec.explanation) : '建议拖动下方沙盒参数，观察不同条件组合下的系统演化。'}
            </div>
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  function renderCounterfactualBar() {
    if (!cfList.length) {
      cfSlot.innerHTML = '';
      return;
    }
    const cf = cfList[0];
    cfSlot.innerHTML = `
      <div class="fp-cf-bar">
        <div style="min-width:0;flex:1;">
          <div style="font-size:12px;font-weight:700;color:var(--af-ink);">反事实条件推演</div>
          ${cf.desc ? `<div style="font-size:11.5px;color:var(--af-ink-2);">${escapeHtml(cf.desc)}</div>` : ''}
        </div>
        <button type="button" class="fp-cf-btn${cfActive ? ' is-active' : ''}" data-cf-toggle aria-pressed="${cfActive}">
          ${cfActive ? '● 已开启：' : '○ 开启：'}${escapeHtml(cf.label)}
        </button>
      </div>
      ${
        cfActive && cf.effectSummary
          ? `<div class="fp-cf-banner"><strong>反事实后果观察：</strong>${escapeHtml(cf.effectSummary)}</div>`
          : ''
      }
    `;
  }

  function renderPoeChrome() {
    if (!predSpec) {
      topSlot.innerHTML = '';
      feedbackSlot.innerHTML = '';
      return;
    }

    topSlot.innerHTML = `
      <div class="fp-poe-strip">
        <button type="button" class="fp-poe-strip-toggle" data-poe-expand aria-expanded="${guideState.expanded}">
          <span class="fp-poe-tag">启发问题</span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(predSpec.prompt)}</span>
          <span class="fp-poe-strip-caret">${guideState.expanded ? '收起 ▲' : '展开引导 ▼'}</span>
        </button>
      </div>
      ${guideState.expanded ? `<div class="fp-poe-inline-drawer">${buildGuideCardHtml()}</div>` : ''}
    `;
    feedbackSlot.innerHTML = '';
  }

  function handleWrapClick(e) {
    const expandBtn = e.target.closest('[data-poe-expand]');
    if (expandBtn) {
      guideState.expanded = !guideState.expanded;
      renderPoeChrome();
      return;
    }

    const optBtn = e.target.closest('[data-poe-opt]');
    if (optBtn) {
      guideState.selectedId = optBtn.dataset.poeOpt;
      guideState.showAnalysis = true;
      const pickedOpt = predSpec?.options?.find((o) => o.id === guideState.selectedId);
      setLatestSimSnapshot({
        labId,
        topicId,
        prediction: pickedOpt?.label || guideState.selectedId,
        togglesOff: cfActive ? [cfList[0]?.label || '反事实条件'] : [],
      });
      renderPoeChrome();
      return;
    }

    const revealBtn = e.target.closest('[data-poe-reveal]');
    if (revealBtn) {
      guideState.showAnalysis = !guideState.showAnalysis;
      renderPoeChrome();
      return;
    }

    const cfBtn = e.target.closest('[data-cf-toggle]');
    if (cfBtn) {
      cfActive = !cfActive;
      if (typeof labHandle.setCounterfactual === 'function') {
        labHandle.setCounterfactual(cfActive);
      }
      renderCounterfactualBar();
      return;
    }

    const coachBtn = e.target.closest('[data-poe-ask-coach]');
    if (coachBtn) {
      const pickedOpt = predSpec?.options?.find((o) => o.id === guideState.selectedId);
      window.dispatchEvent(
        new CustomEvent(`${SITE_CONFIG.eventPrefix}:ask-coach`, {
          detail: {
            labId,
            topicId,
            pillarId,
            title,
            simSnapshot: {
              labId,
              topicId,
              prediction: pickedOpt?.label || '',
              togglesOff: cfActive ? [cfList[0]?.label || '反事实条件'] : [],
            },
          },
        })
      );
    }
  }

  wrapEl.addEventListener('click', handleWrapClick);

  renderPoeChrome();
  renderCounterfactualBar();

  const cleanup = () => {
    wrapEl.removeEventListener('click', handleWrapClick);
    if (typeof labHandle.cleanup === 'function') {
      labHandle.cleanup();
    }
  };

  return {
    cleanup,
    setCounterfactual(flag) {
      cfActive = Boolean(flag);
      if (typeof labHandle.setCounterfactual === 'function') labHandle.setCounterfactual(cfActive);
      renderCounterfactualBar();
    },
    reset() {
      cfActive = false;
      guideState = { expanded: false, selectedId: null, showAnalysis: false };
      if (typeof labHandle.reset === 'function') labHandle.reset();
      if (typeof labHandle.setCounterfactual === 'function') labHandle.setCounterfactual(false);
      renderPoeChrome();
      renderCounterfactualBar();
    },
  };
}
