// 求是天枢 · PraxisForge — Pluggable First-Principles Dojo Question Engine

import { RADAR_DIM_IDS } from './site-config.js';
import { recordFpEvent } from './fp-telemetry.js';

const registry = new Map();
const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function normalizeKind(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s || s === 'mcq4' || s === 'choice' || s === 'single_choice') return 'mcq';
  return s;
}

export function mapKindToCapabilityDim(kind, q = null) {
  if (q?.fpDim && RADAR_DIM_IDS.includes(q.fpDim)) return q.fpDim;
  if (q?.capabilityDim && RADAR_DIM_IDS.includes(q.capabilityDim)) return q.capabilityDim;
  const k = normalizeKind(kind);
  switch (k) {
    case 'contradiction_diag':
      return 'scaling';
    case 'practice_audit':
      return 'falsification';
    case 'historical_transfer':
      return 'counterfactual';
    case 'mcq':
      return 'prediction';
    default:
      return 'scaling';
  }
}

export function normalizeQuestion(q) {
  if (!q || typeof q !== 'object') {
    return { id: '', kind: 'mcq', mode: 'editorial', options: [], answer: 0, excludedIdx: [], optionNotes: [] };
  }
  const kind = normalizeKind(q.kind || q.interaction);
  const capabilityDim = mapKindToCapabilityDim(kind, q);
  const rawMode = String(q.mode ?? '').trim().toLowerCase();
  const mode = rawMode === 'fact_check' || rawMode === 'tradeoff' || rawMode === 'editorial'
    ? rawMode
    : 'editorial';
  const excludedIdx = Array.isArray(q.excludedIdx)
    ? q.excludedIdx.filter((n) => Number.isInteger(n) && n >= 0)
    : [];
  const optionNotes = Array.isArray(q.optionNotes) ? q.optionNotes.map(String) : [];
  return {
    ...q,
    kind,
    mode,
    excludedIdx,
    optionNotes,
    capabilityDim,
    fpDim: q.fpDim || capabilityDim,
  };
}

export function registerQuestionKind(kind, plugin) {
  const key = normalizeKind(kind);
  if (!plugin || typeof plugin.render !== 'function' || typeof plugin.grade !== 'function') {
    throw new Error(`Invalid dojo question plugin for kind "${key}"`);
  }
  const entry = {
    kind: key,
    label: String(plugin.label || key),
    shortLabel: String(plugin.shortLabel || plugin.label || key),
    badge: String(plugin.badge || ''),
    capabilityDim: plugin.capabilityDim || mapKindToCapabilityDim(key),
    render: plugin.render,
    grade: plugin.grade,
  };
  registry.set(key, entry);
  return entry;
}

export function getQuestionKind(kind) {
  const key = normalizeKind(kind);
  return registry.get(key) || registry.get('mcq') || null;
}

export function listQuestionKinds() {
  return Array.from(registry.values()).map((p) => ({
    kind: p.kind,
    label: p.label,
    shortLabel: p.shortLabel,
    badge: p.badge,
    capabilityDim: p.capabilityDim,
  }));
}

export function gradeQuestion(q, response) {
  const nq = normalizeQuestion(q);
  const plugin = getQuestionKind(nq.kind);
  const raw = plugin ? plugin.grade(nq, response) : { isCorrect: false, score: 0, diagnostic: '未知题型' };

  const isCorrect = Boolean(raw?.isCorrect ?? raw?.correct);
  const score = Number.isFinite(Number(raw?.score))
    ? Math.max(0, Math.min(1, Number(raw.score)))
    : isCorrect
      ? 1
      : 0;
  const grade = raw?.grade || (isCorrect ? (score >= 0.95 ? 'gold' : 'pass') : 'fail');
  const srsQuality = Number.isFinite(Number(raw?.srsQuality))
    ? Math.max(1, Math.min(5, Math.round(Number(raw.srsQuality))))
    : isCorrect
      ? grade === 'gold'
        ? 5
        : 4
      : 2;

  return {
    isCorrect,
    correct: isCorrect,
    score,
    grade,
    diagnostic: String(raw?.diagnostic || (isCorrect ? '判断准确，切中方法论要害' : '存在偏差，建议对照文献解析并入炉巩固')),
    trapTag: String(raw?.trapTag || nq.trapTag || ''),
    details: raw?.details ?? null,
    errorMag: Number.isFinite(Number(raw?.errorMag)) ? Number(raw.errorMag) : null,
    srsQuality,
    capabilityDim: raw?.capabilityDim || mapKindToCapabilityDim(nq.kind, nq),
    kind: nq.kind,
  };
}

export function renderQuestionInteractive(containerEl, q, state = {}, callbacks = {}) {
  if (!containerEl) return () => {};
  const nq = normalizeQuestion(q);
  const plugin = getQuestionKind(nq.kind);
  if (!plugin) return () => {};

  const cbObj = typeof callbacks === 'function' ? { onChange: callbacks } : callbacks || {};

  const submitHandler = (response) => {
    const gradeRes = gradeQuestion(nq, response);
    const entry = String(cbObj.entry ?? state?.entry ?? '').trim().toLowerCase();
    // V2.4 入口隔离：仅当明确来自 #dojo 入口且为 fact_check 题时才记录评测遥测；非事实题一律不触发 recordFpEvent
    if (cbObj.recordTelemetry !== false && nq.mode === 'fact_check' && entry === 'dojo') {
      recordFpEvent({
        entry: 'dojo',
        mode: 'fact_check',
        domain: 'dojo_fp',
        subtype: nq.kind,
        capabilityDim: gradeRes.capabilityDim,
        topicId: nq.topicId || '',
        pillarId: nq.pillarId || '',
        questionId: nq.id || '',
        score: gradeRes.score,
        errorMag: gradeRes.errorMag ?? null,
        meta: {
          entry: 'dojo',
          mode: 'fact_check',
          kind: nq.kind,
          isCorrect: gradeRes.isCorrect,
          diagnostic: gradeRes.diagnostic,
        },
      });
    }
    if (typeof cbObj.onSubmit === 'function') cbObj.onSubmit(response, gradeRes);
    return gradeRes;
  };

  const hybridCallback = (response) => {
    if (typeof cbObj.onChange === 'function') cbObj.onChange(response);
    else if (typeof cbObj.onSelect === 'function') cbObj.onSelect(response);
  };
  hybridCallback.onChange = (response) => {
    if (typeof cbObj.onChange === 'function') cbObj.onChange(response);
  };
  hybridCallback.onSelect = (response) => {
    if (typeof cbObj.onSelect === 'function') cbObj.onSelect(response);
    if (typeof cbObj.onChange === 'function') cbObj.onChange(response);
  };
  hybridCallback.onSubmit = submitHandler;

  return plugin.render(containerEl, nq, state || {}, hybridCallback);
}

export function createTargetedQueue(questions = [], radar = null, opts = {}) {
  const list = Array.isArray(questions) ? questions.map(normalizeQuestion) : [];
  if (list.length === 0) return [];

  const limit = Math.max(1, Number(opts.limit) || 12);
  const preferFpKinds = opts.preferFpKinds !== false;
  const targetDim = opts.targetDim || radar?.weakestDim || 'scaling';

  const scores = radar?.scores || {};
  const dimOrder = [...RADAR_DIM_IDS].sort((a, b) => {
    if (a === targetDim && b !== targetDim) return -1;
    if (b === targetDim && a !== targetDim) return 1;
    return (Number(scores[a]) || 0) - (Number(scores[b]) || 0);
  });
  const dimRank = new Map(dimOrder.map((d, idx) => [d, idx]));

  const masteredSet = new Set(Array.isArray(opts.clearedIds) ? opts.clearedIds : []);
  const mistakeSet = new Set(Array.isArray(opts.mistakeIds) ? opts.mistakeIds : []);

  const scored = list.map((q, origIdx) => {
    const dim = mapKindToCapabilityDim(q.kind, q);
    const rank = dimRank.has(dim) ? dimRank.get(dim) : 99;
    let priority = (6 - rank) * 20;
    if (dim === targetDim) priority += 40;
    if (preferFpKinds && q.kind !== 'mcq') priority += 25;
    if (mistakeSet.has(q.id)) priority += 18;
    if (masteredSet.has(q.id)) priority -= 12;
    return { q, priority, origIdx };
  });

  scored.sort((a, b) => (b.priority !== a.priority ? b.priority - a.priority : a.origIdx - b.origIdx));

  const picked = [];
  const usedIds = new Set();
  const topicCount = new Map();
  for (const item of scored) {
    if (picked.length >= limit) break;
    if (usedIds.has(item.q.id)) continue;
    const tid = item.q.topicId || '__none__';
    const cur = topicCount.get(tid) || 0;
    if (cur >= 2 && scored.length > limit * 1.5) continue;
    usedIds.add(item.q.id);
    topicCount.set(tid, cur + 1);
    picked.push(item.q);
  }
  if (picked.length < limit) {
    for (const item of scored) {
      if (picked.length >= limit) break;
      if (usedIds.has(item.q.id)) continue;
      usedIds.add(item.q.id);
      picked.push(item.q);
    }
  }
  return picked;
}

// ============================================================================
// Built-in Plugins for MCQ & 3 Praxis First-Principles Diagnostic Kinds
// ============================================================================

function extractChoiceList(q) {
  if (Array.isArray(q.options) && q.options.length > 0) {
    return q.options.map((item, idx) =>
      typeof item === 'string'
        ? { id: idx, label: item }
        : { id: item.id ?? idx, label: item.label || item.text || String(item) }
    );
  }
  if (Array.isArray(q.steps) && q.steps.length > 0) {
    return q.steps.map((item, idx) =>
      typeof item === 'string'
        ? { id: idx, label: item }
        : { id: item.id ?? idx, label: item.label || item.text || item.title || String(item) }
    );
  }
  return [];
}

function createChoicePlugin({ kind, label, shortLabel, badge, capabilityDim }) {
  return {
    label,
    shortLabel,
    badge,
    capabilityDim,
    render(containerEl, q, state = {}, callbacks = {}) {
      const choices = extractChoiceList(q);
      const locked = Boolean(state.submitted || state.locked);
      const chosen = state.response ?? state.chosen ?? null;

      const isSameChoice = (a, b) => a !== null && a !== undefined && String(a) === String(b);

      containerEl.innerHTML = `
        <div class="af-q-options">
          ${choices
            .map((opt, idx) => {
              const isSelected = isSameChoice(chosen, opt.id);
              const isAnswer = isSameChoice(q.answer, opt.id);
              let cls = 'af-q-opt';
              if (locked) {
                if (isAnswer) cls += ' correct';
                else if (isSelected) cls += ' wrong';
              } else if (isSelected) {
                cls += ' selected';
              }
              return `
                <button type="button" class="${cls}" data-dojo-choice="${escapeHtml(String(opt.id))}" ${locked ? 'disabled' : ''}>
                  <span class="af-q-letter">${OPTION_LETTERS[idx] || idx + 1}</span>
                  <span>${escapeHtml(opt.label)}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `;

      const onClick = (e) => {
        if (locked) return;
        const btn = e.target.closest('[data-dojo-choice]');
        if (!btn) return;
        const rawVal = btn.dataset.dojoChoice;
        const matched = choices.find((c) => String(c.id) === rawVal);
        const val = matched ? matched.id : rawVal;
        if (typeof callbacks.onSelect === 'function') callbacks.onSelect(val);
        else if (typeof callbacks === 'function') callbacks(val);
      };

      containerEl.addEventListener('click', onClick);
      return () => containerEl.removeEventListener('click', onClick);
    },
    grade(q, response) {
      const isCorrect =
        response !== null && response !== undefined && String(response) === String(q.answer);
      return {
        isCorrect,
        correct: isCorrect,
        score: isCorrect ? 1 : 0,
        grade: isCorrect ? 'gold' : 'fail',
        capabilityDim: mapKindToCapabilityDim(kind, q),
        diagnostic: isCorrect
          ? '切中要害！准确把握了《毛选》原文脉络与实践方法论。'
          : '判断存在偏差，请仔细核对下方原文出处与方法论辨析。',
      };
    },
  };
}

registerQuestionKind(
  'mcq',
  createChoicePlugin({
    kind: 'mcq',
    label: '精读思辨选择',
    shortLabel: '精读选择',
    badge: '原文与脉络',
    capabilityDim: 'prediction',
  })
);

registerQuestionKind(
  'contradiction_diag',
  createChoicePlugin({
    kind: 'contradiction_diag',
    label: '主要矛盾诊断',
    shortLabel: '矛盾诊断',
    badge: '矛盾抓主线',
    capabilityDim: 'scaling',
  })
);

registerQuestionKind(
  'practice_audit',
  createChoicePlugin({
    kind: 'practice_audit',
    label: '调研与反本本排雷',
    shortLabel: '反本本排雷',
    badge: '实事求是',
    capabilityDim: 'falsification',
  })
);

registerQuestionKind(
  'historical_transfer',
  createChoicePlugin({
    kind: 'historical_transfer',
    label: '历史语境与当代迁移',
    shortLabel: '语境迁移',
    badge: '条件转化',
    capabilityDim: 'counterfactual',
  })
);
