// 求是天枢 · PraxisForge — 自选练习与案例对照视图（V2.4 二级可选工具）
// 分区：原文核对自检（fact_check 63 题） / 案例剖析与条件对照（tradeoff 14 题 + editorial 43 题） / 稍后再看 / 历史归档记录（只读）
// 原则：去考官腔、无六维雷达、非事实题零判分零埋点、退出判分的旧错题无债只读归档

import { PILLARS, TOPICS } from './data/curriculum-data.js';
import { DOJO_QUESTIONS } from './data/dojo-questions.js';
import * as fpTelemetry from './core/fp-telemetry.js';
import * as storeMod from './store.js';

const LOCAL_DOJO_KEY = 'praxisforge_dojo_stats_v1';
const STYLE_EL_ID = 'pf-dojo-v24-style';
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const CASES_PAGE_SIZE = 12;

const CASE_FILTER_LABELS = {
  all: '全部案例',
  tradeoff: '多路径条件取舍',
  editorial: '编者解读与底线排雷',
};

const KIND_SUBTITLES = {
  mcq: '文本与方法辨析',
  contradiction_diag: '主次矛盾剖析',
  practice_audit: '实践调研审校',
  historical_transfer: '历史语境迁移',
};

const KIND_TO_DIM = {
  contradiction_diag: 'scaling',
  practice_audit: 'falsification',
  historical_transfer: 'counterfactual',
  mcq: 'retention',
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadLocalStats() {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(LOCAL_DOJO_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLocalStats(stats) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(LOCAL_DOJO_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

function injectScopedStyle() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_EL_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_EL_ID;
  style.textContent = `
    .pf-dojo-v24-banner {
      padding: 12px 16px;
      border-radius: 10px;
      background: var(--af-surface-2, #F4EFE6);
      border: 1px solid var(--af-border, #E2D8C5);
      color: var(--af-ink-2, #524941);
      font-size: 13px;
      line-height: 1.65;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .pf-dojo-v24-toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }
    .pf-dojo-v24-card {
      background: var(--af-surface, #FFFDF9);
      border: 1px solid var(--af-border, #E2D8C5);
      border-radius: 12px;
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .pf-dojo-v24-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .pf-dojo-v24-meta-left {
      display: flex;
      align-items: center;
      gap: 7px;
      flex-wrap: wrap;
    }
    .pf-dojo-v24-tag {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 600;
      border: 1px solid var(--af-border, #DDD3C0);
      background: var(--af-surface-2, #F6F1E7);
      color: var(--af-ink-2, #4A423A);
    }
    .pf-dojo-v24-tag.is-fact {
      background: rgba(45, 106, 79, 0.08);
      border-color: rgba(45, 106, 79, 0.25);
      color: var(--af-emerald, #2D6A4F);
    }
    .pf-dojo-v24-tag.is-tradeoff {
      background: rgba(166, 106, 34, 0.09);
      border-color: rgba(166, 106, 34, 0.28);
      color: var(--pf-gold, #8F5819);
    }
    .pf-dojo-v24-tag.is-editorial {
      background: rgba(29, 53, 87, 0.07);
      border-color: rgba(29, 53, 87, 0.22);
      color: #243B55;
    }
    .pf-dojo-v24-tag.is-excluded {
      background: rgba(155, 34, 38, 0.07);
      border-color: rgba(155, 34, 38, 0.28);
      color: var(--af-accent, #9B2226);
    }
    .pf-dojo-v24-tag.is-archive {
      background: rgba(110, 100, 88, 0.08);
      border-color: rgba(110, 100, 88, 0.24);
      color: var(--af-ink-3, #6E6458);
    }
    .pf-dojo-v24-scenario {
      padding: 12px 15px;
      border-radius: 9px;
      background: var(--af-surface-2, #F4EFE6);
      border-left: 3px solid var(--pf-gold, #A66A22);
      font-size: 13.5px;
      line-height: 1.7;
      color: var(--af-ink-2, #4A423A);
    }
    .pf-dojo-v24-prompt {
      margin: 0;
      font-size: 16px;
      line-height: 1.58;
      font-weight: 700;
      color: var(--af-ink, #1C1917);
    }
    .pf-dojo-v24-opt-list {
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .pf-dojo-v24-case-opt {
      padding: 11px 14px;
      border-radius: 9px;
      border: 1px solid var(--af-border, #E2D8C5);
      background: var(--af-surface, #FFFDF9);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .pf-dojo-v24-case-opt.is-excluded {
      background: rgba(155, 34, 38, 0.025);
      border-color: rgba(155, 34, 38, 0.2);
    }
    .pf-dojo-v24-case-opt.is-highlight {
      background: rgba(45, 106, 79, 0.035);
      border-color: rgba(45, 106, 79, 0.25);
    }
    .pf-dojo-v24-case-opt.is-balance {
      background: rgba(166, 106, 34, 0.045);
      border-color: rgba(166, 106, 34, 0.28);
    }
    .pf-dojo-v24-opt-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      font-size: 14px;
      line-height: 1.55;
      color: var(--af-ink, #1C1917);
    }
    .pf-dojo-v24-opt-note {
      font-size: 13px;
      line-height: 1.66;
      color: var(--af-ink-2, #524941);
      padding-top: 6px;
      border-top: 1px dashed var(--af-border, #E2D8C5);
    }
    .pf-dojo-v24-analysis-box {
      padding: 13px 15px;
      border-radius: 9px;
      background: var(--af-surface-2, #F5F0E6);
      border: 1px solid var(--af-border, #E2D8C5);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .pf-dojo-v24-bookmark-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 7px;
      border: 1px solid var(--af-border, #DDD3C0);
      background: var(--af-surface, #FFFDF9);
      color: var(--af-ink-2, #524941);
      font-size: 12px;
      cursor: pointer;
      transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }
    .pf-dojo-v24-bookmark-btn:hover {
      border-color: var(--af-accent, #9B2226);
      color: var(--af-accent, #9B2226);
    }
    .pf-dojo-v24-bookmark-btn.is-saved {
      background: rgba(155, 34, 38, 0.08);
      border-color: rgba(155, 34, 38, 0.35);
      color: var(--af-accent, #9B2226);
      font-weight: 600;
    }
    .pf-dojo-v24-card-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      padding-top: 4px;
    }
    .pf-dojo-v24-pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding-top: 6px;
    }

    @media (max-width: 768px) {
      #view-dojo .af-page {
        gap: 12px;
      }

      #view-dojo .af-page-head {
        gap: 8px;
      }

      #view-dojo .af-page-title {
        font-size: 20px;
        line-height: 1.24;
      }

      #view-dojo .af-page-sub {
        margin-top: 4px;
        font-size: 12.5px;
        line-height: 1.48;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      #view-dojo #pf-dojo-subtabs {
        width: 100%;
      }

      #view-dojo #pf-dojo-subtabs .af-seg-tab {
        flex-shrink: 0;
        min-height: 40px;
        height: 40px;
        padding: 0 12px;
        font-size: 12.5px;
      }

      #view-dojo .pf-dojo-v24-banner {
        padding: 10px 12px;
        font-size: 12.5px;
        line-height: 1.55;
        gap: 8px;
      }

      #view-dojo .af-pills {
        width: 100%;
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        padding-bottom: 2px;
        gap: 6px;
        max-width: 100%;
      }

      #view-dojo .af-pills::-webkit-scrollbar {
        display: none;
      }

      #view-dojo .af-pill {
        flex-shrink: 0;
        min-height: 40px;
        height: 40px;
        padding: 0 12px;
        font-size: 12.5px;
      }

      #view-dojo .pf-dojo-v24-toolbar {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 8px;
        width: 100%;
      }

      #view-dojo .pf-dojo-v24-toolbar .af-select {
        max-width: none !important;
        min-width: 0;
        min-height: 40px;
        height: 40px;
        padding: 6px 8px;
        font-size: 12.5px;
      }

      #view-dojo .pf-dojo-v24-card {
        padding: 14px;
        gap: 10px;
        min-width: 0;
        max-width: 100%;
        overflow-wrap: anywhere;
      }

      #view-dojo .pf-dojo-v24-prompt {
        font-size: 15px;
        line-height: 1.52;
        overflow-wrap: anywhere;
        word-break: break-word;
      }

      #view-dojo .pf-dojo-v24-scenario,
      #view-dojo .pf-dojo-v24-case-opt,
      #view-dojo .pf-dojo-v24-opt-head,
      #view-dojo .pf-dojo-v24-opt-note,
      #view-dojo .pf-dojo-v24-analysis-box {
        min-width: 0;
        max-width: 100%;
        overflow-wrap: anywhere;
        word-break: break-word;
      }

      #view-dojo .pf-dojo-v24-analysis-box .af-badge {
        white-space: normal;
        line-height: 1.38;
        max-width: 100%;
        overflow-wrap: anywhere;
      }

      #view-dojo .pf-dojo-v24-bookmark-btn {
        min-height: 40px;
        padding: 0 12px;
      }

      #view-dojo .af-btn,
      #view-dojo .af-chip {
        min-height: 40px;
      }

      #view-dojo .ws-choice-btn {
        min-height: 44px;
        min-width: 0;
        max-width: 100%;
        overflow-wrap: anywhere;
        word-break: break-word;
      }
    }
  `;
  document.head.appendChild(style);
}

/**
 * Normalizes both MCQ and FP questions (`options` or `steps`) into unified display items
 * while preserving V2.4 tripartite metadata (`mode`, `excludedIdx`, `optionNotes`).
 */
function normalizeDojoQuestion(raw) {
  const q = raw || {};
  const kind = String(q.kind || 'mcq');
  const rawMode = String(q.mode || '').trim().toLowerCase();
  const mode = rawMode === 'fact_check' || rawMode === 'tradeoff' || rawMode === 'editorial'
    ? rawMode
    : 'editorial';
  const rawList = Array.isArray(q.options) && q.options.length
    ? q.options
    : Array.isArray(q.steps) && q.steps.length
      ? q.steps
      : [];

  const choices = rawList.map((item, idx) => {
    if (typeof item === 'string') {
      return { idx, id: String(idx), label: item, detail: '' };
    }
    return {
      idx,
      id: String(item?.id ?? idx),
      label: String(item?.label ?? item?.text ?? item?.title ?? `选项 ${LETTERS[idx] || idx + 1}`),
      detail: String(item?.detail ?? item?.desc ?? ''),
    };
  });

  let correctIdx = 0;
  if (typeof q.answer === 'number' && Number.isFinite(q.answer)) {
    correctIdx = q.answer;
  } else if (typeof q.answer === 'string') {
    const trimmed = q.answer.trim();
    const byId = choices.findIndex((c) => c.id === trimmed);
    if (byId >= 0) {
      correctIdx = byId;
    } else if (/^[A-F]$/i.test(trimmed)) {
      correctIdx = trimmed.toUpperCase().charCodeAt(0) - 65;
    } else if (/^\d+$/.test(trimmed)) {
      correctIdx = Number(trimmed);
    }
  } else if (q.correctId !== undefined) {
    const byId = choices.findIndex((c) => c.id === String(q.correctId));
    if (byId >= 0) correctIdx = byId;
  }

  const excludedIdx = Array.isArray(q.excludedIdx)
    ? q.excludedIdx.filter((n) => Number.isInteger(n) && n >= 0 && n < choices.length)
    : [];

  const optionNotes = Array.isArray(q.optionNotes) ? q.optionNotes.map(String) : [];

  return {
    ...q,
    kind,
    mode,
    excludedIdx,
    optionNotes,
    prompt: q.prompt || q.stem || '',
    scenario: q.scenario || '',
    choices,
    correctIdx: Math.max(0, Math.min(Math.max(0, choices.length - 1), correctIdx)),
    fpDim: q.fpDim || KIND_TO_DIM[kind] || 'retention',
    explanation: q.explanation || '',
    sourceRef: q.sourceRef || '',
  };
}

export function initDojoView(ctxOrRootEl, maybeNav) {
  const isEl = typeof HTMLElement !== 'undefined' && ctxOrRootEl instanceof HTMLElement;
  const ctx = isEl ? (maybeNav || {}) : (ctxOrRootEl || {});
  const rootEl = isEl ? ctxOrRootEl : (ctx.rootEl || document.getElementById('view-dojo'));

  const store = ctx.store || storeMod.store;
  const toast = typeof ctx.toast === 'function' ? ctx.toast : () => {};
  const navigate = typeof ctx.navigate === 'function'
    ? ctx.navigate
    : (view, param) => {
        const hash = param ? `#${view}/${typeof param === 'string' ? param : (param.topicId || '')}` : `#${view}`;
        window.location.hash = hash;
      };

  const ALL_QS = (Array.isArray(DOJO_QUESTIONS) ? DOJO_QUESTIONS : []).map(normalizeDojoQuestion);
  const FACT_CHECK_QS = ALL_QS.filter((q) => q.mode === 'fact_check');
  const CASE_QS = ALL_QS.filter((q) => q.mode === 'tradeoff' || q.mode === 'editorial');

  try {
    store?.registerQuestions?.(ALL_QS);
  } catch {
    // ignore
  }

  const pillarMap = new Map(PILLARS.map((p) => [p.id, p]));
  const topicMap = new Map(TOPICS.map((t) => [t.id, t]));
  const qMap = new Map(ALL_QS.map((q) => [q.id, q]));

  const ui = {
    subtab: 'fact_check', // 'fact_check' | 'cases' | 'saved' | 'archive'
    factScope: 'all', // 'all' | 'mistakes'
    caseFilter: 'all', // 'all' | 'tradeoff' | 'editorial'
    pillarId: 'all',
    topicId: 'all',
    queue: [],
    cursor: 0,
    answered: false,
    chosenIdx: -1,
    lastCorrect: false,
    sessionAnswered: 0,
    sessionCorrect: 0,
    mistakeAttempts: {}, // { [qId]: { chosenIdx, correct } }
    expandedCases: new Set(CASE_QS[0] ? [CASE_QS[0].id] : []),
    expandedSaved: new Set(),
    expandedArchive: new Set(),
    casesPage: 1,
    localStats: loadLocalStats(),
    mounted: false,
  };

  let unsubStore = null;

  function isSaved(qId) {
    return Boolean(typeof store?.isQuestionSaved === 'function' && store.isQuestionSaved(qId));
  }

  function getSavedList() {
    const rawIds = typeof store?.getSavedQuestions === 'function' ? store.getSavedQuestions() : [];
    const seen = new Set();
    const list = [];
    for (const item of rawIds) {
      const id = typeof item === 'string' ? item : String(item?.id || item?.qId || '');
      const q = qMap.get(id);
      if (!q || seen.has(q.id)) continue;
      seen.add(q.id);
      list.push(q);
    }
    return list;
  }

  function getMergedStats() {
    const fromStore = store?.getState?.()?.questionStats || {};
    return { ...ui.localStats, ...fromStore };
  }

  // 仅统计 mode === 'fact_check' 的未清零错题
  function getFactCheckMistakes() {
    const stats = getMergedStats();
    const fromStore = typeof store?.getMistakes === 'function' ? store.getMistakes() : null;
    const seen = new Set();
    const list = [];

    if (Array.isArray(fromStore)) {
      for (const item of fromStore) {
        const qId = item?.id || item?.qId || item?.questionId;
        const q = qMap.get(qId);
        if (!q || q.mode !== 'fact_check' || seen.has(q.id)) continue;
        seen.add(q.id);
        list.push({ q, wrongCount: Number(item.wrongCount || item.stats?.wrongCount || 1) });
      }
    }

    for (const [qId, st] of Object.entries(stats)) {
      if (!st || Number(st.wrongCount || 0) <= 0 || st.masteredInFurnace) continue;
      const q = qMap.get(qId);
      if (!q || q.mode !== 'fact_check' || seen.has(q.id)) continue;
      seen.add(q.id);
      list.push({ q, wrongCount: Number(st.wrongCount || 1) });
    }

    list.sort((a, b) => b.wrongCount - a.wrongCount);
    return list;
  }

  // 只读归档：汇总老账号中已退出判分题目（tradeoff / editorial）的历史作答与错题记录
  function getArchivedRecords() {
    const fromStore = typeof store?.getArchivedMistakes === 'function' ? store.getArchivedMistakes() : [];
    const seen = new Set();
    const list = [];

    if (Array.isArray(fromStore)) {
      for (const item of fromStore) {
        const qId = item?.id || item?.qId;
        const q = qMap.get(qId);
        if (!q || q.mode === 'fact_check' || seen.has(q.id)) continue;
        seen.add(q.id);
        list.push({
          q,
          attempts: Number(item.attempts || 0),
          wrongCount: Number(item.wrongCount || 0),
          correct: Number(item.correct || 0),
          hadMistake: Boolean(item.hadMistake || Number(item.wrongCount || 0) > 0),
          lastAnsweredAt: item.lastAnsweredAt || item.lastWrongAt || null,
          lastChosenIndex: item.lastChosenIndex ?? null,
        });
      }
    }

    // 兼容仅存在本地旧兜底缓存的历史记录（只读合并，不写回）
    for (const [qId, st] of Object.entries(ui.localStats || {})) {
      if (!st || (Number(st.attempts || 0) <= 0 && Number(st.wrongCount || 0) <= 0)) continue;
      const q = qMap.get(qId);
      if (!q || q.mode === 'fact_check' || seen.has(q.id)) continue;
      seen.add(q.id);
      list.push({
        q,
        attempts: Number(st.attempts || 0),
        wrongCount: Number(st.wrongCount || 0),
        correct: Number(st.correct || 0),
        hadMistake: Number(st.wrongCount || 0) > 0,
        lastAnsweredAt: st.lastAnsweredAt || st.lastWrongAt || null,
        lastChosenIndex: st.lastChosenIndex ?? null,
      });
    }

    list.sort((a, b) => {
      if (a.hadMistake !== b.hadMistake) return a.hadMistake ? -1 : 1;
      return Date.parse(b.lastAnsweredAt || '') - Date.parse(a.lastAnsweredAt || '');
    });
    return list;
  }

  // 仅对 mode === 'fact_check' 题目写入本地缓存、store 与入口隔离后的 fpTelemetry
  function recordFactCheckAnswer(q, chosenIdx, isCorrect, { inFurnace = false } = {}) {
    if (!q || q.mode !== 'fact_check') return;

    const prev = ui.localStats[q.id] || { attempts: 0, correct: 0, wrongCount: 0, masteredInFurnace: false };
    ui.localStats[q.id] = {
      ...prev,
      attempts: (Number(prev.attempts) || 0) + 1,
      correct: (Number(prev.correct) || 0) + (isCorrect ? 1 : 0),
      wrongCount: (Number(prev.wrongCount) || 0) + (isCorrect ? 0 : 1),
      masteredInFurnace: isCorrect ? (inFurnace ? true : prev.masteredInFurnace) : false,
      lastAnsweredAt: new Date().toISOString(),
      lastChosenIndex: chosenIdx,
      topicId: q.topicId,
      pillarId: q.pillarId,
      kind: q.kind,
      mode: 'fact_check',
    };
    saveLocalStats(ui.localStats);

    try {
      if (typeof store?.recordQuestionResult === 'function') {
        store.recordQuestionResult(q.id, {
          correct: isCorrect,
          isCorrect,
          chosenIndex: chosenIdx,
          topicId: q.topicId,
          pillarId: q.pillarId,
          kind: q.kind,
          mode: 'fact_check',
          inFurnace,
          score: isCorrect ? 1 : 0,
          srsQuality: isCorrect ? 4 : 2,
        });
      } else if (typeof store?.recordAnswer === 'function') {
        store.recordAnswer(q, isCorrect, { chosenIndex: chosenIdx, inFurnace });
      }
      if (inFurnace && isCorrect && typeof store?.clearMistake === 'function') {
        store.clearMistake(q.id);
      }
    } catch {
      // ignore
    }

    try {
      fpTelemetry.recordFpEvent?.({
        entry: 'dojo',
        mode: 'fact_check',
        domain: 'dojo_mcq',
        subtype: q.kind,
        capabilityDim: q.fpDim || KIND_TO_DIM[q.kind] || 'retention',
        topicId: q.topicId || '',
        pillarId: q.pillarId || '',
        questionId: q.id,
        score: isCorrect ? 1 : 0.2,
        meta: {
          entry: 'dojo',
          mode: 'fact_check',
          kind: q.kind,
          isCorrect,
          inFurnace,
        },
      });
    } catch {
      // ignore
    }
  }

  function getFilteredFactCheckQuestions() {
    return FACT_CHECK_QS.filter((q) => {
      if (ui.pillarId !== 'all' && q.pillarId !== ui.pillarId) return false;
      if (ui.topicId !== 'all' && q.topicId !== ui.topicId) return false;
      return true;
    });
  }

  function getFilteredCases() {
    return CASE_QS.filter((q) => {
      if (ui.caseFilter !== 'all' && q.mode !== ui.caseFilter) return false;
      if (ui.pillarId !== 'all' && q.pillarId !== ui.pillarId) return false;
      if (ui.topicId !== 'all' && q.topicId !== ui.topicId) return false;
      return true;
    });
  }

  function rebuildFactQueue() {
    ui.queue = [...getFilteredFactCheckQuestions()];
    ui.cursor = 0;
    ui.answered = false;
    ui.chosenIdx = -1;
    ui.lastCorrect = false;
  }

  function renderFilterBarHtml(totalLabel) {
    const availableTopics = ui.pillarId === 'all' ? TOPICS : TOPICS.filter((t) => t.pillarId === ui.pillarId);
    return `
      <div class="pf-dojo-v24-toolbar">
        <select class="af-select" data-dojo-filter="pillar" aria-label="按六大支柱筛选">
          <option value="all" ${ui.pillarId === 'all' ? 'selected' : ''}>全部 6 大思想支柱（${escapeHtml(totalLabel)}）</option>
          ${PILLARS.map(
            (p) => `<option value="${escapeHtml(p.id)}" ${ui.pillarId === p.id ? 'selected' : ''}>${escapeHtml(p.shortName || p.name)}</option>`
          ).join('')}
        </select>

        <select class="af-select" data-dojo-filter="topic" aria-label="按《毛选》篇目筛选" style="max-width:300px;">
          <option value="all" ${ui.topicId === 'all' ? 'selected' : ''}>全部《毛选》篇目（${availableTopics.length} 篇）</option>
          ${availableTopics
            .map(
              (t) => `<option value="${escapeHtml(t.id)}" ${ui.topicId === t.id ? 'selected' : ''}>${escapeHtml(t.title)}${t.year ? ` (${escapeHtml(t.year)})` : ''}</option>`
            )
            .join('')}
        </select>
      </div>
    `;
  }

  function renderBookmarkBtnHtml(qId) {
    const saved = isSaved(qId);
    return `
      <button type="button" class="pf-dojo-v24-bookmark-btn ${saved ? 'is-saved' : ''}" data-dojo-toggle-save="${escapeHtml(qId)}" aria-pressed="${saved ? 'true' : 'false'}">
        ${saved ? '★ 已在稍后再看' : '☆ 稍后再看'}
      </button>
    `;
  }

  function renderModeTagHtml(q) {
    if (q.mode === 'fact_check') {
      return '<span class="pf-dojo-v24-tag is-fact">原文核对</span>';
    }
    if (q.mode === 'tradeoff') {
      return '<span class="pf-dojo-v24-tag is-tradeoff">多路径条件取舍 · 不判对错</span>';
    }
    return `<span class="pf-dojo-v24-tag is-editorial">编者解读${q.excludedIdx.length ? ' · 含底线排除' : ''}</span>`;
  }

  function renderCaseAnalysisBodyHtml(q) {
    const excludedSet = new Set(q.excludedIdx || []);
    const isTradeoff = q.mode === 'tradeoff';
    const isFactCheck = q.mode === 'fact_check';

    return `
      <div class="pf-dojo-v24-opt-list">
        ${q.choices
          .map((ch) => {
            const isEx = excludedSet.has(ch.idx);
            const isRef = ch.idx === q.correctIdx;
            const note = q.optionNotes[ch.idx] || ch.detail || '';

            let optCls = 'pf-dojo-v24-case-opt';
            let roleTag = '';

            if (isFactCheck) {
              if (isRef) {
                optCls += ' is-highlight';
                roleTag = '<span class="pf-dojo-v24-tag is-fact">原文对照</span>';
              }
            } else if (isEx) {
              optCls += ' is-excluded';
              roleTag = `<span class="pf-dojo-v24-tag is-excluded">${isTradeoff ? '底线排除' : '排除依据'}</span>`;
            } else if (isTradeoff) {
              if (isRef) {
                optCls += ' is-balance';
                roleTag = '<span class="pf-dojo-v24-tag is-tradeoff">特定条件下的均衡参考</span>';
              } else {
                roleTag = '<span class="pf-dojo-v24-tag">路径条件与代价</span>';
              }
            } else {
              if (isRef) {
                optCls += ' is-highlight';
                roleTag = '<span class="pf-dojo-v24-tag is-editorial">编者解读</span>';
              } else {
                roleTag = '<span class="pf-dojo-v24-tag">对照视角</span>';
              }
            }

            return `
              <div class="${optCls}">
                <div class="pf-dojo-v24-opt-head">
                  <div>
                    <strong style="margin-right:6px;color:var(--af-ink-2);">${LETTERS[ch.idx] || ch.idx + 1}.</strong>
                    <span>${escapeHtml(ch.label)}</span>
                  </div>
                  ${roleTag}
                </div>
                ${note ? `<div class="pf-dojo-v24-opt-note">${escapeHtml(note)}</div>` : ''}
              </div>
            `;
          })
          .join('')}
      </div>

      <div class="pf-dojo-v24-analysis-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:13.5px;color:var(--af-ink);">
            ${isTradeoff ? '综合条件与权衡剖析' : isFactCheck ? '原文溯源说明' : '编者完整解读'}
          </strong>
          ${q.sourceRef ? `<span class="af-badge af-badge-mono">出处：${escapeHtml(q.sourceRef)}</span>` : ''}
        </div>
        <p style="margin:0;font-size:13.5px;line-height:1.72;color:var(--af-ink-2);">${escapeHtml(q.explanation)}</p>
      </div>
    `;
  }

  function renderFactCheckTabHtml() {
    const mistakes = getFactCheckMistakes();
    const filteredMistakes = mistakes.filter(({ q }) => {
      if (ui.pillarId !== 'all' && q.pillarId !== ui.pillarId) return false;
      if (ui.topicId !== 'all' && q.topicId !== ui.topicId) return false;
      return true;
    });

    const scopeBar = `
      <div class="pf-dojo-v24-banner">
        <span>本区仅收录可直接核对《毛选》原文、史实与出处的 <strong>${FACT_CHECK_QS.length}</strong> 道事实核对题；自愿作答，作答结果与错题重练均正常保存。</span>
        <div class="af-pills" role="group" aria-label="原文核对范围">
          <button type="button" class="af-pill ${ui.factScope === 'all' ? 'active' : ''}" data-fact-scope="all">
            全部核对题 <span class="tabular-nums">(${FACT_CHECK_QS.length})</span>
          </button>
          <button type="button" class="af-pill ${ui.factScope === 'mistakes' ? 'active' : ''}" data-fact-scope="mistakes">
            错题重练 <span class="tabular-nums">(${mistakes.length})</span>
          </button>
        </div>
      </div>
    `;

    if (ui.factScope === 'mistakes') {
      return `
        <div style="display:flex;flex-direction:column;gap:14px;">
          ${scopeBar}
          ${renderFilterBarHtml(`${filteredMistakes.length} 题待重练`)}
          ${
            !filteredMistakes.length
              ? `
                <div class="pf-dojo-v24-card" style="text-align:center;padding:30px 20px;">
                  <h3 style="margin:0;font-size:16px;color:var(--af-ink);">当前没有待重练的原文核对错题</h3>
                  <p style="margin:0;font-size:13px;color:var(--af-ink-2);">已退出判分的思辨案例不再产生错题债务，可在「历史归档」中只读查阅过往记录。</p>
                  <div style="margin-top:6px;">
                    <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-fact-scope="all">回到原文核对自检</button>
                  </div>
                </div>
              `
              : filteredMistakes
                  .map(({ q, wrongCount }) => {
                    const topic = topicMap.get(q.topicId);
                    const attempt = ui.mistakeAttempts[q.id];
                    return `
                      <article class="pf-dojo-v24-card">
                        <div class="pf-dojo-v24-meta">
                          <div class="pf-dojo-v24-meta-left">
                            ${renderModeTagHtml(q)}
                            <span class="pf-dojo-v24-tag">曾记错 ${wrongCount} 次</span>
                            ${topic ? `<button type="button" class="af-chip" data-open-topic="${escapeHtml(topic.id)}">${escapeHtml(topic.title)}</button>` : ''}
                          </div>
                          ${renderBookmarkBtnHtml(q.id)}
                        </div>
                        <h3 class="pf-dojo-v24-prompt">${escapeHtml(q.prompt)}</h3>
                        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px;">
                          ${q.choices
                            .map((ch) => {
                              const picked = attempt && attempt.chosenIdx === ch.idx;
                              const isRight = attempt && ch.idx === q.correctIdx;
                              const isWrong = attempt && picked && ch.idx !== q.correctIdx;
                              return `
                                <button type="button" class="ws-choice-btn${isRight ? ' is-correct' : isWrong ? ' is-wrong' : ''}" data-mistake-retry="${escapeHtml(q.id)}" data-mistake-idx="${ch.idx}">
                                  <span class="ws-choice-label">${LETTERS[ch.idx] || ch.idx + 1}. ${escapeHtml(ch.label)}</span>
                                </button>
                              `;
                            })
                            .join('')}
                        </div>
                        ${
                          attempt
                            ? `
                              <div class="ws-feedback ${attempt.correct ? 'is-pass' : 'is-retry'}">
                                <strong>${attempt.correct ? '核对一致，已移出待重练列表。' : `原文参考选项为 ${LETTERS[q.correctIdx] || q.correctIdx + 1}，可对照下方出处复核：`}</strong>
                                <div style="margin-top:4px;">${escapeHtml(q.explanation)}</div>
                                ${q.sourceRef ? `<div style="margin-top:6px;font-size:12px;color:var(--af-ink-3);">出处：${escapeHtml(q.sourceRef)}</div>` : ''}
                              </div>
                            `
                            : ''
                        }
                      </article>
                    `;
                  })
                  .join('')
          }
        </div>
      `;
    }

    const q = ui.queue[ui.cursor] || null;
    const topic = q ? topicMap.get(q.topicId) : null;
    const pillar = q ? pillarMap.get(q.pillarId) : null;

    return `
      <div style="display:flex;flex-direction:column;gap:14px;">
        ${scopeBar}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          ${renderFilterBarHtml(`${ui.queue.length} 题`)}
          ${
            ui.sessionAnswered > 0
              ? `<span class="af-badge af-badge-mono tabular-nums">本次自检 ${ui.sessionAnswered} 题 · 一致 ${ui.sessionCorrect} 题</span>`
              : ''
          }
        </div>

        ${
          !q
            ? `<div class="af-empty">当前筛选条件下暂无原文核对题，请放宽篇目或支柱筛选。</div>`
            : `
              <section class="pf-dojo-v24-card" aria-label="原文核对自检题">
                <div class="pf-dojo-v24-meta">
                  <div class="pf-dojo-v24-meta-left">
                    ${renderModeTagHtml(q)}
                    ${pillar ? `<span class="af-badge"><span class="af-dot" style="background:${escapeHtml(pillar.color || '#9B2226')};"></span>${escapeHtml(pillar.shortName || pillar.name)}</span>` : ''}
                    ${topic ? `<button type="button" class="af-chip" data-open-topic="${escapeHtml(topic.id)}">${escapeHtml(topic.title)}</button>` : ''}
                  </div>
                  <div style="display:flex;align-items:center;gap:8px;">
                    ${renderBookmarkBtnHtml(q.id)}
                    <span class="af-badge af-badge-mono tabular-nums">第 ${ui.cursor + 1} / ${ui.queue.length} 题</span>
                  </div>
                </div>

                <h2 class="pf-dojo-v24-prompt">${escapeHtml(q.prompt)}</h2>

                <div class="pf-dojo-v24-opt-list">
                  ${q.choices
                    .map((ch) => {
                      const isPicked = ui.answered && ui.chosenIdx === ch.idx;
                      const isCorrectOpt = ui.answered && ch.idx === q.correctIdx;
                      const isWrongPicked = ui.answered && isPicked && ch.idx !== q.correctIdx;
                      const cls = `ws-choice-btn${isCorrectOpt ? ' is-correct' : isWrongPicked ? ' is-wrong' : isPicked ? ' is-selected' : ''}`;
                      return `
                        <button type="button" class="${cls}" data-dojo-choose="${ch.idx}" ${ui.answered ? 'disabled' : ''}>
                          <span class="ws-choice-label">
                            <strong style="margin-right:8px;color:var(--af-accent,#9B2226);">${LETTERS[ch.idx] || ch.idx + 1}.</strong>
                            ${escapeHtml(ch.label)}
                          </span>
                        </button>
                      `;
                    })
                    .join('')}
                </div>

                ${
                  ui.answered
                    ? `
                      <div class="ws-feedback ${ui.lastCorrect ? 'is-pass' : 'is-retry'}" style="margin-top:4px;">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                          <strong style="font-size:14px;color:${ui.lastCorrect ? 'var(--af-emerald,#2D6A4F)' : 'var(--af-accent,#9B2226)'};">
                            ${ui.lastCorrect ? '与原文出处一致' : `原文对照参考：选项 ${LETTERS[q.correctIdx] || q.correctIdx + 1}（已记入错题重练）`}
                          </strong>
                          ${q.sourceRef ? `<span class="af-badge af-badge-mono">出处：${escapeHtml(q.sourceRef)}</span>` : ''}
                        </div>
                        <p style="margin:0;font-size:13.5px;line-height:1.72;color:var(--af-ink);">${escapeHtml(q.explanation)}</p>
                        <div class="pf-dojo-v24-card-foot" style="margin-top:10px;">
                          <button type="button" class="af-btn af-btn-ghost af-btn-sm" data-dojo-to-research="${escapeHtml(q.id)}">
                            去研习台查原文背景
                          </button>
                          <div style="display:flex;gap:8px;">
                            ${ui.cursor > 0 ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-dojo-nav="prev">← 上一题</button>` : ''}
                            <button type="button" class="af-btn af-btn-primary af-btn-sm" data-dojo-nav="next">
                              ${ui.cursor < ui.queue.length - 1 ? '下一题 →' : '从头再看 ↺'}
                            </button>
                          </div>
                        </div>
                      </div>
                    `
                    : `
                      <div class="pf-dojo-v24-card-foot" style="font-size:12.5px;color:var(--af-ink-3);">
                        <span>点选任一选项即可对照原文与出处</span>
                        <div style="display:flex;gap:8px;">
                          ${ui.cursor > 0 ? `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-dojo-nav="prev">← 上一题</button>` : ''}
                          <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-dojo-nav="next">换一题 →</button>
                        </div>
                      </div>
                    `
                }
              </section>
            `
        }
      </div>
    `;
  }

  function renderCasesTabHtml() {
    const filtered = getFilteredCases();
    const totalPages = Math.max(1, Math.ceil(filtered.length / CASES_PAGE_SIZE));
    if (ui.casesPage > totalPages) ui.casesPage = totalPages;
    const start = (ui.casesPage - 1) * CASES_PAGE_SIZE;
    const pageItems = filtered.slice(start, start + CASES_PAGE_SIZE);

    const counts = {
      all: CASE_QS.length,
      tradeoff: CASE_QS.filter((q) => q.mode === 'tradeoff').length,
      editorial: CASE_QS.filter((q) => q.mode === 'editorial').length,
    };

    const allPageExpanded = pageItems.length > 0 && pageItems.every((q) => ui.expandedCases.has(q.id));

    return `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div class="pf-dojo-v24-banner">
          <span>以下 <strong>${CASE_QS.length}</strong> 个现实与历史案例<strong>不判对错、不计错题、不写评测记录</strong>，免登录免先选即可直接展开查看各路径的条件代价、底线排除依据与编者解读。</span>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div class="af-pills" role="group" aria-label="案例类型筛选">
            ${Object.entries(CASE_FILTER_LABELS)
              .map(
                ([k, lbl]) => `
                <button type="button" class="af-pill ${ui.caseFilter === k ? 'active' : ''}" data-case-filter="${k}">
                  ${lbl} <span class="tabular-nums">(${counts[k] ?? 0})</span>
                </button>
              `
              )
              .join('')}
          </div>
          ${
            pageItems.length
              ? `
                <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-case-toggle-all="${allPageExpanded ? 'collapse' : 'expand'}">
                  ${allPageExpanded ? '收起本页剖析' : '展开本页全部剖析'}
                </button>
              `
              : ''
          }
        </div>

        ${renderFilterBarHtml(`${filtered.length} 个案例`)}

        ${
          !pageItems.length
            ? `<div class="af-empty">当前筛选条件下暂无案例，请调整支柱或篇目筛选。</div>`
            : pageItems
                .map((q) => {
                  const topic = topicMap.get(q.topicId);
                  const pillar = pillarMap.get(q.pillarId);
                  const isOpen = ui.expandedCases.has(q.id);
                  return `
                    <article class="pf-dojo-v24-card">
                      <div class="pf-dojo-v24-meta">
                        <div class="pf-dojo-v24-meta-left">
                          ${renderModeTagHtml(q)}
                          <span class="pf-dojo-v24-tag">${escapeHtml(KIND_SUBTITLES[q.kind] || '案例剖析')}</span>
                          ${pillar ? `<span class="af-badge"><span class="af-dot" style="background:${escapeHtml(pillar.color || '#9B2226')};"></span>${escapeHtml(pillar.shortName || pillar.name)}</span>` : ''}
                          ${topic ? `<button type="button" class="af-chip" data-open-topic="${escapeHtml(topic.id)}">${escapeHtml(topic.title)}</button>` : ''}
                        </div>
                        ${renderBookmarkBtnHtml(q.id)}
                      </div>

                      ${q.scenario ? `<div class="pf-dojo-v24-scenario">${escapeHtml(q.scenario)}</div>` : ''}
                      <h3 class="pf-dojo-v24-prompt">${escapeHtml(q.prompt)}</h3>

                      ${
                        isOpen
                          ? renderCaseAnalysisBodyHtml(q)
                          : `
                            <div style="display:flex;flex-direction:column;gap:6px;font-size:13.5px;color:var(--af-ink-2);">
                              ${q.choices
                                .map(
                                  (ch) => `<div><strong style="color:var(--af-ink-3);margin-right:6px;">${LETTERS[ch.idx] || ch.idx + 1}.</strong>${escapeHtml(ch.label)}</div>`
                                )
                                .join('')}
                            </div>
                          `
                      }

                      <div class="pf-dojo-v24-card-foot">
                        <button type="button" class="af-btn ${isOpen ? 'af-btn-ghost' : 'af-btn-secondary'} af-btn-sm" data-case-toggle="${escapeHtml(q.id)}" aria-expanded="${isOpen ? 'true' : 'false'}">
                          ${isOpen ? '收起剖析 ▲' : '直接展开完整剖析 ▼'}
                        </button>
                        <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-dojo-to-research="${escapeHtml(q.id)}">
                          带入研习台延伸讨论
                        </button>
                      </div>
                    </article>
                  `;
                })
                .join('')
        }

        ${
          totalPages > 1
            ? `
              <div class="pf-dojo-v24-pagination">
                <button type="button" class="af-btn af-btn-ghost af-btn-sm" data-cases-page="${ui.casesPage - 1}" ${ui.casesPage <= 1 ? 'disabled' : ''}>← 上一页</button>
                <span class="af-badge af-badge-mono tabular-nums">第 ${ui.casesPage} / ${totalPages} 页</span>
                <button type="button" class="af-btn af-btn-ghost af-btn-sm" data-cases-page="${ui.casesPage + 1}" ${ui.casesPage >= totalPages ? 'disabled' : ''}>下一页 →</button>
              </div>
            `
            : ''
        }
      </div>
    `;
  }

  function renderSavedTabHtml() {
    const saved = getSavedList();
    if (!saved.length) {
      return `
        <div class="pf-dojo-v24-card" style="text-align:center;padding:34px 20px;">
          <h3 style="margin:0;font-size:16px;color:var(--af-ink);">「稍后再看」目前为空</h3>
          <p style="margin:0;font-size:13px;color:var(--af-ink-2);">只有你主动点击「稍后再看」的条目才会收藏在这里，不会自动把旧错题塞成待办。</p>
          <div style="display:flex;justify-content:center;gap:10px;margin-top:8px;flex-wrap:wrap;">
            <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-dojo-subtab="cases">浏览案例剖析</button>
            <button type="button" class="af-btn af-btn-ghost af-btn-sm" data-dojo-subtab="fact_check">进入原文核对</button>
          </div>
        </div>
      `;
    }

    return `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div class="pf-dojo-v24-banner">
          <span>已主动收藏 <strong>${saved.length}</strong> 条内容，支持随时直接展开对照或一键取消收藏。</span>
        </div>
        ${saved
          .map((q) => {
            const topic = topicMap.get(q.topicId);
            const isOpen = ui.expandedSaved.has(q.id);
            return `
              <article class="pf-dojo-v24-card">
                <div class="pf-dojo-v24-meta">
                  <div class="pf-dojo-v24-meta-left">
                    ${renderModeTagHtml(q)}
                    ${topic ? `<button type="button" class="af-chip" data-open-topic="${escapeHtml(topic.id)}">${escapeHtml(topic.title)}</button>` : ''}
                  </div>
                  <button type="button" class="pf-dojo-v24-bookmark-btn is-saved" data-dojo-toggle-save="${escapeHtml(q.id)}">
                    取消收藏
                  </button>
                </div>
                ${q.scenario ? `<div class="pf-dojo-v24-scenario">${escapeHtml(q.scenario)}</div>` : ''}
                <h3 class="pf-dojo-v24-prompt">${escapeHtml(q.prompt)}</h3>
                ${isOpen ? renderCaseAnalysisBodyHtml(q) : ''}
                <div class="pf-dojo-v24-card-foot">
                  <button type="button" class="af-btn ${isOpen ? 'af-btn-ghost' : 'af-btn-secondary'} af-btn-sm" data-saved-toggle="${escapeHtml(q.id)}">
                    ${isOpen ? '收起对照 ▲' : '展开完整对照 ▼'}
                  </button>
                  ${
                    q.mode === 'fact_check'
                      ? `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-jump-fact="${escapeHtml(q.id)}">前往自检练习 →</button>`
                      : ''
                  }
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderArchiveTabHtml() {
    const archived = getArchivedRecords();
    if (!archived.length) {
      return `
        <div class="pf-dojo-v24-card" style="text-align:center;padding:34px 20px;">
          <h3 style="margin:0;font-size:16px;color:var(--af-ink);">暂无历史归档记录</h3>
          <p style="margin:0;font-size:13px;color:var(--af-ink-2);">若早期账号曾作答过现已转为「案例剖析与条件对照」的题目，其历史记录会以只读归档保留在此处，不计入待复习也不强迫重做。</p>
        </div>
      `;
    }

    return `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div class="pf-dojo-v24-banner">
          <span>以下 <strong>${archived.length}</strong> 条为老版本作答过的非事实类题目（现已调整为案例剖析与条件对照）。<strong>本区仅作只读历史归档保留</strong>，不计入待复习角标、不会产生清零压力，也不会自动塞入「稍后再看」。</span>
        </div>
        ${archived
          .map((rec) => {
            const { q } = rec;
            const topic = topicMap.get(q.topicId);
            const isOpen = ui.expandedArchive.has(q.id);
            const lastChoiceText =
              rec.lastChosenIndex !== null && rec.lastChosenIndex !== undefined && LETTERS[Number(rec.lastChosenIndex)]
                ? `上次记录选项：${LETTERS[Number(rec.lastChosenIndex)]}`
                : '';
            return `
              <article class="pf-dojo-v24-card">
                <div class="pf-dojo-v24-meta">
                  <div class="pf-dojo-v24-meta-left">
                    <span class="pf-dojo-v24-tag is-archive">只读归档</span>
                    ${renderModeTagHtml(q)}
                    ${topic ? `<button type="button" class="af-chip" data-open-topic="${escapeHtml(topic.id)}">${escapeHtml(topic.title)}</button>` : ''}
                    <span class="pf-dojo-v24-tag">历史作答 ${rec.attempts} 次${rec.wrongCount > 0 ? ` · 曾记错 ${rec.wrongCount} 次` : ''}${lastChoiceText ? ` · ${lastChoiceText}` : ''}</span>
                  </div>
                  ${renderBookmarkBtnHtml(q.id)}
                </div>
                ${q.scenario ? `<div class="pf-dojo-v24-scenario">${escapeHtml(q.scenario)}</div>` : ''}
                <h3 class="pf-dojo-v24-prompt">${escapeHtml(q.prompt)}</h3>
                ${isOpen ? renderCaseAnalysisBodyHtml(q) : ''}
                <div class="pf-dojo-v24-card-foot">
                  <button type="button" class="af-btn ${isOpen ? 'af-btn-ghost' : 'af-btn-secondary'} af-btn-sm" data-archive-toggle="${escapeHtml(q.id)}">
                    ${isOpen ? '收起剖析 ▲' : '展开条件与解读剖析 ▼'}
                  </button>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function update() {
    if (!rootEl) return;
    const savedCount = getSavedList().length;
    const archiveCount = getArchivedRecords().length;

    const tabsHost = rootEl.querySelector('#pf-dojo-subtabs');
    if (tabsHost) {
      tabsHost.innerHTML = `
        <button type="button" class="af-seg-tab ${ui.subtab === 'fact_check' ? 'active' : ''}" data-dojo-subtab="fact_check">原文核对自检 (${FACT_CHECK_QS.length})</button>
        <button type="button" class="af-seg-tab ${ui.subtab === 'cases' ? 'active' : ''}" data-dojo-subtab="cases">案例剖析与条件对照 (${CASE_QS.length})</button>
        <button type="button" class="af-seg-tab ${ui.subtab === 'saved' ? 'active' : ''}" data-dojo-subtab="saved">稍后再看${savedCount ? ` (${savedCount})` : ''}</button>
        <button type="button" class="af-seg-tab ${ui.subtab === 'archive' ? 'active' : ''}" data-dojo-subtab="archive">历史归档${archiveCount ? ` (${archiveCount})` : ''}</button>
      `;
    }

    const bodyHost = rootEl.querySelector('#pf-dojo-body');
    if (!bodyHost) return;
    if (ui.subtab === 'cases') {
      bodyHost.innerHTML = renderCasesTabHtml();
    } else if (ui.subtab === 'saved') {
      bodyHost.innerHTML = renderSavedTabHtml();
    } else if (ui.subtab === 'archive') {
      bodyHost.innerHTML = renderArchiveTabHtml();
    } else {
      bodyHost.innerHTML = renderFactCheckTabHtml();
    }
  }

  function ensureShell() {
    if (ui.mounted || !rootEl) return;
    ui.mounted = true;
    injectScopedStyle();
    rebuildFactQueue();

    rootEl.innerHTML = `
      <div class="af-page">
        <div class="af-page-head">
          <div>
            <h1 class="af-page-title">自选练习与案例对照</h1>
            <p class="af-page-sub">二级可选研习工具：真事实原文题支持自愿自检与保存，现实与历史案例直接展开条件代价与编者解读，无考官判分压力。</p>
          </div>
          <div class="af-seg-tabs" id="pf-dojo-subtabs" role="tablist" aria-label="自选工具分区"></div>
        </div>

        <div id="pf-dojo-body"></div>
      </div>
    `;

    if (typeof store?.subscribe === 'function') {
      unsubStore = store.subscribe(() => {
        if (ui.mounted && rootEl.classList.contains('active')) {
          update();
        }
      });
    }

    rootEl.addEventListener('click', (e) => {
      const subBtn = e.target.closest('[data-dojo-subtab]');
      if (subBtn) {
        ui.subtab = subBtn.dataset.dojoSubtab;
        update();
        const activeTab = rootEl.querySelector(`#pf-dojo-subtabs [data-dojo-subtab="${ui.subtab}"]`);
        activeTab?.scrollIntoView?.({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
        return;
      }

      const scopeBtn = e.target.closest('[data-fact-scope]');
      if (scopeBtn) {
        ui.factScope = scopeBtn.dataset.factScope;
        update();
        return;
      }

      const caseFilterBtn = e.target.closest('[data-case-filter]');
      if (caseFilterBtn) {
        ui.caseFilter = caseFilterBtn.dataset.caseFilter;
        ui.casesPage = 1;
        update();
        return;
      }

      const saveBtn = e.target.closest('[data-dojo-toggle-save]');
      if (saveBtn) {
        const qId = saveBtn.dataset.dojoToggleSave;
        if (typeof store?.toggleSavedQuestion === 'function') {
          const nowSaved = store.toggleSavedQuestion(qId);
          toast(nowSaved ? '已收入「稍后再看」' : '已从「稍后再看」移除', 'info');
        }
        update();
        return;
      }

      const caseToggle = e.target.closest('[data-case-toggle]');
      if (caseToggle) {
        const qId = caseToggle.dataset.caseToggle;
        if (ui.expandedCases.has(qId)) ui.expandedCases.delete(qId);
        else ui.expandedCases.add(qId);
        update();
        return;
      }

      const caseToggleAll = e.target.closest('[data-case-toggle-all]');
      if (caseToggleAll) {
        const action = caseToggleAll.dataset.caseToggleAll;
        const filtered = getFilteredCases();
        const start = (ui.casesPage - 1) * CASES_PAGE_SIZE;
        const pageItems = filtered.slice(start, start + CASES_PAGE_SIZE);
        for (const q of pageItems) {
          if (action === 'expand') ui.expandedCases.add(q.id);
          else ui.expandedCases.delete(q.id);
        }
        update();
        return;
      }

      const pageBtn = e.target.closest('[data-cases-page]');
      if (pageBtn) {
        const p = Number(pageBtn.dataset.casesPage);
        if (Number.isFinite(p) && p >= 1) {
          ui.casesPage = p;
          update();
        }
        return;
      }

      const savedToggle = e.target.closest('[data-saved-toggle]');
      if (savedToggle) {
        const qId = savedToggle.dataset.savedToggle;
        if (ui.expandedSaved.has(qId)) ui.expandedSaved.delete(qId);
        else ui.expandedSaved.add(qId);
        update();
        return;
      }

      const archiveToggle = e.target.closest('[data-archive-toggle]');
      if (archiveToggle) {
        const qId = archiveToggle.dataset.archiveToggle;
        if (ui.expandedArchive.has(qId)) ui.expandedArchive.delete(qId);
        else ui.expandedArchive.add(qId);
        update();
        return;
      }

      const jumpFactBtn = e.target.closest('[data-jump-fact]');
      if (jumpFactBtn) {
        const qId = jumpFactBtn.dataset.jumpFact;
        const q = qMap.get(qId);
        if (q && q.mode === 'fact_check') {
          ui.subtab = 'fact_check';
          ui.factScope = 'all';
          ui.pillarId = 'all';
          ui.topicId = 'all';
          rebuildFactQueue();
          const idx = ui.queue.findIndex((item) => item.id === qId);
          if (idx >= 0) ui.cursor = idx;
          update();
        }
        return;
      }

      const chooseBtn = e.target.closest('[data-dojo-choose]');
      if (chooseBtn && !ui.answered) {
        const idx = Number(chooseBtn.dataset.dojoChoose);
        const q = ui.queue[ui.cursor];
        if (!q || q.mode !== 'fact_check' || !Number.isFinite(idx)) return;
        const isCorrect = idx === q.correctIdx;
        ui.answered = true;
        ui.chosenIdx = idx;
        ui.lastCorrect = isCorrect;
        ui.sessionAnswered += 1;
        if (isCorrect) ui.sessionCorrect += 1;
        recordFactCheckAnswer(q, idx, isCorrect, { inFurnace: false });
        update();
        return;
      }

      const navBtn = e.target.closest('[data-dojo-nav]');
      if (navBtn) {
        const dir = navBtn.dataset.dojoNav;
        if (dir === 'prev' && ui.cursor > 0) {
          ui.cursor -= 1;
        } else if (dir === 'next') {
          ui.cursor = ui.cursor < ui.queue.length - 1 ? ui.cursor + 1 : 0;
        }
        ui.answered = false;
        ui.chosenIdx = -1;
        ui.lastCorrect = false;
        update();
        return;
      }

      const retryBtn = e.target.closest('[data-mistake-retry]');
      if (retryBtn) {
        const qId = retryBtn.dataset.mistakeRetry;
        const idx = Number(retryBtn.dataset.mistakeIdx);
        const q = qMap.get(qId);
        if (!q || q.mode !== 'fact_check' || !Number.isFinite(idx)) return;
        const isCorrect = idx === q.correctIdx;
        ui.mistakeAttempts[qId] = { chosenIdx: idx, correct: isCorrect };
        recordFactCheckAnswer(q, idx, isCorrect, { inFurnace: true });
        if (isCorrect) {
          toast('核对一致，已移出待重练列表', 'success');
        }
        update();
        return;
      }

      const topicBtn = e.target.closest('[data-open-topic]');
      if (topicBtn) {
        navigate('curriculum', topicBtn.dataset.openTopic);
        return;
      }

      const researchBtn = e.target.closest('[data-dojo-to-research]');
      if (researchBtn) {
        const q = qMap.get(researchBtn.dataset.dojoToResearch);
        if (q) {
          const topic = topicMap.get(q.topicId);
          navigate('research', {
            mode: 'exegesis',
            topicId: q.topicId || '',
            prompt: `我正在研读《${topic?.title || q.topicId}》相关条目：\n${q.scenario ? `情境：${q.scenario}\n` : ''}议题：${q.prompt}\n请结合原著历史背景与现实约束条件，帮我梳理其中的关键脉络与可延伸视角。`,
          });
        }
      }
    });

    rootEl.addEventListener('change', (e) => {
      const sel = e.target.closest('[data-dojo-filter]');
      if (!sel) return;
      const f = sel.dataset.dojoFilter;
      if (f === 'pillar') {
        ui.pillarId = sel.value;
        ui.topicId = 'all';
      } else if (f === 'topic') {
        ui.topicId = sel.value;
      }
      ui.casesPage = 1;
      rebuildFactQueue();
      update();
    });
  }

  function startTopic(topicId) {
    ensureShell();
    ui.subtab = 'fact_check';
    ui.factScope = 'all';
    ui.caseFilter = 'all';
    ui.casesPage = 1;
    if (topicId && topicMap.has(topicId)) {
      const t = topicMap.get(topicId);
      ui.pillarId = t.pillarId || 'all';
      ui.topicId = topicId;
    } else {
      ui.pillarId = 'all';
      ui.topicId = 'all';
    }
    rebuildFactQueue();
    const firstTopicCase = getFilteredCases()[0];
    if (firstTopicCase) ui.expandedCases.add(firstTopicCase.id);
    update();
  }

  function refresh() {
    ensureShell();
    update();
  }

  return {
    startTopic,
    refresh,
    render: refresh,
    cleanup() {
      if (typeof unsubStore === 'function') {
        unsubStore();
        unsubStore = null;
      }
    },
  };
}
