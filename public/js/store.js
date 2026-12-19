// 求是天枢 · PraxisForge — Unified Learning State, Reading Notes, Workshops, SM-2 SRS & SQLite Sync Store

import { getAuthState, isBackendAvailable } from './sso-ai.js';
import {
  getLearningMode as getCoreLearningMode,
  setLearningMode as setCoreLearningMode,
  normalizeLearningMode,
  onLearningModeChange,
} from './core/study-mode.js';
import { DOJO_QUESTIONS } from './data/dojo-questions.js';
import { getAnonSub } from './core/anon-id.js';

export const LS_STATE_KEY = 'praxisforge_state_v1';
export const LS_CLOUD_BACKOFF_KEY = 'praxisforge_cloud_sync_backoff_v1';
const DAY_MS = 24 * 60 * 60 * 1000;
const CLOUD_BACKOFF_MS = 30 * 60 * 1000; // 30 分钟本地退避窗口，避免反复请求已触发水位的云接口
const MAX_CLOUD_STATE_BYTES = 124 * 1024; // 对齐 V2.7 后端 128 KiB 限额，预留安全余量

const FALLBACK_PILLARS = [
  { id: 'pillar-philosophy', name: '哲学基石与认识论', shortName: '哲学基石', color: '#9B2226' },
  { id: 'pillar-investigation', name: '阶级分析与调查研究', shortName: '调查研究', color: '#A66A22' },
  { id: 'pillar-strategy', name: '军事辩证法与战略思维', shortName: '战略思维', color: '#1D3557' },
  { id: 'pillar-party', name: '组织建设与作风整顿', shortName: '作风建设', color: '#2D6A4F' },
  { id: 'pillar-united', name: '统一战线与新民主主义', shortName: '统一战线', color: '#7A4988' },
  { id: 'pillar-governance', name: '统筹兼顾与社会主义建设', shortName: '统筹兼顾', color: '#B55224' },
];

const FALLBACK_TOPICS = [
  { id: 'mx-practice', pillarId: 'pillar-philosophy', title: '《实践论》' },
  { id: 'mx-contradiction', pillarId: 'pillar-philosophy', title: '《矛盾论》' },
  { id: 'mx-oppose-bookism', pillarId: 'pillar-philosophy', title: '《反对本本主义》' },
  { id: 'mx-correct-ideas', pillarId: 'pillar-philosophy', title: '《人的正确思想是从哪里来的？》' },
  { id: 'mx-classes-analysis', pillarId: 'pillar-investigation', title: '《中国社会各阶级的分析》' },
  { id: 'mx-hunan-peasant', pillarId: 'pillar-investigation', title: '《湖南农民运动考察报告》' },
  { id: 'mx-xunwu-survey', pillarId: 'pillar-investigation', title: '《兴国调查》与寻乌调查方法' },
  { id: 'mx-rural-prefaces', pillarId: 'pillar-investigation', title: '《〈农村调查〉的序言和跋》' },
  { id: 'mx-single-spark', pillarId: 'pillar-strategy', title: '《星星之火，可以燎原》' },
  { id: 'mx-war-strategy', pillarId: 'pillar-strategy', title: '《中国革命战争的战略问题》' },
  { id: 'mx-protracted-war', pillarId: 'pillar-strategy', title: '《论持久战》' },
  { id: 'mx-ten-principles', pillarId: 'pillar-strategy', title: '《目前形势和我们的任务》与十大军事原则' },
  { id: 'mx-gutian', pillarId: 'pillar-party', title: '《关于纠正党内的错误思想》' },
  { id: 'mx-reform-study', pillarId: 'pillar-party', title: '《改造我们的学习》' },
  { id: 'mx-rectify-style', pillarId: 'pillar-party', title: '《整顿党的作风》与《反对党八股》' },
  { id: 'mx-serve-people', pillarId: 'pillar-party', title: '《为人民服务》与《纪念白求恩》' },
  { id: 'mx-new-democracy', pillarId: 'pillar-united', title: '《新民主主义论》' },
  { id: 'mx-coalition-gov', pillarId: 'pillar-united', title: '《论联合政府》' },
  { id: 'mx-foolish-old-man', pillarId: 'pillar-united', title: '《愚公移山》' },
  { id: 'mx-peoples-dictatorship', pillarId: 'pillar-united', title: '《论人民民主专政》与七届二中全会' },
  { id: 'mx-ten-relationships', pillarId: 'pillar-governance', title: '《论十大关系》' },
  { id: 'mx-internal-contradictions', pillarId: 'pillar-governance', title: '《关于正确处理人民内部矛盾的问题》' },
  { id: 'mx-work-methods', pillarId: 'pillar-governance', title: '《党委会的工作方法》' },
  { id: 'mx-yanan-talks', pillarId: 'pillar-governance', title: '《在延安文艺座谈会上的讲话》' },
];

let catalogPillars = FALLBACK_PILLARS;
let catalogTopics = FALLBACK_TOPICS;
let catalogTopicMap = new Map(FALLBACK_TOPICS.map((t) => [t.id, t]));
let catalogQuestions = Array.isArray(DOJO_QUESTIONS) ? [...DOJO_QUESTIONS] : [];
let catalogQuestionMap = new Map(catalogQuestions.map((q) => [String(q.id), q]));
let factCheckIdSet = new Set(
  catalogQuestions.filter((q) => q && q.mode === 'fact_check').map((q) => String(q.id))
);
let catalogLoadedPromise = null;

function refreshCatalogMaps() {
  catalogTopicMap = new Map(catalogTopics.map((t) => [t.id, t]));
  catalogQuestionMap = new Map(catalogQuestions.map((q) => [String(q.id), q]));
  factCheckIdSet = new Set(
    catalogQuestions.filter((q) => q && q.mode === 'fact_check').map((q) => String(q.id))
  );
}

function getQuestionMode(qOrId) {
  if (qOrId && typeof qOrId === 'object') {
    if (qOrId.mode) return String(qOrId.mode);
    const hit = qOrId.id ? catalogQuestionMap.get(String(qOrId.id)) : null;
    return hit?.mode ? String(hit.mode) : null;
  }
  const key = String(qOrId ?? '').trim();
  if (!key) return null;
  const hit = catalogQuestionMap.get(key);
  return hit?.mode ? String(hit.mode) : null;
}

function isFactCheckQuestion(qOrId) {
  if (qOrId && typeof qOrId === 'object') {
    if (qOrId.mode) return String(qOrId.mode) === 'fact_check';
    return qOrId.id ? factCheckIdSet.has(String(qOrId.id)) : false;
  }
  const key = String(qOrId ?? '').trim();
  return key ? factCheckIdSet.has(key) : false;
}

async function loadCatalogData() {
  if (catalogLoadedPromise) return catalogLoadedPromise;
  catalogLoadedPromise = Promise.allSettled([
    import('./data/curriculum-data.js'),
  ]).then(([currRes]) => {
    if (currRes.status === 'fulfilled' && currRes.value) {
      if (Array.isArray(currRes.value.PILLARS) && currRes.value.PILLARS.length > 0) {
        catalogPillars = currRes.value.PILLARS;
      }
      if (Array.isArray(currRes.value.TOPICS) && currRes.value.TOPICS.length > 0) {
        catalogTopics = currRes.value.TOPICS;
      }
    }
    refreshCatalogMaps();
  });
  return catalogLoadedPromise;
}

function createEmptyState() {
  return {
    version: 1,
    preferences: { learningMode: getCoreLearningMode() },
    masteredTopics: {},
    readNotes: {},
    bookmarkedNotes: {},
    savedQuestions: [],
    workshopProgress: {},
    questionStats: {},
    srs: {},
    notes: [],
    aiHistory: [],
    updatedAt: new Date().toISOString(),
  };
}

function normalizeState(raw) {
  const base = createEmptyState();
  if (!raw || typeof raw !== 'object') return base;

  const masteredTopics = {};
  if (raw.masteredTopics && typeof raw.masteredTopics === 'object') {
    for (const [topicId, entry] of Object.entries(raw.masteredTopics)) {
      if (!entry || typeof entry !== 'object') continue;
      const lvl = entry.level === 'mastered' ? 'mastered' : entry.level === 'learning' ? 'learning' : null;
      if (lvl) masteredTopics[topicId] = { level: lvl, updatedAt: String(entry.updatedAt || new Date().toISOString()) };
    }
  }

  const readNotes = {};
  if (raw.readNotes && typeof raw.readNotes === 'object') {
    for (const [nid, val] of Object.entries(raw.readNotes)) {
      if (val) readNotes[nid] = typeof val === 'object' ? val : { readAt: new Date().toISOString() };
    }
  }

  const bookmarkedNotes = {};
  if (raw.bookmarkedNotes && typeof raw.bookmarkedNotes === 'object') {
    for (const [nid, val] of Object.entries(raw.bookmarkedNotes)) {
      if (val) bookmarkedNotes[nid] = true;
    }
  }

  const savedQuestions = Array.isArray(raw.savedQuestions)
    ? Array.from(
        new Set(
          raw.savedQuestions
            .map((id) => String(id ?? '').trim())
            .filter(Boolean)
        )
      )
    : [];

  const workshopProgress = {};
  if (raw.workshopProgress && typeof raw.workshopProgress === 'object') {
    for (const [wid, val] of Object.entries(raw.workshopProgress)) {
      if (val && typeof val === 'object') {
        workshopProgress[wid] = {
          completedStages: Array.isArray(val.completedStages) ? val.completedStages : [],
          completed: Boolean(val.completed),
          score: Number(val.score || 0),
          updatedAt: String(val.updatedAt || new Date().toISOString()),
        };
      }
    }
  }

  const questionStats = {};
  if (raw.questionStats && typeof raw.questionStats === 'object') {
    for (const [qId, st] of Object.entries(raw.questionStats)) {
      if (!st || typeof st !== 'object') continue;
      questionStats[String(qId)] = {
        attempts: Math.max(0, Number(st.attempts) || 0),
        correct: Math.max(0, Number(st.correct) || 0),
        wrongCount: Math.max(0, Number(st.wrongCount) || 0),
        lastWrongAt: st.lastWrongAt ? String(st.lastWrongAt) : null,
        lastAnsweredAt: st.lastAnsweredAt ? String(st.lastAnsweredAt) : null,
        lastChosenIndex: st.lastChosenIndex !== undefined ? st.lastChosenIndex : null,
        lastResponse: st.lastResponse !== undefined ? st.lastResponse : null,
        lastDiagnostic: st.lastDiagnostic ? String(st.lastDiagnostic) : '',
        lastScore: Number.isFinite(Number(st.lastScore)) ? Number(st.lastScore) : null,
        kind: String(st.kind || 'mcq'),
        masteredInFurnace: Boolean(st.masteredInFurnace),
        clearedAt: st.clearedAt ? String(st.clearedAt) : null,
        topicId: String(st.topicId || ''),
        pillarId: String(st.pillarId || ''),
      };
    }
  }

  const srs = {};
  if (raw.srs && typeof raw.srs === 'object') {
    for (const [topicId, rec] of Object.entries(raw.srs)) {
      if (!rec || typeof rec !== 'object') continue;
      srs[topicId] = {
        intervalDays: Math.max(0.5, Number(rec.intervalDays) || 1),
        easeFactor: Math.min(3.0, Math.max(1.3, Number(rec.easeFactor) || 2.5)),
        reps: Math.max(0, Math.round(Number(rec.reps) || 0)),
        nextReviewAt: String(rec.nextReviewAt || new Date().toISOString()),
        lastReviewedAt: String(rec.lastReviewedAt || rec.updatedAt || new Date().toISOString()),
        lastScore: Math.min(5, Math.max(0, Number(rec.lastScore) || 3)),
      };
    }
  }

  const notes = Array.isArray(raw.notes)
    ? raw.notes
        .filter((n) => n && typeof n === 'object' && String(n.content || '').trim())
        .map((n) => ({
          id: n.id ?? `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: String(n.title || '未命名研习笔记'),
          topicId: String(n.topicId || n.topic_id || ''),
          mode: String(n.mode || 'exegesis'),
          content: String(n.content || ''),
          createdAt: String(n.createdAt || n.created_at || new Date().toISOString()),
          updatedAt: String(n.updatedAt || n.createdAt || n.created_at || new Date().toISOString()),
        }))
        .slice(0, 200)
    : [];

  const aiHistory = Array.isArray(raw.aiHistory)
    ? raw.aiHistory.filter((h) => h && typeof h === 'object').slice(0, 30)
    : [];

  return {
    version: 1,
    preferences: { learningMode: normalizeLearningMode(raw.preferences?.learningMode ?? getCoreLearningMode()) },
    masteredTopics,
    readNotes,
    bookmarkedNotes,
    savedQuestions,
    workshopProgress,
    questionStats,
    srs,
    notes,
    aiHistory,
    updatedAt: String(raw.updatedAt || new Date().toISOString()),
  };
}

function toTimestamp(iso) {
  const t = Date.parse(iso || '');
  return Number.isFinite(t) ? t : 0;
}

function mergeNoteLists(primaryNotes = [], secondaryNotes = []) {
  const result = [];
  const seenIds = new Set();
  const seenFingerprints = new Set();
  const all = [...primaryNotes, ...secondaryNotes].sort((a, b) => toTimestamp(b.updatedAt || b.createdAt) - toTimestamp(a.updatedAt || a.createdAt));
  for (const n of all) {
    if (!n || !String(n.content || '').trim()) continue;
    const idKey = String(n.id);
    const fp = `${String(n.title || '').trim()}::${String(n.content || '').slice(0, 120)}`;
    if (seenIds.has(idKey) || seenFingerprints.has(fp)) continue;
    seenIds.add(idKey);
    seenFingerprints.add(fp);
    result.push(n);
    if (result.length >= 200) break;
  }
  return result;
}

function mergeStates(localState, cloudState) {
  const loc = normalizeState(localState);
  if (!cloudState || typeof cloudState !== 'object') return loc;
  const cld = normalizeState(cloudState);
  const merged = createEmptyState();

  merged.preferences = {
    learningMode: normalizeLearningMode(
      toTimestamp(loc.updatedAt) >= toTimestamp(cld.updatedAt)
        ? loc.preferences?.learningMode
        : cld.preferences?.learningMode
    ),
  };

  for (const tid of new Set([...Object.keys(loc.masteredTopics), ...Object.keys(cld.masteredTopics)])) {
    const a = loc.masteredTopics[tid];
    const b = cld.masteredTopics[tid];
    merged.masteredTopics[tid] = a && b ? (toTimestamp(a.updatedAt) >= toTimestamp(b.updatedAt) ? a : b) : a || b;
  }

  merged.readNotes = { ...cld.readNotes, ...loc.readNotes };
  merged.bookmarkedNotes = { ...cld.bookmarkedNotes, ...loc.bookmarkedNotes };
  merged.savedQuestions = Array.from(new Set([...(loc.savedQuestions || []), ...(cld.savedQuestions || [])]));
  merged.workshopProgress = { ...cld.workshopProgress, ...loc.workshopProgress };

  for (const qid of new Set([...Object.keys(loc.questionStats), ...Object.keys(cld.questionStats)])) {
    const a = loc.questionStats[qid];
    const b = cld.questionStats[qid];
    if (a && b) {
      const aTime = Math.max(toTimestamp(a.lastAnsweredAt), toTimestamp(a.lastWrongAt));
      const bTime = Math.max(toTimestamp(b.lastAnsweredAt), toTimestamp(b.lastWrongAt));
      const newer = aTime >= bTime ? a : b;
      merged.questionStats[qid] = {
        ...newer,
        attempts: Math.max(a.attempts, b.attempts),
        correct: Math.max(a.correct, b.correct),
        wrongCount: Math.max(a.wrongCount, b.wrongCount),
      };
    } else {
      merged.questionStats[qid] = a || b;
    }
  }

  for (const tid of new Set([...Object.keys(loc.srs), ...Object.keys(cld.srs)])) {
    const a = loc.srs[tid];
    const b = cld.srs[tid];
    merged.srs[tid] = a && b ? (toTimestamp(a.lastReviewedAt) >= toTimestamp(b.lastReviewedAt) ? a : b) : a || b;
  }

  merged.notes = mergeNoteLists(loc.notes, cld.notes);
  merged.aiHistory = [...loc.aiHistory, ...cld.aiHistory].slice(0, 30);
  merged.updatedAt = new Date().toISOString();
  return merged;
}

let state = loadLocalState();
const listeners = new Set();
let syncTimer = null;

onLearningModeChange((mode) => {
  const norm = normalizeLearningMode(mode);
  if (state.preferences?.learningMode !== norm) {
    state.preferences = { ...(state.preferences || {}), learningMode: norm };
    persistLocalState();
    notify();
    scheduleCloudSync();
  }
});

function loadLocalState() {
  try {
    if (typeof localStorage === 'undefined') return createEmptyState();
    const raw = localStorage.getItem(LS_STATE_KEY);
    return raw ? normalizeState(JSON.parse(raw)) : createEmptyState();
  } catch {
    return createEmptyState();
  }
}

function persistLocalState() {
  try {
    if (typeof localStorage === 'undefined') return;
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(LS_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function notify() {
  for (const fn of listeners) {
    try { fn(state); } catch {}
  }
}

function readCloudBackoff() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(LS_CLOUD_BACKOFF_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const until = Number(parsed.until || 0);
    if (!until || Date.now() >= until) {
      localStorage.removeItem(LS_CLOUD_BACKOFF_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function isCloudSyncBackedOff() {
  return Boolean(readCloudBackoff());
}

function recordCloudBackoff({ status = 507, reason = 'DB_QUOTA_GUARD', cooldownMs = CLOUD_BACKOFF_MS } = {}) {
  const payload = {
    status: Number(status) || 507,
    reason: String(reason || 'DB_QUOTA_GUARD'),
    recordedAt: new Date().toISOString(),
    until: Date.now() + Math.max(60 * 1000, Number(cooldownMs) || CLOUD_BACKOFF_MS),
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LS_CLOUD_BACKOFF_KEY, JSON.stringify(payload));
    }
  } catch {
    // ignore storage errors
  }
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  return payload;
}

function clearCloudBackoff() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LS_CLOUD_BACKOFF_KEY);
    }
  } catch {
    // ignore
  }
}

async function handleCloudWriteGuardResponse(res, fallbackReason = 'DB_QUOTA_GUARD') {
  if (!res || (res.status !== 507 && res.status !== 413)) return false;
  const data = await res.json().catch(() => null);
  const reason = String(
    data?.error || data?.code || (res.status === 507 ? 'DB_QUOTA_GUARD' : fallbackReason)
  );
  recordCloudBackoff({ status: res.status, reason });
  return true;
}

function buildCompactCloudStatePayload(rawState) {
  const body = JSON.stringify({ state: rawState });
  if (new TextEncoder().encode(body).length <= MAX_CLOUD_STATE_BYTES) return body;
  // 仅裁剪云端同步副本中的长对话历史，本地 localStorage 完整数据毫发无损
  const trimmed = {
    ...rawState,
    aiHistory: Array.isArray(rawState?.aiHistory) ? rawState.aiHistory.slice(0, 6) : [],
    notes: Array.isArray(rawState?.notes) ? rawState.notes.slice(0, 60) : [],
  };
  const trimmedBody = JSON.stringify({ state: trimmed });
  if (new TextEncoder().encode(trimmedBody).length <= MAX_CLOUD_STATE_BYTES) return trimmedBody;
  const minimal = { ...trimmed, aiHistory: [] };
  return JSON.stringify({ state: minimal });
}

function scheduleCloudSync() {
  if (!isBackendAvailable() || isCloudSyncBackedOff()) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    if (isCloudSyncBackedOff()) return;
    store.syncToCloud().catch(() => {});
  }, 850);
}

function getApiHeaders(extra = {}) {
  const auth = getAuthState();
  const sub = auth.loggedIn && auth.userSub && auth.userSub !== 'guest' ? auth.userSub : getAnonSub();
  return { 'X-Visitor-Sub': sub, ...extra };
}

function computeStabilityDays(srsRec) {
  if (!srsRec) return 2.2;
  const interval = Math.max(1, Number(srsRec.intervalDays) || 1);
  const ef = Math.max(1.3, Number(srsRec.easeFactor) || 2.5);
  const reps = Math.max(0, Number(srsRec.reps) || 0);
  return Math.max(1.5, Math.min(90, interval * (1.8 + 0.55 * Math.min(reps, 5)) * (ef / 2.3)));
}

function applySm2Review(topicId, quality, nowMs = Date.now()) {
  const nowIso = new Date(nowMs).toISOString();
  const q = Math.min(5, Math.max(0, Math.round(Number(quality) || 0)));
  const curSrs = state.srs[topicId] || {
    intervalDays: 1,
    easeFactor: 2.5,
    reps: 0,
    nextReviewAt: nowIso,
    lastReviewedAt: nowIso,
    lastScore: 3,
  };

  let { reps, intervalDays, easeFactor } = curSrs;
  if (q < 3) {
    reps = 0;
    intervalDays = 1;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(3)));
  } else {
    reps += 1;
    if (reps === 1) intervalDays = 1;
    else if (reps === 2) intervalDays = 3;
    else if (reps === 3) intervalDays = 7;
    else intervalDays = Math.min(90, Math.round(intervalDays * easeFactor));
    const efDelta = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02);
    easeFactor = Math.min(3.0, Math.max(1.3, Number((easeFactor + efDelta).toFixed(3))));
  }

  state.srs[topicId] = {
    intervalDays,
    easeFactor,
    reps,
    nextReviewAt: new Date(nowMs + intervalDays * DAY_MS).toISOString(),
    lastReviewedAt: nowIso,
    lastScore: q,
  };
}

export const store = {
  async init() {
    state = loadLocalState();
    await loadCatalogData();
    notify();

    if (typeof fetch !== 'function' || !isBackendAvailable()) return;
    try {
      const headers = getApiHeaders();
      const [stateRes, notesRes] = await Promise.allSettled([
        fetch('/api/state', { method: 'GET', headers, cache: 'no-store' }),
        fetch('/api/notes', { method: 'GET', headers, cache: 'no-store' }),
      ]);

      let changed = false;
      if (stateRes.status === 'fulfilled' && stateRes.value.ok) {
        const data = await stateRes.value.json().catch(() => null);
        if (data?.ok && data.state && typeof data.state === 'object') {
          state = mergeStates(state, data.state);
          changed = true;
        }
      }
      if (notesRes.status === 'fulfilled' && notesRes.value.ok) {
        const data = await notesRes.value.json().catch(() => null);
        if (data?.ok && Array.isArray(data.notes) && data.notes.length > 0) {
          state.notes = mergeNoteLists(data.notes, state.notes);
          changed = true;
        }
      }
      if (changed) {
        if (state.preferences?.learningMode) {
          setCoreLearningMode(state.preferences.learningMode, { persist: true, silent: true, source: 'cloud-sync' });
        }
        persistLocalState();
        notify();
      }
    } catch {
      // silent fallback
    }
  },

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  getState() {
    return state;
  },

  getLearningMode() {
    return getCoreLearningMode();
  },

  setLearningMode(mode, opts = {}) {
    const next = setCoreLearningMode(mode, opts);
    state.preferences = { ...(state.preferences || {}), learningMode: next };
    persistLocalState();
    notify();
    scheduleCloudSync();
    return next;
  },

  // --- Curriculum Topic Mastery ---
  setTopicStatus(topicId, status) {
    const id = String(topicId || '').trim();
    if (!id) return;
    const now = new Date().toISOString();
    if (status === 'none' || !status) {
      delete state.masteredTopics[id];
    } else if (status === 'learning' || status === 'mastered') {
      state.masteredTopics[id] = { level: status, updatedAt: now };
      if (!state.srs[id]) {
        const initDays = status === 'mastered' ? 3 : 1;
        state.srs[id] = {
          intervalDays: initDays,
          easeFactor: status === 'mastered' ? 2.5 : 2.3,
          reps: status === 'mastered' ? 2 : 1,
          nextReviewAt: new Date(Date.now() + initDays * DAY_MS).toISOString(),
          lastReviewedAt: now,
          lastScore: status === 'mastered' ? 5 : 3,
        };
      }
    }
    persistLocalState();
    notify();
    scheduleCloudSync();
  },

  getTopicStatus(topicId) {
    return state.masteredTopics[topicId]?.level || 'none';
  },

  // --- Reading Notes Pavilion Progress & Bookmarks ---
  setNoteRead(noteId, isRead = true) {
    const id = String(noteId || '').trim();
    if (!id) return;
    if (isRead) state.readNotes[id] = { readAt: new Date().toISOString() };
    else delete state.readNotes[id];
    persistLocalState();
    notify();
    scheduleCloudSync();
  },

  toggleNoteRead(noteId) {
    const next = !this.isNoteRead(noteId);
    this.setNoteRead(noteId, next);
    return next;
  },

  isNoteRead(noteId) {
    return Boolean(state.readNotes && state.readNotes[noteId]);
  },

  getReadNotesCount() {
    return Object.keys(state.readNotes || {}).length;
  },

  toggleNoteBookmark(noteId) {
    const id = String(noteId || '').trim();
    if (!id) return false;
    if (state.bookmarkedNotes[id]) delete state.bookmarkedNotes[id];
    else state.bookmarkedNotes[id] = true;
    persistLocalState();
    notify();
    scheduleCloudSync();
    return Boolean(state.bookmarkedNotes[id]);
  },

  isNoteBookmarked(noteId) {
    return Boolean(state.bookmarkedNotes && state.bookmarkedNotes[noteId]);
  },

  // --- Methodology Workshops Progress ---
  saveWorkshopProgress(wsId, patch = {}) {
    const id = String(wsId || '').trim();
    if (!id) return;
    const prev = state.workshopProgress[id] || { completedStages: [], completed: false, score: 0 };
    state.workshopProgress[id] = {
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    persistLocalState();
    notify();
    scheduleCloudSync();
  },

  getWorkshopProgress(wsId) {
    return state.workshopProgress[wsId] || { completedStages: [], completed: false, score: 0 };
  },

  // --- Active "Read Later / 稍后再看" Question Bookmarks ---
  toggleSavedQuestion(qId) {
    const id = String(qId ?? '').trim();
    if (!id) return false;
    if (!Array.isArray(state.savedQuestions)) state.savedQuestions = [];
    const idx = state.savedQuestions.indexOf(id);
    let saved;
    if (idx >= 0) {
      state.savedQuestions.splice(idx, 1);
      saved = false;
    } else {
      state.savedQuestions.unshift(id);
      saved = true;
    }
    persistLocalState();
    notify();
    scheduleCloudSync();
    return saved;
  },

  isQuestionSaved(qId) {
    const id = String(qId ?? '').trim();
    if (!id || !Array.isArray(state.savedQuestions)) return false;
    return state.savedQuestions.includes(id);
  },

  getSavedQuestions() {
    return Array.isArray(state.savedQuestions) ? state.savedQuestions.slice() : [];
  },

  // --- Dojo Catalog Registration & Fact-Check-Only Self-Check Recording ---
  registerQuestions(list = []) {
    if (!Array.isArray(list) || list.length === 0) return;
    let changed = false;
    for (const q of list) {
      if (!q || !q.id) continue;
      const key = String(q.id);
      const existing = catalogQuestionMap.get(key);
      if (!existing) {
        catalogQuestions.push(q);
        changed = true;
      } else if (!existing.mode && q.mode) {
        Object.assign(existing, { mode: q.mode, excludedIdx: q.excludedIdx, optionNotes: q.optionNotes });
        changed = true;
      }
    }
    if (changed) refreshCatalogMaps();
  },

  recordQuestionResult(qId, resultObj = {}) {
    return this.recordAnswer(qId, resultObj, resultObj);
  },

  // --- Dojo Answers, Mistake Furnace & SM-2 SRS (V2.4: fact_check only) ---
  recordAnswer(question, secondArg, thirdArg = null) {
    const qObj = typeof question === 'object' && question ? question : catalogQuestionMap.get(String(question)) || {};
    const qId = String(typeof question === 'string' ? question : qObj.id || '').trim();
    if (!qId) return false;

    if (typeof question === 'object' && question.id && !catalogQuestionMap.has(qId)) {
      catalogQuestions.push(question);
      refreshCatalogMaps();
    }

    // V2.4 护栏：仅允许 mode === 'fact_check' 的真事实核对题写入 questionStats 与 SM-2；
    // 已转为案例剖析/条件对照（tradeoff / editorial）的题目不再产生新错题或复习债。
    if (!isFactCheckQuestion(qObj.mode ? qObj : qId)) {
      return false;
    }

    const metaObj = thirdArg && typeof thirdArg === 'object' ? thirdArg : {};
    let isCorrect = false;
    let responseVal = metaObj.response ?? null;
    let chosenIdx = metaObj.chosenIndex !== undefined ? metaObj.chosenIndex : null;
    let inFurnace = Boolean(metaObj.inFurnace);
    let score = null;
    let diagnostic = String(metaObj.diagnostic || '');

    if (secondArg && typeof secondArg === 'object') {
      isCorrect = Boolean(secondArg.isCorrect ?? secondArg.correct);
      if (Number.isFinite(Number(secondArg.score))) score = Math.max(0, Math.min(1, Number(secondArg.score)));
      if (secondArg.diagnostic) diagnostic = String(secondArg.diagnostic);
      if (secondArg.response !== undefined) responseVal = secondArg.response;
      if (secondArg.chosenIndex !== undefined) chosenIdx = secondArg.chosenIndex;
      if (secondArg.inFurnace !== undefined) inFurnace = Boolean(secondArg.inFurnace);
    } else if (typeof secondArg === 'boolean') {
      isCorrect = secondArg;
      if (thirdArg !== null && typeof thirdArg !== 'object') responseVal = thirdArg;
    } else {
      responseVal = secondArg;
      isCorrect = qObj.answer !== undefined ? String(secondArg) === String(qObj.answer) : Boolean(secondArg);
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const topicId = String(qObj.topicId || metaObj.topicId || state.questionStats[qId]?.topicId || '').trim();
    const topicMeta = topicId ? catalogTopicMap.get(topicId) : null;
    const pillarId = String(qObj.pillarId || topicMeta?.pillarId || state.questionStats[qId]?.pillarId || '').trim();

    const prev = state.questionStats[qId] || {
      attempts: 0,
      correct: 0,
      wrongCount: 0,
      lastWrongAt: null,
      lastAnsweredAt: null,
      lastChosenIndex: null,
      lastResponse: null,
      lastDiagnostic: '',
      lastScore: null,
      kind: String(qObj.kind || 'mcq'),
      masteredInFurnace: false,
      clearedAt: null,
      topicId,
      pillarId,
    };

    const wasInFurnace = prev.wrongCount > 0 && !prev.masteredInFurnace;
    const clearedNow = isCorrect && (inFurnace || wasInFurnace);

    state.questionStats[qId] = {
      ...prev,
      attempts: prev.attempts + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
      wrongCount: prev.wrongCount + (isCorrect ? 0 : 1),
      lastWrongAt: isCorrect ? prev.lastWrongAt : nowIso,
      lastAnsweredAt: nowIso,
      lastChosenIndex: chosenIdx !== null ? chosenIdx : prev.lastChosenIndex ?? null,
      lastResponse: responseVal !== null ? responseVal : chosenIdx,
      lastDiagnostic: diagnostic || prev.lastDiagnostic || '',
      lastScore: score !== null ? score : isCorrect ? 1 : 0,
      masteredInFurnace: isCorrect ? (clearedNow ? true : prev.masteredInFurnace) : false,
      clearedAt: clearedNow ? nowIso : prev.clearedAt,
      topicId: topicId || prev.topicId,
      pillarId: pillarId || prev.pillarId,
    };

    if (topicId) {
      applySm2Review(topicId, isCorrect ? (prev.wrongCount === 0 ? 5 : 4) : 1, nowMs);
      if (!state.masteredTopics[topicId]) {
        state.masteredTopics[topicId] = { level: 'learning', updatedAt: nowIso };
      }
    }

    persistLocalState();
    notify();
    scheduleCloudSync();
    return true;
  },

  recordSrsReview(topicId, quality = 4) {
    const id = String(topicId || '').trim();
    if (!id) return;
    applySm2Review(id, quality, Date.now());
    if (!state.masteredTopics[id]) {
      state.masteredTopics[id] = { level: 'learning', updatedAt: new Date().toISOString() };
    }
    persistLocalState();
    notify();
    scheduleCloudSync();
  },

  clearMistake(qId) {
    const key = String(qId || '').trim();
    if (!key || !state.questionStats[key]) return;
    state.questionStats[key] = { ...state.questionStats[key], masteredInFurnace: true, clearedAt: new Date().toISOString() };
    persistLocalState();
    notify();
    scheduleCloudSync();
  },

  clearAllMistakes() {
    const nowIso = new Date().toISOString();
    let changed = false;
    for (const [qId, st] of Object.entries(state.questionStats)) {
      if (!isFactCheckQuestion(qId)) continue;
      if (st.wrongCount > 0 && !st.masteredInFurnace) {
        state.questionStats[qId] = { ...st, masteredInFurnace: true, clearedAt: nowIso };
        changed = true;
      }
    }
    if (changed) { persistLocalState(); notify(); scheduleCloudSync(); }
  },

  // V2.4 无债迁移：仅统计 mode === 'fact_check' 的未清零错题；已退出判分题目的旧错题自动剥离，不制造清零死锁
  getMistakes() {
    const list = [];
    for (const [qId, st] of Object.entries(state.questionStats)) {
      if (!st || st.wrongCount <= 0 || st.masteredInFurnace) continue;
      if (!isFactCheckQuestion(qId)) continue;
      const q = catalogQuestionMap.get(qId) || null;
      const topicId = q?.topicId || st.topicId || '';
      const topic = topicId ? catalogTopicMap.get(topicId) || null : null;
      list.push({
        id: qId,
        qId,
        topicId,
        topicTitle: topic?.title || topicId,
        pillarId: q?.pillarId || topic?.pillarId || st.pillarId || '',
        mode: 'fact_check',
        wrongCount: st.wrongCount,
        attempts: st.attempts,
        correct: st.correct,
        lastWrongAt: st.lastWrongAt,
        lastAnsweredAt: st.lastAnsweredAt,
        lastChosenIndex: st.lastChosenIndex ?? null,
        kind: q?.kind || st.kind || 'mcq',
        question: q,
      });
    }
    return list.sort((a, b) => (b.wrongCount !== a.wrongCount ? b.wrongCount - a.wrongCount : toTimestamp(b.lastWrongAt) - toTimestamp(a.lastWrongAt)));
  },

  // V2.4 只读归档查询：返回老账号中已退出判分题目（tradeoff / editorial）的历史作答与错题记录（不改动原数据、零待办压力）
  getArchivedMistakes() {
    const list = [];
    for (const [qId, st] of Object.entries(state.questionStats)) {
      if (!st || (st.wrongCount <= 0 && st.attempts <= 0)) continue;
      if (isFactCheckQuestion(qId)) continue;
      const q = catalogQuestionMap.get(qId) || null;
      const topicId = q?.topicId || st.topicId || '';
      const topic = topicId ? catalogTopicMap.get(topicId) || null : null;
      list.push({
        id: qId,
        qId,
        topicId,
        topicTitle: topic?.title || topicId,
        pillarId: q?.pillarId || topic?.pillarId || st.pillarId || '',
        mode: getQuestionMode(qId) || 'editorial',
        hadMistake: st.wrongCount > 0,
        wrongCount: st.wrongCount,
        attempts: st.attempts,
        correct: st.correct,
        masteredInFurnace: Boolean(st.masteredInFurnace),
        lastWrongAt: st.lastWrongAt,
        lastAnsweredAt: st.lastAnsweredAt,
        lastChosenIndex: st.lastChosenIndex ?? null,
        lastResponse: st.lastResponse ?? null,
        kind: q?.kind || st.kind || 'mcq',
        question: q,
      });
    }
    return list.sort((a, b) => {
      if (a.hadMistake !== b.hadMistake) return a.hadMistake ? -1 : 1;
      const tA = Math.max(toTimestamp(a.lastAnsweredAt), toTimestamp(a.lastWrongAt));
      const tB = Math.max(toTimestamp(b.lastAnsweredAt), toTimestamp(b.lastWrongAt));
      return tB - tA;
    });
  },

  // V2.4 无债迁移：仅统计包含 mode === 'fact_check' 作答记录的篇目；仅含已退出判分题目的旧记录不再计入待复习计数
  getDueReviews() {
    const nowMs = Date.now();
    const trackedTopics = [];
    let stabilitySum = 0;
    let retentionSum = 0;

    // 汇总每个 topic 下 fact_check 题目的作答情况，确保退出判分的旧题绝不造成待复习债务
    const factCheckByTopic = new Map();
    for (const [qId, st] of Object.entries(state.questionStats)) {
      if (!st || st.attempts <= 0) continue;
      if (!isFactCheckQuestion(qId)) continue;
      const q = catalogQuestionMap.get(qId) || null;
      const tid = String(q?.topicId || st.topicId || '').trim();
      if (!tid) continue;
      let bucket = factCheckByTopic.get(tid);
      if (!bucket) {
        bucket = { count: 0, openMistakes: 0, latestScore: 1, latestAt: 0 };
        factCheckByTopic.set(tid, bucket);
      }
      bucket.count += 1;
      if (st.wrongCount > 0 && !st.masteredInFurnace) bucket.openMistakes += 1;
      const tMs = Math.max(toTimestamp(st.lastAnsweredAt), toTimestamp(st.lastWrongAt));
      if (tMs >= bucket.latestAt) {
        bucket.latestAt = tMs;
        bucket.latestScore = Number.isFinite(Number(st.lastScore)) ? Number(st.lastScore) : st.wrongCount > 0 && !st.masteredInFurnace ? 0 : 1;
      }
    }

    for (const [topicId, rec] of Object.entries(state.srs)) {
      const fcBucket = factCheckByTopic.get(topicId);
      // 若该篇目下没有任何 fact_check 题作答（仅含退出判分的旧错题或普通标记），自动移出待复习计数
      if (!fcBucket || fcBucket.count <= 0) continue;

      const topic = catalogTopicMap.get(topicId) || null;
      const lastMs = toTimestamp(rec.lastReviewedAt) || nowMs;
      const nextMs = toTimestamp(rec.nextReviewAt) || nowMs;
      const daysSinceReview = Math.max(0, (nowMs - lastMs) / DAY_MS);
      const stability = computeStabilityDays(rec);
      const retention = Math.max(0.05, Math.min(1, Math.exp(-daysSinceReview / stability)));
      const hasFactCheckFail = fcBucket.openMistakes > 0 || fcBucket.latestScore < 1;
      const isDue = nowMs >= nextMs || retention < 0.72 || (rec.lastScore < 3 && hasFactCheckFail);

      stabilitySum += stability;
      retentionSum += retention;
      trackedTopics.push({
        topicId,
        topic,
        title: topic?.title || topicId,
        pillarId: topic?.pillarId || '',
        intervalDays: rec.intervalDays,
        easeFactor: rec.easeFactor,
        reps: rec.reps,
        nextReviewAt: rec.nextReviewAt,
        lastReviewedAt: rec.lastReviewedAt,
        daysSinceReview: Number(daysSinceReview.toFixed(2)),
        stabilityDays: Number(stability.toFixed(2)),
        retention: Number(retention.toFixed(4)),
        retentionPct: Math.round(retention * 100),
        isDue,
      });
    }

    trackedTopics.sort((a, b) => (a.isDue !== b.isDue ? (a.isDue ? -1 : 1) : a.retention - b.retention));
    const dueTopics = trackedTopics.filter((t) => t.isDue);
    const avgStability = trackedTopics.length > 0 ? stabilitySum / trackedTopics.length : 8.5;
    const averageRetention = trackedTopics.length > 0 ? retentionSum / trackedTopics.length : 1;

    return {
      dueTopics,
      trackedTopics,
      dueCount: dueTopics.length,
      trackedCount: trackedTopics.length,
      averageRetention: Number(averageRetention.toFixed(4)),
      avgStabilityDays: Number(avgStability.toFixed(1)),
    };
  },

  getSrsMetrics() {
    const due = this.getDueReviews();
    let furnaceTotal = 0;
    let furnaceCleared = 0;
    for (const [qId, st] of Object.entries(state.questionStats)) {
      if (!isFactCheckQuestion(qId)) continue;
      if (st && st.wrongCount > 0) {
        furnaceTotal += 1;
        if (st.masteredInFurnace) furnaceCleared += 1;
      }
    }
    return {
      trackedCount: due.trackedCount,
      avgStability: due.avgStabilityDays,
      avgRetention: due.averageRetention,
      furnaceTotal,
      furnaceCleared,
    };
  },

  getPillarProgress() {
    return catalogPillars.map((pillar) => {
      const topicsInPillar = catalogTopics.filter((t) => t.pillarId === pillar.id);
      const total = topicsInPillar.length || 4;
      let mastered = 0;
      let learning = 0;
      for (const t of topicsInPillar) {
        const lv = state.masteredTopics[t.id]?.level;
        if (lv === 'mastered') mastered += 1;
        else if (lv === 'learning') learning += 1;
      }
      return {
        id: pillar.id,
        name: pillar.name,
        shortName: pillar.shortName || pillar.name,
        color: pillar.color || '#9B2226',
        total,
        mastered,
        learning,
        percent: Math.round((mastered / total) * 100),
      };
    });
  },

  // --- User Study Notes CRUD (Local + SQLite /api/notes) ---
  async saveResearchNote({ title = '', topicId = '', mode = 'exegesis', content = '' } = {}) {
    const cleanContent = String(content || '').trim();
    if (!cleanContent) throw new Error('笔记内容不能为空');
    const cleanTitle = String(title || '').trim() || '未命名研习笔记';
    const nowIso = new Date().toISOString();

    const localNote = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      topicId: String(topicId || '').trim(),
      mode: String(mode || 'exegesis').trim(),
      content: cleanContent,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    state.notes = [localNote, ...state.notes].slice(0, 200);
    persistLocalState();
    notify();

    if (typeof fetch === 'function' && isBackendAvailable() && !isCloudSyncBackedOff()) {
      try {
        const res = await fetch('/api/notes', {
          method: 'POST',
          headers: getApiHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ title: localNote.title, topicId: localNote.topicId, mode: localNote.mode, content: localNote.content }),
        });
        if (await handleCloudWriteGuardResponse(res, 'NOTES_QUOTA_EXCEEDED')) {
          return localNote;
        }
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.ok && data.note) {
            const idx = state.notes.findIndex((n) => n.id === localNote.id);
            if (idx !== -1) {
              state.notes[idx] = { ...localNote, ...data.note };
              persistLocalState();
              notify();
              return state.notes[idx];
            }
          }
        }
      } catch {
        // keep local note
      }
    }
    scheduleCloudSync();
    return localNote;
  },

  async saveNote(opts) {
    return this.saveResearchNote(opts);
  },

  async updateResearchNote(id, { title, topicId, mode, content } = {}) {
    const targetId = String(id ?? '');
    const idx = state.notes.findIndex((n) => String(n.id) === targetId);
    if (idx === -1) return null;
    const prev = state.notes[idx];
    const next = {
      ...prev,
      title: title !== undefined ? String(title).trim() || prev.title : prev.title,
      topicId: topicId !== undefined ? String(topicId).trim() : prev.topicId,
      mode: mode !== undefined ? String(mode).trim() : prev.mode,
      content: content !== undefined ? String(content).trim() : prev.content,
      updatedAt: new Date().toISOString(),
    };
    state.notes[idx] = next;
    persistLocalState();
    notify();

    if (typeof fetch === 'function' && isBackendAvailable() && !isCloudSyncBackedOff() && /^\d+$/.test(targetId)) {
      try {
        const res = await fetch(`/api/notes/${encodeURIComponent(targetId)}`, {
          method: 'PUT',
          headers: getApiHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ title: next.title, topicId: next.topicId, mode: next.mode, content: next.content }),
        });
        if (await handleCloudWriteGuardResponse(res, 'NOTES_QUOTA_EXCEEDED')) {
          return state.notes[idx];
        }
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.ok && data.note) {
            state.notes[idx] = { ...next, ...data.note };
            persistLocalState();
            notify();
          }
        }
      } catch {
        // ignore
      }
    }
    scheduleCloudSync();
    return state.notes[idx];
  },

  async updateNote(id, patch) {
    return this.updateResearchNote(id, patch);
  },

  async deleteResearchNote(id) {
    const targetId = String(id ?? '');
    if (!targetId) return;
    state.notes = state.notes.filter((n) => String(n.id) !== targetId);
    persistLocalState();
    notify();

    if (typeof fetch === 'function' && isBackendAvailable() && /^\d+$/.test(targetId)) {
      try {
        await fetch(`/api/notes/${encodeURIComponent(targetId)}`, { method: 'DELETE', headers: getApiHeaders() });
      } catch {}
    }
    scheduleCloudSync();
  },

  async deleteNote(id) {
    return this.deleteResearchNote(id);
  },

  addAiHistory({ mode = 'exegesis', topicId = '', title = '', messages = [] } = {}) {
    if (!Array.isArray(messages) || messages.length === 0) return;
    const entry = {
      id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      mode: String(mode || 'exegesis'),
      topicId: String(topicId || ''),
      title: String(title || ''),
      messages: messages.slice(-24),
      createdAt: new Date().toISOString(),
    };
    state.aiHistory = [entry, ...state.aiHistory].slice(0, 30);
    persistLocalState();
    notify();
    scheduleCloudSync();
    return entry;
  },

  exportJson() {
    return JSON.stringify(
      { app: 'praxisforge', version: '1.0', exportedAt: new Date().toISOString(), state },
      null,
      2
    );
  },

  importJson(raw) {
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      const incoming = parsed?.state && typeof parsed.state === 'object' ? parsed.state : parsed;
      if (!incoming || typeof incoming !== 'object') return false;
      state = mergeStates(state, incoming);
      persistLocalState();
      notify();
      this.syncToCloud().catch(() => {});
      return true;
    } catch {
      return false;
    }
  },

  getCloudSyncBackoff() {
    return readCloudBackoff();
  },

  clearCloudSyncBackoff() {
    clearCloudBackoff();
  },

  async syncToCloud({ force = false } = {}) {
    if (typeof fetch !== 'function' || !isBackendAvailable()) return false;
    if (!force && isCloudSyncBackedOff()) return false;
    try {
      const body = buildCompactCloudStatePayload(state);
      // V2.7 后端限额 128 KiB；若仍超限则记录本地退避标志，安全保留本地 localStorage，不再反复重试
      if (new TextEncoder().encode(body).length > MAX_CLOUD_STATE_BYTES) {
        recordCloudBackoff({ status: 413, reason: 'STATE_TOO_LARGE' });
        return false;
      }
      const res = await fetch('/api/state', {
        method: 'PUT',
        headers: getApiHeaders({ 'Content-Type': 'application/json' }),
        body,
      });
      if (await handleCloudWriteGuardResponse(res, 'STATE_TOO_LARGE')) {
        return false;
      }
      if (!res.ok) return false;
      clearCloudBackoff();
      const data = await res.json().catch(() => null);
      return Boolean(data?.ok);
    } catch {
      return false;
    }
  },

  async syncWithCloud() {
    return this.syncToCloud({ force: true });
  },

  resetAll() {
    state = createEmptyState();
    persistLocalState();
    notify();
    scheduleCloudSync();
  },
};
