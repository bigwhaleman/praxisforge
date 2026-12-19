// 求是天枢 · PraxisForge — First-Principles Telemetry, 6-Dim Dialectical Radar & SimSnapshot Bus

import { SITE_CONFIG, RADAR_DIM_IDS } from './site-config.js';
import { getAuthState, isBackendAvailable } from '../sso-ai.js';
import { getAnonSub } from './anon-id.js';

export const FP_EVENTS_STORAGE_KEY = `${SITE_CONFIG.storagePrefix}_fp_events_v1`;
const FP_PENDING_STORAGE_KEY = `${SITE_CONFIG.storagePrefix}_fp_pending_v1`;
const FP_SNAPSHOT_SESSION_KEY = `${SITE_CONFIG.storagePrefix}_sim_snapshots_v1`;
export const FP_CUSTOM_EVENT_NAME = `${SITE_CONFIG.eventPrefix}:fp-event`;

const MAX_RING_EVENTS = 500;
const MAX_BATCH_SIZE = 50;
const FLUSH_DEBOUNCE_MS = 1500;
const DAY_MS = 24 * 60 * 60 * 1000;

// Shared radar scoring constants (identical to server/api.mjs)
const RADAR_DECAY = 0.92;
const RADAR_MAX_PER_DIM = 40;
const RADAR_PRIOR_WEIGHT = 2.0;
const RADAR_PRIOR_MEAN = 0.35;

const telemetryListeners = new Set();
let flushTimer = null;
let flushingPromise = null;
let cachedCloudRadar = null;

let latestGlobalSnapshot = null;
const snapshotsByLab = new Map();

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function makeEventId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `fp_${crypto.randomUUID()}`;
    }
  } catch {
    // fallback
  }
  return `fp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

const MAX_DATE_MS = 8.64e15; // ECMAScript Date representable range (±8.64e15 ms)

function toMs(val) {
  let ms = NaN;
  if (typeof val === 'number' && Number.isFinite(val)) {
    ms = val;
  } else if (typeof val === 'string' && val.trim()) {
    ms = Date.parse(val);
  }
  if (!Number.isFinite(ms)) return Date.now();
  // Clamp so new Date(ts).toISOString() can never throw RangeError.
  return Math.max(-MAX_DATE_MS, Math.min(MAX_DATE_MS, ms));
}

export function inferCapabilityDim(ev = {}) {
  const explicit = String(ev.capabilityDim ?? ev.capability_dim ?? ev.fpDim ?? '').trim().toLowerCase();
  if (RADAR_DIM_IDS.includes(explicit)) return explicit;

  const domain = String(ev.domain ?? '').trim().toLowerCase();
  const subtype = String(ev.subtype ?? ev.kind ?? '').trim().toLowerCase();

  if (domain === 'socratic' || subtype === 'socratic_turn' || subtype === 'draft_audit' || subtype === 'socratic') {
    return 'socratic';
  }
  if (domain === 'retention' || subtype === 'srs_review' || subtype === 'furnace_clear' || subtype === 'retention') {
    return 'retention';
  }
  if (
    domain === 'counterfactual' ||
    subtype === 'counterfactual_toggle' ||
    subtype === 'axiom_toggle' ||
    subtype === 'historical_transfer' ||
    subtype === 'condition_shift'
  ) {
    return 'counterfactual';
  }
  if (
    subtype === 'practice_audit' ||
    subtype === 'dogmatism_audit' ||
    subtype === 'falsification' ||
    subtype === 'pitfall'
  ) {
    return 'falsification';
  }
  if (
    subtype === 'contradiction_diag' ||
    subtype === 'main_contradiction' ||
    subtype === 'scaling' ||
    subtype === 'workshop_stage'
  ) {
    return 'scaling';
  }
  if (domain === 'poe_sim' || subtype === 'prediction' || subtype === 'poe_predict') {
    return 'prediction';
  }
  return 'prediction';
}

function inferDomain(ev = {}, capabilityDim = 'prediction') {
  const raw = String(ev.domain ?? '').trim().toLowerCase();
  if (['poe_sim', 'counterfactual', 'dojo_fp', 'socratic', 'retention', 'workshop'].includes(raw)) {
    return raw;
  }
  const sub = String(ev.subtype ?? ev.kind ?? '').trim().toLowerCase();
  if (sub === 'poe_predict' || sub === 'prediction') return 'poe_sim';
  if (sub === 'counterfactual_toggle' || sub === 'axiom_toggle') return 'counterfactual';
  if (sub === 'socratic_turn' || sub === 'draft_audit') return 'socratic';
  if (sub === 'srs_review' || sub === 'furnace_clear') return 'retention';
  if (sub === 'contradiction_diag' || sub === 'practice_audit' || sub === 'historical_transfer' || sub === 'mcq') {
    return 'dojo_fp';
  }
  if (capabilityDim === 'socratic') return 'socratic';
  if (capabilityDim === 'counterfactual') return 'counterfactual';
  if (capabilityDim === 'retention') return 'retention';
  if (capabilityDim === 'prediction') return 'poe_sim';
  return 'dojo_fp';
}

export function normalizeFpEvent(raw = {}) {
  const capabilityDim = inferCapabilityDim(raw);
  const domain = inferDomain(raw, capabilityDim);
  const subtype = String(raw.subtype ?? raw.kind ?? capabilityDim).trim().slice(0, 64) || 'event';
  const ts = toMs(raw.ts ?? raw.createdAt ?? raw.created_at);

  let score;
  if (raw.score !== undefined && raw.score !== null && Number.isFinite(Number(raw.score))) {
    score = clamp01(raw.score);
  } else if (typeof raw.passed === 'boolean') {
    score = raw.passed ? 1 : 0;
  } else if (typeof raw.hit === 'boolean') {
    score = raw.hit ? 1 : 0;
  } else {
    score = domain === 'counterfactual' ? 0.85 : 0.5;
  }

  const errRaw = raw.errorMag ?? raw.error_mag ?? raw.errorMetric ?? raw.errorRatio;
  const errorMag = errRaw !== undefined && errRaw !== null && Number.isFinite(Number(errRaw)) ? Number(errRaw) : null;
  const metaObj = raw.meta && typeof raw.meta === 'object' ? raw.meta : {};

  return {
    eventId: String(raw.eventId ?? raw.event_id ?? makeEventId()).trim().slice(0, 100),
    domain,
    subtype,
    capabilityDim,
    topicId: String(raw.topicId ?? raw.topic_id ?? '').trim().slice(0, 80),
    pillarId: String(raw.pillarId ?? raw.pillar_id ?? '').trim().slice(0, 80),
    labId: String(raw.labId ?? raw.lab_id ?? '').trim().slice(0, 80),
    questionId: String(raw.questionId ?? raw.question_id ?? raw.qId ?? '').trim().slice(0, 80),
    score,
    errorMag,
    meta: metaObj,
    ts,
    createdAt: new Date(ts).toISOString(),
  };
}

function readLocalList(key) {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalList(key, list) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

let memoryEvents = readLocalList(FP_EVENTS_STORAGE_KEY);
let pendingQueue = readLocalList(FP_PENDING_STORAGE_KEY);

export function getLocalFpEvents() {
  return memoryEvents.slice();
}

export function onFpEventRecorded(fn) {
  if (typeof fn !== 'function') return () => {};
  telemetryListeners.add(fn);
  return () => telemetryListeners.delete(fn);
}

function scheduleFlush() {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushFpEvents().catch(() => {});
  }, FLUSH_DEBOUNCE_MS);
}

export function isAllowedTelemetryWrite(ev) {
  if (!ev || typeof ev !== 'object') return false;
  const entry = String(ev.entry ?? ev.meta?.entry ?? '').trim().toLowerCase();
  const mode = String(ev.mode ?? ev.meta?.mode ?? '').trim().toLowerCase();
  return entry === 'dojo' && mode === 'fact_check';
}

export function recordFpEvent(ev) {
  // V2.4 入口级写入隔离（纵深防御）：仅允许 #dojo 二级自选练习的 fact_check 题作答写入评测队列与后端 /api/fp/events；
  // 主阅读、听播、专栏、工坊、沙盒、AI 研习台及所有非事实题调用一律静默 no-op 返回 null。
  if (!isAllowedTelemetryWrite(ev)) {
    return null;
  }

  const enrichedRaw = {
    ...ev,
    meta: {
      ...(ev.meta && typeof ev.meta === 'object' ? ev.meta : {}),
      entry: 'dojo',
      mode: 'fact_check',
    },
  };
  const normalized = normalizeFpEvent(enrichedRaw);
  if (!memoryEvents.some((e) => e.eventId === normalized.eventId)) {
    memoryEvents.push(normalized);
    if (memoryEvents.length > MAX_RING_EVENTS) {
      memoryEvents = memoryEvents.slice(memoryEvents.length - MAX_RING_EVENTS);
    }
    writeLocalList(FP_EVENTS_STORAGE_KEY, memoryEvents);

    pendingQueue.push(normalized);
    if (pendingQueue.length > MAX_RING_EVENTS) {
      pendingQueue = pendingQueue.slice(pendingQueue.length - MAX_RING_EVENTS);
    }
    writeLocalList(FP_PENDING_STORAGE_KEY, pendingQueue);
  }

  for (const fn of telemetryListeners) {
    try {
      fn(normalized);
    } catch {
      // isolate subscriber errors
    }
  }

  scheduleFlush();
  return normalized;
}

function buildApiHeaders(extra = {}) {
  let userSub = 'guest';
  try {
    const auth = typeof getAuthState === 'function' ? getAuthState() : null;
    userSub = auth?.loggedIn && auth.userSub && auth.userSub !== 'guest' ? auth.userSub : getAnonSub();
  } catch {
    userSub = 'guest';
  }
  return {
    'Content-Type': 'application/json',
    'X-Visitor-Sub': userSub,
    ...extra,
  };
}

const FP_CLOUD_BACKOFF_KEY = 'praxisforge_cloud_sync_backoff_v1';
const FP_CLOUD_BACKOFF_MS = 30 * 60 * 1000;

function isFpCloudBackedOff() {
  try {
    if (typeof localStorage === 'undefined') return false;
    const raw = localStorage.getItem(FP_CLOUD_BACKOFF_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    const until = Number(parsed?.until || 0);
    if (!until || Date.now() >= until) {
      localStorage.removeItem(FP_CLOUD_BACKOFF_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function markFpCloudBackoff(status, reason) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(
      FP_CLOUD_BACKOFF_KEY,
      JSON.stringify({
        status: Number(status) || 507,
        reason: String(reason || 'DB_QUOTA_GUARD'),
        recordedAt: new Date().toISOString(),
        until: Date.now() + FP_CLOUD_BACKOFF_MS,
      })
    );
  } catch {
    // ignore storage errors
  }
}

export async function flushFpEvents() {
  if (flushingPromise) return flushingPromise;
  if (!pendingQueue.length) return { ok: true, flushed: 0, radar: cachedCloudRadar };
  if (typeof fetch !== 'function' || !isBackendAvailable() || isFpCloudBackedOff()) {
    return { ok: false, offline: true, flushed: 0, radar: null };
  }

  flushingPromise = (async () => {
    let totalFlushed = 0;
    let latestRadar = cachedCloudRadar;
    try {
      while (pendingQueue.length > 0) {
        if (isFpCloudBackedOff()) break;
        const batch = pendingQueue.slice(0, MAX_BATCH_SIZE);
        const res = await fetch(`${SITE_CONFIG.apiBase}/fp/events`, {
          method: 'POST',
          credentials: 'same-origin',
          headers: buildApiHeaders(),
          body: JSON.stringify({ events: batch }),
        });
        if (!res.ok) {
          if (res.status === 507) {
            const errData = await res.json().catch(() => null);
            markFpCloudBackoff(507, errData?.error || 'DB_QUOTA_GUARD');
            break;
          }
          if (res.status === 413 && batch.length > 1) {
            // Oversized batch: split it and retry with smaller chunks.
            const half = Math.ceil(batch.length / 2);
            pendingQueue = [...batch.slice(0, half), ...batch.slice(half), ...pendingQueue.slice(batch.length)];
            writeLocalList(FP_PENDING_STORAGE_KEY, pendingQueue);
            continue;
          }
          if (res.status === 413) {
            const errData = await res.json().catch(() => null);
            markFpCloudBackoff(413, errData?.error || 'STATE_TOO_LARGE');
            break;
          }
          if (res.status >= 400 && res.status < 500 && res.status !== 429) {
            // Permanently rejected batch: drop it instead of retrying forever.
            pendingQueue = pendingQueue.slice(batch.length);
            writeLocalList(FP_PENDING_STORAGE_KEY, pendingQueue);
            continue;
          }
          break;
        }
        const data = await res.json().catch(() => null);
        if (!data?.ok) break;
        pendingQueue = pendingQueue.slice(batch.length);
        writeLocalList(FP_PENDING_STORAGE_KEY, pendingQueue);
        totalFlushed += batch.length;
        if (data.radar) {
          latestRadar = data.radar;
          cachedCloudRadar = data.radar;
        }
      }
      return { ok: true, flushed: totalFlushed, radar: latestRadar };
    } catch {
      return { ok: false, flushed: totalFlushed, radar: latestRadar };
    } finally {
      flushingPromise = null;
    }
  })();

  return flushingPromise;
}

export async function fetchCloudRadar() {
  if (typeof fetch !== 'function' || !isBackendAvailable()) return null;
  try {
    const res = await fetch(`${SITE_CONFIG.apiBase}/fp/radar`, {
      method: 'GET',
      headers: buildApiHeaders(),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (data?.ok && data.radar) {
      cachedCloudRadar = data.radar;
      return data.radar;
    }
    return null;
  } catch {
    return null;
  }
}

// ============================================================================
// Pure 6-Dim Radar Computation (Isomorphic with server/api.mjs)
// ============================================================================

function scoreDimensionEvents(sortedDesc) {
  if (!sortedDesc || sortedDesc.length === 0) return 0;
  const slice = sortedDesc.slice(0, RADAR_MAX_PER_DIM);
  let weightSum = 0;
  let weightedScoreSum = 0;
  for (let i = 0; i < slice.length; i += 1) {
    const w = Math.pow(RADAR_DECAY, i);
    weightSum += w;
    weightedScoreSum += w * clamp01(slice[i].score);
  }
  const shrunk = (weightedScoreSum + RADAR_PRIOR_WEIGHT * RADAR_PRIOR_MEAN) / (weightSum + RADAR_PRIOR_WEIGHT);
  return Math.round(Math.max(0, Math.min(100, shrunk * 100)));
}

function computeDimScoresMap(eventsList, srsMetrics = null) {
  const buckets = Object.fromEntries(RADAR_DIM_IDS.map((id) => [id, []]));
  for (const raw of eventsList || []) {
    const dim = inferCapabilityDim(raw);
    const ts = toMs(raw.ts ?? raw.createdAt ?? raw.created_at);
    const score = clamp01(raw.score ?? (raw.passed ? 1 : 0));
    if (buckets[dim]) buckets[dim].push({ ts, score });
  }

  const scores = {};
  const counts = {};
  for (const dim of RADAR_DIM_IDS) {
    buckets[dim].sort((a, b) => b.ts - a.ts);
    counts[dim] = buckets[dim].length;
    scores[dim] = scoreDimensionEvents(buckets[dim]);
  }

  if (srsMetrics && typeof srsMetrics === 'object') {
    const trackedCount = Math.max(0, Number(srsMetrics.trackedCount ?? 0));
    const furnaceTotal = Math.max(0, Number(srsMetrics.furnaceTotal ?? 0));
    const furnaceCleared = Math.max(0, Number(srsMetrics.furnaceCleared ?? 0));
    if (trackedCount > 0 || furnaceTotal > 0) {
      const avgStability = Math.max(0, Number(srsMetrics.avgStability) || 0);
      const avgRetention = clamp01(srsMetrics.avgRetention ?? 0.5);
      const stabilityScore = Math.min(1, Math.log1p(avgStability) / Math.log1p(30));
      const furnaceRatio = furnaceTotal > 0 ? clamp01(furnaceCleared / furnaceTotal) : 0.7;
      const srsScore = Math.round(100 * (0.45 * stabilityScore + 0.35 * avgRetention + 0.20 * furnaceRatio));
      scores.retention = counts.retention > 0
        ? Math.round(0.65 * srsScore + 0.35 * scores.retention)
        : srsScore;
      counts.retention += trackedCount;
    }
  }

  return { scores, counts };
}

function buildRecommendedFilter(weakestDim) {
  const map = {
    prediction: {
      dim: 'prediction',
      view: 'curriculum',
      mode: 'train',
      dojoKind: null,
      actionText: '在训练模式下打开《毛选》专题方法论沙盒，先作先验研判押注',
    },
    counterfactual: {
      dim: 'counterfactual',
      view: 'dojo',
      mode: 'train',
      dojoKind: 'historical_transfer',
      actionText: '靶向训练：历史语境迁移与反事实条件推演',
    },
    falsification: {
      dim: 'falsification',
      view: 'dojo',
      mode: 'train',
      dojoKind: 'practice_audit',
      actionText: '靶向训练：调查研究与反本本主义教条排雷',
    },
    scaling: {
      dim: 'scaling',
      view: 'dojo',
      mode: 'train',
      dojoKind: 'contradiction_diag',
      actionText: '靶向训练：主要矛盾识别与矛盾转化条件诊断',
    },
    socratic: {
      dim: 'socratic',
      view: 'research',
      mode: 'socratic',
      dojoKind: null,
      actionText: '进入 AI 研习台「苏格拉底教练」完成一轮独立思辨推演',
    },
    retention: {
      dim: 'retention',
      view: 'dojo',
      subtab: 'srs',
      dojoKind: null,
      actionText: '前往艾宾浩斯 SRS 复习与错题熔炉清零巩固',
    },
  };
  return map[weakestDim] || map.prediction;
}

export function getRadarSummary(srsMetrics = null, eventsOverride = null) {
  const list = Array.isArray(eventsOverride) ? eventsOverride : memoryEvents;
  const nowMs = Date.now();
  const { scores, counts } = computeDimScoresMap(list, srsMetrics);

  const cutoff14d = nowMs - 14 * DAY_MS;
  const olderEvents = list.filter((e) => toMs(e.ts ?? e.createdAt ?? e.created_at) < cutoff14d);
  const eventsLast14d = list.length - olderEvents.length;
  const { scores: prevScores } = computeDimScoresMap(olderEvents, null);
  const deltaScores = {};
  for (const dim of RADAR_DIM_IDS) {
    deltaScores[dim] = scores[dim] - (olderEvents.length > 0 ? prevScores[dim] : 0);
  }

  const sampleCount = RADAR_DIM_IDS.reduce((acc, id) => acc + (counts[id] || 0), 0);
  const overallScore = Math.round(
    RADAR_DIM_IDS.reduce((acc, id) => acc + (scores[id] || 0), 0) / RADAR_DIM_IDS.length
  );

  let weakestDim = 'prediction';
  if (sampleCount > 0) {
    let minScore = Infinity;
    for (const id of RADAR_DIM_IDS) {
      if (scores[id] < minScore) {
        minScore = scores[id];
        weakestDim = id;
      }
    }
  }

  const dims = SITE_CONFIG.radarDims.map((meta) => ({
    ...meta,
    score: scores[meta.id] ?? 0,
    count: counts[meta.id] ?? 0,
    delta14d: deltaScores[meta.id] ?? 0,
  }));

  return {
    dims,
    scores,
    counts,
    overallScore,
    sampleCount,
    weakestDim,
    recommendedFilter: buildRecommendedFilter(weakestDim),
    trend14d: { eventsLast14d, deltaScores },
    updatedAt: new Date(nowMs).toISOString(),
  };
}

// ============================================================================
// Pure SVG 6-Dim Radar Chart Renderer (Seal Cinnabar & Rice Paper Palette)
// ============================================================================

export function renderRadarSvg(radar, { size = 256, compact = false } = {}) {
  const safeRadar = radar && Array.isArray(radar.dims) ? radar : getRadarSummary();
  const dims = safeRadar.dims;
  const isEmpty = Number(safeRadar.sampleCount || 0) === 0;
  const isCompact = Boolean(compact);

  const viewW = isCompact ? size : Math.max(260, size);
  const viewH = isCompact ? size : Math.max(244, Math.round(size * 0.94));
  const cx = viewW / 2;
  const cy = viewH / 2 + 2;
  const radius = isCompact ? viewW * 0.39 : Math.min(viewW, viewH) * 0.31;
  const labelRadius = radius + 24;

  const pointAt = (idx, ratio) => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / 6;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio,
    };
  };

  const ringPolys = [0.25, 0.5, 0.75, 1.0]
    .map((r) => {
      const pts = dims.map((_, i) => {
        const p = pointAt(i, r);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      });
      return `<polygon points="${pts.join(' ')}" fill="none" stroke="var(--af-border-strong, #D1C2A3)" stroke-width="${r === 1 ? 1.2 : 0.8}" stroke-opacity="${r === 1 ? 0.9 : 0.55}" />`;
    })
    .join('');

  const spokes = dims
    .map((_, i) => {
      const p = pointAt(i, 1);
      return `<line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="var(--af-border-strong, #D1C2A3)" stroke-width="0.85" stroke-opacity="0.65" />`;
    })
    .join('');

  let dataLayer = '';
  if (isEmpty) {
    const baselinePts = dims
      .map((_, i) => {
        const p = pointAt(i, 0.34);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');
    dataLayer = `
      <polygon points="${baselinePts}" fill="var(--af-accent-soft, rgba(155,34,38,0.08))" stroke="var(--af-accent, #9B2226)" stroke-width="1.5" stroke-dasharray="4 3" stroke-opacity="0.65" />
      <text x="${cx.toFixed(1)}" y="${(cy - 3).toFixed(1)}" text-anchor="middle" fill="var(--af-ink-2, #524941)" font-size="11" font-weight="600">暂无采样</text>
      <text x="${cx.toFixed(1)}" y="${(cy + 13).toFixed(1)}" text-anchor="middle" fill="var(--af-ink-3, #7A6F64)" font-size="9.5">完成沙盒 / 道场点亮</text>
    `;
  } else {
    const dataPts = dims.map((d, idx) => pointAt(idx, Math.max(0.08, clamp01((d.score || 0) / 100))));
    const polyStr = dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const dots = dataPts
      .map((p, idx) => {
        const isWeak = dims[idx].id === safeRadar.weakestDim;
        const fill = isWeak ? 'var(--pf-gold, #A66A22)' : 'var(--af-accent, #9B2226)';
        return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isWeak ? 4.2 : 3.2}" fill="${fill}" stroke="var(--af-surface, #FFFDF9)" stroke-width="1.4" />`;
      })
      .join('');
    dataLayer = `
      <polygon points="${polyStr}" fill="var(--af-accent-soft, rgba(155,34,38,0.16))" stroke="var(--af-accent, #9B2226)" stroke-width="2" stroke-linejoin="round" />
      ${dots}
    `;
  }

  const labels = isCompact
    ? ''
    : dims
        .map((d, idx) => {
          const angle = -Math.PI / 2 + (idx * Math.PI * 2) / 6;
          const lx = cx + Math.cos(angle) * labelRadius;
          const ly = cy + Math.sin(angle) * labelRadius;
          const cosA = Math.cos(angle);
          const anchor = Math.abs(cosA) < 0.2 ? 'middle' : cosA > 0 ? 'start' : 'end';
          const isWeak = !isEmpty && d.id === safeRadar.weakestDim;
          const lblColor = isWeak ? 'var(--pf-gold, #A66A22)' : 'var(--af-ink-2, #524941)';
          const scoreColor = isWeak ? 'var(--pf-gold, #A66A22)' : 'var(--af-ink, #1C1917)';
          return `
        <g class="fp-radar-axis-label" data-dim="${escapeXml(d.id)}">
          <text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="${anchor}" fill="${lblColor}" font-size="10.5" font-weight="600">${escapeXml(d.shortLabel || d.label)}</text>
          <text x="${lx.toFixed(1)}" y="${(ly + 11).toFixed(1)}" text-anchor="${anchor}" fill="${scoreColor}" font-size="10" font-weight="700" style="font-variant-numeric:tabular-nums">${isEmpty ? '--' : `${d.score}`}</text>
        </g>
      `;
        })
        .join('');

  return `
    <svg class="fp-radar-svg" viewBox="0 0 ${viewW} ${viewH}" role="img" aria-label="六维方法论思辨能力雷达图" style="width:100%;max-width:${viewW}px;height:auto;">
      <g class="fp-radar-grid">${ringPolys}${spokes}</g>
      <g class="fp-radar-data">${dataLayer}</g>
      ${labels ? `<g class="fp-radar-labels">${labels}</g>` : ''}
    </svg>
  `.trim();
}

// ============================================================================
// Latest Simulation Snapshot Bus (Lab POE -> Socratic Coach)
// ============================================================================

function loadSessionSnapshots() {
  try {
    if (typeof sessionStorage === 'undefined') return;
    const raw = sessionStorage.getItem(FP_SNAPSHOT_SESSION_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      if (parsed.latest) latestGlobalSnapshot = parsed.latest;
      if (parsed.byLab && typeof parsed.byLab === 'object') {
        for (const [k, v] of Object.entries(parsed.byLab)) {
          snapshotsByLab.set(k, v);
        }
      }
    }
  } catch {
    // ignore
  }
}

function saveSessionSnapshots() {
  try {
    if (typeof sessionStorage === 'undefined') return;
    const byLab = {};
    for (const [k, v] of snapshotsByLab.entries()) byLab[k] = v;
    sessionStorage.setItem(FP_SNAPSHOT_SESSION_KEY, JSON.stringify({ latest: latestGlobalSnapshot, byLab }));
  } catch {
    // ignore
  }
}

loadSessionSnapshots();

export function setLatestSimSnapshot(snap) {
  if (!snap || typeof snap !== 'object') return null;
  const normalized = {
    labId: String(snap.labId || '').trim(),
    topicId: String(snap.topicId || '').trim(),
    params: snap.params && typeof snap.params === 'object' ? { ...snap.params } : {},
    metrics: snap.metrics && typeof snap.metrics === 'object' ? { ...snap.metrics } : {},
    prediction: snap.prediction ?? null,
    observed: snap.observed ?? null,
    hit: typeof snap.hit === 'boolean' ? snap.hit : null,
    errorRatio: Number.isFinite(Number(snap.errorRatio)) ? Number(snap.errorRatio) : null,
    togglesOff: Array.isArray(snap.togglesOff) ? [...snap.togglesOff] : [],
    ts: Number(snap.ts) || Date.now(),
  };
  latestGlobalSnapshot = normalized;
  if (normalized.labId) snapshotsByLab.set(normalized.labId, normalized);
  saveSessionSnapshots();
  return normalized;
}

export function getLatestSimSnapshot(labId = '') {
  if (labId && snapshotsByLab.has(labId)) return snapshotsByLab.get(labId);
  return latestGlobalSnapshot;
}

// ============================================================================
// Unified First-Principles Extractor for Socratic Coach (Praxis 5-Dim Schema)
// ============================================================================

export function extractCoachFirstPrinciples(topic) {
  if (!topic || typeof topic !== 'object') {
    return { axioms: [], invariants: [], limits: [], counterexamples: [], domainSummary: '' };
  }
  const fp = topic.firstPrinciples && typeof topic.firstPrinciples === 'object' ? topic.firstPrinciples : topic;

  const axioms = [];
  const invariants = [];
  const limits = [];
  const counterexamples = [];

  if (fp.mainContradiction) axioms.push(`主要矛盾：${fp.mainContradiction}`);
  if (fp.practiceAnchor) invariants.push(`实践调研锚点：${fp.practiceAnchor}`);
  if (fp.forceStructure) invariants.push(`力量格局分析：${fp.forceStructure}`);
  if (fp.transformationCondition) limits.push(`矛盾转化条件：${fp.transformationCondition}`);
  if (fp.applicabilityBoundary) counterexamples.push(`适用边界与防教条警示：${fp.applicabilityBoundary}`);

  if (Array.isArray(fp.axioms)) axioms.push(...fp.axioms.map(String));
  if (Array.isArray(fp.invariants)) invariants.push(...fp.invariants.map(String));
  if (Array.isArray(fp.limits)) limits.push(...fp.limits.map(String));
  if (Array.isArray(fp.counterexamples)) counterexamples.push(...fp.counterexamples.map(String));

  const summaryParts = [];
  if (axioms[0]) summaryParts.push(axioms[0]);
  if (invariants[0]) summaryParts.push(invariants[0]);
  if (limits[0]) summaryParts.push(limits[0]);
  if (counterexamples[0]) summaryParts.push(counterexamples[0]);

  return {
    axioms: axioms.slice(0, 5),
    invariants: invariants.slice(0, 5),
    limits: limits.slice(0, 5),
    counterexamples: counterexamples.slice(0, 5),
    domainSummary: summaryParts.join('；'),
  };
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener(FP_CUSTOM_EVENT_NAME, (e) => {
    const detail = e?.detail;
    if (!detail || typeof detail !== 'object' || detail._recorded) return;
    recordFpEvent(detail);
  });
}
