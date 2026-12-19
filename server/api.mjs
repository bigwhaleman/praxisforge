// 求是天枢 · PraxisForge — Backend Worker API V2.15.0 (Full 160-Track Single-Site SQLite 200MiB + 6 Seasons + 7-SKU + Owner Admin Console + Admin Telemetry Filtering)
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const config = { timeoutMs: 30000 };

const SERVICE_NAME = 'praxisforge';
const SERVICE_VERSION = '2.17.0';
const STORAGE_MODE = 'single-site-sqlite';
const SITE_DOMAIN = 'praxis';
const DEFAULT_NOTE_TITLE = '未命名研习笔记';

const MAX_STATE_BYTES = 128 * 1024; // 128 KiB (P0.3 DB governance)
const MAX_NOTE_CONTENT_BYTES = 60 * 1024; // 60 KiB per note
const MAX_NOTES_PER_USER = 200; // max notes per user
const MAX_USER_NOTES_TOTAL_BYTES = 256 * 1024; // 256 KiB total content bytes per user
const MAX_NOTE_TITLE_CHARS = 200;
const MAX_USER_SUB_CHARS = 120;
const MAX_FP_BATCH_BYTES = 64 * 1024; // 64 KB
const MAX_FP_BATCH_COUNT = 50;
const MAX_FP_META_BYTES = 4 * 1024; // 4 KB

const DEFAULT_DB_QUOTA_BYTES = 200 * 1024 * 1024; // 200 MiB default (configurable via DB_QUOTA_BYTES)
const DEFAULT_DB_WRITE_GUARD_RATIO = 0.9; // 90% write guard threshold (configurable via DB_WRITE_GUARD_RATIO)
const FP_EVENTS_RETENTION_DAYS = 90;
const AI_USAGE_RETENTION_DAYS = 90;
const UNFULFILLED_INTENT_RETENTION_DAYS = 7;
const ANON_STATE_RETENTION_DAYS = 45; // 匿名访客（anon-*）云端状态与笔记保留期
const DEFAULT_LAZY_MAINTENANCE_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours
const QUOTE_TOKEN_TTL_SEC = 15 * 60; // 15 minutes

const RADAR_DIM_IDS = [
  'prediction',
  'counterfactual',
  'falsification',
  'scaling',
  'socratic',
  'retention',
];
const RADAR_DECAY = 0.92;
const RADAR_MAX_PER_DIM = 40;
const RADAR_PRIOR_WEIGHT = 2.0;
const RADAR_PRIOR_MEAN = 0.35;
const DAY_MS = 24 * 60 * 60 * 1000;

const UPSTREAM_MODELS_URL = 'https://claudeai.chat/api/models';
const MODELS_CACHE_TTL_MS = 10 * 60 * 1000;
const MODELS_FETCH_TIMEOUT_MS = 6000;
const MODEL_FAMILY_ORDER = ['DeepSeek', 'GPT', 'Gemini', 'Kimi', '其他'];

const FALLBACK_PLATFORM_MODELS = [
  {
    id: 'deepseek-v4-flash',
    label: 'DeepSeek V4.1 Flash (1M)',
    rawName: 'DeepSeek V4.1 Flash (1M)',
    family: 'DeepSeek',
    provider: 'opencodego',
    contextWindow: 1000000,
    costX: 0.5,
    tier: 'budget',
  },
  {
    id: 'gpt-6-luna',
    label: 'GPT-6-Luna',
    rawName: 'GPT-6-Luna',
    family: 'GPT',
    provider: 'codex',
    contextWindow: null,
    costX: 0.2,
    tier: 'budget',
  },
  {
    id: 'gpt-6-luna-1m',
    label: 'GPT-6-Luna (1M)',
    rawName: 'GPT-6-Luna',
    family: 'GPT',
    provider: 'codex',
    contextWindow: 1000000,
    costX: 0.2,
    tier: 'budget',
  },
  {
    id: 'gpt-6.2-sol',
    label: 'GPT-6.2-Sol',
    rawName: 'GPT-6.2-Sol',
    family: 'GPT',
    provider: 'codex',
    contextWindow: null,
    costX: 0.5,
    tier: 'budget',
  },
  {
    id: 'gpt-6.2-sol-1m',
    label: 'GPT-6.2-Sol (1M)',
    rawName: 'GPT-6.2-Sol',
    family: 'GPT',
    provider: 'codex',
    contextWindow: 1000000,
    costX: 0.8,
    tier: 'balanced',
  },
  {
    id: 'gpt-6.2-astra',
    label: 'GPT-6.2-Astra',
    rawName: 'GPT-6.2-Astra',
    family: 'GPT',
    provider: 'codex',
    contextWindow: null,
    costX: 4.1,
    tier: 'flagship',
  },
  {
    id: 'antigravity-gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    rawName: 'Gemini 4 Hydrogen (Antigravity)',
    family: 'Gemini',
    provider: 'antigravity',
    contextWindow: 1048576,
    costX: 1.4,
    tier: 'balanced',
  },
  {
    id: 'antigravity-gemini-4-carbon',
    label: 'Gemini 4 Carbon',
    rawName: 'Gemini 4 Carbon (Antigravity)',
    family: 'Gemini',
    provider: 'antigravity',
    contextWindow: 1048576,
    costX: 1.8,
    tier: 'balanced',
  },
  {
    id: 'antigravity-gemini-4-neon',
    label: 'Gemini 4 Neon',
    rawName: 'Gemini 4 Neon (Antigravity)',
    family: 'Gemini',
    provider: 'antigravity',
    contextWindow: 1048576,
    costX: 2.7,
    tier: 'flagship',
  },
  {
    id: 'k3-256k',
    label: 'Kimi K3 256K',
    rawName: 'Kimi K3 256K',
    family: 'Kimi',
    provider: 'moonshot',
    contextWindow: 262144,
    costX: 4.1,
    tier: 'flagship',
  },
  {
    id: 'k3.1-pro',
    label: 'Kimi K3.1 Pro',
    rawName: 'Kimi K3.1 Pro',
    family: 'Kimi',
    provider: 'moonshot',
    contextWindow: 512000,
    costX: 4.1,
    tier: 'flagship',
  },
];

let platformModelsCache = {
  models: null,
  syncedAt: null,
  expiresAt: 0,
};

const initializedDbs = new WeakSet();
const lastLazyMaintenanceByDb = new WeakMap();

function jsonRes(ctx, payload, status = 200, extraHeaders = null) {
  if (typeof ctx.json === 'function') {
    return extraHeaders ? ctx.json(payload, status, extraHeaders) : ctx.json(payload, status);
  }
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    ...(extraHeaders || {}),
  };
  return new Response(JSON.stringify(payload), {
    status,
    headers,
  });
}

function getHeader(req, name) {
  if (!req || !req.headers) return '';
  const lower = name.toLowerCase();
  if (typeof req.headers.get === 'function') {
    return String(req.headers.get(name) || req.headers.get(lower) || '');
  }
  if (typeof req.headers === 'object') {
    if (req.headers[lower] !== undefined) return String(req.headers[lower]);
    if (req.headers[name] !== undefined) return String(req.headers[name]);
    for (const [k, v] of Object.entries(req.headers)) {
      if (k.toLowerCase() === lower) return String(v ?? '');
    }
  }
  return '';
}

function sanitizeUserSub(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9._:-]/g, '')
    .slice(0, MAX_USER_SUB_CHARS);
  return cleaned || 'guest';
}

function getPathname(req) {
  if (req?.pathname && typeof req.pathname === 'string') {
    return req.pathname.split('?')[0];
  }
  if (req?.path && typeof req.path === 'string') {
    return req.path.split('?')[0];
  }
  const rawUrl = String(req?.url || '/');
  try {
    return new URL(rawUrl, 'http://localhost').pathname;
  } catch {
    return rawUrl.split('?')[0] || '/';
  }
}

function getQueryParams(req) {
  if (req?.query && typeof req.query === 'object') {
    return new URLSearchParams(
      Object.entries(req.query).map(([k, v]) => [k, String(v ?? '')])
    );
  }
  const rawUrl = String(req?.url || req?.path || '/');
  try {
    return new URL(rawUrl, 'http://localhost').searchParams;
  } catch {
    const qIdx = rawUrl.indexOf('?');
    return new URLSearchParams(qIdx >= 0 ? rawUrl.slice(qIdx + 1) : '');
  }
}

function utf8ByteLength(str) {
  return new TextEncoder().encode(String(str || '')).length;
}

async function readJsonBodyWithSize(req) {
  if (!req) return { body: {}, bytes: 0 };
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      const trimmed = req.body.trim();
      return {
        body: trimmed ? JSON.parse(trimmed) : {},
        bytes: utf8ByteLength(req.body),
      };
    }
    const isNodeBuffer = typeof Buffer !== 'undefined' && Buffer.isBuffer(req.body);
    if (
      isNodeBuffer ||
      req.body instanceof Uint8Array ||
      req.body instanceof ArrayBuffer ||
      ArrayBuffer.isView(req.body)
    ) {
      const txt = new TextDecoder('utf-8').decode(req.body);
      const trimmed = txt.trim();
      return {
        body: trimmed ? JSON.parse(trimmed) : {},
        bytes: utf8ByteLength(txt),
      };
    }
    if (typeof req.body === 'object') {
      return {
        body: req.body,
        bytes: utf8ByteLength(JSON.stringify(req.body)),
      };
    }
  }
  if (typeof req.text === 'function') {
    const txt = String((await req.text()) || '');
    const trimmed = txt.trim();
    return {
      body: trimmed ? JSON.parse(trimmed) : {},
      bytes: utf8ByteLength(txt),
    };
  }
  if (typeof req.json === 'function') {
    const obj = await req.json();
    return {
      body: obj,
      bytes: utf8ByteLength(JSON.stringify(obj ?? {})),
    };
  }
  return { body: {}, bytes: 0 };
}

async function readJsonBody(req) {
  const { body } = await readJsonBodyWithSize(req);
  return body;
}

function clampString(val, maxLen, fallback = '') {
  const s = String(val ?? '').trim();
  if (!s) return fallback;
  return s.slice(0, maxLen);
}

function toSafeInt(val, min = 0, max = 100000000) {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

const MAX_DATE_MS = 8.64e15; // ECMAScript Date representable range (±8.64e15 ms)

function toMs(val) {
  let ms = NaN;
  if (typeof val === 'number' && Number.isFinite(val)) {
    ms = val;
  } else if (typeof val === 'string' && val.trim()) {
    const s = val.trim();
    const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(s)
      ? `${s.replace(' ', 'T')}Z`
      : s;
    ms = Date.parse(iso);
  }
  if (!Number.isFinite(ms)) return Date.now();
  return Math.max(-MAX_DATE_MS, Math.min(MAX_DATE_MS, ms));
}

function toIsoString(val) {
  try {
    const d = new Date(toMs(val));
    return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  } catch {
    return new Date().toISOString();
  }
}

function inferCapabilityDim(ev = {}) {
  const explicit = String(ev.capabilityDim ?? ev.capability_dim ?? ev.fpDim ?? '').trim().toLowerCase();
  if (RADAR_DIM_IDS.includes(explicit)) return explicit;

  const domain = String(ev.domain ?? '').trim().toLowerCase();
  const subtype = String(ev.subtype ?? ev.kind ?? '').trim().toLowerCase();

  // 听播埋点（domain='radio'）不参与六维能力雷达计算
  if (domain === 'radio') return '';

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
    if (buckets[dim]) {
      buckets[dim].push({ ts, score });
    }
  }

  const scores = {};
  const counts = {};
  for (const dim of RADAR_DIM_IDS) {
    buckets[dim].sort((a, b) => b.ts - a.ts);
    counts[dim] = buckets[dim].length;
    scores[dim] = scoreDimensionEvents(buckets[dim]);
  }

  if (srsMetrics && typeof srsMetrics === 'object') {
    const trackedCount = Math.max(0, Number(srsMetrics.trackedCount ?? srsMetrics.trackedTopicsCount ?? 0));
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

/**
 * Pure 6-dim radar computation (100% isomorphic with js/core/fp-telemetry.js).
 */
export function computeRadarFromEvents(events = [], srsMetrics = null, nowMs = Date.now()) {
  const list = Array.isArray(events) ? events : [];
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

  return {
    scores,
    counts,
    overallScore,
    sampleCount,
    weakestDim,
    recommendedFilter: buildRecommendedFilter(weakestDim),
    trend14d: {
      eventsLast14d,
      deltaScores,
    },
    updatedAt: new Date(nowMs).toISOString(),
  };
}

function extractSrsMetricsFromState(stateObj, nowMs = Date.now()) {
  if (!stateObj || typeof stateObj !== 'object') return null;
  const srs = stateObj.srs && typeof stateObj.srs === 'object' ? stateObj.srs : {};
  const qStats = stateObj.questionStats && typeof stateObj.questionStats === 'object' ? stateObj.questionStats : {};

  let trackedCount = 0;
  let stabilitySum = 0;
  let retentionSum = 0;
  for (const rec of Object.values(srs)) {
    if (!rec || typeof rec !== 'object') continue;
    trackedCount += 1;
    const interval = Math.max(1, Number(rec.intervalDays) || 1);
    const ef = Math.max(1.3, Number(rec.easeFactor) || 2.5);
    const reps = Math.max(0, Number(rec.reps) || 0);
    const stability = Math.max(1.5, Math.min(90, interval * (1.8 + 0.55 * Math.min(reps, 5)) * (ef / 2.3)));
    const lastMs = toMs(rec.lastReviewedAt || nowMs);
    const daysSince = Math.max(0, (nowMs - lastMs) / DAY_MS);
    const retention = Math.max(0.05, Math.min(1, Math.exp(-daysSince / stability)));
    stabilitySum += stability;
    retentionSum += retention;
  }

  let furnaceTotal = 0;
  let furnaceCleared = 0;
  for (const st of Object.values(qStats)) {
    if (st && Number(st.wrongCount) > 0) {
      furnaceTotal += 1;
      if (st.masteredInFurnace) furnaceCleared += 1;
    }
  }

  if (trackedCount === 0 && furnaceTotal === 0) return null;
  return {
    trackedCount,
    avgStability: trackedCount > 0 ? stabilitySum / trackedCount : 0,
    avgRetention: trackedCount > 0 ? retentionSum / trackedCount : 0.5,
    furnaceTotal,
    furnaceCleared,
  };
}

// Unified async adapter for oc-site ctx.db
function createDbAdapter(db) {
  if (!db) {
    throw new Error('Database handle ctx.db is unavailable');
  }
  return {
    raw: db,
    async exec(sql) {
      if (typeof db.exec === 'function') return await db.exec(sql);
      if (typeof db.run === 'function') return await db.run(sql);
      if (typeof db.prepare === 'function') return await db.prepare(sql).run();
      throw new Error('Unsupported ctx.db exec interface');
    },
    async get(sql, params = []) {
      if (typeof db.get === 'function') return await db.get(sql, params);
      if (typeof db.prepare === 'function') return await db.prepare(sql).get(...params);
      if (typeof db.all === 'function') {
        const rows = await db.all(sql, params);
        return Array.isArray(rows) ? rows[0] : null;
      }
      throw new Error('Unsupported ctx.db get interface');
    },
    async all(sql, params = []) {
      if (typeof db.all === 'function') {
        const rows = await db.all(sql, params);
        return Array.isArray(rows) ? rows : [];
      }
      if (typeof db.prepare === 'function') {
        const rows = await db.prepare(sql).all(...params);
        return Array.isArray(rows) ? rows : [];
      }
      throw new Error('Unsupported ctx.db all interface');
    },
    async run(sql, params = []) {
      if (typeof db.run === 'function') return await db.run(sql, params);
      if (typeof db.prepare === 'function') return await db.prepare(sql).run(...params);
      throw new Error('Unsupported ctx.db run interface');
    },
  };
}

async function ensureSchema(db) {
  if (db.raw && typeof db.raw === 'object' && initializedDbs.has(db.raw)) return;
  await db.exec(`
    CREATE TABLE IF NOT EXISTS user_states (
      user_sub TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS research_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_sub TEXT NOT NULL,
      title TEXT NOT NULL,
      topic_id TEXT DEFAULT '',
      mode TEXT DEFAULT 'exegesis',
      content TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS ai_usage_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_sub TEXT NOT NULL,
      action TEXT NOT NULL,
      model TEXT NOT NULL,
      chars_in INTEGER DEFAULT 0,
      chars_out INTEGER DEFAULT 0,
      topic_id TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_notes_user_sub ON research_notes(user_sub, id DESC);
    CREATE INDEX IF NOT EXISTS idx_usage_user_sub ON ai_usage_logs(user_sub, id DESC);

    CREATE TABLE IF NOT EXISTS fp_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_sub TEXT NOT NULL,
      event_id TEXT NOT NULL,
      domain TEXT NOT NULL,
      subtype TEXT NOT NULL,
      capability_dim TEXT NOT NULL,
      topic_id TEXT DEFAULT '',
      pillar_id TEXT DEFAULT '',
      lab_id TEXT DEFAULT '',
      question_id TEXT DEFAULT '',
      score REAL DEFAULT 0,
      error_mag REAL DEFAULT NULL,
      meta_json TEXT DEFAULT '{}',
      is_admin INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_sub, event_id)
    );
    CREATE INDEX IF NOT EXISTS idx_fp_events_user_domain ON fp_events(user_sub, domain, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_fp_events_user_topic ON fp_events(user_sub, topic_id);
    CREATE INDEX IF NOT EXISTS idx_fp_events_user_dim ON fp_events(user_sub, capability_dim, created_at DESC);

    CREATE TABLE IF NOT EXISTS fp_radar_snapshots (
      user_sub TEXT PRIMARY KEY,
      radar_json TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS radio_audio (
      track_id TEXT PRIMARY KEY,
      mime TEXT NOT NULL DEFAULT 'audio/mpeg',
      size_bytes INTEGER NOT NULL,
      sha256 TEXT DEFAULT '',
      data_b64 TEXT DEFAULT '',
      data_blob BLOB,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS album_audio (
      ep_id TEXT PRIMARY KEY,
      album_slug TEXT NOT NULL,
      is_paid INTEGER NOT NULL,
      mime TEXT NOT NULL DEFAULT 'audio/mpeg',
      size_bytes INTEGER NOT NULL,
      sha256 TEXT DEFAULT '',
      data_blob BLOB NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_album_audio_slug ON album_audio(album_slug);

    CREATE TABLE IF NOT EXISTS site_secrets (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_by TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS payment_intents (
      order_no TEXT PRIMARY KEY,
      album_slug TEXT NOT NULL,
      sku TEXT NOT NULL,
      expected_amount_cents TEXT NOT NULL,
      buyer_sub TEXT,
      claim_token_hash TEXT NOT NULL,
      fulfilled INTEGER NOT NULL DEFAULT 0,
      redeem_code_hash TEXT,
      quote_token_hash TEXT DEFAULT NULL,
      credit_cents INTEGER NOT NULL DEFAULT 0,
      superseded_order_nos TEXT DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      delivered_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_payment_intents_fulfilled_created ON payment_intents(fulfilled, created_at);

    CREATE TABLE IF NOT EXISTS album_entitlements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      album_slug TEXT NOT NULL,
      sku TEXT NOT NULL,
      order_no TEXT UNIQUE NOT NULL,
      buyer_sub TEXT,
      redeem_code_hash TEXT UNIQUE NOT NULL,
      amount_cents INTEGER NOT NULL DEFAULT 0,
      superseded_by TEXT DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_album_ent_slug ON album_entitlements(album_slug);
    CREATE INDEX IF NOT EXISTS idx_fp_events_created_at ON fp_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_ai_usage_created_at ON ai_usage_logs(created_at);
  `);

  // Backward-compatible migration: add data_blob BLOB column on existing V2.0 radio_audio table
  try {
    const cols = await db.all('PRAGMA table_info(radio_audio)', []);
    const hasBlob = Array.isArray(cols) && cols.some((c) => String(c?.name || '').toLowerCase() === 'data_blob');
    if (!hasBlob) {
      await db.exec('ALTER TABLE radio_audio ADD COLUMN data_blob BLOB;');
    }
  } catch {
    // ignore if column already exists
  }

  // Backward-compatible V2.7 migration: payment_intents upgrade audit columns
  try {
    const piCols = await db.all('PRAGMA table_info(payment_intents)', []);
    const piColSet = new Set((piCols || []).map((c) => String(c?.name || '').toLowerCase()));
    if (!piColSet.has('quote_token_hash')) {
      await db.exec('ALTER TABLE payment_intents ADD COLUMN quote_token_hash TEXT DEFAULT NULL;');
    }
    if (!piColSet.has('credit_cents')) {
      await db.exec('ALTER TABLE payment_intents ADD COLUMN credit_cents INTEGER NOT NULL DEFAULT 0;');
    }
    if (!piColSet.has('superseded_order_nos')) {
      await db.exec('ALTER TABLE payment_intents ADD COLUMN superseded_order_nos TEXT DEFAULT NULL;');
    }
  } catch {
    // ignore if columns already exist
  }

  // Backward-compatible V2.7 migration: album_entitlements amount_cents & superseded_by + smooth backfill
  try {
    const entCols = await db.all('PRAGMA table_info(album_entitlements)', []);
    const entColSet = new Set((entCols || []).map((c) => String(c?.name || '').toLowerCase()));
    if (!entColSet.has('amount_cents')) {
      await db.exec('ALTER TABLE album_entitlements ADD COLUMN amount_cents INTEGER NOT NULL DEFAULT 0;');
    }
    if (!entColSet.has('superseded_by')) {
      await db.exec('ALTER TABLE album_entitlements ADD COLUMN superseded_by TEXT DEFAULT NULL;');
    }
    await db.exec('CREATE INDEX IF NOT EXISTS idx_album_ent_superseded ON album_entitlements(superseded_by);');
    await db.run(
      `UPDATE album_entitlements
       SET amount_cents = COALESCE(
         (SELECT CAST(expected_amount_cents AS INTEGER) + COALESCE(credit_cents, 0)
          FROM payment_intents
          WHERE payment_intents.order_no = album_entitlements.order_no),
         CASE sku
           WHEN 'breaker-map-s1' THEN 990
           WHEN 'coord-in-change-s2' THEN 990
           WHEN 'study-readings-s3' THEN 990
           WHEN 'weight-of-conditions-s4' THEN 990
           WHEN 'real-life-ledger-s5' THEN 990
           WHEN 'grounded-calm-s6' THEN 990
           WHEN 'bundle-s1-s2' THEN 1690
           WHEN 'bundle-s1-s3' THEN 1690
           WHEN 'bundle-s2-s3' THEN 1690
           WHEN 'bundle-s1-s2-s3' THEN 2290
           WHEN 'all-seasons-4' THEN 2790
           WHEN 'all-seasons-5' THEN 3290
           WHEN 'all-seasons-6' THEN 3790
           ELSE 0
         END
       )
       WHERE amount_cents = 0 AND order_no NOT LIKE 'ADMIN-GIFT-%'`,
      []
    );
  } catch {
    // ignore migration errors on incompatible test mocks
  }

  // Backward-compatible V2.14.1 migration: fp_events is_admin column for owner traffic filtering
  try {
    const fpCols = await db.all('PRAGMA table_info(fp_events)', []);
    const fpColSet = new Set((fpCols || []).map((c) => String(c?.name || '').toLowerCase()));
    if (!fpColSet.has('is_admin')) {
      await db.exec('ALTER TABLE fp_events ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0;');
    }
    await db.exec(
      'CREATE INDEX IF NOT EXISTS idx_fp_events_domain_admin_created ON fp_events(domain, is_admin, created_at DESC);'
    );
  } catch {
    // ignore migration errors on incompatible test mocks
  }

  if (db.raw && typeof db.raw === 'object') {
    initializedDbs.add(db.raw);
  }
}

// ==================== V2.7 DB CAPACITY GOVERNANCE, WATERMARK & MAINTENANCE ====================

function readEnvValue(ctx, key) {
  const val =
    ctx?.env?.[key] ??
    (typeof process !== 'undefined' ? process.env?.[key] : undefined);
  if (val === undefined || val === null) return '';
  return String(val).trim();
}

function readEnvNumber(ctx, key, fallback, { min = -Infinity, max = Infinity } = {}) {
  const raw = readEnvValue(ctx, key);
  if (!raw) return fallback;
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function getDbQuotaConfig(ctx) {
  const quotaBytes = Math.round(
    readEnvNumber(ctx, 'DB_QUOTA_BYTES', DEFAULT_DB_QUOTA_BYTES, { min: 4096, max: 100 * 1024 * 1024 * 1024 })
  );
  const writeGuardRatio = readEnvNumber(ctx, 'DB_WRITE_GUARD_RATIO', DEFAULT_DB_WRITE_GUARD_RATIO, {
    min: 0.05,
    max: 1.0,
  });
  return { quotaBytes, writeGuardRatio };
}

const DEFAULT_MEDIA_BASE_URL = '';
const DEFAULT_MEDIA2_BASE_URL = '';
const DEFAULT_MEDIA3_BASE_URL = '';
const LEGACY_MEDIA_BASE_URL = 'https://praxisforge-media.congjianai.com';
const LEGACY_MEDIA2_BASE_URL = 'https://praxisforge-media-2.congjianai.com';
const LEGACY_MEDIA3_BASE_URL = 'https://praxisforge-media-3.congjianai.com';
const FREE_RADIO_WHITELIST_RE = /^(note-|vol-|poem-|hist-|ws-)[a-z0-9-]+$/;

function isLegacyMediaFallbackEnabled(ctx) {
  return readEnvValue(ctx, 'LEGACY_MEDIA_FALLBACK') === '1';
}

// Strictly frozen odd-free cleanup & media2 whitelists (NEVER includes any even paid track!)
export const ODD_CLEANUP_WHITELIST = Object.freeze([
  'bm-01', 'bm-03', 'bm-05', 'bm-07', 'bm-09', 'bm-11',
  'cc-01', 'cc-03', 'cc-05', 'cc-07', 'cc-09', 'cc-11',
]);
const S4_ODD_MEDIA2_EPIDS = Object.freeze([
  'wc-01', 'wc-03', 'wc-05', 'wc-07', 'wc-09', 'wc-11',
]);
export const ALLOWED_MEDIA2_ODD_EPIDS = Object.freeze(
  new Set([...ODD_CLEANUP_WHITELIST, ...S4_ODD_MEDIA2_EPIDS])
);
export const MIGRATED_ODD_MEDIA2_EPIDS = Object.freeze(new Set(ODD_CLEANUP_WHITELIST));

// Strictly frozen V2.9.0 media3 odd-free whitelist (S5 odd Phase 1 + optional S3 odd Phase 2; NEVER includes any even paid track!)
export const S5_ODD_MEDIA3_EPIDS = Object.freeze([
  'rl-01', 'rl-03', 'rl-05', 'rl-07', 'rl-09', 'rl-11',
]);
export const S3_ODD_MEDIA3_EPIDS = Object.freeze([
  'sr-01', 'sr-03', 'sr-05', 'sr-07', 'sr-09', 'sr-11',
]);
export const ALLOWED_MEDIA3_ODD_EPIDS = Object.freeze(
  new Set([...S5_ODD_MEDIA3_EPIDS, ...S3_ODD_MEDIA3_EPIDS])
);
export const MIGRATED_ODD_MEDIA3_EPIDS = Object.freeze(new Set(S5_ODD_MEDIA3_EPIDS));

function getMediaBaseUrl(ctx) {
  if (!isLegacyMediaFallbackEnabled(ctx)) return DEFAULT_MEDIA_BASE_URL;
  const raw = readEnvValue(ctx, 'MEDIA_BASE_URL') || readEnvValue(ctx, 'MEDIA_BASE');
  if (!raw) return LEGACY_MEDIA_BASE_URL;
  if (/^(off|none|0)$/i.test(raw)) return '';
  if (!/^https?:\/\//i.test(raw)) return LEGACY_MEDIA_BASE_URL;
  return raw.replace(/\/+$/, '');
}

function getMedia2BaseUrl(ctx) {
  if (!isLegacyMediaFallbackEnabled(ctx)) return DEFAULT_MEDIA2_BASE_URL;
  const raw = readEnvValue(ctx, 'MEDIA2_BASE_URL') || readEnvValue(ctx, 'MEDIA2_BASE');
  if (!raw) return LEGACY_MEDIA2_BASE_URL;
  if (/^(off|none|0)$/i.test(raw)) return '';
  if (!/^https?:\/\//i.test(raw)) return LEGACY_MEDIA2_BASE_URL;
  return raw.replace(/\/+$/, '');
}

function getMedia3BaseUrl(ctx) {
  if (!isLegacyMediaFallbackEnabled(ctx)) return DEFAULT_MEDIA3_BASE_URL;
  const raw = readEnvValue(ctx, 'MEDIA3_BASE_URL') || readEnvValue(ctx, 'MEDIA3_BASE');
  if (!raw) return LEGACY_MEDIA3_BASE_URL;
  if (/^(off|none|0)$/i.test(raw)) return '';
  if (!/^https?:\/\//i.test(raw)) return LEGACY_MEDIA3_BASE_URL;
  return raw.replace(/\/+$/, '');
}

function getActiveMedia2OddEpIds(ctx) {
  const overrideRaw = readEnvValue(ctx, 'MIGRATED_ODD_MEDIA2_EPIDS') || readEnvValue(ctx, 'MEDIA2_ODD_EPIDS');
  const set = new Set();
  if (overrideRaw) {
    if (!/^(off|none|0)$/i.test(overrideRaw)) {
      for (const tok of overrideRaw.split(/[,\s]+/)) {
        const clean = tok.trim();
        if (clean && ALLOWED_MEDIA2_ODD_EPIDS.has(clean)) set.add(clean);
      }
    }
  } else {
    for (const id of MIGRATED_ODD_MEDIA2_EPIDS) set.add(id);
  }
  const s4Extra = readEnvValue(ctx, 'MEDIA2_S4_ODD_EPIDS');
  if (s4Extra) {
    if (/^(all|1|true)$/i.test(s4Extra)) {
      for (const id of S4_ODD_MEDIA2_EPIDS) set.add(id);
    } else if (!/^(off|none|0|false)$/i.test(s4Extra)) {
      for (const tok of s4Extra.split(/[,\s]+/)) {
        const clean = tok.trim();
        if (clean && ALLOWED_MEDIA2_ODD_EPIDS.has(clean)) set.add(clean);
      }
    }
  }
  return set;
}

function getActiveMedia3OddEpIds(ctx) {
  const overrideRaw = readEnvValue(ctx, 'MIGRATED_ODD_MEDIA3_EPIDS') || readEnvValue(ctx, 'MEDIA3_ODD_EPIDS');
  const set = new Set();
  if (overrideRaw) {
    if (!/^(off|none|0)$/i.test(overrideRaw)) {
      for (const tok of overrideRaw.split(/[,\s]+/)) {
        const clean = tok.trim();
        if (clean && ALLOWED_MEDIA3_ODD_EPIDS.has(clean)) set.add(clean);
      }
    }
    return set;
  }

  const s5Switch = readEnvValue(ctx, 'MEDIA3_S5_ODD_EPIDS');
  if (!s5Switch || /^(all|1|true)$/i.test(s5Switch)) {
    for (const id of S5_ODD_MEDIA3_EPIDS) set.add(id);
  } else if (!/^(off|none|0|false)$/i.test(s5Switch)) {
    for (const tok of s5Switch.split(/[,\s]+/)) {
      const clean = tok.trim();
      if (clean && ALLOWED_MEDIA3_ODD_EPIDS.has(clean)) set.add(clean);
    }
  }

  const s3Switch = readEnvValue(ctx, 'MEDIA3_S3_ODD_EPIDS');
  if (s3Switch) {
    if (/^(all|1|true)$/i.test(s3Switch)) {
      for (const id of S3_ODD_MEDIA3_EPIDS) set.add(id);
    } else if (!/^(off|none|0|false)$/i.test(s3Switch)) {
      for (const tok of s3Switch.split(/[,\s]+/)) {
        const clean = tok.trim();
        if (clean && ALLOWED_MEDIA3_ODD_EPIDS.has(clean)) set.add(clean);
      }
    }
  }
  return set;
}

async function getSqlitePageStats(db) {
  let pageCount = 0;
  let pageSize = 4096;
  let freelistCount = 0;
  try {
    // Prefer SELECT from pragma_* table-valued functions (works cleanly in both production Worker proxy and local SQLite)
    const row = await db.get(
      'SELECT (SELECT page_count FROM pragma_page_count) AS page_count, (SELECT page_size FROM pragma_page_size) AS page_size, (SELECT freelist_count FROM pragma_freelist_count) AS freelist_count',
      []
    );
    if (row) {
      pageCount = Number(row.page_count || 0) || 0;
      pageSize = Number(row.page_size || 4096) || 4096;
      freelistCount = Number(row.freelist_count || 0) || 0;
    }
  } catch {
    // fallback to bare PRAGMA below
  }
  if (!pageCount) {
    try {
      const pc = await db.get('PRAGMA page_count', []);
      const ps = await db.get('PRAGMA page_size', []);
      const fc = await db.get('PRAGMA freelist_count', []);
      pageCount = Number(pc?.page_count ?? (pc ? Object.values(pc)[0] : 0)) || 0;
      pageSize = Number(ps?.page_size ?? (ps ? Object.values(ps)[0] : 4096)) || 4096;
      freelistCount = Number(fc?.freelist_count ?? (fc ? Object.values(fc)[0] : 0)) || 0;
    } catch {
      // ignore if PRAGMA unsupported
    }
  }
  const dbSizeBytes = pageCount * pageSize;
  const freelistBytes = freelistCount * pageSize;
  const liveBytes = Math.max(0, dbSizeBytes - freelistBytes);
  return { pageCount, pageSize, freelistCount, dbSizeBytes, freelistBytes, liveBytes };
}

async function collectTableStorageMetrics(db) {
  const specs = [
    [
      'radio_audio',
      'SELECT COUNT(*) AS cnt, COALESCE(SUM(COALESCE(length(data_blob), 0) + COALESCE(length(CAST(data_b64 AS BLOB)), 0)), 0) AS bytes FROM radio_audio',
    ],
    [
      'album_audio',
      'SELECT COUNT(*) AS cnt, COALESCE(SUM(COALESCE(length(data_blob), size_bytes, 0)), 0) AS bytes FROM album_audio',
    ],
    [
      'user_states',
      'SELECT COUNT(*) AS cnt, COALESCE(SUM(length(CAST(payload AS BLOB))), 0) AS bytes FROM user_states',
    ],
    [
      'research_notes',
      'SELECT COUNT(*) AS cnt, COALESCE(SUM(length(CAST(title AS BLOB)) + length(CAST(content AS BLOB))), 0) AS bytes FROM research_notes',
    ],
    [
      'fp_events',
      'SELECT COUNT(*) AS cnt, COALESCE(SUM(length(CAST(meta_json AS BLOB)) + 128), 0) AS bytes FROM fp_events',
    ],
    [
      'ai_usage_logs',
      'SELECT COUNT(*) AS cnt, COALESCE(SUM(length(CAST(action AS BLOB)) + length(CAST(model AS BLOB)) + 64), 0) AS bytes FROM ai_usage_logs',
    ],
    [
      'payment_intents',
      'SELECT COUNT(*) AS cnt, COALESCE(SUM(length(CAST(order_no AS BLOB)) + 160), 0) AS bytes FROM payment_intents',
    ],
    [
      'album_entitlements',
      'SELECT COUNT(*) AS cnt, COALESCE(SUM(length(CAST(order_no AS BLOB)) + 160), 0) AS bytes FROM album_entitlements',
    ],
    [
      'fp_radar_snapshots',
      'SELECT COUNT(*) AS cnt, COALESCE(SUM(length(CAST(radar_json AS BLOB))), 0) AS bytes FROM fp_radar_snapshots',
    ],
  ];

  const tables = {};
  for (const [name, sql] of specs) {
    try {
      const row = await db.get(sql, []);
      tables[name] = {
        rows: Number(row?.cnt || 0),
        estimatedBytes: Number(row?.bytes || 0),
      };
    } catch {
      tables[name] = { rows: 0, estimatedBytes: 0 };
    }
  }
  return tables;
}

async function checkDbWriteGuard(ctx, db) {
  const { quotaBytes, writeGuardRatio } = getDbQuotaConfig(ctx);
  const { dbSizeBytes, freelistBytes, liveBytes } = await getSqlitePageStats(db);
  const usageRatio = quotaBytes > 0 ? Number((dbSizeBytes / quotaBytes).toFixed(4)) : 0;
  return {
    blocked: usageRatio >= writeGuardRatio,
    dbSizeBytes,
    freelistBytes,
    liveBytes,
    quotaBytes,
    usageRatio,
    writeGuardRatio,
  };
}

function makeDbQuotaGuardResponse(ctx, guard) {
  return jsonRes(
    ctx,
    {
      ok: false,
      error: 'DB_QUOTA_GUARD',
      fallback: 'localStorage',
      dbSizeBytes: guard.dbSizeBytes,
      quotaBytes: guard.quotaBytes,
      usageRatio: guard.usageRatio,
      writeGuardRatio: guard.writeGuardRatio,
      message: '云端数据库水位已达保护阈值，已暂停非支付云写入，请平滑降级使用本地存储',
    },
    507,
    { 'Cache-Control': 'private, no-store' }
  );
}

async function collectDbHealthMetrics(ctx, db) {
  const pageStats = await getSqlitePageStats(db);
  const { quotaBytes, writeGuardRatio } = getDbQuotaConfig(ctx);
  const tables = await collectTableStorageMetrics(db);
  let dbSizeBytes = pageStats.dbSizeBytes;
  let liveBytes = pageStats.liveBytes;
  if (!dbSizeBytes) {
    const sumEstimated = Object.values(tables).reduce(
      (acc, item) => acc + Number(item?.estimatedBytes || 0),
      0
    );
    if (sumEstimated > 0) {
      dbSizeBytes = sumEstimated;
      liveBytes = sumEstimated;
    }
  }
  const usageRatio = quotaBytes > 0 ? Number((dbSizeBytes / quotaBytes).toFixed(4)) : 0;
  return {
    ...pageStats,
    dbSizeBytes,
    liveBytes,
    quotaBytes,
    usageRatio,
    writeGuardRatio,
    writeGuardActive: usageRatio >= writeGuardRatio,
    tables,
  };
}

async function runDbMaintenance(
  db,
  {
    vacuum = false,
    fpDays = FP_EVENTS_RETENTION_DAYS,
    aiDays = AI_USAGE_RETENTION_DAYS,
    intentDays = UNFULFILLED_INTENT_RETENTION_DAYS,
    anonDays = ANON_STATE_RETENTION_DAYS,
  } = {}
) {
  const fpMod = `-${Math.max(1, Math.round(fpDays))} days`;
  const aiMod = `-${Math.max(1, Math.round(aiDays))} days`;
  const intentMod = `-${Math.max(1, Math.round(intentDays))} days`;
  const anonMod = `-${Math.max(1, Math.round(anonDays))} days`;

  const fpRes = await db.run(
    `DELETE FROM fp_events WHERE datetime(created_at) < datetime('now', ?)`,
    [fpMod]
  );
  const aiRes = await db.run(
    `DELETE FROM ai_usage_logs WHERE datetime(created_at) < datetime('now', ?)`,
    [aiMod]
  );
  const intentRes = await db.run(
    `DELETE FROM payment_intents WHERE fulfilled = 0 AND datetime(created_at) < datetime('now', ?)`,
    [intentMod]
  );
  // 匿名访客（anon-*）的云端状态、笔记与雷达快照按保留期清理，避免逐人建行后无限增长
  const anonStateRes = await db.run(
    `DELETE FROM user_states WHERE user_sub LIKE 'anon-%' AND datetime(updated_at) < datetime('now', ?)`,
    [anonMod]
  );
  const anonNotesRes = await db.run(
    `DELETE FROM research_notes WHERE user_sub LIKE 'anon-%' AND datetime(updated_at) < datetime('now', ?)`,
    [anonMod]
  );
  const anonRadarRes = await db.run(
    `DELETE FROM fp_radar_snapshots WHERE user_sub LIKE 'anon-%' AND datetime(updated_at) < datetime('now', ?)`,
    [anonMod]
  );

  const deletedFpEvents = Number(fpRes?.changes ?? fpRes?.meta?.changes ?? 0);
  const deletedAiUsageLogs = Number(aiRes?.changes ?? aiRes?.meta?.changes ?? 0);
  const deletedPaymentIntents = Number(intentRes?.changes ?? intentRes?.meta?.changes ?? 0);
  const deletedAnonStates = Number(anonStateRes?.changes ?? anonStateRes?.meta?.changes ?? 0);
  const deletedAnonNotes = Number(anonNotesRes?.changes ?? anonNotesRes?.meta?.changes ?? 0);
  const deletedAnonRadarSnapshots = Number(anonRadarRes?.changes ?? anonRadarRes?.meta?.changes ?? 0);

  let vacuumOk = false;
  let vacuumError = '';
  if (vacuum) {
    try {
      await db.exec('VACUUM;');
      vacuumOk = true;
    } catch (err) {
      vacuumError = String(err?.message || 'VACUUM failed');
    }
  }

  return {
    deletedFpEvents,
    deletedAiUsageLogs,
    deletedPaymentIntents,
    deletedAnonStates,
    deletedAnonNotes,
    deletedAnonRadarSnapshots,
    retentionDays: {
      fpEvents: fpDays,
      aiUsageLogs: aiDays,
      unfulfilledPaymentIntents: intentDays,
      anonState: anonDays,
    },
    vacuumExecuted: Boolean(vacuum),
    vacuumOk,
    ...(vacuumError ? { vacuumError } : {}),
  };
}

async function maybeRunLazyMaintenance(ctx, db) {
  const key = db?.raw && typeof db.raw === 'object' ? db.raw : db;
  const intervalMs = readEnvNumber(ctx, 'LAZY_MAINTENANCE_INTERVAL_MS', DEFAULT_LAZY_MAINTENANCE_INTERVAL_MS, {
    min: 0,
    max: 7 * DAY_MS,
  });
  const now = Date.now();
  const lastRun = lastLazyMaintenanceByDb.get(key) || 0;
  if (lastRun > 0 && now - lastRun < intervalMs) {
    return false;
  }
  lastLazyMaintenanceByDb.set(key, now);
  try {
    await runDbMaintenance(db, { vacuum: false });
    return true;
  } catch {
    return false;
  }
}

function mapNoteRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    title: String(row.title || ''),
    topicId: String(row.topic_id || ''),
    mode: String(row.mode || 'exegesis'),
    content: String(row.content || ''),
    createdAt: String(row.created_at || ''),
    updatedAt: String(row.updated_at || row.created_at || ''),
  };
}

function mapFpEventRow(row) {
  if (!row) return null;
  let meta = {};
  if (typeof row.meta_json === 'string' && row.meta_json) {
    try {
      meta = JSON.parse(row.meta_json);
    } catch {
      meta = {};
    }
  }
  return {
    id: Number(row.id),
    eventId: String(row.event_id || ''),
    domain: String(row.domain || ''),
    subtype: String(row.subtype || ''),
    capabilityDim: String(row.capability_dim || ''),
    topicId: String(row.topic_id || ''),
    pillarId: String(row.pillar_id || ''),
    labId: String(row.lab_id || ''),
    questionId: String(row.question_id || ''),
    score: Number(row.score ?? 0),
    errorMag: row.error_mag === null || row.error_mag === undefined ? null : Number(row.error_mag),
    isAdmin: Boolean(Number(row.is_admin ?? meta?.isAdmin ?? 0)),
    meta,
    createdAt: String(row.created_at || ''),
  };
}

async function recomputeAndStoreRadar(db, userSub) {
  const rows = await db.all(
    `SELECT domain, subtype, capability_dim, score, created_at
     FROM fp_events
     WHERE user_sub = ? AND domain != 'radio'
     ORDER BY id DESC
     LIMIT 600`,
    [userSub]
  );

  let srsMetrics = null;
  const stateRow = await db.get('SELECT payload FROM user_states WHERE user_sub = ?', [userSub]);
  if (stateRow && typeof stateRow.payload === 'string') {
    try {
      srsMetrics = extractSrsMetricsFromState(JSON.parse(stateRow.payload));
    } catch {
      srsMetrics = null;
    }
  }

  const radar = computeRadarFromEvents(rows, srsMetrics);
  const serialized = JSON.stringify(radar);

  // The snapshot is only a cache (nothing reads it back), so a write failure
  // must never turn a read request into a 5xx.
  try {
    await db.run(
      `INSERT INTO fp_radar_snapshots (user_sub, radar_json, updated_at)
       VALUES (?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(user_sub) DO UPDATE SET
         radar_json = excluded.radar_json,
         updated_at = CURRENT_TIMESTAMP`,
      [userSub, serialized]
    );
  } catch {
    // ignore snapshot write errors
  }

  return radar;
}

async function collectAdminRadioAudience(db, nowMs = Date.now()) {
  const bjOffsetMs = 8 * 60 * 60 * 1000;
  const bjNow = new Date(nowMs + bjOffsetMs);
  const bjYear = bjNow.getUTCFullYear();
  const bjMonth = String(bjNow.getUTCMonth() + 1).padStart(2, '0');
  const bjDay = String(bjNow.getUTCDate()).padStart(2, '0');
  const bjDate = `${bjYear}-${bjMonth}-${bjDay}`;
  const bjTodayMidnightUtcMs = Date.UTC(bjYear, bjNow.getUTCMonth(), bjNow.getUTCDate()) - bjOffsetMs;
  const todayStartIso = new Date(bjTodayMidnightUtcMs).toISOString();
  const last7dStartIso = new Date(bjTodayMidnightUtcMs - 6 * DAY_MS).toISOString();

  const empty = {
    bjDate,
    todayStartUtc: todayStartIso,
    last7dStartUtc: last7dStartIso,
    today: { listeners: 0, playStarts: 0, completes: 0, teaserCompletes: 0, topTracks: [] },
    last7d: { listeners: 0, playStarts: 0, completes: 0, teaserCompletes: 0 },
    filteredAdmin: { todayEvents: 0, todayPlayStarts: 0, last7dEvents: 0, last7dPlayStarts: 0 },
  };

  try {
    const agg = await db.get(
      `SELECT
         COUNT(DISTINCT CASE WHEN COALESCE(is_admin, 0) = 0 AND datetime(created_at) >= datetime(?) THEN user_sub END) AS today_listeners,
         SUM(CASE WHEN COALESCE(is_admin, 0) = 0 AND subtype = 'play_start' AND datetime(created_at) >= datetime(?) THEN 1 ELSE 0 END) AS today_play_starts,
         SUM(CASE WHEN COALESCE(is_admin, 0) = 0 AND subtype = 'complete' AND datetime(created_at) >= datetime(?) THEN 1 ELSE 0 END) AS today_completes,
         SUM(CASE WHEN COALESCE(is_admin, 0) = 0 AND subtype = 'teaser_complete' AND datetime(created_at) >= datetime(?) THEN 1 ELSE 0 END) AS today_teaser_completes,
         COUNT(DISTINCT CASE WHEN COALESCE(is_admin, 0) = 0 THEN user_sub END) AS d7_listeners,
         SUM(CASE WHEN COALESCE(is_admin, 0) = 0 AND subtype = 'play_start' THEN 1 ELSE 0 END) AS d7_play_starts,
         SUM(CASE WHEN COALESCE(is_admin, 0) = 0 AND subtype = 'complete' THEN 1 ELSE 0 END) AS d7_completes,
         SUM(CASE WHEN COALESCE(is_admin, 0) = 0 AND subtype = 'teaser_complete' THEN 1 ELSE 0 END) AS d7_teaser_completes,
         SUM(CASE WHEN COALESCE(is_admin, 0) = 1 AND datetime(created_at) >= datetime(?) THEN 1 ELSE 0 END) AS admin_today_events,
         SUM(CASE WHEN COALESCE(is_admin, 0) = 1 AND subtype = 'play_start' AND datetime(created_at) >= datetime(?) THEN 1 ELSE 0 END) AS admin_today_play_starts,
         SUM(CASE WHEN COALESCE(is_admin, 0) = 1 THEN 1 ELSE 0 END) AS admin_d7_events,
         SUM(CASE WHEN COALESCE(is_admin, 0) = 1 AND subtype = 'play_start' THEN 1 ELSE 0 END) AS admin_d7_play_starts
       FROM fp_events
       WHERE domain = 'radio' AND datetime(created_at) >= datetime(?)`,
      [
        todayStartIso,
        todayStartIso,
        todayStartIso,
        todayStartIso,
        todayStartIso,
        todayStartIso,
        last7dStartIso,
      ]
    );

    const topRows = await db.all(
      `SELECT topic_id,
              COUNT(DISTINCT user_sub) AS listeners,
              SUM(CASE WHEN subtype = 'play_start' THEN 1 ELSE 0 END) AS play_starts,
              SUM(CASE WHEN subtype = 'complete' THEN 1 ELSE 0 END) AS completes
       FROM fp_events
       WHERE domain = 'radio' AND COALESCE(is_admin, 0) = 0 AND datetime(created_at) >= datetime(?)
       GROUP BY topic_id
       ORDER BY play_starts DESC, listeners DESC, topic_id ASC
       LIMIT 5`,
      [todayStartIso]
    );

    return {
      bjDate,
      todayStartUtc: todayStartIso,
      last7dStartUtc: last7dStartIso,
      today: {
        listeners: Number(agg?.today_listeners || 0),
        playStarts: Number(agg?.today_play_starts || 0),
        completes: Number(agg?.today_completes || 0),
        teaserCompletes: Number(agg?.today_teaser_completes || 0),
        topTracks: (topRows || []).map((r) => ({
          trackId: String(r.topic_id || ''),
          listeners: Number(r.listeners || 0),
          playStarts: Number(r.play_starts || 0),
          completes: Number(r.completes || 0),
        })),
      },
      last7d: {
        listeners: Number(agg?.d7_listeners || 0),
        playStarts: Number(agg?.d7_play_starts || 0),
        completes: Number(agg?.d7_completes || 0),
        teaserCompletes: Number(agg?.d7_teaser_completes || 0),
      },
      filteredAdmin: {
        todayEvents: Number(agg?.admin_today_events || 0),
        todayPlayStarts: Number(agg?.admin_today_play_starts || 0),
        last7dEvents: Number(agg?.admin_d7_events || 0),
        last7dPlayStarts: Number(agg?.admin_d7_play_starts || 0),
      },
    };
  } catch {
    return empty;
  }
}

function inferModelFamily(raw = {}) {
  const id = String(raw.id || '').toLowerCase();
  const provider = String(raw.provider_id || raw.provider || '').toLowerCase();
  const name = String(raw.display_name || raw.name || '').toLowerCase();
  if (id.includes('deepseek') || name.includes('deepseek') || provider.includes('deepseek')) return 'DeepSeek';
  if (id.includes('gpt') || name.includes('gpt') || provider === 'codex' || provider === 'openai') return 'GPT';
  if (id.includes('gemini') || name.includes('gemini')) return 'Gemini';
  if (id.includes('kimi') || /^k\d/i.test(id) || name.includes('kimi') || provider === 'moonshot') return 'Kimi';
  return '其他';
}

function inferModelTier(costX) {
  if (typeof costX !== 'number' || !Number.isFinite(costX)) return 'balanced';
  if (costX <= 0.5) return 'budget';
  if (costX <= 2.0) return 'balanced';
  return 'flagship';
}

function formatModelLabel(id, rawName) {
  const baseName = String(rawName || id || '')
    .trim()
    .replace(/\s*\(Antigravity\)\s*$/i, '')
    .trim();
  const label = baseName || String(id || '').trim();
  if (/-1m$/i.test(id) && !/1m\b/i.test(label) && !/\(1m\)/i.test(label)) {
    return `${label} (1M)`;
  }
  return label;
}

function normalizeUpstreamModels(rawList) {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set();
  const normalized = [];

  for (const raw of rawList) {
    if (!raw || typeof raw !== 'object') continue;
    const id = String(raw.id || '').trim();
    if (!id || seen.has(id)) continue;

    const rawName = String(raw.display_name || raw.rawName || raw.name || id).trim();
    if (/orchestrator/i.test(id) || /orchestrator/i.test(rawName)) continue;

    seen.add(id);
    const costNum = raw.cost_x !== undefined && raw.cost_x !== null ? Number(raw.cost_x) : Number(raw.costX);
    const costX = Number.isFinite(costNum) ? costNum : null;
    const ctxNum =
      raw.context_window !== undefined && raw.context_window !== null
        ? Number(raw.context_window)
        : raw.contextWindow !== undefined && raw.contextWindow !== null
          ? Number(raw.contextWindow)
          : NaN;
    const contextWindow = Number.isFinite(ctxNum) && ctxNum > 0 ? Math.round(ctxNum) : null;

    normalized.push({
      id,
      label: formatModelLabel(id, rawName),
      rawName,
      family: inferModelFamily(raw),
      provider: String(raw.provider_id || raw.provider || '').trim(),
      contextWindow,
      costX,
      tier: inferModelTier(costX),
    });
  }

  normalized.sort((a, b) => {
    const fa = MODEL_FAMILY_ORDER.indexOf(a.family);
    const fb = MODEL_FAMILY_ORDER.indexOf(b.family);
    const famDiff = (fa === -1 ? 99 : fa) - (fb === -1 ? 99 : fb);
    if (famDiff !== 0) return famDiff;
    const ca = typeof a.costX === 'number' ? a.costX : Infinity;
    const cb = typeof b.costX === 'number' ? b.costX : Infinity;
    if (ca !== cb) return ca - cb;
    return a.id.localeCompare(b.id);
  });

  return normalized;
}

async function fetchPlatformModelsPayload({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && Array.isArray(platformModelsCache.models) && platformModelsCache.models.length > 0 && now < platformModelsCache.expiresAt) {
    return {
      ok: true,
      source: 'cache',
      syncedAt: platformModelsCache.syncedAt,
      models: platformModelsCache.models,
    };
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), MODELS_FETCH_TIMEOUT_MS) : null;
  try {
    const res = await fetch(UPSTREAM_MODELS_URL, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller ? controller.signal : undefined,
    });
    if (!res.ok) throw new Error(`Upstream HTTP ${res.status}`);
    const data = await res.json();
    const rawList = Array.isArray(data?.models) ? data.models : Array.isArray(data) ? data : [];
    const models = normalizeUpstreamModels(rawList);
    if (models.length === 0) throw new Error('Upstream returned empty model catalog');
    const syncedAt = new Date().toISOString();
    platformModelsCache = {
      models,
      syncedAt,
      expiresAt: Date.now() + MODELS_CACHE_TTL_MS,
    };
    return { ok: true, source: 'live', syncedAt, models };
  } catch {
    if (Array.isArray(platformModelsCache.models) && platformModelsCache.models.length > 0) {
      return {
        ok: true,
        source: 'cache',
        syncedAt: platformModelsCache.syncedAt,
        models: platformModelsCache.models,
      };
    }
    return {
      ok: true,
      source: 'fallback',
      syncedAt: new Date().toISOString(),
      models: FALLBACK_PLATFORM_MODELS.map((m) => ({ ...m })),
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// ==================== RADIO AUDIO STREAMING (LRU + 206 RANGE + ETAG) ====================

const audioBufferCacheByDb = new WeakMap();
const fallbackAudioBufferCache = new Map();
const MAX_AUDIO_CACHE_ITEMS = 6;

function getAudioCacheForDb(db) {
  const key = db?.raw && typeof db.raw === 'object' ? db.raw : null;
  if (!key) return fallbackAudioBufferCache;
  let cache = audioBufferCacheByDb.get(key);
  if (!cache) {
    cache = new Map();
    audioBufferCacheByDb.set(key, cache);
  }
  return cache;
}

function getCachedAudio(db, trackId) {
  const cache = getAudioCacheForDb(db);
  if (!cache.has(trackId)) return null;
  const entry = cache.get(trackId);
  cache.delete(trackId);
  cache.set(trackId, entry);
  return entry;
}

function setCachedAudio(db, trackId, entry) {
  const cache = getAudioCacheForDb(db);
  if (cache.has(trackId)) cache.delete(trackId);
  cache.set(trackId, entry);
  while (cache.size > MAX_AUDIO_CACHE_ITEMS) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
}

function parseByteRange(rangeHeader, total) {
  if (!rangeHeader || typeof rangeHeader !== 'string') return null;
  const m = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!m) return null;
  let start;
  let end;
  if (m[1] === '' && m[2] !== '') {
    const suffix = Number(m[2]);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    start = Math.max(0, total - suffix);
    end = total - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? total - 1 : Number(m[2]);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= total || end < start) {
    return { invalid: true };
  }
  return { start, end: Math.min(end, total - 1) };
}

function makeBinaryRes(status, headers, buf) {
  return { status, headers, body: buf };
}

async function readRawBodyBuffer(req) {
  if (!req) return Buffer.alloc(0);
  if (req.body !== undefined && req.body !== null) {
    if (Buffer.isBuffer(req.body)) return req.body;
    if (req.body instanceof Uint8Array || ArrayBuffer.isView(req.body)) {
      return Buffer.from(req.body.buffer, req.body.byteOffset, req.body.byteLength);
    }
    if (req.body instanceof ArrayBuffer) {
      return Buffer.from(req.body);
    }
    if (typeof req.body === 'string') {
      return Buffer.from(req.body, 'utf8');
    }
  }
  if (typeof req.arrayBuffer === 'function') {
    const ab = await req.arrayBuffer();
    return Buffer.from(ab);
  }
  if (typeof req.text === 'function') {
    return Buffer.from(String((await req.text()) || ''), 'utf8');
  }
  return Buffer.alloc(0);
}

function parseMultipartAudio(buf, contentType) {
  const m = String(contentType || '').match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (!m) return null;
  const boundary = m[1] || m[2];
  const delim = Buffer.from(`--${boundary}`);
  const fields = {};
  let fileBuf = null;
  let offset = buf.indexOf(delim);
  while (offset !== -1) {
    const partStart = offset + delim.length;
    if (buf[partStart] === 45 && buf[partStart + 1] === 45) break; // '--' end
    const crlf = buf.indexOf('\r\n\r\n', partStart);
    if (crlf === -1) break;
    const headerStr = buf.slice(partStart, crlf).toString('utf8');
    const bodyStart = crlf + 4;
    const nextDelim = buf.indexOf(delim, bodyStart);
    if (nextDelim === -1) break;
    let bodyEnd = nextDelim;
    if (buf[bodyEnd - 2] === 13 && buf[bodyEnd - 1] === 10) bodyEnd -= 2;
    const partBody = buf.slice(bodyStart, bodyEnd);
    const nameMatch = headerStr.match(/name="([^"]+)"/i);
    if (nameMatch) {
      const name = nameMatch[1];
      if (/filename="/i.test(headerStr)) {
        fileBuf = partBody;
      } else {
        fields[name] = partBody.toString('utf8').trim();
      }
    }
    offset = nextDelim;
  }
  return {
    trackId: String(fields.trackId || '').trim(),
    epId: String(fields.epId || fields.trackId || '').trim(),
    albumSlug: String(fields.albumSlug || '').trim(),
    isPaid: fields.isPaid,
    sha256: clampString(fields.sha256, 64, ''),
    fields,
    buf: fileBuf,
  };
}

// ==================== V2.8 CRYPTO, COOKIES, 4-SEASON 5-SKU CATALOG & DYNAMIC UPGRADE ENGINE ====================

export const ALBUM_CATALOG = {
  'breaker-map-s1': {
    albumSlug: 'breaker-map',
    albumSlugs: ['breaker-map'],
    sku: 'breaker-map-s1',
    tier: 'single',
    season: 1,
    channel: 'column',
    redeemPrefix: 'PFBM',
    retired: false,
    shortTitle: '破局者地图',
    title: '《破局者地图》全辑12讲（首发早鸟）',
    subtitle: '毛泽东思想方法论解现实困局 · 12 讲深度政论音频专栏',
    amountCents: '990',
    priceDisplay: '¥9.9',
    originalAmountCents: '2990',
    originalPriceDisplay: '¥29.9',
    paidEpisodesCount: 6,
    freeEpisodesCount: 6,
  },
  'coord-in-change-s2': {
    albumSlug: 'coord-in-change',
    albumSlugs: ['coord-in-change'],
    sku: 'coord-in-change-s2',
    tier: 'single',
    season: 2,
    channel: 'column-s2',
    redeemPrefix: 'PFCC',
    retired: false,
    shortTitle: '变局里的坐标',
    title: '《变局里的坐标》全辑12讲（首发早鸟）',
    subtitle: '当代社会经济文化困局的思想方法 · 12 讲深度政论音频专栏',
    amountCents: '990',
    priceDisplay: '¥9.9',
    originalAmountCents: '2990',
    originalPriceDisplay: '¥29.9',
    paidEpisodesCount: 6,
    freeEpisodesCount: 6,
  },
  'study-readings-s3': {
    albumSlug: 'study-readings',
    albumSlugs: ['study-readings'],
    sku: 'study-readings-s3',
    tier: 'single',
    season: 3,
    channel: 'column-s3',
    redeemPrefix: 'PFSR',
    retired: false,
    shortTitle: '书房的读法',
    title: '《书房的读法》全辑12讲（首发早鸟）',
    subtitle: '毛泽东读书批注与经典对读方法论 · 12 讲深度人文音频专栏',
    amountCents: '990',
    priceDisplay: '¥9.9',
    originalAmountCents: '2990',
    originalPriceDisplay: '¥29.9',
    paidEpisodesCount: 6,
    freeEpisodesCount: 6,
  },
  'weight-of-conditions-s4': {
    albumSlug: 'weight-of-conditions',
    albumSlugs: ['weight-of-conditions'],
    sku: 'weight-of-conditions-s4',
    tier: 'single',
    season: 4,
    channel: 'column-s4',
    redeemPrefix: 'PFWC',
    retired: false,
    shortTitle: '条件的重量',
    title: '《条件的重量》全辑12讲（创刊早鸟）',
    subtitle: '历史硬约束下的政策抉择、制度纠偏与民生落地 · 12 讲深度历史精研专栏',
    amountCents: '990',
    priceDisplay: '¥9.9',
    originalAmountCents: '2990',
    originalPriceDisplay: '¥29.9',
    paidEpisodesCount: 6,
    freeEpisodesCount: 6,
  },
  'real-life-ledger-s5': {
    albumSlug: 'real-life-ledger',
    albumSlugs: ['real-life-ledger'],
    sku: 'real-life-ledger-s5',
    tier: 'single',
    season: 5,
    channel: 'column-s5',
    redeemPrefix: 'PFRL',
    retired: false,
    shortTitle: '日子的实情',
    title: '《日子的实情》全辑12讲（创刊早鸟）',
    subtitle: '从日常、家计、婚制与劳动入手，看见普通人生活背后的社会关系 · 12 讲深度社会调查专栏',
    amountCents: '990',
    priceDisplay: '¥9.9',
    originalAmountCents: '2990',
    originalPriceDisplay: '¥29.9',
    paidEpisodesCount: 6,
    freeEpisodesCount: 6,
  },
  'grounded-calm-s6': {
    albumSlug: 'grounded-calm',
    albumSlugs: ['grounded-calm'],
    sku: 'grounded-calm-s6',
    tier: 'single',
    season: 6,
    channel: 'column-s6',
    redeemPrefix: 'PFGC',
    retired: false,
    shortTitle: '落地的静气',
    title: '《落地的静气》全辑12讲（创刊早鸟）',
    subtitle: '精神内耗与认知破局 · 破焦虑、止内耗、克拖延、戒瞎忙 · 12 讲深度思维音频专栏',
    amountCents: '990',
    priceDisplay: '¥9.9',
    originalAmountCents: '2990',
    originalPriceDisplay: '¥29.9',
    paidEpisodesCount: 6,
    freeEpisodesCount: 6,
  },
  'all-seasons-6': {
    albumSlug: 'all-seasons-6',
    albumSlugs: [
      'breaker-map',
      'coord-in-change',
      'study-readings',
      'weight-of-conditions',
      'real-life-ledger',
      'grounded-calm',
    ],
    isBundle: true,
    tier: 'all',
    sku: 'all-seasons-6',
    season: 0,
    redeemPrefix: 'PFA6',
    retired: false,
    shortTitle: '六季全辑通票',
    title: '六季全辑通票（S1+S2+S3+S4+S5+S6）',
    subtitle: '解锁 36 讲付费精研（折合 ¥1.05/付费讲）＋ 36 讲永久免费',
    marketingCopy: '解锁 36 讲付费精研（折合 ¥1.05/付费讲）＋ 36 讲永久免费',
    amountCents: '3790',
    priceDisplay: '¥37.9',
    originalAmountCents: '17940',
    originalPriceDisplay: '¥179.4',
    paidEpisodesCount: 36,
    freeEpisodesCount: 36,
  },
  // ---- Retired legacy bundles (checkout returns 410 SKU_RETIRED; 100% kept for legacy redeem & paidCents credit) ----
  'all-seasons-5': {
    albumSlug: 'all-seasons-5',
    albumSlugs: [
      'breaker-map',
      'coord-in-change',
      'study-readings',
      'weight-of-conditions',
      'real-life-ledger',
    ],
    isBundle: true,
    tier: 'all',
    sku: 'all-seasons-5',
    season: 0,
    redeemPrefix: 'PFA5',
    retired: true,
    shortTitle: '五季全辑通票',
    title: '五季全辑通票（S1+S2+S3+S4+S5）',
    subtitle: '解锁 30 讲付费精研（折合 ¥1.10/付费讲）＋ 30 讲永久免费',
    marketingCopy: '解锁 30 讲付费精研（折合 ¥1.10/付费讲）＋ 30 讲永久免费',
    amountCents: '3290',
    priceDisplay: '¥32.9',
    originalAmountCents: '14950',
    originalPriceDisplay: '¥149.5',
    paidEpisodesCount: 30,
    freeEpisodesCount: 30,
  },
  'all-seasons-4': {
    albumSlug: 'all-seasons-4',
    albumSlugs: ['breaker-map', 'coord-in-change', 'study-readings', 'weight-of-conditions'],
    isBundle: true,
    tier: 'all',
    sku: 'all-seasons-4',
    season: 0,
    redeemPrefix: 'PFA4',
    retired: true,
    shortTitle: '四季全辑通票',
    title: '四部曲全辑通票（S1+S2+S3+S4）',
    subtitle: '解锁 24 讲付费精研（折合 ¥1.16/付费讲）＋ 24 讲永久免费',
    marketingCopy: '解锁 24 讲付费精研（折合 ¥1.16/付费讲）＋ 24 讲永久免费',
    amountCents: '2790',
    priceDisplay: '¥27.9',
    originalAmountCents: '11960',
    originalPriceDisplay: '¥119.6',
    paidEpisodesCount: 24,
    freeEpisodesCount: 24,
  },
  'bundle-s1-s2': {
    albumSlug: 'bundle-s1-s2',
    albumSlugs: ['breaker-map', 'coord-in-change'],
    isBundle: true,
    tier: 'dual',
    sku: 'bundle-s1-s2',
    season: 0,
    redeemPrefix: 'PFBD',
    retired: true,
    shortTitle: '双季思想合辑联票（S1+S2）',
    title: '双季思想合辑联票（S1+S2 共 24 讲）',
    subtitle: '《破局者地图》+《变局里的坐标》全辑 24 讲永久畅听',
    amountCents: '1690',
    priceDisplay: '¥16.9',
    originalAmountCents: '5980',
    originalPriceDisplay: '¥59.8',
  },
  'bundle-s1-s3': {
    albumSlug: 'bundle-s1-s3',
    albumSlugs: ['breaker-map', 'study-readings'],
    isBundle: true,
    tier: 'dual',
    sku: 'bundle-s1-s3',
    season: 0,
    redeemPrefix: 'PFBS',
    retired: true,
    shortTitle: '双季思想合辑联票（S1+S3）',
    title: '双季思想合辑联票（S1+S3 共 24 讲）',
    subtitle: '《破局者地图》+《书房的读法》全辑 24 讲永久畅听',
    amountCents: '1690',
    priceDisplay: '¥16.9',
    originalAmountCents: '5980',
    originalPriceDisplay: '¥59.8',
  },
  'bundle-s2-s3': {
    albumSlug: 'bundle-s2-s3',
    albumSlugs: ['coord-in-change', 'study-readings'],
    isBundle: true,
    tier: 'dual',
    sku: 'bundle-s2-s3',
    season: 0,
    redeemPrefix: 'PFBC',
    retired: true,
    shortTitle: '双季思想合辑联票（S2+S3）',
    title: '双季思想合辑联票（S2+S3 共 24 讲）',
    subtitle: '《变局里的坐标》+《书房的读法》全辑 24 讲永久畅听',
    amountCents: '1690',
    priceDisplay: '¥16.9',
    originalAmountCents: '5980',
    originalPriceDisplay: '¥59.8',
  },
  'bundle-s1-s2-s3': {
    albumSlug: 'bundle-s1-s2-s3',
    albumSlugs: ['breaker-map', 'coord-in-change', 'study-readings'],
    isBundle: true,
    tier: 'all',
    sku: 'bundle-s1-s2-s3',
    season: 0,
    redeemPrefix: 'PFAS',
    retired: true,
    shortTitle: '三季思想全辑通票',
    title: '三季思想全辑通票（S1+S2+S3 共 36 讲）',
    subtitle: '《破局者地图》+《变局里的坐标》+《书房的读法》全三季 36 讲永久畅听',
    amountCents: '2290',
    priceDisplay: '¥22.9',
    originalAmountCents: '8970',
    originalPriceDisplay: '¥89.7',
  },
};

export const REDEEM_PREFIX_BY_SKU = Object.freeze(
  Object.fromEntries(Object.entries(ALBUM_CATALOG).map(([sku, item]) => [sku, item.redeemPrefix]))
);
// Accept all registered 4-char prefixes PLUS legacy alias PFB2 for historical code redemption
const VALID_REDEEM_PREFIXES = new Set([...Object.values(REDEEM_PREFIX_BY_SKU), 'PFB2']);
const REDEEM_PREFIX_REGEX = /^[A-Z]{2}[A-Z0-9]{2}$/;
const REDEEM_CODE_REGEX = /^[A-Z]{2}[A-Z0-9]{2}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
export const ACTIVE_SHELF_SKUS = Object.freeze(
  Object.keys(ALBUM_CATALOG).filter((sku) => !ALBUM_CATALOG[sku].retired)
);
export const RETIRED_SKUS = Object.freeze(
  Object.keys(ALBUM_CATALOG).filter((sku) => Boolean(ALBUM_CATALOG[sku].retired))
);
const BUNDLE_SKUS = Object.keys(ALBUM_CATALOG).filter(
  (sku) => ALBUM_CATALOG[sku].isBundle && !ALBUM_CATALOG[sku].retired
);
const PRIMARY_BUNDLE_SKU = 'all-seasons-6';

export function buildSeasonEpisodeSpecs(prefix, count = 12) {
  const safeCount = Math.max(1, Math.min(99, Math.round(Number(count) || 12)));
  return Array.from({ length: safeCount }, (_, idx) => {
    const ep = idx + 1;
    const num = String(ep).padStart(2, '0');
    const epId = `${prefix}-${num}`;
    const isPaid = ep % 2 === 0;
    return {
      ep,
      epId,
      isPaid,
      teaserUrl: isPaid ? `/api/audio/${epId}-teaser.mp3` : null,
    };
  });
}

const BREAKER_MAP_EPISODE_SPECS = buildSeasonEpisodeSpecs('bm', 12);
const COORD_IN_CHANGE_EPISODE_SPECS = buildSeasonEpisodeSpecs('cc', 12);
const STUDY_READINGS_EPISODE_SPECS = buildSeasonEpisodeSpecs('sr', 12);
const WEIGHT_OF_CONDITIONS_EPISODE_SPECS = buildSeasonEpisodeSpecs('wc', 12);
const REAL_LIFE_LEDGER_EPISODE_SPECS = buildSeasonEpisodeSpecs('rl', 12);
const GROUNDED_CALM_EPISODE_SPECS = buildSeasonEpisodeSpecs('gc', 12);

const ALBUM_SPECS_BY_SLUG = {
  'breaker-map': {
    slug: 'breaker-map',
    sku: 'breaker-map-s1',
    season: 1,
    channel: 'column',
    envPromoKey: 'ALBUM_PROMO_FREE_S1',
    envNoticeKey: 'ALBUM_PROMO_NOTICE_S1',
    title: '破局者地图',
    pillarTag: '术·做事',
    subtitle: ALBUM_CATALOG['breaker-map-s1'].subtitle,
    product: ALBUM_CATALOG['breaker-map-s1'],
    episodes: BREAKER_MAP_EPISODE_SPECS,
    specMap: new Map(BREAKER_MAP_EPISODE_SPECS.map((e) => [e.epId, e])),
  },
  'coord-in-change': {
    slug: 'coord-in-change',
    sku: 'coord-in-change-s2',
    season: 2,
    channel: 'column-s2',
    envPromoKey: 'ALBUM_PROMO_FREE_S2',
    envNoticeKey: 'ALBUM_PROMO_NOTICE_S2',
    title: '变局里的坐标',
    pillarTag: '势·看世',
    subtitle: ALBUM_CATALOG['coord-in-change-s2'].subtitle,
    product: ALBUM_CATALOG['coord-in-change-s2'],
    episodes: COORD_IN_CHANGE_EPISODE_SPECS,
    specMap: new Map(COORD_IN_CHANGE_EPISODE_SPECS.map((e) => [e.epId, e])),
  },
  'study-readings': {
    slug: 'study-readings',
    sku: 'study-readings-s3',
    season: 3,
    channel: 'column-s3',
    envPromoKey: 'ALBUM_PROMO_FREE_S3',
    envNoticeKey: 'ALBUM_PROMO_NOTICE_S3',
    title: '书房的读法',
    pillarTag: '源·读法',
    subtitle: ALBUM_CATALOG['study-readings-s3'].subtitle,
    product: ALBUM_CATALOG['study-readings-s3'],
    episodes: STUDY_READINGS_EPISODE_SPECS,
    specMap: new Map(STUDY_READINGS_EPISODE_SPECS.map((e) => [e.epId, e])),
  },
  'weight-of-conditions': {
    slug: 'weight-of-conditions',
    sku: 'weight-of-conditions-s4',
    season: 4,
    channel: 'column-s4',
    envPromoKey: 'ALBUM_PROMO_FREE_S4',
    envNoticeKey: 'ALBUM_PROMO_NOTICE_S4',
    title: '条件的重量',
    pillarTag: '限·条件',
    subtitle: ALBUM_CATALOG['weight-of-conditions-s4'].subtitle,
    product: ALBUM_CATALOG['weight-of-conditions-s4'],
    episodes: WEIGHT_OF_CONDITIONS_EPISODE_SPECS,
    specMap: new Map(WEIGHT_OF_CONDITIONS_EPISODE_SPECS.map((e) => [e.epId, e])),
  },
  'real-life-ledger': {
    slug: 'real-life-ledger',
    sku: 'real-life-ledger-s5',
    season: 5,
    channel: 'column-s5',
    envPromoKey: 'ALBUM_PROMO_FREE_S5',
    envNoticeKey: 'ALBUM_PROMO_NOTICE_S5',
    title: '日子的实情',
    pillarTag: '民·生活',
    subtitle: ALBUM_CATALOG['real-life-ledger-s5'].subtitle,
    product: ALBUM_CATALOG['real-life-ledger-s5'],
    episodes: REAL_LIFE_LEDGER_EPISODE_SPECS,
    specMap: new Map(REAL_LIFE_LEDGER_EPISODE_SPECS.map((e) => [e.epId, e])),
  },
  'grounded-calm': {
    slug: 'grounded-calm',
    sku: 'grounded-calm-s6',
    season: 6,
    channel: 'column-s6',
    envPromoKey: 'ALBUM_PROMO_FREE_S6',
    envNoticeKey: 'ALBUM_PROMO_NOTICE_S6',
    title: '落地的静气',
    pillarTag: '心·破耗',
    subtitle: ALBUM_CATALOG['grounded-calm-s6'].subtitle,
    product: ALBUM_CATALOG['grounded-calm-s6'],
    episodes: GROUNDED_CALM_EPISODE_SPECS,
    specMap: new Map(GROUNDED_CALM_EPISODE_SPECS.map((e) => [e.epId, e])),
  },
};

const REGISTERED_ALBUM_SLUGS = Object.keys(ALBUM_SPECS_BY_SLUG);

function inferAlbumSlugFromEpId(epId, fallback = '') {
  const id = String(epId || '').trim();
  for (const slug of REGISTERED_ALBUM_SLUGS) {
    if (ALBUM_SPECS_BY_SLUG[slug].specMap.has(id)) return slug;
  }
  return fallback;
}

function getGrantAlbumSlugs(albumSlug, sku = '') {
  const cleanSku = String(sku || '').trim();
  const cleanSlug = String(albumSlug || '').trim();
  if (cleanSku && ALBUM_CATALOG[cleanSku]?.albumSlugs) {
    return [...ALBUM_CATALOG[cleanSku].albumSlugs];
  }
  if (cleanSlug && ALBUM_CATALOG[cleanSlug]?.albumSlugs) {
    return [...ALBUM_CATALOG[cleanSlug].albumSlugs];
  }
  if (cleanSlug && ALBUM_SPECS_BY_SLUG[cleanSlug]) {
    return [cleanSlug];
  }
  return [];
}

function formatYuanDisplay(cents) {
  const num = Math.max(0, Math.round(Number(cents) || 0));
  if (num % 10 === 0) return `¥${(num / 100).toFixed(1)}`;
  return `¥${(num / 100).toFixed(2)}`;
}

function serializeBundleCatalogItem(sku) {
  const prod = ALBUM_CATALOG[sku];
  if (!prod) return null;
  return {
    sku: prod.sku,
    tier: prod.tier,
    shortTitle: prod.shortTitle,
    title: prod.title,
    subtitle: prod.subtitle,
    marketingCopy: prod.marketingCopy || prod.subtitle,
    albumSlugs: [...prod.albumSlugs],
    amountCents: prod.amountCents,
    priceDisplay: prod.priceDisplay,
    originalPriceDisplay: prod.originalPriceDisplay,
    paidEpisodesCount: prod.paidEpisodesCount || 36,
    freeEpisodesCount: prod.freeEpisodesCount || 36,
    redeemPrefix: prod.redeemPrefix,
    retired: Boolean(prod.retired),
  };
}

function buildAllBundlesPayload() {
  const map = {};
  for (const sku of BUNDLE_SKUS) {
    map[sku] = serializeBundleCatalogItem(sku);
  }
  return map;
}

const REDEEM_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const ENTITLEMENT_COOKIE_NAME = 'pf_album_ent';
const PAY_CLAIM_COOKIE_NAME = 'pf_pay_claim';
const MAX_ALBUM_AUDIO_BYTES = 3 * 1024 * 1024; // 3 MiB
const MAX_RADIO_AUDIO_BYTES = 12 * 1024 * 1024; // 12 MiB (supports 35-50 min deep-origin long-form podcasts)
const MAX_AUDIO_STREAM_WINDOW_BYTES = 1536 * 1024; // 1.5 MiB per 206 window (safely under 4 MiB Worker response cap)

const redeemRateLimitMap = new Map();
const REDEEM_WINDOW_MS = 15 * 60 * 1000;
const REDEEM_MAX_FAILS = 8;

const secretCacheByDb = new WeakMap();

function sha256Hex(val) {
  return createHash('sha256').update(String(val ?? '')).digest('hex');
}

function hmacSha256Hex(secret, val) {
  return createHmac('sha256', String(secret)).update(String(val ?? '')).digest('hex');
}

function safeEqualStr(a, b) {
  const ba = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  return ba.length > 0 && ba.length === bb.length && timingSafeEqual(ba, bb);
}

function readCookie(cookieHeader, name) {
  for (const part of String(cookieHeader || '').split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === name) {
      const rawVal = part.slice(eq + 1).trim();
      try {
        return decodeURIComponent(rawVal);
      } catch {
        return rawVal;
      }
    }
  }
  return '';
}

function readBlobAsBuffer(val) {
  if (!val) return null;
  if (Buffer.isBuffer(val)) return val.length > 0 ? val : null;
  if (val instanceof Uint8Array || ArrayBuffer.isView(val)) {
    const b = Buffer.from(val.buffer, val.byteOffset, val.byteLength);
    return b.length > 0 ? b : null;
  }
  if (val instanceof ArrayBuffer) {
    const b = Buffer.from(val);
    return b.length > 0 ? b : null;
  }
  if (typeof val === 'object' && val.type === 'Buffer' && Array.isArray(val.data)) {
    const b = Buffer.from(val.data);
    return b.length > 0 ? b : null;
  }
  return null;
}

function isUploadAuthorized(ctx) {
  const expected = String(
    ctx?.env?.AUDIO_UPLOAD_TOKEN ||
      (typeof process !== 'undefined' ? process.env?.AUDIO_UPLOAD_TOKEN : '') ||
      ''
  ).trim();
  const headerToken = String(getHeader(ctx.req, 'x-audio-upload-token') || '').trim();
  const authHeader = String(getHeader(ctx.req, 'authorization') || '').trim();
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const provided = headerToken || bearerToken;
  return Boolean(expected && provided && safeEqualStr(provided, expected));
}

function readEnvFlag(ctx, key) {
  const val =
    ctx?.env?.[key] ??
    (typeof process !== 'undefined' ? process.env?.[key] : undefined);
  if (val === undefined || val === null) return null;
  const raw = String(val).trim().toLowerCase();
  if (!raw) return null;
  if (raw === '1' || raw === 'true' || raw === 'yes' || raw === 'on') return true;
  if (raw === '0' || raw === 'false' || raw === 'no' || raw === 'off') return false;
  return null;
}

function isAlbumPromoFree(ctx, albumSlug = null) {
  if (albumSlug && ALBUM_CATALOG[albumSlug]?.isBundle) {
    return ALBUM_CATALOG[albumSlug].albumSlugs.every((slug) => isAlbumPromoFree(ctx, slug));
  }
  if (albumSlug && ALBUM_SPECS_BY_SLUG[albumSlug]) {
    const seasonFlag = readEnvFlag(ctx, ALBUM_SPECS_BY_SLUG[albumSlug].envPromoKey);
    if (seasonFlag !== null) return seasonFlag;
    const globalFlag = readEnvFlag(ctx, 'ALBUM_PROMO_FREE');
    if (globalFlag !== null) return globalFlag;
    return false;
  }
  if (!albumSlug) {
    return REGISTERED_ALBUM_SLUGS.some((slug) => isAlbumPromoFree(ctx, slug));
  }
  const globalFlag = readEnvFlag(ctx, 'ALBUM_PROMO_FREE');
  return globalFlag !== null ? globalFlag : false;
}

function getAlbumPromoNotice(ctx, albumSlug) {
  const spec = ALBUM_SPECS_BY_SLUG[albumSlug];
  if (spec && spec.envNoticeKey) {
    const perSeason = readEnvValue(ctx, spec.envNoticeKey);
    if (perSeason) return perSeason;
  }
  const globalNotice = readEnvValue(ctx, 'ALBUM_PROMO_NOTICE');
  return globalNotice || null;
}

// ==================== V2.10 SITE SETTINGS, RUNTIME PROMO OVERRIDES & OWNER ADMIN SESSION ====================

const ADMIN_SESSION_COOKIE_NAME = 'pf_admin_session';
const DEFAULT_ADMIN_SESSION_TTL_SEC = 2592000; // 30 days
const ADMIN_LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const ADMIN_LOGIN_MAX_FAILS = 5;
const ADMIN_REVOKED_MARKER = 'REVOKED_BY_ADMIN';
const SSO_TOKEN_UPSTREAM_URL = 'https://claudeai.chat/api/sites/oauth/token?slug=praxisforge';
const SSO_USERINFO_UPSTREAM_URL = 'https://claudeai.chat/api/sites/oauth/userinfo?slug=praxisforge';
const SSO_FETCH_TIMEOUT_MS = 10000;
const ADMIN_OWNER_SUBS_SETTING_KEY = 'admin_owner_subs';
const ADMIN_OWNER_IGNORE_ENV_KEY = 'admin_owner_subs_ignore_env';
const STATIC_MAOXUAN_COUNT = 0;
const STATIC_DEEP_ORIGIN_COUNT = 0;
const STATIC_TEASER_COUNT = 0;

const adminLoginRateLimitMap = new Map();

async function getSiteSetting(db, key) {
  const row = await db.get('SELECT value FROM site_settings WHERE key = ?', [String(key)]);
  return row && row.value !== undefined && row.value !== null ? String(row.value) : null;
}

async function setSiteSetting(db, key, value, updatedBy = '') {
  await db.run(
    `INSERT INTO site_settings (key, value, updated_at, updated_by)
     VALUES (?, ?, CURRENT_TIMESTAMP, ?)
     ON CONFLICT(key) DO UPDATE SET
       value = excluded.value,
       updated_at = CURRENT_TIMESTAMP,
       updated_by = excluded.updated_by`,
    [String(key), String(value), String(updatedBy || '')]
  );
}

async function deleteSiteSetting(db, key) {
  await db.run('DELETE FROM site_settings WHERE key = ?', [String(key)]);
}

async function getPromoOverridesMap(db) {
  const rows = await db.all(
    `SELECT key, value FROM site_settings WHERE key LIKE 'promo_free:%'`,
    []
  );
  const map = {};
  for (const r of rows || []) {
    const k = String(r?.key || '');
    if (!k.startsWith('promo_free:')) continue;
    const slug = k.slice('promo_free:'.length);
    const val = String(r?.value ?? '').trim();
    if (val === '1') map[slug] = true;
    else if (val === '0') map[slug] = false;
  }
  return map;
}

function resolvePromoFreeForSlug(ctx, slug, overrides = null) {
  if (overrides && Object.prototype.hasOwnProperty.call(overrides, slug)) {
    return Boolean(overrides[slug]);
  }
  return isAlbumPromoFree(ctx, slug);
}

async function isAlbumPromoFreeAsync(ctx, db, albumSlug = null, preloadedOverrides = null) {
  const overrides = preloadedOverrides || (await getPromoOverridesMap(db));
  if (albumSlug && ALBUM_CATALOG[albumSlug]?.isBundle) {
    return ALBUM_CATALOG[albumSlug].albumSlugs.every((slug) =>
      resolvePromoFreeForSlug(ctx, slug, overrides)
    );
  }
  if (albumSlug && ALBUM_SPECS_BY_SLUG[albumSlug]) {
    return resolvePromoFreeForSlug(ctx, albumSlug, overrides);
  }
  if (!albumSlug) {
    return REGISTERED_ALBUM_SLUGS.some((slug) => resolvePromoFreeForSlug(ctx, slug, overrides));
  }
  const globalFlag = readEnvFlag(ctx, 'ALBUM_PROMO_FREE');
  return globalFlag !== null ? globalFlag : false;
}

function getAdminSessionTtlSec(ctx) {
  return Math.round(
    readEnvNumber(ctx, 'ADMIN_SESSION_TTL_SEC', DEFAULT_ADMIN_SESSION_TTL_SEC, {
      min: 60,
      max: 365 * 24 * 3600,
    })
  );
}

function getAdminOwnerSubs(ctx) {
  const raw = readEnvValue(ctx, 'ADMIN_OWNER_SUBS');
  if (!raw) return [];
  return raw
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

async function getStoredAdminOwnerSubs(db) {
  try {
    const raw = await getSiteSetting(db, ADMIN_OWNER_SUBS_SETTING_KEY);
    if (!raw) return [];
    const trimmed = raw.trim();
    let arr = [];
    if (trimmed.startsWith('[')) {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) arr = parsed;
    } else {
      arr = trimmed.split(/[,\s]+/);
    }
    const seen = new Set();
    const out = [];
    for (const item of arr) {
      const clean = String(item || '').trim();
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        out.push(clean);
      }
    }
    return out;
  } catch {
    return [];
  }
}

async function saveStoredAdminOwnerSubs(db, subs, updatedBy = 'owner') {
  const seen = new Set();
  const cleanList = [];
  for (const s of subs || []) {
    const c = String(s || '').trim();
    if (c && c.length <= 120 && !seen.has(c)) {
      seen.add(c);
      cleanList.push(c);
    }
  }
  await setSiteSetting(db, ADMIN_OWNER_SUBS_SETTING_KEY, JSON.stringify(cleanList), updatedBy);
  return cleanList;
}

async function getAdminOwnerSubsState(ctx, db) {
  const envSubs = getAdminOwnerSubs(ctx);
  const dbSubs = await getStoredAdminOwnerSubs(db);
  const ignoreEnvRaw = await getSiteSetting(db, ADMIN_OWNER_IGNORE_ENV_KEY);
  const ignoreEnv = ignoreEnvRaw === '1' && dbSubs.length > 0;
  const effectiveSet = new Set();
  const effectiveSubs = [];
  for (const s of [...(ignoreEnv ? [] : envSubs), ...dbSubs]) {
    if (s && !effectiveSet.has(s)) {
      effectiveSet.add(s);
      effectiveSubs.push(s);
    }
  }
  return { envSubs, dbSubs, ignoreEnv, effectiveSubs };
}

function isAdminOwnerSub(ctx, candidateSub) {
  const clean = String(candidateSub || '').trim();
  if (!clean) return false;
  const allowList = getAdminOwnerSubs(ctx);
  return allowList.some((allowed) => safeEqualStr(clean, allowed));
}

async function isAdminOwnerSubAsync(ctx, db, candidateSub) {
  const clean = String(candidateSub || '').trim();
  if (!clean) return false;
  const { effectiveSubs } = await getAdminOwnerSubsState(ctx, db);
  return effectiveSubs.some((allowed) => safeEqualStr(clean, allowed));
}

function extractUpstreamError(data, fallbackCode = 'SSO_EXCHANGE_FAILED', fallbackMsg = 'SSO 验证失败') {
  if (!data || typeof data !== 'object') {
    return { code: fallbackCode, message: fallbackMsg };
  }
  const errObj = data.error && typeof data.error === 'object' ? data.error : null;
  const userErrObj = data.userError && typeof data.userError === 'object' ? data.userError : null;
  const code = String(
    errObj?.code || (typeof data.error === 'string' ? data.error : '') || fallbackCode
  ).trim() || fallbackCode;
  const message = String(
    errObj?.message ||
      (typeof data.message === 'string' ? data.message : '') ||
      userErrObj?.message ||
      (typeof data.error === 'string' ? data.error : '') ||
      fallbackMsg
  ).trim() || fallbackMsg;
  return { code, message };
}

function extractSsoUserObject(data) {
  if (!data || typeof data !== 'object') return null;
  if (data.user && typeof data.user === 'object') return data.user;
  if (data.profile && typeof data.profile === 'object') return data.profile;
  if (typeof data.sub === 'string' && data.sub.trim()) {
    return {
      sub: data.sub.trim(),
      displayName: data.displayName || data.name || data.nickname || '',
      email: data.email || '',
    };
  }
  return null;
}

async function fetchSsoUserInfo(ctx, token) {
  const cleanTok = String(token || '').trim();
  if (!cleanTok) {
    return { ok: false, status: 400, error: 'MISSING_SSO_TOKEN', message: '缺少从简访问令牌', user: null, sub: '' };
  }
  const userinfoEndpoint = readEnvValue(ctx, 'SSO_USERINFO_ENDPOINT') || SSO_USERINFO_UPSTREAM_URL;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), SSO_FETCH_TIMEOUT_MS) : null;
  try {
    const res = await fetch(userinfoEndpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cleanTok}`,
        Accept: 'application/json',
        Origin: 'https://praxisforge.congjianai.com',
      },
      signal: controller ? controller.signal : undefined,
    });
    let data = {};
    try {
      data = await res.json();
    } catch {
      data = {};
    }
    if (!res.ok) {
      const parsedErr = extractUpstreamError(
        data,
        res.status === 401 ? 'SSO_TOKEN_INVALID' : 'SSO_USERINFO_FAILED',
        `从简身份核验失败 (HTTP ${res.status})`
      );
      return {
        ok: false,
        status: res.status === 401 || res.status === 403 ? res.status : 502,
        error: parsedErr.code,
        message: parsedErr.message,
        user: null,
        sub: '',
      };
    }
    const user = extractSsoUserObject(data);
    const sub = String(user?.sub || '').trim();
    if (!sub) {
      return {
        ok: false,
        status: 502,
        error: 'SSO_USERINFO_MISSING_SUB',
        message: '上游身份接口未返回用户标识 (sub)',
        user,
        sub: '',
      };
    }
    return { ok: true, status: 200, error: '', message: '', user, sub };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: 'SSO_UPSTREAM_ERROR',
      message: `上游从简身份核验请求失败: ${err?.message || 'network error'}`,
      user: null,
      sub: '',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function verifyAdminPasscode(passcode, configuredHash) {
  const rawPass = String(passcode ?? '');
  const rawHash = String(configuredHash || '').trim();
  if (!rawPass || !rawHash) return false;
  const parts = rawHash.split(':');
  if (parts.length !== 3) return false;
  const [scheme, salt, digestHex] = parts;
  if (
    !salt ||
    !digestHex ||
    digestHex.length < 32 ||
    digestHex.length % 2 !== 0 ||
    !/^[0-9a-f]+$/i.test(digestHex)
  ) {
    return false;
  }
  const expectedBuf = Buffer.from(digestHex, 'hex');
  const lowerScheme = scheme.toLowerCase();
  if (lowerScheme === 'scrypt') {
    try {
      const derivedStr = scryptSync(rawPass, salt, expectedBuf.length);
      if (derivedStr.length === expectedBuf.length && timingSafeEqual(derivedStr, expectedBuf)) {
        return true;
      }
      if (/^[0-9a-f]+$/i.test(salt) && salt.length % 2 === 0) {
        const derivedBytes = scryptSync(rawPass, Buffer.from(salt, 'hex'), expectedBuf.length);
        if (derivedBytes.length === expectedBuf.length && timingSafeEqual(derivedBytes, expectedBuf)) {
          return true;
        }
      }
    } catch {
      return false;
    }
    return false;
  }
  if (lowerScheme === 'sha256') {
    if (expectedBuf.length !== 32) return false;
    const d1 = createHash('sha256').update(`${salt}:${rawPass}`).digest();
    if (timingSafeEqual(d1, expectedBuf)) return true;
    const d2 = createHash('sha256').update(`${salt}${rawPass}`).digest();
    if (timingSafeEqual(d2, expectedBuf)) return true;
    return false;
  }
  return false;
}

function checkAdminLoginRateLimit(key) {
  const now = Date.now();
  const rec = adminLoginRateLimitMap.get(key);
  if (!rec || now >= rec.resetAt) {
    return { blocked: false, retryAfterSec: 0 };
  }
  if (rec.fails >= ADMIN_LOGIN_MAX_FAILS) {
    return {
      blocked: true,
      retryAfterSec: Math.max(1, Math.ceil((rec.resetAt - now) / 1000)),
    };
  }
  return { blocked: false, retryAfterSec: 0 };
}

function recordAdminLoginFailure(key) {
  const now = Date.now();
  const rec = adminLoginRateLimitMap.get(key);
  if (!rec || now >= rec.resetAt) {
    adminLoginRateLimitMap.set(key, { fails: 1, resetAt: now + ADMIN_LOGIN_WINDOW_MS });
  } else {
    rec.fails += 1;
  }
  if (adminLoginRateLimitMap.size > 500) {
    for (const [k, v] of adminLoginRateLimitMap.entries()) {
      if (now >= v.resetAt) adminLoginRateLimitMap.delete(k);
    }
  }
}

function clearAdminLoginFailure(key) {
  adminLoginRateLimitMap.delete(key);
}

async function getAdminSessionVersion(db) {
  try {
    const raw = await getSiteSetting(db, 'admin_session_version');
    const parsed = Number.parseInt(String(raw || '1'), 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  } catch {
    return 1;
  }
}

function toPublicAdminSession(payload) {
  if (!payload) return null;
  return {
    role: String(payload.role || 'owner'),
    authMethod: String(payload.authMethod || 'passcode'),
    sub: String(payload.sub || ''),
    displayName: String(payload.displayName || ''),
    viewMode: payload.viewMode === 'visitor' ? 'visitor' : 'admin',
    iat: Number(payload.iat || 0),
    exp: Number(payload.exp || 0),
  };
}

function buildAdminSessionCookie(secret, { sv, authMethod, sub, displayName, viewMode = 'admin' }, ttlSec) {
  const nowSec = Math.floor(Date.now() / 1000);
  const safeTtl = Math.max(60, Math.round(Number(ttlSec) || DEFAULT_ADMIN_SESSION_TTL_SEC));
  const payload = {
    v: 1,
    sv: Number(sv) || 1,
    role: 'owner',
    authMethod: authMethod === 'sso' ? 'sso' : 'passcode',
    sub: clampString(sub, 120, 'owner'),
    displayName: clampString(displayName, 80, '站长'),
    viewMode: viewMode === 'visitor' ? 'visitor' : 'admin',
    iat: nowSec,
    exp: nowSec + safeTtl,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigHex = hmacSha256Hex(secret, payloadB64);
  const cookieHeader = `${ADMIN_SESSION_COOKIE_NAME}=${payloadB64}.${sigHex}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${safeTtl}`;
  return { cookieHeader, payload, publicSession: toPublicAdminSession(payload) };
}

function buildClearAdminSessionCookie() {
  return `${ADMIN_SESSION_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`;
}

// Strictly verifies signed HttpOnly pf_admin_session cookie ONLY.
// NEVER trusts X-Visitor-Sub or any client header for admin privilege!
async function resolveAdminContext(ctx, db) {
  const unauth = {
    isAdmin: false,
    viewMode: 'visitor',
    effectiveAdminAccess: false,
    bypassActive: false,
    session: null,
  };
  const rawCookie = readCookie(getHeader(ctx.req, 'cookie'), ADMIN_SESSION_COOKIE_NAME);
  if (!rawCookie) return unauth;

  const secret = await getEntitlementSecret(ctx, db);
  if (!secret) return unauth;

  const dotIdx = rawCookie.indexOf('.');
  if (dotIdx <= 0 || dotIdx === rawCookie.length - 1) return unauth;

  const payloadB64 = rawCookie.slice(0, dotIdx);
  const sigHex = rawCookie.slice(dotIdx + 1);
  const expectedSig = hmacSha256Hex(secret, payloadB64);
  if (!safeEqualStr(sigHex, expectedSig)) return unauth;

  let payload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return unauth;
  }
  if (!payload || typeof payload !== 'object') return unauth;
  if (payload.v !== 1 || payload.role !== 'owner') return unauth;
  if (payload.authMethod !== 'sso' && payload.authMethod !== 'passcode') return unauth;
  if (payload.viewMode !== 'admin' && payload.viewMode !== 'visitor') return unauth;

  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(Number(payload.exp)) || nowSec >= Number(payload.exp)) {
    return unauth;
  }

  const currentSv = await getAdminSessionVersion(db);
  if (Number(payload.sv) !== currentSv) {
    return unauth;
  }

  const viewMode = payload.viewMode === 'visitor' ? 'visitor' : 'admin';
  const effectiveAdminAccess = viewMode === 'admin';
  return {
    isAdmin: true,
    viewMode,
    effectiveAdminAccess,
    bypassActive: effectiveAdminAccess,
    session: toPublicAdminSession(payload),
  };
}

async function buildAdminSeasonsSummary(ctx, db, preloadedOverrides = null, preloadedAudioBySlug = null) {
  const overrides = preloadedOverrides || (await getPromoOverridesMap(db));
  let audioBySlug = preloadedAudioBySlug;
  if (!audioBySlug) {
    const rows = await db.all(
      'SELECT album_slug, COUNT(*) AS cnt FROM album_audio GROUP BY album_slug',
      []
    );
    audioBySlug = Object.fromEntries(REGISTERED_ALBUM_SLUGS.map((s) => [s, 0]));
    for (const r of rows || []) {
      const s = String(r?.album_slug || '');
      if (s) audioBySlug[s] = Number(r?.cnt || 0);
    }
  }
  return REGISTERED_ALBUM_SLUGS.map((slug) => {
    const spec = ALBUM_SPECS_BY_SLUG[slug];
    const prod = spec.product;
    const envPromoFree = isAlbumPromoFree(ctx, slug);
    const hasOverride = Object.prototype.hasOwnProperty.call(overrides, slug);
    const dbOverride = hasOverride ? Boolean(overrides[slug]) : null;
    const effectivePromoFree = hasOverride ? dbOverride : envPromoFree;
    return {
      slug,
      season: spec.season,
      sku: prod.sku,
      title: spec.title,
      priceDisplay: prod.priceDisplay,
      originalPriceDisplay: prod.originalPriceDisplay,
      envPromoFree,
      dbOverride,
      effectivePromoFree,
      audioCount: Number(audioBySlug[slug] || 0),
      totalEpisodes: spec.episodes.length,
    };
  });
}

async function getEntitlementSecret(ctx, db) {
  const envSecret = String(
    ctx?.env?.ENTITLEMENT_SECRET ||
      (typeof process !== 'undefined' ? process.env?.ENTITLEMENT_SECRET : '') ||
      ''
  ).trim();
  if (envSecret) return envSecret;

  if (db.raw && typeof db.raw === 'object' && secretCacheByDb.has(db.raw)) {
    return secretCacheByDb.get(db.raw);
  }

  let row = await db.get('SELECT value FROM site_secrets WHERE key = ?', ['entitlement_hmac_secret']);
  if (!row || !row.value) {
    const generated = randomBytes(32).toString('hex');
    await db.run(
      'INSERT OR IGNORE INTO site_secrets (key, value) VALUES (?, ?)',
      ['entitlement_hmac_secret', generated]
    );
    row = await db.get('SELECT value FROM site_secrets WHERE key = ?', ['entitlement_hmac_secret']);
  }
  const secret = String(row?.value || '');
  if (secret && db.raw && typeof db.raw === 'object') {
    secretCacheByDb.set(db.raw, secret);
  }
  return secret;
}

export function deriveRedeemCode(secret, orderNo, sku) {
  const cleanSecret = String(secret || '');
  const cleanOrderNo = String(orderNo || '').trim();
  const cleanSku = String(sku || '').trim();
  if (!cleanSecret || !cleanOrderNo) {
    throw new Error('INVALID_REDEEM_DERIVATION_ARGS: secret and orderNo are required');
  }
  const prefix = REDEEM_PREFIX_BY_SKU[cleanSku];
  if (!prefix || !REDEEM_PREFIX_REGEX.test(prefix)) {
    throw new Error(`UNKNOWN_SKU_REDEEM_PREFIX: unsupported sku "${cleanSku}"`);
  }
  const digest = createHmac('sha256', cleanSecret)
    .update(`pfbm-redeem-v1:${cleanOrderNo}`)
    .digest();
  let chars = '';
  for (let i = 0; i < 8; i += 1) {
    chars += REDEEM_ALPHABET[digest[i] % REDEEM_ALPHABET.length];
  }
  return `${prefix}-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

export function normalizeRedeemCode(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[\s_-]+/g, '');
  if (cleaned.length !== 12) return '';
  const prefix = cleaned.slice(0, 4);
  if (!VALID_REDEEM_PREFIXES.has(prefix)) return '';
  const formatted = `${prefix}-${cleaned.slice(4, 8)}-${cleaned.slice(8, 12)}`;
  return REDEEM_CODE_REGEX.test(formatted) ? formatted : '';
}

function extractVerifiedCookieGrants(ctx, secret) {
  const rawCookie = readCookie(getHeader(ctx.req, 'cookie'), ENTITLEMENT_COOKIE_NAME);
  if (!rawCookie || !secret) return [];
  const dotIdx = rawCookie.indexOf('.');
  if (dotIdx <= 0 || dotIdx === rawCookie.length - 1) return [];

  const payloadB64 = rawCookie.slice(0, dotIdx);
  const sigHex = rawCookie.slice(dotIdx + 1);
  const expectedSig = hmacSha256Hex(secret, payloadB64);
  if (!safeEqualStr(sigHex, expectedSig)) return [];

  let payload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return [];
  }
  if (!payload || typeof payload !== 'object') return [];

  const rawGrants = [];
  if (Array.isArray(payload.grants)) {
    for (const g of payload.grants) {
      if (g && typeof g === 'object') rawGrants.push(g);
    }
  }
  if (Number.isSafeInteger(Number(payload.entId)) && String(payload.orderNo || '').trim()) {
    rawGrants.push({
      entId: Number(payload.entId),
      albumSlug: String(payload.albumSlug || ''),
      sku: String(payload.sku || ''),
      orderNo: String(payload.orderNo || ''),
    });
  }

  const dedup = new Map();
  for (const g of rawGrants) {
    const entId = Number(g.entId);
    const orderNo = String(g.orderNo || '').trim();
    const albumSlug = String(g.albumSlug || '').trim();
    const sku = String(g.sku || '').trim();
    if (!Number.isSafeInteger(entId) || !orderNo) continue;
    const albumSlugs = getGrantAlbumSlugs(albumSlug, sku);
    if (!albumSlugs.length) continue;
    dedup.set(orderNo, { entId, albumSlug, albumSlugs, sku, orderNo });
  }
  return [...dedup.values()];
}

function buildEntitlementCookieHeader(
  secret,
  { entId, albumSlug, sku, orderNo },
  existingGrants = [],
  pruneOrderNos = []
) {
  const pruneSet = new Set((pruneOrderNos || []).map((o) => String(o || '').trim()).filter(Boolean));
  const newSlugs = getGrantAlbumSlugs(albumSlug, sku);
  const mergedMap = new Map();
  for (const g of existingGrants || []) {
    const gOrderNo = String(g?.orderNo || '').trim();
    if (gOrderNo && !pruneSet.has(gOrderNo)) {
      mergedMap.set(gOrderNo, g);
    }
  }
  mergedMap.set(String(orderNo), {
    entId: Number(entId),
    albumSlug: String(albumSlug),
    albumSlugs: newSlugs,
    sku: String(sku),
    orderNo: String(orderNo),
  });
  const grants = [...mergedMap.values()].slice(-8);
  const payloadObj = {
    entId: Number(entId),
    albumSlug: String(albumSlug),
    albumSlugs: newSlugs,
    sku: String(sku),
    orderNo: String(orderNo),
    grants,
    iat: Math.floor(Date.now() / 1000),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sigHex = hmacSha256Hex(secret, payloadB64);
  const val = `${payloadB64}.${sigHex}`;
  return `${ENTITLEMENT_COOKIE_NAME}=${val}; HttpOnly; Path=/; SameSite=Lax; Max-Age=31536000`;
}

async function verifyAlbumEntitlement(ctx, db, albumSlug = 'breaker-map') {
  const targetSlug = String(albumSlug || 'breaker-map').trim();
  const secret = await getEntitlementSecret(ctx, db);
  if (!secret) return { unlocked: false, entitlement: null };

  const grants = extractVerifiedCookieGrants(ctx, secret);
  if (!grants.length) return { unlocked: false, entitlement: null };

  for (const grant of grants) {
    if (!grant.albumSlugs.includes(targetSlug)) continue;
    const row = await db.get(
      `SELECT id, album_slug, sku, order_no, amount_cents, superseded_by, created_at
       FROM album_entitlements
       WHERE id = ? AND order_no = ?`,
      [Number(grant.entId), String(grant.orderNo)]
    );
    if (!row) continue;
    if (String(row.superseded_by || '') === ADMIN_REVOKED_MARKER) continue;
    const dbSlugs = getGrantAlbumSlugs(row.album_slug, row.sku);
    if (!dbSlugs.includes(targetSlug)) continue;
    return {
      unlocked: true,
      entitlement: {
        id: Number(row.id),
        albumSlug: targetSlug,
        grantedBySlug: String(row.album_slug),
        albumSlugs: dbSlugs,
        sku: String(row.sku),
        orderNo: String(row.order_no),
        amountCents: Number(row.amount_cents || 0),
        supersededBy: row.superseded_by ? String(row.superseded_by) : null,
        createdAt: String(row.created_at || ''),
      },
    };
  }

  return { unlocked: false, entitlement: null };
}

async function getActiveUpgradeEntitlements(ctx, db) {
  const secret = await getEntitlementSecret(ctx, db);
  if (!secret) return { secret: '', activeEntitlements: [] };

  const cookieGrants = extractVerifiedCookieGrants(ctx, secret);
  if (!cookieGrants.length) return { secret, activeEntitlements: [] };

  const seenOrders = new Set();
  const activeEntitlements = [];
  for (const grant of cookieGrants) {
    if (seenOrders.has(grant.orderNo)) continue;
    const row = await db.get(
      `SELECT id, album_slug, sku, order_no, amount_cents, superseded_by, created_at
       FROM album_entitlements
       WHERE id = ? AND order_no = ? AND superseded_by IS NULL`,
      [Number(grant.entId), String(grant.orderNo)]
    );
    if (!row) continue;
    if (String(row.superseded_by || '') === ADMIN_REVOKED_MARKER) continue;
    // Anti-arbitrage: admin-issued gift codes have 0 paid cents and NEVER credit toward bundle upgrades
    if (String(row.order_no || '').startsWith('ADMIN-GIFT-')) continue;
    const dbSlugs = getGrantAlbumSlugs(row.album_slug, row.sku);
    if (!dbSlugs.length) continue;

    const catalogPrice = Number(ALBUM_CATALOG[row.sku]?.amountCents || 0);
    const storedCents = Number(row.amount_cents || 0);
    const paidCents = storedCents > 0 ? Math.min(storedCents, catalogPrice > 0 ? catalogPrice : storedCents) : catalogPrice;
    if (paidCents <= 0) continue;

    seenOrders.add(String(row.order_no));
    activeEntitlements.push({
      id: Number(row.id),
      albumSlug: String(row.album_slug),
      albumSlugs: dbSlugs,
      sku: String(row.sku),
      orderNo: String(row.order_no),
      paidCents,
      createdAt: String(row.created_at || ''),
    });
  }

  return { secret, activeEntitlements };
}

function computeUpgradeQuote(targetSku, activeEntitlements) {
  const cleanSku = String(targetSku || '').trim();
  const product = ALBUM_CATALOG[cleanSku];
  if (!product) {
    return { ok: false, status: 400, error: 'INVALID_SKU', message: '无效的目标通票 SKU' };
  }
  if (product.retired) {
    return {
      ok: false,
      status: 410,
      error: 'SKU_RETIRED',
      replacementSku: PRIMARY_BUNDLE_SKU,
      message: `商品 ${cleanSku} 已下架，请改用六季全辑通票（${PRIMARY_BUNDLE_SKU}）享受净实付动态补差`,
    };
  }
  if (!product.isBundle) {
    return {
      ok: false,
      status: 400,
      error: 'UPGRADE_TARGET_MUST_BE_BUNDLE',
      message: `补差升级目标必须为六季全辑通票（${PRIMARY_BUNDLE_SKU}）`,
    };
  }

  const targetSlugs = [...product.albumSlugs];
  const targetSet = new Set(targetSlugs);
  const targetPriceCents = Number(product.amountCents);

  const ownedUnion = new Set();
  for (const ent of activeEntitlements || []) {
    for (const s of ent.albumSlugs || []) ownedUnion.add(s);
  }
  if (targetSlugs.every((s) => ownedUnion.has(s))) {
    return {
      ok: false,
      status: 409,
      error: 'ALREADY_OWNED',
      message: `您已拥有《${product.shortTitle}》包含的全部专栏权益，无需重复购买`,
    };
  }

  // Only strict subsets of targetSlugs can be credited
  const candidates = (activeEntitlements || [])
    .filter((ent) => {
      const slugs = ent.albumSlugs || [];
      return slugs.length > 0 && slugs.length < targetSet.size && slugs.every((s) => targetSet.has(s));
    })
    .sort((a, b) => {
      const lenDiff = b.albumSlugs.length - a.albumSlugs.length;
      if (lenDiff !== 0) return lenDiff;
      const paidDiff = b.paidCents - a.paidCents;
      if (paidDiff !== 0) return paidDiff;
      return a.id - b.id;
    });

  // Select mutually disjoint entitlements to prevent overlap double-counting
  const usedSlugs = new Set();
  const creditedEntitlements = [];
  const supersededOrderNos = [];
  const entIds = [];
  let paidCents = 0;

  for (const ent of candidates) {
    const overlaps = ent.albumSlugs.some((s) => usedSlugs.has(s));
    if (overlaps) continue;
    for (const s of ent.albumSlugs) usedSlugs.add(s);
    paidCents += ent.paidCents;
    supersededOrderNos.push(ent.orderNo);
    entIds.push(ent.id);
    creditedEntitlements.push({
      orderNo: ent.orderNo,
      sku: ent.sku,
      albumSlug: ent.albumSlug,
      albumSlugs: [...ent.albumSlugs],
      paidCents: ent.paidCents,
    });
  }

  if (creditedEntitlements.length === 0 || paidCents <= 0) {
    return {
      ok: false,
      status: 403,
      error: 'UPGRADE_ELIGIBILITY_REQUIRED',
      message: '未检测到可抵扣的有效已购专栏权益，请先购买单季或通过激活码恢复权益后再申请补差',
    };
  }

  // V2.15.0: dueCents = max(0, 3790 - paidCents) (no refund); when dueCents === 0 & not all 6 owned, directClaimEligible = true!
  const dueCents = Math.max(0, targetPriceCents - paidCents);
  const directClaimEligible = dueCents === 0 && paidCents >= targetPriceCents;

  return {
    ok: true,
    quote: {
      targetSku: product.sku,
      targetTitle: product.title,
      targetShortTitle: product.shortTitle,
      targetAlbumSlugs: targetSlugs,
      targetPriceCents,
      targetPriceDisplay: product.priceDisplay,
      originalPriceDisplay: product.originalPriceDisplay,
      paidCents,
      paidDisplay: formatYuanDisplay(paidCents),
      dueCents,
      payableCents: dueCents,
      payableDisplay: formatYuanDisplay(dueCents),
      directClaimEligible,
      noRefund: true,
      excessPaidCents: Math.max(0, paidCents - targetPriceCents),
      creditedEntitlements,
      supersededOrderNos,
      entIds,
    },
  };
}

function signUpgradeQuoteToken(secret, quote, nowSec = Math.floor(Date.now() / 1000)) {
  const exp = nowSec + QUOTE_TOKEN_TTL_SEC;
  const payload = {
    v: 1,
    sku: quote.targetSku,
    targetPriceCents: quote.targetPriceCents,
    paidCents: quote.paidCents,
    payableCents: quote.payableCents,
    orderNos: [...quote.supersededOrderNos],
    entIds: [...quote.entIds],
    iat: nowSec,
    exp,
    nonce: randomBytes(8).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigHex = hmacSha256Hex(secret, `pf-upgrade-quote-v1:${payloadB64}`);
  return {
    quoteToken: `${payloadB64}.${sigHex}`,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

function verifyUpgradeQuoteToken(secret, token, nowSec = Math.floor(Date.now() / 1000)) {
  const raw = String(token || '').trim();
  if (!raw || !secret) return { ok: false, error: 'INVALID_QUOTE_TOKEN' };
  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0 || dotIdx === raw.length - 1) {
    return { ok: false, error: 'INVALID_QUOTE_TOKEN' };
  }
  const payloadB64 = raw.slice(0, dotIdx);
  const sigHex = raw.slice(dotIdx + 1);
  const expectedSig = hmacSha256Hex(secret, `pf-upgrade-quote-v1:${payloadB64}`);
  if (!safeEqualStr(sigHex, expectedSig)) {
    return { ok: false, error: 'INVALID_QUOTE_TOKEN' };
  }
  let payload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, error: 'INVALID_QUOTE_TOKEN' };
  }
  if (!payload || typeof payload !== 'object' || payload.v !== 1) {
    return { ok: false, error: 'INVALID_QUOTE_TOKEN' };
  }
  if (!Number.isFinite(Number(payload.exp)) || nowSec > Number(payload.exp)) {
    return { ok: false, error: 'UPGRADE_QUOTE_EXPIRED' };
  }
  if (!Array.isArray(payload.orderNos) || payload.orderNos.length === 0) {
    return { ok: false, error: 'INVALID_QUOTE_TOKEN' };
  }
  return { ok: true, payload };
}

function buildAllUpgradeQuotes(secret, activeEntitlements) {
  const quotes = {};
  if (!secret || !Array.isArray(activeEntitlements) || activeEntitlements.length === 0) {
    return quotes;
  }
  for (const sku of BUNDLE_SKUS) {
    const res = computeUpgradeQuote(sku, activeEntitlements);
    if (!res.ok) continue;
    const { quoteToken, expiresAt } = signUpgradeQuoteToken(secret, res.quote);
    const { entIds: _omitIds, ...publicQuote } = res.quote;
    quotes[sku] = {
      ...publicQuote,
      expiresAt,
      quoteToken,
    };
  }
  return quotes;
}

function buildFiveSkuPricingTable(ctx, ownedSlugSet, upgradeQuotes, promoOverrides = null) {
  const rows = [];
  for (const sku of ACTIVE_SHELF_SKUS) {
    const prod = ALBUM_CATALOG[sku];
    if (!prod) continue;
    const slugs = [...prod.albumSlugs];
    const owned = slugs.every((s) => ownedSlugSet.has(s));
    const promoFree = slugs.every((s) => resolvePromoFreeForSlug(ctx, s, promoOverrides));
    const listPriceCents = Number(prod.amountCents);
    const quote = upgradeQuotes?.[sku] || null;
    const paidCents = quote ? Number(quote.paidCents || 0) : 0;
    const payableCents = owned ? 0 : quote ? Number(quote.payableCents) : listPriceCents;
    const directClaimEligible = !owned && Boolean(quote?.directClaimEligible);
    rows.push({
      sku: prod.sku,
      tier: prod.tier,
      season: prod.season || 0,
      shortTitle: prod.shortTitle,
      title: prod.title,
      subtitle: prod.subtitle,
      marketingCopy: prod.marketingCopy || prod.subtitle,
      albumSlugs: slugs,
      listPriceCents,
      amountCents: prod.amountCents,
      priceDisplay: prod.priceDisplay,
      originalPriceDisplay: prod.originalPriceDisplay,
      paidEpisodesCount: prod.paidEpisodesCount || (prod.isBundle ? 36 : 6),
      freeEpisodesCount: prod.freeEpisodesCount || (prod.isBundle ? 36 : 6),
      owned,
      promoFree,
      paidCents,
      payableCents,
      payableDisplay: formatYuanDisplay(payableCents),
      directClaimEligible,
      quoteToken: quote?.quoteToken || null,
      retired: false,
    });
  }
  return rows;
}

async function executeDirectClaimAllSeasons(ctx, db) {
  const product = ALBUM_CATALOG[PRIMARY_BUNDLE_SKU];
  const targetSlugs = [...product.albumSlugs];
  const secret = await getEntitlementSecret(ctx, db);
  if (!secret) {
    return jsonRes(ctx, { ok: false, error: 'SECRET_UNAVAILABLE' }, 500);
  }

  const cookieGrants = extractVerifiedCookieGrants(ctx, secret);
  if (!cookieGrants.length) {
    return jsonRes(
      ctx,
      {
        ok: false,
        error: 'DIRECT_CLAIM_NOT_ELIGIBLE',
        message: '未检测到有效已购凭证，请先通过激活码恢复既有权益后再直领六季通票',
      },
      403,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  // Idempotency check 1: user already holds an active all-seasons-4 grant in cookie+DB
  for (const grant of cookieGrants) {
    if (grant.sku !== PRIMARY_BUNDLE_SKU && grant.albumSlug !== PRIMARY_BUNDLE_SKU) continue;
    const existingRow = await db.get(
      `SELECT id, album_slug, sku, order_no, amount_cents, superseded_by
       FROM album_entitlements
       WHERE id = ? AND order_no = ? AND superseded_by IS NULL`,
      [Number(grant.entId), String(grant.orderNo)]
    );
    if (existingRow) {
      const redeemCode = deriveRedeemCode(secret, existingRow.order_no, PRIMARY_BUNDLE_SKU);
      const entCookie = buildEntitlementCookieHeader(
        secret,
        {
          entId: existingRow.id,
          albumSlug: existingRow.album_slug,
          sku: existingRow.sku,
          orderNo: existingRow.order_no,
        },
        cookieGrants
      );
      return jsonRes(
        ctx,
        {
          ok: true,
          directClaimed: true,
          gatewayBypassed: true,
          idempotent: true,
          unlocked: true,
          orderNo: String(existingRow.order_no),
          sku: PRIMARY_BUNDLE_SKU,
          albumSlug: PRIMARY_BUNDLE_SKU,
          albumSlugs: targetSlugs,
          redeemCode,
          amountCents: 0,
          creditCents: Number(existingRow.amount_cents || 0),
          effectiveAmountCents: Number(existingRow.amount_cents || 0),
          supersededOrderNos: [],
        },
        200,
        {
          'Set-Cookie': entCookie,
          'Cache-Control': 'private, no-store',
        }
      );
    }
  }

  const { activeEntitlements } = await getActiveUpgradeEntitlements(ctx, db);

  // Idempotency check 2: all grants in an older cookie were already superseded by the SAME DIRECT-A4-* order
  if (activeEntitlements.length === 0) {
    const supersededTargets = new Set();
    let allDirectSuperseded = true;
    for (const grant of cookieGrants) {
      const r = await db.get(
        'SELECT order_no, superseded_by FROM album_entitlements WHERE id = ? AND order_no = ?',
        [Number(grant.entId), String(grant.orderNo)]
      );
      if (
        r &&
        r.superseded_by &&
        (String(r.superseded_by).startsWith('DIRECT-A6-') ||
          String(r.superseded_by).startsWith('DIRECT-A5-') ||
          String(r.superseded_by).startsWith('DIRECT-A4-'))
      ) {
        supersededTargets.add(String(r.superseded_by));
      } else {
        allDirectSuperseded = false;
        break;
      }
    }
    if (allDirectSuperseded && supersededTargets.size === 1) {
      const directOrderNo = [...supersededTargets][0];
      const existingDirect = await db.get(
        'SELECT id, album_slug, sku, order_no, amount_cents FROM album_entitlements WHERE order_no = ? AND sku = ?',
        [directOrderNo, PRIMARY_BUNDLE_SKU]
      );
      const directIntent = existingDirect
        ? await db.get('SELECT superseded_order_nos FROM payment_intents WHERE order_no = ?', [directOrderNo])
        : null;
      let expectedSuperseded = [];
      try {
        const parsed = JSON.parse(String(directIntent?.superseded_order_nos || '[]'));
        if (Array.isArray(parsed)) expectedSuperseded = parsed.map(String).sort();
      } catch {
        expectedSuperseded = [];
      }
      const presentedOrders = cookieGrants.map((g) => String(g.orderNo)).sort();
      const exactMatch =
        expectedSuperseded.length > 0 &&
        presentedOrders.length === expectedSuperseded.length &&
        presentedOrders.every((o, i) => o === expectedSuperseded[i]);

      if (existingDirect && exactMatch) {
        const redeemCode = deriveRedeemCode(secret, existingDirect.order_no, PRIMARY_BUNDLE_SKU);
        const oldOrderNos = cookieGrants.map((g) => g.orderNo);
        const entCookie = buildEntitlementCookieHeader(
          secret,
          {
            entId: existingDirect.id,
            albumSlug: existingDirect.album_slug,
            sku: existingDirect.sku,
            orderNo: existingDirect.order_no,
          },
          cookieGrants,
          oldOrderNos
        );
        return jsonRes(
          ctx,
          {
            ok: true,
            directClaimed: true,
            gatewayBypassed: true,
            idempotent: true,
            unlocked: true,
            orderNo: String(existingDirect.order_no),
            sku: PRIMARY_BUNDLE_SKU,
            albumSlug: PRIMARY_BUNDLE_SKU,
            albumSlugs: targetSlugs,
            redeemCode,
            amountCents: 0,
            creditCents: Number(existingDirect.amount_cents || 0),
            effectiveAmountCents: Number(existingDirect.amount_cents || 0),
            supersededOrderNos: oldOrderNos,
          },
          200,
          {
            'Set-Cookie': entCookie,
            'Cache-Control': 'private, no-store',
          }
        );
      }
    }
  }

  const quoteRes = computeUpgradeQuote(PRIMARY_BUNDLE_SKU, activeEntitlements);
  if (!quoteRes.ok) {
    return jsonRes(
      ctx,
      { ok: false, error: quoteRes.error, message: quoteRes.message },
      quoteRes.status,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  const quote = quoteRes.quote;
  if (!quote.directClaimEligible || quote.dueCents > 0) {
    return jsonRes(
      ctx,
      {
        ok: false,
        error: 'DIRECT_CLAIM_NOT_ELIGIBLE',
        paidCents: quote.paidCents,
        dueCents: quote.dueCents,
        message: `当前累计实付 ${quote.paidDisplay}，尚未达到六季通票 ${product.priceDisplay} 免支付直领门槛，需补差 ${quote.payableDisplay}`,
      },
      403,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  const sortedOrders = [...quote.supersededOrderNos].sort();
  const directOrderNo = `DIRECT-A6-${sha256Hex(sortedOrders.join(',')).slice(0, 12).toUpperCase()}`;
  const redeemCode = deriveRedeemCode(secret, directOrderNo, PRIMARY_BUNDLE_SKU);
  const redeemCodeHash = sha256Hex(redeemCode);
  const supersededJson = JSON.stringify(sortedOrders);

  const existingDirect = await db.get(
    'SELECT id, album_slug, sku, order_no, amount_cents FROM album_entitlements WHERE order_no = ?',
    [directOrderNo]
  );
  const wasAlreadyClaimed = Boolean(existingDirect);

  if (!wasAlreadyClaimed) {
    // Re-check atomic double-credit guard
    for (const oldOrderNo of sortedOrders) {
      const oldRow = await db.get(
        'SELECT order_no, superseded_by FROM album_entitlements WHERE order_no = ?',
        [oldOrderNo]
      );
      if (!oldRow || (oldRow.superseded_by && String(oldRow.superseded_by) !== directOrderNo)) {
        return jsonRes(
          ctx,
          {
            ok: false,
            error: 'UPGRADE_ALREADY_SUPERSEDED',
            message: '被抵扣的旧订单权益已被用于其他升级订单，不可二次抵扣',
          },
          409,
          { 'Cache-Control': 'private, no-store' }
        );
      }
    }

    const buyerSub = sanitizeUserSub(getHeader(ctx.req, 'x-visitor-sub'));
    await db.run(
      `INSERT OR IGNORE INTO payment_intents (
         order_no, album_slug, sku, expected_amount_cents, buyer_sub,
         claim_token_hash, fulfilled, redeem_code_hash, credit_cents, superseded_order_nos, delivered_at
       ) VALUES (?, ?, ?, '0', ?, ?, 1, ?, ?, ?, CURRENT_TIMESTAMP)`,
      [
        directOrderNo,
        PRIMARY_BUNDLE_SKU,
        PRIMARY_BUNDLE_SKU,
        buyerSub,
        sha256Hex(`direct-claim:${directOrderNo}`),
        redeemCodeHash,
        quote.paidCents,
        supersededJson,
      ]
    );

    await db.run(
      `INSERT OR IGNORE INTO album_entitlements (
         album_slug, sku, order_no, buyer_sub, redeem_code_hash, amount_cents, superseded_by
       ) VALUES (?, ?, ?, ?, ?, ?, NULL)`,
      [
        PRIMARY_BUNDLE_SKU,
        PRIMARY_BUNDLE_SKU,
        directOrderNo,
        buyerSub,
        redeemCodeHash,
        quote.paidCents,
      ]
    );

    for (const oldOrderNo of sortedOrders) {
      await db.run(
        `UPDATE album_entitlements
         SET superseded_by = ?
         WHERE order_no = ? AND (superseded_by IS NULL OR superseded_by = ?)`,
        [directOrderNo, oldOrderNo, directOrderNo]
      );
    }
  }

  const ent = await db.get(
    'SELECT id, album_slug, sku, order_no, amount_cents FROM album_entitlements WHERE order_no = ?',
    [directOrderNo]
  );
  if (!ent) {
    return jsonRes(ctx, { ok: false, error: 'ENTITLEMENT_WRITE_FAILED' }, 500);
  }

  const entCookie = buildEntitlementCookieHeader(
    secret,
    {
      entId: ent.id,
      albumSlug: ent.album_slug,
      sku: ent.sku,
      orderNo: ent.order_no,
    },
    cookieGrants,
    sortedOrders
  );

  return jsonRes(
    ctx,
    {
      ok: true,
      directClaimed: true,
      gatewayBypassed: true,
      idempotent: wasAlreadyClaimed,
      unlocked: true,
      orderNo: String(ent.order_no),
      sku: PRIMARY_BUNDLE_SKU,
      albumSlug: PRIMARY_BUNDLE_SKU,
      albumSlugs: targetSlugs,
      redeemCode,
      amountCents: 0,
      creditCents: quote.paidCents,
      effectiveAmountCents: quote.paidCents,
      supersededOrderNos: sortedOrders,
      noRefund: true,
    },
    200,
    {
      'Set-Cookie': entCookie,
      'Cache-Control': 'private, no-store',
    }
  );
}

function getRedeemRateKey(req) {
  const cfIp = getHeader(req, 'cf-connecting-ip').trim();
  const xff = getHeader(req, 'x-forwarded-for').split(',')[0].trim();
  const realIp = getHeader(req, 'x-real-ip').trim();
  return cfIp || xff || realIp || 'local-client';
}

function checkRedeemRateLimit(key) {
  const now = Date.now();
  const rec = redeemRateLimitMap.get(key);
  if (!rec || now >= rec.resetAt) {
    return { blocked: false, retryAfterSec: 0 };
  }
  if (rec.fails >= REDEEM_MAX_FAILS) {
    return { blocked: true, retryAfterSec: Math.max(1, Math.ceil((rec.resetAt - now) / 1000)) };
  }
  return { blocked: false, retryAfterSec: 0 };
}

function recordRedeemFailure(key) {
  const now = Date.now();
  const rec = redeemRateLimitMap.get(key);
  if (!rec || now >= rec.resetAt) {
    redeemRateLimitMap.set(key, { fails: 1, resetAt: now + REDEEM_WINDOW_MS });
  } else {
    rec.fails += 1;
  }
  if (redeemRateLimitMap.size > 500) {
    for (const [k, v] of redeemRateLimitMap.entries()) {
      if (now >= v.resetAt) redeemRateLimitMap.delete(k);
    }
  }
}

function clearRedeemFailure(key) {
  redeemRateLimitMap.delete(key);
}

function serveBinaryAudio(ctx, method, entry, { isPaid = false, cacheControl = null } = {}) {
  const total = entry.buf.length;
  const baseHeaders = {
    'content-type': entry.mime,
    'accept-ranges': 'bytes',
    'cache-control':
      cacheControl ||
      (isPaid ? 'private, no-store' : 'public, max-age=31536000, immutable'),
    'x-content-type-options': 'nosniff',
    etag: entry.etag,
  };

  if (!isPaid) {
    const inm = getHeader(ctx.req, 'if-none-match');
    if (inm && inm.trim() === entry.etag) {
      return makeBinaryRes(304, baseHeaders, Buffer.alloc(0));
    }
  }

  const rangeHeader = getHeader(ctx.req, 'range');
  if (rangeHeader) {
    const parsed = parseByteRange(rangeHeader, total);
    if (parsed && parsed.invalid) {
      return makeBinaryRes(
        416,
        { ...baseHeaders, 'content-range': `bytes */${total}` },
        Buffer.alloc(0)
      );
    }
    if (parsed) {
      const effectiveEnd = Math.min(parsed.end, parsed.start + MAX_AUDIO_STREAM_WINDOW_BYTES - 1);
      const chunk = entry.buf.subarray(parsed.start, effectiveEnd + 1);
      return makeBinaryRes(
        206,
        {
          ...baseHeaders,
          'content-range': `bytes ${parsed.start}-${effectiveEnd}/${total}`,
          'content-length': String(chunk.length),
        },
        method === 'HEAD' ? Buffer.alloc(0) : chunk
      );
    }
  }

  if (method !== 'HEAD' && total > MAX_AUDIO_STREAM_WINDOW_BYTES) {
    const end = Math.min(total - 1, MAX_AUDIO_STREAM_WINDOW_BYTES - 1);
    const chunk = entry.buf.subarray(0, end + 1);
    return makeBinaryRes(
      206,
      {
        ...baseHeaders,
        'content-range': `bytes 0-${end}/${total}`,
        'content-length': String(chunk.length),
      },
      chunk
    );
  }

  return makeBinaryRes(
    200,
    { ...baseHeaders, 'content-length': String(total) },
    method === 'HEAD' ? Buffer.alloc(0) : entry.buf
  );
}

async function handleAudioRoutes(ctx, db, method, pathname) {
  // POST /api/audio/upload (strictly gated by AUDIO_UPLOAD_TOKEN; supports chunkIndex/totalChunks + SHA-256 verification; writes binary BLOB directly)
  if (method === 'POST' && pathname === '/api/audio/upload') {
    if (!isUploadAuthorized(ctx)) {
      return jsonRes(ctx, { ok: false, error: 'Audio upload is disabled or unauthorized' }, 403);
    }

    const contentType = String(getHeader(ctx.req, 'content-type') || '');
    let trackId = '';
    let sha256 = '';
    let buf = null;
    let chunkIndex = 0;
    let totalChunks = 1;

    if (contentType.toLowerCase().includes('multipart/form-data')) {
      const rawBuf = await readRawBodyBuffer(ctx.req);
      const parsed = parseMultipartAudio(rawBuf, contentType);
      if (!parsed || !parsed.buf) {
        return jsonRes(ctx, { ok: false, error: 'Invalid multipart/form-data body' }, 400);
      }
      trackId = parsed.trackId;
      sha256 = parsed.sha256;
      buf = parsed.buf;
      chunkIndex = Math.max(0, Number.parseInt(String(parsed.fields?.chunkIndex ?? 0), 10) || 0);
      totalChunks = Math.max(1, Number.parseInt(String(parsed.fields?.totalChunks ?? 1), 10) || 1);
    } else {
      let body;
      try {
        body = await readJsonBody(ctx.req);
      } catch {
        return jsonRes(ctx, { ok: false, error: 'Invalid JSON body' }, 400);
      }
      trackId = String(body?.trackId || '').trim();
      const dataB64 = String(body?.dataB64 || '').trim();
      sha256 = clampString(body?.sha256, 64, '');
      buf = dataB64 ? Buffer.from(dataB64, 'base64') : Buffer.alloc(0);
      chunkIndex = Math.max(0, Number.parseInt(String(body?.chunkIndex ?? 0), 10) || 0);
      totalChunks = Math.max(1, Number.parseInt(String(body?.totalChunks ?? 1), 10) || 1);
    }

    if (!/^[a-z0-9-]{2,80}$/.test(trackId) || !buf || !buf.length) {
      return jsonRes(ctx, { ok: false, error: 'Invalid trackId or empty audio payload' }, 400);
    }
    if (chunkIndex >= totalChunks || totalChunks > 64) {
      return jsonRes(ctx, { ok: false, error: 'Invalid chunkIndex/totalChunks' }, 400);
    }

    let combined = buf;
    if (totalChunks > 1 && chunkIndex > 0) {
      const prevRow = await db.get('SELECT data_blob FROM radio_audio WHERE track_id = ?', [trackId]);
      const prevBuf = readBlobAsBuffer(prevRow?.data_blob);
      if (!prevRow || !prevBuf) {
        return jsonRes(ctx, { ok: false, error: 'Missing prior chunk for trackId' }, 409);
      }
      combined = Buffer.concat([prevBuf, buf]);
    }
    if (combined.length > MAX_RADIO_AUDIO_BYTES) {
      return jsonRes(ctx, { ok: false, error: 'Audio payload out of bounds (1B..12MiB)' }, 413);
    }

    const isFinalChunk = chunkIndex === totalChunks - 1;
    const computedSha = isFinalChunk ? createHash('sha256').update(combined).digest('hex') : 'uploading';
    if (isFinalChunk && sha256 && sha256.toLowerCase() !== computedSha) {
      return jsonRes(ctx, { ok: false, error: 'SHA-256 mismatch after chunk assembly' }, 400);
    }

    await db.run(
      `INSERT INTO radio_audio (track_id, mime, size_bytes, sha256, data_b64, data_blob, updated_at)
       VALUES (?, 'audio/mpeg', ?, ?, '', ?, CURRENT_TIMESTAMP)
       ON CONFLICT(track_id) DO UPDATE SET
         mime = excluded.mime,
         size_bytes = excluded.size_bytes,
         sha256 = excluded.sha256,
         data_b64 = '',
         data_blob = excluded.data_blob,
         updated_at = CURRENT_TIMESTAMP`,
      [trackId, combined.length, computedSha, combined]
    );
    getAudioCacheForDb(db).delete(`radio:${trackId}`);
    return jsonRes(
      ctx,
      {
        ok: true,
        trackId,
        chunkIndex,
        totalChunks,
        finalized: isFinalChunk,
        sizeBytes: combined.length,
        sha256: computedSha,
        storage: 'blob',
      },
      isFinalChunk ? 201 : 200
    );
  }

  // POST /api/audio/migrate-free-cleanup (strictly gated by AUDIO_UPLOAD_TOKEN; deletes migrated 36 radio_audio rows & VACUUMs)
  if (method === 'POST' && pathname === '/api/audio/migrate-free-cleanup') {
    if (!isUploadAuthorized(ctx)) {
      return jsonRes(ctx, { ok: false, error: 'Audio migration cleanup is disabled or unauthorized' }, 403);
    }

    const { quotaBytes } = getDbQuotaConfig(ctx);
    const beforePages = await getSqlitePageStats(db);
    const beforeRadio = await db.get(
      `SELECT COUNT(*) AS cnt,
              COALESCE(SUM(COALESCE(length(data_blob), size_bytes, 0)), 0) AS bytes
       FROM radio_audio`,
      []
    );
    const beforeAlbum = await db.get('SELECT COUNT(*) AS cnt FROM album_audio', []);

    const delRes = await db.run(
      `DELETE FROM radio_audio
       WHERE track_id LIKE 'note-%' OR track_id LIKE 'vol-%' OR track_id LIKE 'poem-%'`,
      []
    );
    const deletedRows = Number(delRes?.changes ?? delRes?.meta?.changes ?? 0);

    const radioCache = getAudioCacheForDb(db);
    for (const key of radioCache.keys()) {
      if (key.startsWith('radio:')) radioCache.delete(key);
    }

    let vacuumOk = false;
    let vacuumError = '';
    try {
      await db.exec('VACUUM;');
      vacuumOk = true;
    } catch (err) {
      vacuumError = String(err?.message || 'VACUUM failed');
    }

    const afterPages = await getSqlitePageStats(db);
    const afterRadio = await db.get(
      `SELECT COUNT(*) AS cnt,
              COALESCE(SUM(COALESCE(length(data_blob), size_bytes, 0)), 0) AS bytes
       FROM radio_audio`,
      []
    );
    const afterAlbum = await db.get('SELECT COUNT(*) AS cnt FROM album_audio', []);

    return jsonRes(ctx, {
      ok: true,
      deletedRows,
      vacuumOk,
      ...(vacuumError ? { vacuumError } : {}),
      quotaBytes,
      before: {
        dbSizeBytes: beforePages.dbSizeBytes,
        liveBytes: beforePages.liveBytes,
        radioAudioCount: Number(beforeRadio?.cnt || 0),
        radioAudioBytes: Number(beforeRadio?.bytes || 0),
        albumAudioCount: Number(beforeAlbum?.cnt || 0),
      },
      after: {
        dbSizeBytes: afterPages.dbSizeBytes,
        liveBytes: afterPages.liveBytes,
        usageRatio: quotaBytes > 0 ? Number((afterPages.dbSizeBytes / quotaBytes).toFixed(4)) : 0,
        radioAudioCount: Number(afterRadio?.cnt || 0),
        radioAudioBytes: Number(afterRadio?.bytes || 0),
        albumAudioCount: Number(afterAlbum?.cnt || 0),
      },
    });
  }

  // POST /api/audio/migrate-odd-cleanup (strictly gated by AUDIO_UPLOAD_TOKEN; dryRun or safe DELETE+VACUUM of ONLY S1+S2 odd 12 tracks)
  if (method === 'POST' && pathname === '/api/audio/migrate-odd-cleanup') {
    if (!isUploadAuthorized(ctx)) {
      return jsonRes(ctx, { ok: false, error: 'Odd audio migration cleanup is disabled or unauthorized' }, 403);
    }

    let body = {};
    try {
      body = await readJsonBody(ctx.req);
    } catch {
      body = {};
    }
    const qs = getQueryParams(ctx.req);
    const qsDryRun = String(qs.get('dryRun') || '').trim().toLowerCase();
    const dryRun =
      body?.dryRun === true ||
      String(body?.dryRun || '').trim().toLowerCase() === 'true' ||
      String(body?.dryRun || '').trim() === '1' ||
      qsDryRun === '1' ||
      qsDryRun === 'true';

    const placeholders = ODD_CLEANUP_WHITELIST.map(() => '?').join(', ');
    const { quotaBytes } = getDbQuotaConfig(ctx);
    const beforePages = await getSqlitePageStats(db);
    const matchedRows = await db.all(
      `SELECT ep_id, album_slug, is_paid, size_bytes
       FROM album_audio
       WHERE ep_id IN (${placeholders}) AND is_paid = 0
       ORDER BY ep_id ASC`,
      ODD_CLEANUP_WHITELIST
    );
    const matchedEpIds = matchedRows.map((r) => String(r.ep_id));
    const matchedBytes = matchedRows.reduce((sum, r) => sum + Number(r.size_bytes || 0), 0);
    const totalAlbumBefore = await db.get('SELECT COUNT(*) AS cnt FROM album_audio', []);
    const protectedCount = Math.max(0, Number(totalAlbumBefore?.cnt || 0) - matchedEpIds.length);

    if (dryRun) {
      return jsonRes(ctx, {
        ok: true,
        dryRun: true,
        whitelist: [...ODD_CLEANUP_WHITELIST],
        matchedCount: matchedEpIds.length,
        matchedEpIds,
        matchedBytes,
        protectedAlbumAudioCount: protectedCount,
        deletedRows: 0,
        vacuumExecuted: false,
        quotaBytes,
        before: {
          dbSizeBytes: beforePages.dbSizeBytes,
          liveBytes: beforePages.liveBytes,
          usageRatio: quotaBytes > 0 ? Number((beforePages.dbSizeBytes / quotaBytes).toFixed(4)) : 0,
          albumAudioCount: Number(totalAlbumBefore?.cnt || 0),
        },
      });
    }

    const delRes = await db.run(
      `DELETE FROM album_audio
       WHERE ep_id IN (${placeholders}) AND is_paid = 0`,
      ODD_CLEANUP_WHITELIST
    );
    const deletedRows = Number(delRes?.changes ?? delRes?.meta?.changes ?? 0);

    const albumCache = getAudioCacheForDb(db);
    for (const r of matchedRows) {
      albumCache.delete(`album:${r.album_slug}:${r.ep_id}`);
      albumCache.delete(`album:${r.ep_id}`);
    }

    let vacuumOk = false;
    let vacuumError = '';
    try {
      await db.exec('VACUUM;');
      vacuumOk = true;
    } catch (err) {
      vacuumError = String(err?.message || 'VACUUM failed');
    }

    const afterPages = await getSqlitePageStats(db);
    const totalAlbumAfter = await db.get(
      `SELECT COUNT(*) AS cnt,
              COALESCE(SUM(COALESCE(length(data_blob), size_bytes, 0)), 0) AS bytes
       FROM album_audio`,
      []
    );

    return jsonRes(ctx, {
      ok: true,
      dryRun: false,
      whitelist: [...ODD_CLEANUP_WHITELIST],
      deletedRows,
      deletedEpIds: matchedEpIds,
      deletedBytes: matchedBytes,
      protectedAlbumAudioCount: Number(totalAlbumAfter?.cnt || 0),
      vacuumExecuted: true,
      vacuumOk,
      ...(vacuumError ? { vacuumError } : {}),
      quotaBytes,
      before: {
        dbSizeBytes: beforePages.dbSizeBytes,
        liveBytes: beforePages.liveBytes,
        usageRatio: quotaBytes > 0 ? Number((beforePages.dbSizeBytes / quotaBytes).toFixed(4)) : 0,
        albumAudioCount: Number(totalAlbumBefore?.cnt || 0),
      },
      after: {
        dbSizeBytes: afterPages.dbSizeBytes,
        liveBytes: afterPages.liveBytes,
        usageRatio: quotaBytes > 0 ? Number((afterPages.dbSizeBytes / quotaBytes).toFixed(4)) : 0,
        albumAudioCount: Number(totalAlbumAfter?.cnt || 0),
        albumAudioBytes: Number(totalAlbumAfter?.bytes || 0),
      },
    });
  }

  // GET / HEAD /api/audio/:trackId(.mp3)
  if ((method === 'GET' || method === 'HEAD') && pathname.startsWith('/api/audio/')) {
    const rawId = pathname.slice('/api/audio/'.length).replace(/\.mp3$/i, '');
    if (!/^[a-z0-9-]{2,80}$/.test(rawId)) {
      return jsonRes(ctx, { ok: false, error: 'Invalid audio track id' }, 400);
    }
    const cacheKey = `radio:${rawId}`;
    let entry = getCachedAudio(db, cacheKey);
    if (!entry) {
      const row = await db.get(
        'SELECT mime, size_bytes, sha256, data_blob, data_b64 FROM radio_audio WHERE track_id = ?',
        [rawId]
      );
      if (!row) {
        if (isLegacyMediaFallbackEnabled(ctx)) {
          const mediaBaseUrl = getMediaBaseUrl(ctx);
          if (mediaBaseUrl && FREE_RADIO_WHITELIST_RE.test(rawId)) {
            return makeBinaryRes(
              302,
              {
                location: `${mediaBaseUrl}/radio-free/${rawId}.mp3`,
                'cache-control': 'public, max-age=300',
              },
              Buffer.alloc(0)
            );
          }
        }
        return jsonRes(ctx, { ok: false, error: 'Audio track not found' }, 404);
      }
      let buf = readBlobAsBuffer(row.data_blob);
      if (!buf && row.data_b64) {
        buf = Buffer.from(String(row.data_b64), 'base64');
      }
      if (!buf || !buf.length) {
        return jsonRes(ctx, { ok: false, error: 'Audio track not found' }, 404);
      }
      entry = {
        buf,
        mime: String(row.mime || 'audio/mpeg'),
        etag: row.sha256 ? `"${String(row.sha256).slice(0, 16)}"` : `"${rawId}-${buf.length}"`,
      };
      setCachedAudio(db, cacheKey, entry);
    }

    return serveBinaryAudio(ctx, method, entry, { isPaid: false });
  }

  return null;
}

function makeAdminRequiredRes(ctx) {
  return jsonRes(
    ctx,
    { ok: false, error: 'ADMIN_REQUIRED', message: '需要站长管理员会话权限' },
    403,
    { 'Cache-Control': 'private, no-store' }
  );
}

async function handleAuthRoutes(ctx, db, method, pathname) {
  // POST /api/auth/sso-exchange (server-side PKCE token exchange + owner whitelist check)
  if (method === 'POST' && pathname === '/api/auth/sso-exchange') {
    let body;
    try {
      body = await readJsonBody(ctx.req);
    } catch {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_JSON', message: 'Invalid JSON request body' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }
    const code = String(body?.code || '').trim();
    const codeVerifier = String(body?.code_verifier ?? body?.codeVerifier ?? '').trim();
    if (!code || !codeVerifier) {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_SSO_PARAMS', message: '缺少必填参数 code 或 code_verifier' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const tokenEndpoint = readEnvValue(ctx, 'SSO_TOKEN_ENDPOINT') || SSO_TOKEN_UPSTREAM_URL;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), SSO_FETCH_TIMEOUT_MS) : null;

    let upstreamRes;
    let upstreamData = {};
    try {
      upstreamRes = await fetch(tokenEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Origin: 'https://praxisforge.congjianai.com',
        },
        body: JSON.stringify({ code, code_verifier: codeVerifier }),
        signal: controller ? controller.signal : undefined,
      });
      try {
        upstreamData = await upstreamRes.json();
      } catch {
        upstreamData = {};
      }
    } catch (err) {
      return jsonRes(
        ctx,
        {
          ok: false,
          error: 'SSO_UPSTREAM_ERROR',
          message: `上游 SSO 换票请求失败: ${err?.message || 'network error'}`,
        },
        502,
        { 'Cache-Control': 'private, no-store' }
      );
    } finally {
      if (timer) clearTimeout(timer);
    }

    if (!upstreamRes.ok) {
      const passthroughStatus =
        upstreamRes.status === 400 || upstreamRes.status === 401 || upstreamRes.status === 403
          ? upstreamRes.status
          : 502;
      const parsedErr = extractUpstreamError(
        upstreamData,
        passthroughStatus === 502 ? 'SSO_UPSTREAM_ERROR' : 'SSO_EXCHANGE_FAILED',
        `SSO 换票失败 (HTTP ${upstreamRes.status})`
      );
      return jsonRes(
        ctx,
        {
          ok: false,
          error: passthroughStatus === 502 ? 'SSO_UPSTREAM_ERROR' : parsedErr.code,
          message: parsedErr.message,
        },
        passthroughStatus,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const token = String(upstreamData?.token || upstreamData?.access_token || '').trim();
    let user = extractSsoUserObject(upstreamData);

    if (!token) {
      return jsonRes(
        ctx,
        { ok: false, error: 'SSO_UPSTREAM_ERROR', message: '上游未返回有效访问令牌' },
        502,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    // Fallback: if token exchange response omitted user.sub, query official userinfo endpoint with token
    if (!String(user?.sub || '').trim()) {
      const infoRes = await fetchSsoUserInfo(ctx, token);
      if (infoRes.ok && infoRes.user) {
        user = infoRes.user;
      }
    }

    const ssoSub = String(user?.sub || '').trim();
    const isAdmin = Boolean(ssoSub && (await isAdminOwnerSubAsync(ctx, db, ssoSub)));
    if (isAdmin) {
      const secret = await getEntitlementSecret(ctx, db);
      const sv = await getAdminSessionVersion(db);
      const ttlSec = getAdminSessionTtlSec(ctx);
      const displayName = String(
        user?.displayName || user?.name || user?.nickname || user?.email || '站长'
      ).trim();
      const { cookieHeader, publicSession } = buildAdminSessionCookie(
        secret,
        {
          sv,
          authMethod: 'sso',
          sub: ssoSub,
          displayName,
          viewMode: 'admin',
        },
        ttlSec
      );
      return jsonRes(
        ctx,
        {
          ok: true,
          token,
          user,
          ssoSub,
          isAdmin: true,
          adminReason: 'matched',
          adminSession: publicSession,
        },
        200,
        {
          'Set-Cookie': cookieHeader,
          'Cache-Control': 'private, no-store',
        }
      );
    }

    return jsonRes(
      ctx,
      {
        ok: true,
        token,
        user,
        ssoSub,
        isAdmin: false,
        adminReason: ssoSub ? 'sub_not_in_allowlist' : 'missing_sub',
        adminSession: null,
      },
      200,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  // POST /api/auth/sso-verify (verify an already-held SSO Bearer token server-side via upstream userinfo)
  if (method === 'POST' && pathname === '/api/auth/sso-verify') {
    let body = {};
    try {
      body = (await readJsonBody(ctx.req)) || {};
    } catch {
      body = {};
    }
    const authHeader = getHeader(ctx.req, 'authorization');
    const bearerMatch = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    const token = String((bearerMatch && bearerMatch[1]) || body?.token || '').trim();
    if (!token) {
      return jsonRes(
        ctx,
        { ok: false, verified: false, error: 'MISSING_SSO_TOKEN', message: '未提供从简登录凭证 (Bearer token)' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const infoRes = await fetchSsoUserInfo(ctx, token);
    if (!infoRes.ok) {
      return jsonRes(
        ctx,
        {
          ok: false,
          verified: false,
          error: infoRes.error || 'SSO_TOKEN_INVALID',
          message: infoRes.message || '从简登录凭证无效或已过期，请重新登录从简账号',
        },
        infoRes.status || 401,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const ssoSub = infoRes.sub;
    const user = infoRes.user;
    const isAdmin = Boolean(ssoSub && (await isAdminOwnerSubAsync(ctx, db, ssoSub)));
    if (isAdmin) {
      const secret = await getEntitlementSecret(ctx, db);
      const sv = await getAdminSessionVersion(db);
      const ttlSec = getAdminSessionTtlSec(ctx);
      const displayName = String(
        user?.displayName || user?.name || user?.nickname || user?.email || '站长'
      ).trim();
      const { cookieHeader, publicSession } = buildAdminSessionCookie(
        secret,
        {
          sv,
          authMethod: 'sso',
          sub: ssoSub,
          displayName,
          viewMode: 'admin',
        },
        ttlSec
      );
      return jsonRes(
        ctx,
        {
          ok: true,
          verified: true,
          isAdmin: true,
          user,
          ssoSub,
          adminReason: 'matched',
          adminSession: publicSession,
        },
        200,
        {
          'Set-Cookie': cookieHeader,
          'Cache-Control': 'private, no-store',
        }
      );
    }

    return jsonRes(
      ctx,
      {
        ok: true,
        verified: true,
        isAdmin: false,
        user,
        ssoSub,
        adminReason: 'sub_not_in_allowlist',
        adminSession: null,
      },
      200,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  return null;
}

async function handleAdminRoutes(ctx, db, method, pathname) {
  // 1. POST /api/admin/login (salted scrypt/sha256 passcode login + 5 fails / 15m rate limit)
  if (method === 'POST' && pathname === '/api/admin/login') {
    const rateKey = getRedeemRateKey(ctx.req);
    const limitState = checkAdminLoginRateLimit(rateKey);
    if (limitState.blocked) {
      return jsonRes(
        ctx,
        {
          ok: false,
          error: 'ADMIN_RATE_LIMITED',
          retryAfterSec: limitState.retryAfterSec,
          message: `管理员登录失败次数过多，请 ${limitState.retryAfterSec} 秒后重试`,
        },
        429,
        {
          'Retry-After': String(limitState.retryAfterSec),
          'Cache-Control': 'private, no-store',
        }
      );
    }

    const configuredHash = readEnvValue(ctx, 'ADMIN_PASSCODE_HASH');
    if (!configuredHash) {
      return jsonRes(
        ctx,
        {
          ok: false,
          error: 'ADMIN_PASSCODE_NOT_CONFIGURED',
          message: '站点尚未配置管理员口令登录（ADMIN_PASSCODE_HASH）',
        },
        503,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    let body;
    try {
      body = await readJsonBody(ctx.req);
    } catch {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_JSON', message: 'Invalid JSON request body' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const passcode = typeof body?.passcode === 'string' ? body.passcode : '';
    if (!passcode || !verifyAdminPasscode(passcode, configuredHash)) {
      recordAdminLoginFailure(rateKey);
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_ADMIN_PASSCODE', message: '管理员口令错误，请重试' },
        401,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    clearAdminLoginFailure(rateKey);

    // Optional atomic SSO auto-binding: if passcode succeeded AND caller supplied a valid SSO token,
    // verify the token server-side via upstream userinfo and bind the verified sub into SQLite allowlist.
    let boundSsoSub = null;
    let bindSsoWarning = '';
    const bindSsoToken = typeof body?.bindSsoToken === 'string' ? body.bindSsoToken.trim() : '';
    const replaceEnvSubs = body?.replaceEnvSubs === true;
    if (bindSsoToken) {
      const infoRes = await fetchSsoUserInfo(ctx, bindSsoToken);
      if (infoRes.ok && infoRes.sub) {
        const existingDbSubs = await getStoredAdminOwnerSubs(db);
        const nextSubs = existingDbSubs.includes(infoRes.sub)
          ? existingDbSubs
          : [...existingDbSubs, infoRes.sub];
        await saveStoredAdminOwnerSubs(db, nextSubs, 'owner:passcode-bind');
        if (replaceEnvSubs) {
          await setSiteSetting(db, ADMIN_OWNER_IGNORE_ENV_KEY, '1', 'owner:passcode-bind');
        }
        boundSsoSub = infoRes.sub;
      } else {
        bindSsoWarning = infoRes.message || '从简 SSO 凭证已过期，口令已登录成功，请重新登录后在管理台一键绑定';
      }
    }

    const secret = await getEntitlementSecret(ctx, db);
    const sv = await getAdminSessionVersion(db);
    const ttlSec = getAdminSessionTtlSec(ctx);
    const { cookieHeader, publicSession } = buildAdminSessionCookie(
      secret,
      {
        sv,
        authMethod: 'passcode',
        sub: boundSsoSub || 'owner:passcode',
        displayName: '站长（口令）',
        viewMode: 'admin',
      },
      ttlSec
    );
    return jsonRes(
      ctx,
      {
        ok: true,
        isAdmin: true,
        viewMode: 'admin',
        effectiveAdminAccess: true,
        session: publicSession,
        boundSsoSub,
        bindSsoWarning: bindSsoWarning || undefined,
      },
      200,
      {
        'Set-Cookie': cookieHeader,
        'Cache-Control': 'private, no-store',
      }
    );
  }

  // 2. GET /api/admin/session (ALWAYS HTTP 200 so normal visitors get zero console 401/403 noise)
  if (method === 'GET' && pathname === '/api/admin/session') {
    const adminCtx = await resolveAdminContext(ctx, db);
    const passcodeLoginEnabled = Boolean(readEnvValue(ctx, 'ADMIN_PASSCODE_HASH'));
    return jsonRes(
      ctx,
      {
        ok: true,
        isAdmin: adminCtx.isAdmin,
        viewMode: adminCtx.viewMode,
        effectiveAdminAccess: adminCtx.effectiveAdminAccess,
        session: adminCtx.session,
        passcodeLoginEnabled,
      },
      200,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  // 3. POST /api/admin/view-mode (toggle admin <-> visitor preview mode; requires valid pf_admin_session)
  if (method === 'POST' && pathname === '/api/admin/view-mode') {
    const adminCtx = await resolveAdminContext(ctx, db);
    if (!adminCtx.isAdmin) {
      return makeAdminRequiredRes(ctx);
    }

    let body;
    try {
      body = await readJsonBody(ctx.req);
    } catch {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_JSON', message: 'Invalid JSON request body' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const mode = String(body?.mode || '').trim();
    if (mode !== 'admin' && mode !== 'visitor') {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_VIEW_MODE', message: 'mode 必须为 admin 或 visitor' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const secret = await getEntitlementSecret(ctx, db);
    const sv = await getAdminSessionVersion(db);
    const ttlSec = getAdminSessionTtlSec(ctx);
    const { cookieHeader, publicSession } = buildAdminSessionCookie(
      secret,
      {
        sv,
        authMethod: adminCtx.session.authMethod,
        sub: adminCtx.session.sub,
        displayName: adminCtx.session.displayName,
        viewMode: mode,
      },
      ttlSec
    );

    return jsonRes(
      ctx,
      {
        ok: true,
        isAdmin: true,
        viewMode: mode,
        effectiveAdminAccess: mode === 'admin',
        session: publicSession,
      },
      200,
      {
        'Set-Cookie': cookieHeader,
        'Cache-Control': 'private, no-store',
      }
    );
  }

  // 4. POST /api/admin/logout
  if (method === 'POST' && pathname === '/api/admin/logout') {
    return jsonRes(
      ctx,
      {
        ok: true,
        isAdmin: false,
        viewMode: 'visitor',
        effectiveAdminAccess: false,
        session: null,
      },
      200,
      {
        'Set-Cookie': buildClearAdminSessionCookie(),
        'Cache-Control': 'private, no-store',
      }
    );
  }

  // 5. GET /api/admin/overview (requires valid pf_admin_session; accessible in BOTH admin and visitor preview modes!)
  if (method === 'GET' && pathname === '/api/admin/overview') {
    const adminCtx = await resolveAdminContext(ctx, db);
    if (!adminCtx.isAdmin) {
      return makeAdminRequiredRes(ctx);
    }

    const dbMetrics = await collectDbHealthMetrics(ctx, db);
    const promoOverrides = await getPromoOverridesMap(db);

    const radioAgg = await db.get(
      `SELECT COUNT(*) AS cnt, COALESCE(SUM(COALESCE(length(data_blob), size_bytes, 0)), 0) AS bytes
       FROM radio_audio
       WHERE track_id NOT LIKE '%-teaser'`,
      []
    );
    const teaserAgg = await db.get(
      `SELECT COUNT(*) AS cnt, COALESCE(SUM(COALESCE(length(data_blob), size_bytes, 0)), 0) AS bytes
       FROM radio_audio
       WHERE track_id LIKE '%-teaser'`,
      []
    );
    const albumSlugRows = await db.all(
      `SELECT album_slug, COUNT(*) AS cnt, COALESCE(SUM(COALESCE(length(data_blob), size_bytes, 0)), 0) AS bytes
       FROM album_audio
       GROUP BY album_slug`,
      []
    );
    const albumAudioBySlug = Object.fromEntries(REGISTERED_ALBUM_SLUGS.map((s) => [s, 0]));
    let albumAudioCount = 0;
    let albumAudioBytes = 0;
    for (const r of albumSlugRows || []) {
      const s = String(r?.album_slug || '');
      const cnt = Number(r?.cnt || 0);
      const bytes = Number(r?.bytes || 0);
      if (s) albumAudioBySlug[s] = cnt;
      albumAudioCount += cnt;
      albumAudioBytes += bytes;
    }
    const radioAudioCount = Number(radioAgg?.cnt || 0);
    const radioAudioBytes = Number(radioAgg?.bytes || 0);
    const seasons = await buildAdminSeasonsSummary(ctx, db, promoOverrides, albumAudioBySlug);

    const intentsAgg = await db.get(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN fulfilled = 1 THEN 1 ELSE 0 END) AS fulfilled
       FROM payment_intents`,
      []
    );
    const entsAgg = await db.get(
      `SELECT
         SUM(CASE WHEN superseded_by IS NULL THEN 1 ELSE 0 END) AS active_cnt,
         SUM(CASE WHEN order_no LIKE 'ADMIN-GIFT-%' AND superseded_by IS NULL THEN 1 ELSE 0 END) AS gift_cnt
       FROM album_entitlements`,
      []
    );

    const recentIntentRows = await db.all(
      `SELECT order_no, album_slug, sku, expected_amount_cents, buyer_sub, fulfilled, credit_cents, created_at, delivered_at
       FROM payment_intents
       ORDER BY created_at DESC
       LIMIT 25`,
      []
    );
    const recentEntitlementRows = await db.all(
      `SELECT id, album_slug, sku, order_no, buyer_sub, amount_cents, superseded_by, created_at
       FROM album_entitlements
       ORDER BY id DESC
       LIMIT 30`,
      []
    );

    const radioAudience = await collectAdminRadioAudience(db);

    let platformOrders = { available: false, items: [], note: '当前运行环境仅提供本地 SQLite 账本视图' };
    if (typeof ctx?.pay?.listOrders === 'function') {
      try {
        const res = await ctx.pay.listOrders({ limit: 25 });
        const items = Array.isArray(res?.orders) ? res.orders : Array.isArray(res) ? res : [];
        platformOrders = { available: true, items, note: '' };
      } catch (err) {
        platformOrders = {
          available: false,
          items: [],
          note: `平台订单接口暂不可用: ${err?.message || 'unknown'}`,
        };
      }
    }

    return jsonRes(
      ctx,
      {
        ok: true,
        version: SERVICE_VERSION,
        storageMode: STORAGE_MODE,
        adminSession: adminCtx.session,
        db: {
          dbSizeBytes: dbMetrics.dbSizeBytes,
          liveBytes: dbMetrics.liveBytes,
          freelistBytes: dbMetrics.freelistBytes,
          quotaBytes: dbMetrics.quotaBytes,
          usageRatio: dbMetrics.usageRatio,
          writeGuardActive: dbMetrics.writeGuardActive,
        },
        media: {
          staticMaoxuanCount: STATIC_MAOXUAN_COUNT,
          staticDeepOriginCount: STATIC_DEEP_ORIGIN_COUNT,
          staticTeaserCount: STATIC_TEASER_COUNT,
          dbTeaserCount: Number(teaserAgg?.cnt || 0),
          dbTeaserBytes: Number(teaserAgg?.bytes || 0),
          radioAudioCount,
          radioAudioBytes,
          albumAudioCount,
          albumAudioBytes,
          albumAudioBySlug,
          expectedRadioTracks: 90,
          expectedDeepOriginTracks: 2,
          expectedAlbumAudioCount: REGISTERED_ALBUM_SLUGS.length * 12,
          expectedTotalTracks: 90 + REGISTERED_ALBUM_SLUGS.length * 12,
          seasonCount: REGISTERED_ALBUM_SLUGS.length,
          totalPlayableTracks: STATIC_MAOXUAN_COUNT + radioAudioCount + albumAudioCount,
          legacyFallbackActive: isLegacyMediaFallbackEnabled(ctx),
        },
        seasons,
        stats: {
          userStates: Number(dbMetrics.tables.user_states?.rows || 0),
          researchNotes: Number(dbMetrics.tables.research_notes?.rows || 0),
          aiUsageLogs: Number(dbMetrics.tables.ai_usage_logs?.rows || 0),
          fpEvents: Number(dbMetrics.tables.fp_events?.rows || 0),
          paymentIntentsTotal: Number(intentsAgg?.total || 0),
          paymentIntentsFulfilled: Number(intentsAgg?.fulfilled || 0),
          entitlementsActive: Number(entsAgg?.active_cnt || 0),
          entitlementsGift: Number(entsAgg?.gift_cnt || 0),
        },
        recentIntents: (recentIntentRows || []).map((r) => ({
          orderNo: String(r.order_no || ''),
          albumSlug: String(r.album_slug || ''),
          sku: String(r.sku || ''),
          expectedAmountCents: String(r.expected_amount_cents ?? '0'),
          buyerSub: r.buyer_sub ? String(r.buyer_sub) : null,
          fulfilled: Boolean(r.fulfilled),
          creditCents: Number(r.credit_cents || 0),
          createdAt: String(r.created_at || ''),
          deliveredAt: r.delivered_at ? String(r.delivered_at) : null,
        })),
        recentEntitlements: (recentEntitlementRows || []).map((r) => ({
          id: Number(r.id),
          albumSlug: String(r.album_slug || ''),
          sku: String(r.sku || ''),
          orderNo: String(r.order_no || ''),
          buyerSub: r.buyer_sub ? String(r.buyer_sub) : null,
          amountCents: Number(r.amount_cents || 0),
          isGift: String(r.order_no || '').startsWith('ADMIN-GIFT-'),
          revoked: String(r.superseded_by || '') === ADMIN_REVOKED_MARKER,
          supersededBy: r.superseded_by ? String(r.superseded_by) : null,
          createdAt: String(r.created_at || ''),
        })),
        platformOrders,
        radioAudience,
        ssoOwners: await getAdminOwnerSubsState(ctx, db),
      },
      200,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  // 6. POST /api/admin/promo (runtime promo-free override in site_settings)
  if (method === 'POST' && pathname === '/api/admin/promo') {
    const adminCtx = await resolveAdminContext(ctx, db);
    if (!adminCtx.isAdmin) {
      return makeAdminRequiredRes(ctx);
    }

    let body;
    try {
      body = await readJsonBody(ctx.req);
    } catch {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_JSON', message: 'Invalid JSON request body' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const albumSlug = String(body?.albumSlug || '').trim();
    const mode = String(body?.mode || '').trim();
    if (albumSlug !== 'all' && !ALBUM_SPECS_BY_SLUG[albumSlug]) {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_ALBUM_SLUG', message: '无效的 albumSlug（支持 6 季 slug 或 all）' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }
    if (mode !== 'free' && mode !== 'paid' && mode !== 'env-default') {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_PROMO_MODE', message: 'mode 必须为 free、paid 或 env-default' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const updatedSlugs = albumSlug === 'all' ? [...REGISTERED_ALBUM_SLUGS] : [albumSlug];
    const updatedBy = adminCtx.session?.sub || 'owner';
    for (const slug of updatedSlugs) {
      const key = `promo_free:${slug}`;
      if (mode === 'free') {
        await setSiteSetting(db, key, '1', updatedBy);
      } else if (mode === 'paid') {
        await setSiteSetting(db, key, '0', updatedBy);
      } else {
        await deleteSiteSetting(db, key);
      }
    }

    const seasons = await buildAdminSeasonsSummary(ctx, db);
    return jsonRes(
      ctx,
      {
        ok: true,
        updatedSlugs,
        seasons,
      },
      200,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  // 7. POST /api/admin/gift-code (issue canonical gift activation code with amount_cents=0 anti-arbitrage)
  if (method === 'POST' && pathname === '/api/admin/gift-code') {
    const adminCtx = await resolveAdminContext(ctx, db);
    if (!adminCtx.isAdmin) {
      return makeAdminRequiredRes(ctx);
    }

    let body;
    try {
      body = await readJsonBody(ctx.req);
    } catch {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_JSON', message: 'Invalid JSON request body' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const sku = String(body?.sku || '').trim();
    const product = ALBUM_CATALOG[sku];
    if (!product || product.retired || !ACTIVE_SHELF_SKUS.includes(sku)) {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_SKU', message: '无效的在售专栏 SKU' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const note = clampString(body?.note, 80, 'admin-gift');
    const secret = await getEntitlementSecret(ctx, db);
    if (!secret) {
      return jsonRes(ctx, { ok: false, error: 'SECRET_UNAVAILABLE' }, 500, {
        'Cache-Control': 'private, no-store',
      });
    }

    const orderNo = `ADMIN-GIFT-${Date.now().toString(36).toUpperCase()}-${randomBytes(4)
      .toString('hex')
      .toUpperCase()}`;
    const code = deriveRedeemCode(secret, orderNo, sku);
    const codeHash = sha256Hex(code);
    const buyerSub = `gift:${note}`;

    await db.run(
      `INSERT INTO album_entitlements (
         album_slug, sku, order_no, buyer_sub, redeem_code_hash, amount_cents, superseded_by
       ) VALUES (?, ?, ?, ?, ?, 0, NULL)`,
      [product.albumSlug, product.sku, orderNo, buyerSub, codeHash]
    );

    const inserted = await db.get(
      'SELECT created_at FROM album_entitlements WHERE order_no = ?',
      [orderNo]
    );

    return jsonRes(
      ctx,
      {
        ok: true,
        code,
        sku: product.sku,
        albumSlug: product.albumSlug,
        albumSlugs: [...product.albumSlugs],
        orderNo,
        note,
        createdAt: String(inserted?.created_at || new Date().toISOString()),
      },
      201,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  // 8. POST /api/admin/entitlements/revoke (strictly allows ONLY ADMIN-GIFT-* revocation; refuses paid orders)
  if (method === 'POST' && pathname === '/api/admin/entitlements/revoke') {
    const adminCtx = await resolveAdminContext(ctx, db);
    if (!adminCtx.isAdmin) {
      return makeAdminRequiredRes(ctx);
    }

    let body;
    try {
      body = await readJsonBody(ctx.req);
    } catch {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_JSON', message: 'Invalid JSON request body' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const orderNo = String(body?.orderNo || '').trim();
    if (!orderNo) {
      return jsonRes(
        ctx,
        { ok: false, error: 'ORDER_NO_REQUIRED', message: '缺少 orderNo' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    if (!orderNo.startsWith('ADMIN-GIFT-')) {
      return jsonRes(
        ctx,
        {
          ok: false,
          error: 'CANNOT_REVOKE_PAID_ORDER',
          message: '安全策略禁止作废实付订单权益，仅允许作废 ADMIN-GIFT- 开头的赠礼权益',
        },
        403,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const existing = await db.get(
      'SELECT id, order_no FROM album_entitlements WHERE order_no = ?',
      [orderNo]
    );
    if (!existing) {
      return jsonRes(
        ctx,
        { ok: false, error: 'ENTITLEMENT_NOT_FOUND', message: '未找到对应的赠礼权益记录' },
        404,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    await db.run(
      'UPDATE album_entitlements SET superseded_by = ? WHERE order_no = ?',
      [ADMIN_REVOKED_MARKER, orderNo]
    );

    return jsonRes(
      ctx,
      { ok: true, orderNo, revoked: true },
      200,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  // 9. POST /api/admin/maintenance (requires valid pf_admin_session; runs DB cleanup + VACUUM)
  if (method === 'POST' && pathname === '/api/admin/maintenance') {
    const adminCtx = await resolveAdminContext(ctx, db);
    if (!adminCtx.isAdmin) {
      return makeAdminRequiredRes(ctx);
    }

    const maintenance = await runDbMaintenance(db, { vacuum: true });
    const dbMetrics = await collectDbHealthMetrics(ctx, db);
    return jsonRes(
      ctx,
      {
        ok: true,
        maintenance,
        db: dbMetrics,
      },
      200,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  // 10. POST /api/admin/sso-owners (authenticated admin manages verified SSO owner allowlist in SQLite)
  if (method === 'POST' && pathname === '/api/admin/sso-owners') {
    const adminCtx = await resolveAdminContext(ctx, db);
    if (!adminCtx.isAdmin) {
      return makeAdminRequiredRes(ctx);
    }

    let body;
    try {
      body = await readJsonBody(ctx.req);
    } catch {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_JSON', message: 'Invalid JSON request body' },
        400,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const action = String(body?.action || '').trim();
    const actor = String(adminCtx.session?.sub || 'owner');

    if (action === 'bind_token') {
      const token = String(body?.token || '').trim();
      if (!token) {
        return jsonRes(
          ctx,
          { ok: false, error: 'MISSING_SSO_TOKEN', message: '缺少当前从简账号的访问令牌' },
          400,
          { 'Cache-Control': 'private, no-store' }
        );
      }
      const infoRes = await fetchSsoUserInfo(ctx, token);
      if (!infoRes.ok || !infoRes.sub) {
        return jsonRes(
          ctx,
          {
            ok: false,
            error: infoRes.error || 'SSO_TOKEN_INVALID',
            message: infoRes.message || '从简账号凭证无效或已过期，请先重新登录从简 SSO 后再绑定',
          },
          infoRes.status || 401,
          { 'Cache-Control': 'private, no-store' }
        );
      }
      const existing = await getStoredAdminOwnerSubs(db);
      const next = existing.includes(infoRes.sub) ? existing : [...existing, infoRes.sub];
      await saveStoredAdminOwnerSubs(db, next, actor);
      if (body?.replaceEnvSubs === true) {
        await setSiteSetting(db, ADMIN_OWNER_IGNORE_ENV_KEY, '1', actor);
      }
      const ssoOwners = await getAdminOwnerSubsState(ctx, db);
      return jsonRes(
        ctx,
        { ok: true, boundSub: infoRes.sub, user: infoRes.user, ssoOwners },
        200,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    if (action === 'remove_sub') {
      const targetSub = String(body?.sub || '').trim();
      if (!targetSub) {
        return jsonRes(
          ctx,
          { ok: false, error: 'INVALID_SUB', message: '缺少要移除的 sub' },
          400,
          { 'Cache-Control': 'private, no-store' }
        );
      }
      const existing = await getStoredAdminOwnerSubs(db);
      const next = existing.filter((s) => s !== targetSub);
      await saveStoredAdminOwnerSubs(db, next, actor);
      if (next.length === 0) {
        await deleteSiteSetting(db, ADMIN_OWNER_IGNORE_ENV_KEY);
      }
      const ssoOwners = await getAdminOwnerSubsState(ctx, db);
      return jsonRes(ctx, { ok: true, removedSub: targetSub, ssoOwners }, 200, {
        'Cache-Control': 'private, no-store',
      });
    }

    if (action === 'set_ignore_env') {
      const ignoreEnv = body?.ignoreEnv === true;
      const existing = await getStoredAdminOwnerSubs(db);
      if (ignoreEnv && existing.length === 0) {
        return jsonRes(
          ctx,
          {
            ok: false,
            error: 'REQUIRE_DB_SUB_FIRST',
            message: '请先绑定至少一个已核验的从简账号，再停用环境变量默认白名单',
          },
          400,
          { 'Cache-Control': 'private, no-store' }
        );
      }
      if (ignoreEnv) {
        await setSiteSetting(db, ADMIN_OWNER_IGNORE_ENV_KEY, '1', actor);
      } else {
        await deleteSiteSetting(db, ADMIN_OWNER_IGNORE_ENV_KEY);
      }
      const ssoOwners = await getAdminOwnerSubsState(ctx, db);
      return jsonRes(ctx, { ok: true, ssoOwners }, 200, { 'Cache-Control': 'private, no-store' });
    }

    return jsonRes(
      ctx,
      { ok: false, error: 'INVALID_ACTION', message: '不支持的 action（支持 bind_token / remove_sub / set_ignore_env）' },
      400,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  // POST /api/admin/db-migrate-v21 (protected by AUDIO_UPLOAD_TOKEN)
  if (method === 'POST' && pathname === '/api/admin/db-migrate-v21') {
    if (!isUploadAuthorized(ctx)) {
      return jsonRes(ctx, { ok: false, error: 'Admin migration unauthorized' }, 403);
    }

    // 1. Delete the 48 free tracks migrated to static /audio-free/ (mx-*, hist-*, ws-*)
    const delRes = await db.run(
      `DELETE FROM radio_audio
       WHERE track_id LIKE 'mx-%' OR track_id LIKE 'hist-%' OR track_id LIKE 'ws-%'`,
      []
    );
    const deletedStaticTracks = Number(delRes?.changes ?? delRes?.meta?.changes ?? 0);

    // 2. Convert remaining notes/volumes rows from data_b64 TEXT to binary data_blob BLOB
    const pendingRows = await db.all(
      `SELECT track_id, data_b64
       FROM radio_audio
       WHERE (data_blob IS NULL OR length(data_blob) = 0)
         AND data_b64 IS NOT NULL
         AND length(data_b64) > 0`,
      []
    );
    let convertedToBlob = 0;
    for (const r of pendingRows) {
      const b64 = String(r.data_b64 || '').trim();
      if (!b64) continue;
      const bin = Buffer.from(b64, 'base64');
      if (!bin.length) continue;
      await db.run(
        `UPDATE radio_audio
         SET data_blob = ?, data_b64 = '', size_bytes = ?, updated_at = CURRENT_TIMESTAMP
         WHERE track_id = ?`,
        [bin, bin.length, r.track_id]
      );
      convertedToBlob += 1;
    }

    // Clear residual data_b64 on rows that already have data_blob populated
    await db.run(
      `UPDATE radio_audio
       SET data_b64 = ''
       WHERE data_blob IS NOT NULL AND length(data_blob) > 0 AND length(data_b64) > 0`,
      []
    );

    getAudioCacheForDb(db).clear();

    // 3. VACUUM to reclaim freed pages
    let vacuumOk = false;
    let vacuumError = '';
    try {
      await db.exec('VACUUM;');
      vacuumOk = true;
    } catch (err) {
      vacuumError = String(err?.message || 'VACUUM failed');
    }

    const remRow = await db.get('SELECT COUNT(*) AS cnt FROM radio_audio', []);
    const albRow = await db.get('SELECT COUNT(*) AS cnt FROM album_audio', []);

    return jsonRes(ctx, {
      ok: true,
      deletedStaticTracks,
      convertedToBlob,
      remainingRadioTracks: Number(remRow?.cnt || 0),
      albumAudioCount: Number(albRow?.cnt || 0),
      vacuumOk,
      ...(vacuumError ? { vacuumError } : {}),
    });
  }

  return null;
}

async function buildAlbumStatusPayload(ctx, db, slug, upgradeContext = null) {
  const albumDef = ALBUM_SPECS_BY_SLUG[slug];
  if (!albumDef) return null;

  const promoOverrides = upgradeContext?.promoOverrides || (await getPromoOverridesMap(db));
  const adminCtx = upgradeContext?.adminCtx || (await resolveAdminContext(ctx, db));
  const promoFree = await isAlbumPromoFreeAsync(ctx, db, slug, promoOverrides);
  const promoNotice = getAlbumPromoNotice(ctx, slug);
  const authResult = await verifyAlbumEntitlement(ctx, db, slug);
  const effectiveUnlocked = adminCtx.bypassActive || promoFree || authResult.unlocked;
  const unlockSource = adminCtx.bypassActive
    ? 'admin'
    : promoFree
      ? 'promo'
      : authResult.unlocked
        ? 'entitlement'
        : 'none';
  const audioRows = await db.all(
    'SELECT ep_id, is_paid, size_bytes, updated_at FROM album_audio WHERE album_slug = ?',
    [slug]
  );
  const readyMap = new Map(audioRows.map((r) => [String(r.ep_id), r]));
  const product = albumDef.product;
  const legacyFallback = isLegacyMediaFallbackEnabled(ctx);
  const mediaBaseUrl = getMediaBaseUrl(ctx);
  const media2BaseUrl = getMedia2BaseUrl(ctx);
  const media3BaseUrl = getMedia3BaseUrl(ctx);
  const migratedOddSet = getActiveMedia2OddEpIds(ctx);
  const migratedMedia3OddSet = getActiveMedia3OddEpIds(ctx);

  const episodes = albumDef.episodes.map((spec) => {
    const row = readyMap.get(spec.epId);
    const isMedia3Migrated =
      !row && legacyFallback && !spec.isPaid && Boolean(media3BaseUrl) && migratedMedia3OddSet.has(spec.epId);
    const isMedia2Migrated =
      !row &&
      !isMedia3Migrated &&
      legacyFallback &&
      !spec.isPaid &&
      Boolean(media2BaseUrl) &&
      migratedOddSet.has(spec.epId);
    const isStaticMigrated = isMedia3Migrated || isMedia2Migrated;
    const audioReady = Boolean(row) || isStaticMigrated;
    const audioSource = row ? 'db' : isStaticMigrated ? 'static' : 'skeleton';
    const staticAudioUrl = isMedia3Migrated
      ? `${media3BaseUrl}/albums-free/${slug}/${spec.epId}.mp3`
      : isMedia2Migrated
        ? `${media2BaseUrl}/albums-free/${slug}/${spec.epId}.mp3`
        : null;
    const audioUrl = `/api/albums/${slug}/episodes/${spec.epId}/audio`;
    const teaserUrl = spec.teaserUrl
      ? mediaBaseUrl && spec.teaserUrl.startsWith('/radio-free/')
        ? `${mediaBaseUrl}${spec.teaserUrl}`
        : spec.teaserUrl
      : null;
    const canPlayFull = !spec.isPaid || effectiveUnlocked;
    return {
      ep: spec.ep,
      epId: spec.epId,
      free: !spec.isPaid,
      isPaid: spec.isPaid,
      locked: spec.isPaid && !effectiveUnlocked,
      audioReady,
      audioSource,
      staticAudioUrl,
      sizeBytes: row ? Number(row.size_bytes || 0) : 0,
      audioUrl,
      teaserUrl,
      playableUrl: canPlayFull ? audioUrl : teaserUrl,
    };
  });

  const readyEpIds = episodes.filter((e) => e.audioReady).map((e) => e.epId);
  const dbUploadedEpIds = episodes.filter((e) => e.audioSource === 'db').map((e) => e.epId);
  const lockedCount = episodes.filter((e) => e.locked).length;
  const fullPlayableCount = episodes.filter((e) => !e.locked).length;
  const bundles = buildAllBundlesPayload();
  const primaryBundle = bundles[PRIMARY_BUNDLE_SKU];

  let upgradeQuotes = upgradeContext?.upgradeQuotes;
  let ownedSlugSet = upgradeContext?.ownedSlugSet;
  if (!upgradeQuotes || !ownedSlugSet) {
    const { secret, activeEntitlements } = await getActiveUpgradeEntitlements(ctx, db);
    upgradeQuotes = buildAllUpgradeQuotes(secret, activeEntitlements);
    ownedSlugSet = new Set();
    for (const ent of activeEntitlements) {
      for (const s of ent.albumSlugs) ownedSlugSet.add(s);
    }
    if (authResult.entitlement?.albumSlugs) {
      for (const s of authResult.entitlement.albumSlugs) ownedSlugSet.add(s);
    }
  }
  const pricingTable = buildFiveSkuPricingTable(ctx, ownedSlugSet, upgradeQuotes, promoOverrides);

  return {
    ok: true,
    version: SERVICE_VERSION,
    storageMode: STORAGE_MODE,
    legacyMediaFallback: legacyFallback,
    adminContext: {
      isAdmin: adminCtx.isAdmin,
      viewMode: adminCtx.viewMode,
      bypassActive: adminCtx.bypassActive,
    },
    season: albumDef.season,
    channel: albumDef.channel,
    mediaBaseUrl,
    media2BaseUrl,
    media3BaseUrl,
    promoFree,
    promoNotice,
    promoBadge: promoFree ? '创刊限时全免' : null,
    promoLabel: promoFree
      ? `创刊冷启动 · 《${albumDef.title}》全辑 ${albumDef.episodes.length} 讲限时免费开放（原价 ${product.originalPriceDisplay}）`
      : null,
    album: {
      slug: albumDef.slug,
      sku: product.sku,
      season: albumDef.season,
      channel: albumDef.channel,
      title: albumDef.title,
      pillarTag: albumDef.pillarTag,
      subtitle: product.subtitle,
      amountCents: product.amountCents,
      priceDisplay: product.priceDisplay,
      originalPriceDisplay: product.originalPriceDisplay,
    },
    bundle: primaryBundle,
    bundles,
    pricingTable,
    retiredSkus: [...RETIRED_SKUS],
    upgradeQuotes,
    unlocked: effectiveUnlocked,
    unlockSource,
    lockedCount,
    fullPlayableCount,
    entitlement: authResult.unlocked
      ? {
          sku: authResult.entitlement.sku,
          orderNo: authResult.entitlement.orderNo,
          albumSlug: authResult.entitlement.albumSlug,
          albumSlugs: authResult.entitlement.albumSlugs,
        }
      : null,
    audioReadyCount: readyEpIds.length,
    uploadedAudioCount: dbUploadedEpIds.length,
    uploadedEpIds: dbUploadedEpIds,
    readyEpIds,
    totalEpisodes: albumDef.episodes.length,
    episodes,
  };
}

async function handleAlbumRoutes(ctx, db, method, pathname) {
  // 0. GET /api/albums (5-season summary, 6-SKU pricing table, audio readiness, adminContext & live dynamic upgrade quotes)
  if (method === 'GET' && pathname === '/api/albums') {
    const adminCtx = await resolveAdminContext(ctx, db);
    const promoOverrides = await getPromoOverridesMap(db);
    const { secret, activeEntitlements } = await getActiveUpgradeEntitlements(ctx, db);
    const upgradeQuotes = buildAllUpgradeQuotes(secret, activeEntitlements);
    const ownedSlugSet = new Set();
    for (const ent of activeEntitlements) {
      for (const s of ent.albumSlugs) ownedSlugSet.add(s);
    }

    const items = [];
    for (const slug of REGISTERED_ALBUM_SLUGS) {
      const data = await buildAlbumStatusPayload(ctx, db, slug, {
        upgradeQuotes,
        ownedSlugSet,
        adminCtx,
        promoOverrides,
      });
      if (data) {
        if (data.entitlement?.albumSlugs) {
          for (const s of data.entitlement.albumSlugs) ownedSlugSet.add(s);
        }
        items.push({
          slug: data.album.slug,
          sku: data.album.sku,
          season: data.season,
          channel: data.channel,
          title: data.album.title,
          pillarTag: data.album.pillarTag,
          subtitle: data.album.subtitle,
          amountCents: data.album.amountCents,
          priceDisplay: data.album.priceDisplay,
          originalPriceDisplay: data.album.originalPriceDisplay,
          promoFree: data.promoFree,
          promoNotice: data.promoNotice,
          promoBadge: data.promoBadge,
          promoLabel: data.promoLabel,
          unlocked: data.unlocked,
          unlockSource: data.unlockSource,
          lockedCount: data.lockedCount,
          fullPlayableCount: data.fullPlayableCount,
          entitlement: data.entitlement,
          audioReadyCount: data.audioReadyCount,
          uploadedAudioCount: data.uploadedAudioCount,
          uploadedEpIds: data.uploadedEpIds,
          readyEpIds: data.readyEpIds,
          totalEpisodes: data.totalEpisodes,
        });
      }
    }

    const bundles = buildAllBundlesPayload();
    const primaryBundle = bundles[PRIMARY_BUNDLE_SKU];
    const pricingTable = buildFiveSkuPricingTable(ctx, ownedSlugSet, upgradeQuotes, promoOverrides);
    const pricingBySku = Object.fromEntries(pricingTable.map((row) => [row.sku, row]));
    const anyPromoFree = await isAlbumPromoFreeAsync(ctx, db, null, promoOverrides);
    return jsonRes(
      ctx,
      {
        ok: true,
        version: SERVICE_VERSION,
        storageMode: STORAGE_MODE,
        legacyMediaFallback: isLegacyMediaFallbackEnabled(ctx),
        adminContext: {
          isAdmin: adminCtx.isAdmin,
          viewMode: adminCtx.viewMode,
          bypassActive: adminCtx.bypassActive,
        },
        promoFree: anyPromoFree,
        mediaBaseUrl: getMediaBaseUrl(ctx),
        media2BaseUrl: getMedia2BaseUrl(ctx),
        media3BaseUrl: getMedia3BaseUrl(ctx),
        migratedOddEpIds: isLegacyMediaFallbackEnabled(ctx) ? [...getActiveMedia2OddEpIds(ctx)] : [],
        migratedOddMedia3EpIds: isLegacyMediaFallbackEnabled(ctx) ? [...getActiveMedia3OddEpIds(ctx)] : [],
        ownedSlugs: REGISTERED_ALBUM_SLUGS.filter((s) => ownedSlugSet.has(s)),
        activeEntitlements: activeEntitlements.map((e) => ({
          orderNo: e.orderNo,
          sku: e.sku,
          albumSlug: e.albumSlug,
          albumSlugs: e.albumSlugs,
          paidCents: e.paidCents,
        })),
        albums: items,
        bundle: primaryBundle,
        bundles,
        pricingTable,
        pricingBySku,
        shelfSkus: [...ACTIVE_SHELF_SKUS],
        retiredSkus: [...RETIRED_SKUS],
        upgradeQuotes,
      },
      200,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  // 0.5. POST /api/albums/upgrade-quote (server-verified dynamic net-paid upgrade quote + signed quoteToken)
  if (method === 'POST' && pathname === '/api/albums/upgrade-quote') {
    let body;
    try {
      body = await readJsonBody(ctx.req);
    } catch {
      return jsonRes(ctx, { ok: false, error: 'Invalid JSON request body' }, 400);
    }
    const targetSku = String(body?.targetSku || body?.sku || PRIMARY_BUNDLE_SKU).trim();
    const { secret, activeEntitlements } = await getActiveUpgradeEntitlements(ctx, db);
    const result = computeUpgradeQuote(targetSku, activeEntitlements);
    if (!result.ok) {
      return jsonRes(
        ctx,
        {
          ok: false,
          error: result.error,
          message: result.message,
          ...(result.replacementSku ? { replacementSku: result.replacementSku } : {}),
        },
        result.status,
        { 'Cache-Control': 'private, no-store' }
      );
    }
    const { quoteToken, expiresAt } = signUpgradeQuoteToken(secret, result.quote);
    const { entIds: _omitIds, ...publicQuote } = result.quote;
    return jsonRes(
      ctx,
      {
        ok: true,
        quote: {
          ...publicQuote,
          expiresAt,
          quoteToken,
        },
      },
      200,
      { 'Cache-Control': 'private, no-store' }
    );
  }

  // 0.6. POST /api/albums/direct-claim (server-side gateway-free direct claim for paidCents >= 2790 -> all-seasons-4 + PFA4)
  if (method === 'POST' && pathname === '/api/albums/direct-claim') {
    return await executeDirectClaimAllSeasons(ctx, db);
  }

  // 1. POST /api/albums/upload & POST /api/albums/audio/upload (protected by AUDIO_UPLOAD_TOKEN, max 3 MiB)
  if (
    method === 'POST' &&
    (pathname === '/api/albums/upload' || pathname === '/api/albums/audio/upload')
  ) {
    if (!isUploadAuthorized(ctx)) {
      return jsonRes(ctx, { ok: false, error: 'Album audio upload is disabled or unauthorized' }, 403);
    }

    const contentType = String(getHeader(ctx.req, 'content-type') || '');
    let epId = '';
    let albumSlugRaw = '';
    let isPaidRaw;
    let sha256 = '';
    let buf = null;
    let chunkIndex = 0;
    let totalChunks = 1;

    if (contentType.toLowerCase().includes('multipart/form-data')) {
      const rawBuf = await readRawBodyBuffer(ctx.req);
      const parsed = parseMultipartAudio(rawBuf, contentType);
      if (!parsed || !parsed.buf) {
        return jsonRes(ctx, { ok: false, error: 'Invalid multipart/form-data body' }, 400);
      }
      epId = parsed.epId;
      albumSlugRaw = clampString(parsed.fields?.albumSlug, 64, '');
      isPaidRaw = parsed.isPaid;
      sha256 = parsed.sha256;
      buf = parsed.buf;
    } else {
      let body;
      try {
        body = await readJsonBody(ctx.req);
      } catch {
        return jsonRes(ctx, { ok: false, error: 'Invalid JSON body' }, 400);
      }
      epId = String(body?.epId || body?.trackId || '').trim();
      albumSlugRaw = clampString(body?.albumSlug, 64, '');
      isPaidRaw = body?.isPaid;
      sha256 = clampString(body?.sha256, 64, '');
      const dataB64 = String(body?.dataB64 || '').trim();
      buf = dataB64 ? Buffer.from(dataB64, 'base64') : Buffer.alloc(0);
      chunkIndex = Math.max(0, Number.parseInt(String(body?.chunkIndex ?? 0), 10) || 0);
      totalChunks = Math.max(1, Number.parseInt(String(body?.totalChunks ?? 1), 10) || 1);
    }

    if (!/^[a-z0-9-]{2,64}$/.test(epId) || !buf || !buf.length) {
      return jsonRes(ctx, { ok: false, error: 'Invalid epId or empty audio payload' }, 400);
    }
    if (chunkIndex >= totalChunks || totalChunks > 32) {
      return jsonRes(ctx, { ok: false, error: 'Invalid chunkIndex/totalChunks' }, 400);
    }

    const albumSlug = albumSlugRaw || inferAlbumSlugFromEpId(epId, '');
    const albumDef = ALBUM_SPECS_BY_SLUG[albumSlug];
    if (!albumDef) {
      return jsonRes(ctx, { ok: false, error: 'INVALID_ALBUM_SLUG', message: '未注册的专栏 albumSlug' }, 400);
    }

    const spec = albumDef.specMap.get(epId);
    if (!spec) {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_EPISODE_ID', message: `集数 ${epId} 不属于专栏 ${albumSlug}` },
        400
      );
    }
    const isPaid = spec
      ? (spec.isPaid ? 1 : 0)
      : (String(isPaidRaw) === '1' || isPaidRaw === true ? 1 : 0);

    let combined = buf;
    if (totalChunks > 1 && chunkIndex > 0) {
      const prevRow = await db.get('SELECT data_blob FROM album_audio WHERE ep_id = ?', [epId]);
      if (!prevRow || !prevRow.data_blob) {
        return jsonRes(ctx, { ok: false, error: 'Missing prior chunk for epId' }, 409);
      }
      const prevBuf = Buffer.isBuffer(prevRow.data_blob)
        ? prevRow.data_blob
        : Buffer.from(prevRow.data_blob);
      combined = Buffer.concat([prevBuf, buf]);
    }
    if (combined.length > MAX_ALBUM_AUDIO_BYTES) {
      return jsonRes(ctx, { ok: false, error: 'Album audio payload exceeds 3 MiB limit' }, 413);
    }

    const isFinalChunk = chunkIndex === totalChunks - 1;
    const computedSha = isFinalChunk ? createHash('sha256').update(combined).digest('hex') : 'uploading';
    if (isFinalChunk && sha256 && sha256.toLowerCase() !== computedSha) {
      return jsonRes(ctx, { ok: false, error: 'SHA-256 mismatch after chunk assembly' }, 400);
    }

    await db.run(
      `INSERT INTO album_audio (ep_id, album_slug, is_paid, mime, size_bytes, sha256, data_blob, updated_at)
       VALUES (?, ?, ?, 'audio/mpeg', ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(ep_id) DO UPDATE SET
         album_slug = excluded.album_slug,
         is_paid = excluded.is_paid,
         mime = excluded.mime,
         size_bytes = excluded.size_bytes,
         sha256 = excluded.sha256,
         data_blob = excluded.data_blob,
         updated_at = CURRENT_TIMESTAMP`,
      [epId, albumSlug, isPaid, combined.length, computedSha, combined]
    );
    const albumCache = getAudioCacheForDb(db);
    albumCache.delete(`album:${albumSlug}:${epId}`);
    albumCache.delete(`album:${epId}`);
    return jsonRes(
      ctx,
      { ok: true, epId, albumSlug, isPaid, chunkIndex, totalChunks, finalized: isFinalChunk, sizeBytes: combined.length, sha256: computedSha },
      isFinalChunk ? 201 : 200
    );
  }

  // 2. POST /api/albums/checkout (5-SKU authoritative server pricing; 410 on retired bundles; 0-cent direct-claim bypasses gateway)
  if (method === 'POST' && pathname === '/api/albums/checkout') {
    let body;
    try {
      body = await readJsonBody(ctx.req);
    } catch {
      return jsonRes(ctx, { ok: false, error: 'Invalid JSON request body' }, 400);
    }
    const sku = typeof body?.sku === 'string' ? body.sku.trim() : '';
    const product = ALBUM_CATALOG[sku];
    if (!product || !REDEEM_PREFIX_BY_SKU[sku]) {
      return jsonRes(ctx, { ok: false, error: 'INVALID_SKU', message: '无效的专栏商品 SKU' }, 400);
    }
    if (product.retired) {
      return jsonRes(
        ctx,
        {
          ok: false,
          error: 'SKU_RETIRED',
          sku,
          replacementSku: PRIMARY_BUNDLE_SKU,
          message: `该旧版联票（${sku}）已下架，请改购六季全辑通票（${PRIMARY_BUNDLE_SKU}），历史已购实付自动全额抵扣。`,
        },
        410,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const adminCtx = await resolveAdminContext(ctx, db);
    if (adminCtx.bypassActive) {
      return jsonRes(
        ctx,
        {
          ok: false,
          error: 'ADMIN_SELF_PURCHASE_BLOCKED',
          message: '当前处于站长管理员全免视角，已拦截下单以防误自刷；如需测试支付请先切换为访客预览视角。',
        },
        409,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    const promoOverrides = await getPromoOverridesMap(db);
    const targetSlugs = Array.isArray(product.albumSlugs) ? product.albumSlugs : [product.albumSlug];
    if (targetSlugs.every((s) => resolvePromoFreeForSlug(ctx, s, promoOverrides))) {
      return jsonRes(
        ctx,
        {
          ok: false,
          error: 'ALBUM_PROMO_FREE',
          message: `《${product.shortTitle}》当前处于创刊限时全免期，无需付费即可收听全部完整版。`,
        },
        409,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    // Explicit direct-claim request on all-seasons-4 bypasses payment gateway completely
    if (sku === PRIMARY_BUNDLE_SKU && body?.directClaim === true) {
      return await executeDirectClaimAllSeasons(ctx, db);
    }

    const quoteToken = typeof body?.quoteToken === 'string' ? body.quoteToken.trim() : '';
    const wantsUpgrade = Boolean(quoteToken) || body?.upgrade === true;

    let chargeAmountCents = product.amountCents;
    let isUpgrade = false;
    let creditCents = 0;
    let supersededOrderNos = [];
    let quoteTokenHash = null;
    let orderTitle = product.title;

    if (wantsUpgrade) {
      if (!quoteToken) {
        return jsonRes(
          ctx,
          { ok: false, error: 'UPGRADE_ELIGIBILITY_REQUIRED', message: '补差升级必须携带服务端签发的有效报价凭证 quoteToken' },
          403,
          { 'Cache-Control': 'private, no-store' }
        );
      }
      const { secret, activeEntitlements } = await getActiveUpgradeEntitlements(ctx, db);
      const tokenCheck = verifyUpgradeQuoteToken(secret, quoteToken);
      if (!tokenCheck.ok) {
        return jsonRes(
          ctx,
          {
            ok: false,
            error: tokenCheck.error,
            message: tokenCheck.error === 'UPGRADE_QUOTE_EXPIRED' ? '补差报价已过期，请刷新后重试' : '补差报价凭证无效',
          },
          403,
          { 'Cache-Control': 'private, no-store' }
        );
      }
      if (String(tokenCheck.payload.sku) !== sku) {
        return jsonRes(
          ctx,
          { ok: false, error: 'QUOTE_SKU_MISMATCH', message: '补差报价凭证与下单商品 SKU 不一致' },
          400,
          { 'Cache-Control': 'private, no-store' }
        );
      }

      // Live re-verification against Cookie + SQLite active entitlements (anti-arbitrage)
      const freshQuoteRes = computeUpgradeQuote(sku, activeEntitlements);
      if (!freshQuoteRes.ok) {
        return jsonRes(
          ctx,
          { ok: false, error: freshQuoteRes.error, message: freshQuoteRes.message },
          freshQuoteRes.status,
          { 'Cache-Control': 'private, no-store' }
        );
      }
      const fresh = freshQuoteRes.quote;
      const freshOrdersSorted = [...fresh.supersededOrderNos].sort().join(',');
      const tokenOrdersSorted = [...tokenCheck.payload.orderNos].map(String).sort().join(',');
      if (
        fresh.payableCents !== Number(tokenCheck.payload.payableCents) ||
        fresh.paidCents !== Number(tokenCheck.payload.paidCents) ||
        freshOrdersSorted !== tokenOrdersSorted
      ) {
        return jsonRes(
          ctx,
          {
            ok: false,
            error: 'UPGRADE_ELIGIBILITY_REQUIRED',
            message: '检测到既有权益状态已变化，请重新获取最新补差报价后再下单',
          },
          403,
          { 'Cache-Control': 'private, no-store' }
        );
      }

      // V2.8.0: When dueCents === 0 (paidCents >= 2790), fulfill via gateway-free direct claim WITHOUT calling ctx.pay.createOrder!
      if (sku === PRIMARY_BUNDLE_SKU && fresh.directClaimEligible && fresh.payableCents === 0) {
        return await executeDirectClaimAllSeasons(ctx, db);
      }

      chargeAmountCents = String(fresh.payableCents);
      isUpgrade = true;
      creditCents = fresh.paidCents;
      supersededOrderNos = [...fresh.supersededOrderNos];
      quoteTokenHash = sha256Hex(quoteToken);
      orderTitle = `${product.title}（补差升级）`;
    }

    if (!ctx?.pay || typeof ctx.pay.createOrder !== 'function') {
      return jsonRes(ctx, { ok: false, error: 'PAYMENT_UNAVAILABLE', message: '站点收银通道暂不可用' }, 503);
    }

    const requestedReturnSlug = typeof body?.returnSlug === 'string' ? body.returnSlug.trim() : '';
    const defaultReturnSlug = product.isBundle
      ? targetSlugs[targetSlugs.length - 1]
      : product.albumSlug;
    const returnSlug = ALBUM_SPECS_BY_SLUG[requestedReturnSlug]
      ? requestedReturnSlug
      : defaultReturnSlug;

    const { order, checkoutUrl } = await ctx.pay.createOrder({
      sku: product.sku,
      title: orderTitle,
      amountCents: chargeAmountCents,
      returnUrl: `/?paid_return=1#column/${returnSlug}`,
      metadata: {
        sku: product.sku,
        albumSlug: product.albumSlug,
        albumSlugs: targetSlugs.join(','),
        isUpgrade: isUpgrade ? '1' : '0',
        creditCents: String(creditCents),
      },
    });

    if (!order || !order.orderNo || !checkoutUrl) {
      return jsonRes(ctx, { ok: false, error: 'ORDER_CREATE_FAILED', message: '创建支付订单失败，请稍后重试' }, 502);
    }

    const claimToken = randomBytes(24).toString('hex');
    const claimHash = sha256Hex(claimToken);
    const supersededJson = supersededOrderNos.length > 0 ? JSON.stringify(supersededOrderNos) : null;
    await db.run(
      `INSERT INTO payment_intents (
         order_no, album_slug, sku, expected_amount_cents, buyer_sub,
         claim_token_hash, quote_token_hash, credit_cents, superseded_order_nos
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(order_no) DO UPDATE SET
         claim_token_hash = excluded.claim_token_hash`,
      [
        String(order.orderNo),
        product.albumSlug,
        product.sku,
        String(chargeAmountCents),
        order.buyerSub ? String(order.buyerSub) : null,
        claimHash,
        quoteTokenHash,
        creditCents,
        supersededJson,
      ]
    );

    return jsonRes(
      ctx,
      {
        ok: true,
        orderNo: String(order.orderNo),
        checkoutUrl: String(checkoutUrl),
        sku: product.sku,
        albumSlug: product.albumSlug,
        albumSlugs: targetSlugs,
        amountCents: String(chargeAmountCents),
        returnSlug,
        isUpgrade,
        creditCents,
        targetPriceCents: Number(product.amountCents),
        supersededOrderNos,
      },
      200,
      {
        'Set-Cookie': `${PAY_CLAIM_COOKIE_NAME}=${claimToken}; HttpOnly; Path=/; SameSite=Lax; Max-Age=86400`,
        'Cache-Control': 'private, no-store',
      }
    );
  }

  // 3. POST /api/albums/orders/confirm (verify pf_pay_claim + ctx.pay.getOrder + supersede old grants + issue merged HMAC HttpOnly cookie)
  if (method === 'POST' && pathname === '/api/albums/orders/confirm') {
    if (!ctx?.pay || typeof ctx.pay.getOrder !== 'function') {
      return jsonRes(ctx, { ok: false, error: 'PAYMENT_UNAVAILABLE', message: '站点查单通道暂不可用' }, 503);
    }
    let body;
    try {
      body = await readJsonBody(ctx.req);
    } catch {
      return jsonRes(ctx, { ok: false, error: 'Invalid JSON request body' }, 400);
    }
    const orderNo = String(body?.orderNo || '').trim();
    if (!orderNo) {
      return jsonRes(ctx, { ok: false, error: 'ORDER_NO_REQUIRED', message: '缺少订单号 orderNo' }, 400);
    }

    const intent = await db.get('SELECT * FROM payment_intents WHERE order_no = ?', [orderNo]);
    if (!intent) {
      return jsonRes(ctx, { ok: false, error: 'INTENT_NOT_FOUND', message: '未找到对应的购买记录' }, 404);
    }

    const claimToken = readCookie(getHeader(ctx.req, 'cookie'), PAY_CLAIM_COOKIE_NAME);
    if (!claimToken || !safeEqualStr(sha256Hex(claimToken), intent.claim_token_hash)) {
      return jsonRes(
        ctx,
        { ok: false, error: 'CLAIM_TOKEN_INVALID', message: '买家购买凭证校验失败，禁止领取他人订单' },
        403
      );
    }

    const { order } = await ctx.pay.getOrder(orderNo);
    if (!order || order.status !== 'paid') {
      return jsonRes(
        ctx,
        { ok: true, paid: false, unlocked: false, status: order?.status || 'pending', orderNo },
        200,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    if (
      String(order.sku || '') !== String(intent.sku) ||
      String(order.amountCents ?? '') !== String(intent.expected_amount_cents)
    ) {
      return jsonRes(
        ctx,
        { ok: false, error: 'ORDER_MISMATCH', message: '订单 SKU 或实付金额与服务端定价不符，已拒绝发货' },
        409
      );
    }

    if (intent.buyer_sub && String(order.buyerSub || '') !== String(intent.buyer_sub)) {
      return jsonRes(
        ctx,
        { ok: false, error: 'BUYER_MISMATCH', message: '订单买家身份不匹配，已拒绝发货' },
        403
      );
    }

    let supersededOrderNos = [];
    if (typeof intent.superseded_order_nos === 'string' && intent.superseded_order_nos.trim()) {
      try {
        const parsed = JSON.parse(intent.superseded_order_nos);
        if (Array.isArray(parsed)) {
          supersededOrderNos = parsed.map((s) => String(s || '').trim()).filter(Boolean);
        }
      } catch {
        supersededOrderNos = [];
      }
    }

    const wasFulfilled = Boolean(intent.fulfilled);

    // Atomic double-credit guard: reject if any old grant was already superseded by a DIFFERENT order
    if (!wasFulfilled && supersededOrderNos.length > 0) {
      for (const oldOrderNo of supersededOrderNos) {
        const oldRow = await db.get(
          'SELECT order_no, superseded_by FROM album_entitlements WHERE order_no = ?',
          [oldOrderNo]
        );
        if (!oldRow || (oldRow.superseded_by && String(oldRow.superseded_by) !== orderNo)) {
          return jsonRes(
            ctx,
            {
              ok: false,
              error: 'UPGRADE_ALREADY_SUPERSEDED',
              message: '被抵扣的旧订单权益已被用于其他升级订单，不可二次抵扣',
            },
            409,
            { 'Cache-Control': 'private, no-store' }
          );
        }
      }
    }

    const secret = await getEntitlementSecret(ctx, db);
    let redeemCode;
    try {
      redeemCode = deriveRedeemCode(secret, orderNo, intent.sku);
    } catch {
      return jsonRes(
        ctx,
        { ok: false, error: 'INVALID_SKU', message: '订单 SKU 未在激活码前缀表中注册，已拒绝签发' },
        400
      );
    }
    const redeemCodeHash = sha256Hex(redeemCode);
    const paidThisOrderCents = Math.max(0, Math.round(Number(intent.expected_amount_cents) || 0));
    const creditCents = Math.max(0, Math.round(Number(intent.credit_cents) || 0));
    const effectiveAmountCents = paidThisOrderCents + creditCents;

    await db.run(
      `INSERT OR IGNORE INTO album_entitlements (
         album_slug, sku, order_no, buyer_sub, redeem_code_hash, amount_cents, superseded_by
       ) VALUES (?, ?, ?, ?, ?, ?, NULL)`,
      [
        intent.album_slug,
        intent.sku,
        orderNo,
        order.buyerSub ?? intent.buyer_sub ?? null,
        redeemCodeHash,
        effectiveAmountCents,
      ]
    );

    const ent = await db.get(
      'SELECT id, album_slug, sku, order_no, redeem_code_hash, amount_cents, created_at FROM album_entitlements WHERE order_no = ?',
      [orderNo]
    );
    if (!ent) {
      return jsonRes(ctx, { ok: false, error: 'ENTITLEMENT_WRITE_FAILED' }, 500);
    }

    if (supersededOrderNos.length > 0) {
      for (const oldOrderNo of supersededOrderNos) {
        await db.run(
          `UPDATE album_entitlements
           SET superseded_by = ?
           WHERE order_no = ? AND (superseded_by IS NULL OR superseded_by = ?)`,
          [orderNo, oldOrderNo, orderNo]
        );
      }
    }

    if (!wasFulfilled) {
      await db.run(
        `UPDATE payment_intents
         SET fulfilled = 1,
             redeem_code_hash = COALESCE(redeem_code_hash, ?),
             delivered_at = COALESCE(delivered_at, CURRENT_TIMESTAMP)
         WHERE order_no = ?`,
        [redeemCodeHash, orderNo]
      );
    }

    const existingGrants = extractVerifiedCookieGrants(ctx, secret);
    const grantedSlugs = getGrantAlbumSlugs(ent.album_slug, ent.sku);
    const entCookie = buildEntitlementCookieHeader(
      secret,
      {
        entId: ent.id,
        albumSlug: ent.album_slug,
        sku: ent.sku,
        orderNo: ent.order_no,
      },
      existingGrants,
      supersededOrderNos
    );

    return jsonRes(
      ctx,
      {
        ok: true,
        paid: true,
        unlocked: true,
        idempotent: wasFulfilled,
        orderNo: ent.order_no,
        sku: ent.sku,
        albumSlug: ent.album_slug,
        albumSlugs: grantedSlugs,
        redeemCode,
        amountCents: paidThisOrderCents,
        creditCents,
        effectiveAmountCents,
        supersededOrderNos,
      },
      200,
      {
        'Set-Cookie': entCookie,
        'Cache-Control': 'private, no-store',
      }
    );
  }

  // 4. POST /api/albums/redeem (rate-limited, table-driven 4-letter prefix fail-closed verification -> merged HttpOnly cookie)
  if (method === 'POST' && pathname === '/api/albums/redeem') {
    const rateKey = getRedeemRateKey(ctx.req);
    const limitState = checkRedeemRateLimit(rateKey);
    if (limitState.blocked) {
      return jsonRes(
        ctx,
        {
          ok: false,
          error: 'RATE_LIMITED',
          message: `尝试次数过多，请 ${limitState.retryAfterSec} 秒后重试`,
        },
        429,
        { 'Retry-After': String(limitState.retryAfterSec) }
      );
    }

    let body;
    try {
      body = await readJsonBody(ctx.req);
    } catch {
      return jsonRes(ctx, { ok: false, error: 'Invalid JSON request body' }, 400);
    }
    const normalized = normalizeRedeemCode(body?.code);
    if (!normalized) {
      recordRedeemFailure(rateKey);
      return jsonRes(
        ctx,
        {
          ok: false,
          error: 'INVALID_REDEEM_CODE',
          message: '激活码格式或前缀无效，应类似 PFBM/PFCC/PFSR/PFWC/PFRL/PFGC/PFA6/PFA5/PFA4-XXXX-XXXX',
        },
        400
      );
    }

    const codeHash = sha256Hex(normalized);
    const ent = await db.get(
      'SELECT id, album_slug, sku, order_no, superseded_by, created_at FROM album_entitlements WHERE redeem_code_hash = ?',
      [codeHash]
    );
    if (!ent) {
      recordRedeemFailure(rateKey);
      return jsonRes(ctx, { ok: false, error: 'REDEEM_CODE_NOT_FOUND', message: '未找到匹配的激活码，请核对后重试' }, 404);
    }
    if (String(ent.superseded_by || '') === ADMIN_REVOKED_MARKER) {
      return jsonRes(
        ctx,
        { ok: false, error: 'ENTITLEMENT_REVOKED', message: '该激活码权益已被管理员作废' },
        403,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    clearRedeemFailure(rateKey);
    const secret = await getEntitlementSecret(ctx, db);
    const existingGrants = extractVerifiedCookieGrants(ctx, secret);
    const grantedSlugs = getGrantAlbumSlugs(ent.album_slug, ent.sku);
    const entCookie = buildEntitlementCookieHeader(
      secret,
      {
        entId: ent.id,
        albumSlug: ent.album_slug,
        sku: ent.sku,
        orderNo: ent.order_no,
      },
      existingGrants
    );

    return jsonRes(
      ctx,
      {
        ok: true,
        unlocked: true,
        albumSlug: String(ent.album_slug),
        albumSlugs: grantedSlugs,
        sku: String(ent.sku),
        orderNo: String(ent.order_no),
        superseded: Boolean(ent.superseded_by),
      },
      200,
      {
        'Set-Cookie': entCookie,
        'Cache-Control': 'private, no-store',
      }
    );
  }

  // 5. GET /api/albums/:slug (generalized for S1/S2/S3; server-verified HttpOnly cookie ONLY)
  const albumStatusMatch = pathname.match(/^\/api\/albums\/([a-z0-9-]+)$/);
  if (method === 'GET' && albumStatusMatch) {
    const slug = albumStatusMatch[1];
    if (!ALBUM_SPECS_BY_SLUG[slug]) {
      return jsonRes(ctx, { ok: false, error: 'ALBUM_NOT_FOUND', message: '未找到对应的精研专栏' }, 404);
    }
    const payload = await buildAlbumStatusPayload(ctx, db, slug);
    return jsonRes(ctx, payload, 200, { 'Cache-Control': 'private, no-store' });
  }

  // 6. GET | HEAD /api/albums/:slug/episodes/:epId/audio (V2.10 DB-First single-site SQLite audio stream + admin view-mode gate)
  const epAudioMatch = pathname.match(/^\/api\/albums\/([a-z0-9-]+)\/episodes\/([a-z0-9-]+)\/audio(?:\.mp3)?$/);
  if ((method === 'GET' || method === 'HEAD') && epAudioMatch) {
    const slug = epAudioMatch[1];
    const epId = epAudioMatch[2];
    const albumDef = ALBUM_SPECS_BY_SLUG[slug];
    if (!albumDef) {
      return jsonRes(ctx, { ok: false, error: 'ALBUM_NOT_FOUND', message: '未找到对应的精研专栏' }, 404);
    }
    const spec = albumDef.specMap.get(epId);
    if (!spec) {
      return jsonRes(ctx, { ok: false, error: 'INVALID_EPISODE_ID', message: '无效的专辑集数编号' }, 400);
    }

    let adminCtx = null;
    let promoFree = null;

    // Paid even episodes: NEVER 302 under any circumstance!
    // Must pass admin bypass (viewMode === 'admin'), runtime/env promoFree, OR cryptographic entitlement verification.
    if (spec.isPaid) {
      adminCtx = await resolveAdminContext(ctx, db);
      promoFree = await isAlbumPromoFreeAsync(ctx, db, slug);
      if (!adminCtx.bypassActive && !promoFree) {
        const authResult = await verifyAlbumEntitlement(ctx, db, slug);
        if (!authResult.unlocked) {
          return jsonRes(
            ctx,
            {
              ok: false,
              code: 'ALBUM_LOCKED',
              error: 'ALBUM_LOCKED',
              message: `该讲为付费专享内容，请解锁《${albumDef.title}》全辑`,
            },
            403,
            { 'Cache-Control': 'private, no-store' }
          );
        }
      }
    }

    // DB-First: always check LRU cache and SQLite album_audio first
    const cacheKey = `album:${slug}:${epId}`;
    let entry = getCachedAudio(db, cacheKey);
    if (!entry) {
      const row = await db.get(
        'SELECT is_paid, mime, size_bytes, sha256, data_blob FROM album_audio WHERE ep_id = ? AND album_slug = ?',
        [epId, slug]
      );
      const buf = readBlobAsBuffer(row?.data_blob);
      if (!row || !buf || !buf.length) {
        // Temporary cutover fallback ONLY when LEGACY_MEDIA_FALLBACK=1 AND episode is permanent-free odd AND missing from SQLite
        if (!spec.isPaid && isLegacyMediaFallbackEnabled(ctx)) {
          const media3BaseUrl = getMedia3BaseUrl(ctx);
          const migratedMedia3OddSet = getActiveMedia3OddEpIds(ctx);
          if (media3BaseUrl && ALLOWED_MEDIA3_ODD_EPIDS.has(epId) && migratedMedia3OddSet.has(epId)) {
            return makeBinaryRes(
              302,
              {
                location: `${media3BaseUrl}/albums-free/${slug}/${epId}.mp3`,
                'cache-control': 'no-store',
              },
              Buffer.alloc(0)
            );
          }
          const media2BaseUrl = getMedia2BaseUrl(ctx);
          const migratedOddSet = getActiveMedia2OddEpIds(ctx);
          if (media2BaseUrl && ALLOWED_MEDIA2_ODD_EPIDS.has(epId) && migratedOddSet.has(epId)) {
            return makeBinaryRes(
              302,
              {
                location: `${media2BaseUrl}/albums-free/${slug}/${epId}.mp3`,
                'cache-control': 'no-store',
              },
              Buffer.alloc(0)
            );
          }
        }
        return jsonRes(
          ctx,
          { ok: false, error: 'EPISODE_AUDIO_NOT_FOUND', message: '该讲音频尚未入库，敬请稍候' },
          404,
          { 'Cache-Control': 'private, no-store' }
        );
      }
      entry = {
        buf,
        mime: String(row.mime || 'audio/mpeg'),
        isPaid: Boolean(row.is_paid) || spec.isPaid,
        etag: row.sha256 ? `"${String(row.sha256).slice(0, 16)}"` : `"${epId}-${buf.length}"`,
      };
      setCachedAudio(db, cacheKey, entry);
    }

    // Defense-in-depth recheck if DB row flagged is_paid on an otherwise non-paid spec
    if (entry.isPaid && !spec.isPaid) {
      if (!adminCtx) adminCtx = await resolveAdminContext(ctx, db);
      if (promoFree === null) promoFree = await isAlbumPromoFreeAsync(ctx, db, slug);
      if (!adminCtx.bypassActive && !promoFree) {
        const authResult = await verifyAlbumEntitlement(ctx, db, slug);
        if (!authResult.unlocked) {
          return jsonRes(
            ctx,
            {
              ok: false,
              code: 'ALBUM_LOCKED',
              error: 'ALBUM_LOCKED',
              message: `该讲为付费专享内容，请解锁《${albumDef.title}》全辑`,
            },
            403,
            { 'Cache-Control': 'private, no-store' }
          );
        }
      }
    }

    if (spec.isPaid || entry.isPaid) {
      return serveBinaryAudio(ctx, method, entry, {
        isPaid: true,
        cacheControl: 'private, no-store',
      });
    }

    return serveBinaryAudio(ctx, method, entry, {
      isPaid: false,
      cacheControl: 'public, max-age=86400',
    });
  }

  return null;
}

// ==================== MAIN WORKER HANDLER ====================

export default async function handler(ctx) {
  const req = ctx?.req || {};
  const method = String(req.method || 'GET').toUpperCase();
  const pathname = getPathname(req);

  if (method === 'OPTIONS') {
    return jsonRes(ctx, { ok: true }, 200);
  }

  // 0. GET /api/ai/models (proxied & cached upstream platform model catalog, no DB required)
  if (method === 'GET' && pathname === '/api/ai/models') {
    const qs = getQueryParams(req);
    const refreshVal = String(qs.get('refresh') || '').trim().toLowerCase();
    const forceRefresh = refreshVal === '1' || refreshVal === 'true';
    const payload = await fetchPlatformModelsPayload({ forceRefresh });
    return jsonRes(ctx, payload, 200);
  }

  let db;
  try {
    db = createDbAdapter(ctx?.db);
    await ensureSchema(db);
  } catch (err) {
    return jsonRes(
      ctx,
      { ok: false, error: `Database initialization failed: ${err?.message || 'unknown'}` },
      500
    );
  }

  const userSub = sanitizeUserSub(getHeader(req, 'x-visitor-sub'));

  try {
    // 0.4. Auth routes (/api/auth/*)
    if (pathname.startsWith('/api/auth/')) {
      const authRes = await handleAuthRoutes(ctx, db, method, pathname);
      if (authRes) return authRes;
    }

    // 0.5. Radio Audio streaming & gated upload (/api/audio/*)
    if (pathname.startsWith('/api/audio/')) {
      const audioRes = await handleAudioRoutes(ctx, db, method, pathname);
      if (audioRes) return audioRes;
    }

    // 0.6. Owner Admin console & DB maintenance (/api/admin/*)
    if (pathname.startsWith('/api/admin/')) {
      const adminRes = await handleAdminRoutes(ctx, db, method, pathname);
      if (adminRes) return adminRes;
    }

    // 0.7. V2.6 Multi-Album Paid Column & Entitlements (/api/albums, /api/albums/*)
    if (pathname === '/api/albums' || pathname.startsWith('/api/albums/')) {
      const albumRes = await handleAlbumRoutes(ctx, db, method, pathname);
      if (albumRes) return albumRes;
    }

    // 0.8. Scheduled DB Maintenance Cron (/api/__cron/maintenance, gated by x-oc-site-cron === '1')
    if ((method === 'POST' || method === 'GET') && pathname === '/api/__cron/maintenance') {
      const cronHeader = getHeader(req, 'x-oc-site-cron').trim();
      if (cronHeader !== '1') {
        return jsonRes(
          ctx,
          { ok: false, error: 'CRON_UNAUTHORIZED', message: 'Forbidden: x-oc-site-cron header required' },
          403,
          { 'Cache-Control': 'private, no-store' }
        );
      }
      const maintenance = await runDbMaintenance(db, { vacuum: true });
      const dbMetrics = await collectDbHealthMetrics(ctx, db);
      return jsonRes(
        ctx,
        {
          ok: true,
          version: SERVICE_VERSION,
          maintenance,
          db: dbMetrics,
        },
        200,
        { 'Cache-Control': 'private, no-store' }
      );
    }

    // 1. GET /api/health
    if (method === 'GET' && pathname === '/api/health') {
      const dbMetrics = await collectDbHealthMetrics(ctx, db);
      const promoOverrides = await getPromoOverridesMap(db);
      const albumSlugRows = await db.all(
        'SELECT album_slug, COUNT(*) AS cnt, COALESCE(SUM(size_bytes), 0) AS total_bytes FROM album_audio GROUP BY album_slug',
        []
      );
      const albumAudioCount = Number(dbMetrics.tables.album_audio?.rows || 0);
      const albumAudioBySlug = Object.fromEntries(REGISTERED_ALBUM_SLUGS.map((s) => [s, 0]));
      const albumBytesBySlug = Object.fromEntries(REGISTERED_ALBUM_SLUGS.map((s) => [s, 0]));
      for (const r of albumSlugRows) {
        const s = String(r.album_slug || '');
        if (s) {
          albumAudioBySlug[s] = Number(r.cnt || 0);
          albumBytesBySlug[s] = Number(r.total_bytes || 0);
        }
      }
      const radioSplitRow = await db.get(
        `SELECT
           SUM(CASE WHEN track_id LIKE '%-teaser' THEN 0 ELSE 1 END) AS radio_cnt,
           SUM(CASE WHEN track_id LIKE '%-teaser' THEN 1 ELSE 0 END) AS teaser_cnt
         FROM radio_audio`,
        []
      );
      const albumPromoFreeBySlug = Object.fromEntries(
        REGISTERED_ALBUM_SLUGS.map((s) => [s, resolvePromoFreeForSlug(ctx, s, promoOverrides)])
      );
      const anyPromoFree = await isAlbumPromoFreeAsync(ctx, db, null, promoOverrides);
      const legacyMediaFallback = isLegacyMediaFallbackEnabled(ctx);

      return jsonRes(ctx, {
        ok: true,
        service: SERVICE_NAME,
        domain: SITE_DOMAIN,
        version: SERVICE_VERSION,
        storageMode: STORAGE_MODE,
        legacyMediaFallback,
        mediaBaseUrl: getMediaBaseUrl(ctx),
        media2BaseUrl: getMedia2BaseUrl(ctx),
        media3BaseUrl: getMedia3BaseUrl(ctx),
        migratedOddEpIds: legacyMediaFallback ? [...getActiveMedia2OddEpIds(ctx)] : [],
        migratedOddMedia3EpIds: legacyMediaFallback ? [...getActiveMedia3OddEpIds(ctx)] : [],
        albumPromoFree: anyPromoFree,
        albumPromoFreeBySlug,
        albumAudioCount,
        stats: {
          users: Number(dbMetrics.tables.user_states?.rows || 0),
          notes: Number(dbMetrics.tables.research_notes?.rows || 0),
          aiCalls: Number(dbMetrics.tables.ai_usage_logs?.rows || 0),
          fpEvents: Number(dbMetrics.tables.fp_events?.rows || 0),
          radioTracks: Number(radioSplitRow?.radio_cnt || 0),
          teaserTracks: Number(radioSplitRow?.teaser_cnt || 0),
          expectedRadioTracks: 90,
          deepOriginTracks: 2,
          albumAudioCount,
          expectedAlbumAudioCount: REGISTERED_ALBUM_SLUGS.length * 12,
          expectedTotalTracks: 90 + REGISTERED_ALBUM_SLUGS.length * 12,
          seasonCount: REGISTERED_ALBUM_SLUGS.length,
          albumAudioBySlug,
          albumBytesBySlug,
        },
        db: dbMetrics,
      });
    }

    // 2. GET /api/state
    if (method === 'GET' && pathname === '/api/state') {
      const row = await db.get(
        'SELECT payload, updated_at FROM user_states WHERE user_sub = ?',
        [userSub]
      );
      let state = null;
      if (row && typeof row.payload === 'string') {
        try {
          state = JSON.parse(row.payload);
        } catch {
          state = null;
        }
      }
      return jsonRes(ctx, {
        ok: true,
        userSub,
        state,
        updatedAt: row?.updated_at || null,
      });
    }

    // 3. PUT /api/state (compact JSON <= 128 KiB + DB quota write guard)
    if (method === 'PUT' && pathname === '/api/state') {
      const guard = await checkDbWriteGuard(ctx, db);
      if (guard.blocked) {
        return makeDbQuotaGuardResponse(ctx, guard);
      }

      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return jsonRes(ctx, { ok: false, error: 'Invalid JSON request body' }, 400);
      }

      const statePayload =
        body && typeof body === 'object' && body.state && typeof body.state === 'object'
          ? body.state
          : body;

      if (
        !statePayload ||
        typeof statePayload !== 'object' ||
        Array.isArray(statePayload) ||
        Object.keys(statePayload).length === 0
      ) {
        return jsonRes(ctx, { ok: false, error: 'State payload must be a non-empty JSON object' }, 400);
      }

      const serialized = JSON.stringify(statePayload);
      const serializedBytes = utf8ByteLength(serialized);
      if (serializedBytes > MAX_STATE_BYTES) {
        return jsonRes(
          ctx,
          {
            ok: false,
            error: 'STATE_TOO_LARGE',
            maxBytes: MAX_STATE_BYTES,
            bytes: serializedBytes,
            message: '学习状态数据超过 128 KiB 上限，请清理历史记录或使用本地存储',
          },
          413
        );
      }

      await db.run(
        `INSERT INTO user_states (user_sub, payload, updated_at)
         VALUES (?, ?, CURRENT_TIMESTAMP)
         ON CONFLICT(user_sub) DO UPDATE SET
           payload = excluded.payload,
           updated_at = CURRENT_TIMESTAMP`,
        [userSub, serialized]
      );

      await maybeRunLazyMaintenance(ctx, db);

      return jsonRes(ctx, {
        ok: true,
        userSub,
        bytes: serializedBytes,
      });
    }

    // 4. GET /api/notes
    if (method === 'GET' && pathname === '/api/notes') {
      const rows = await db.all(
        `SELECT id, title, topic_id, mode, content, created_at, updated_at
         FROM research_notes
         WHERE user_sub = ?
         ORDER BY id DESC
         LIMIT 200`,
        [userSub]
      );
      return jsonRes(ctx, {
        ok: true,
        notes: rows.map(mapNoteRow).filter(Boolean),
      });
    }

    // 5. POST /api/notes (per-user count <= 200 & total bytes <= 256 KiB + DB quota write guard)
    if (method === 'POST' && pathname === '/api/notes') {
      const guard = await checkDbWriteGuard(ctx, db);
      if (guard.blocked) {
        return makeDbQuotaGuardResponse(ctx, guard);
      }

      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return jsonRes(ctx, { ok: false, error: 'Invalid JSON request body' }, 400);
      }

      const title = clampString(body?.title, MAX_NOTE_TITLE_CHARS, DEFAULT_NOTE_TITLE);
      const topicId = clampString(body?.topicId ?? body?.topic_id, 80, '');
      const mode = clampString(body?.mode, 40, 'exegesis');
      const content = String(body?.content ?? '').trim();

      if (!content) {
        return jsonRes(ctx, { ok: false, error: 'Note content is required' }, 400);
      }
      const contentBytes = utf8ByteLength(content);
      if (contentBytes > MAX_NOTE_CONTENT_BYTES) {
        return jsonRes(
          ctx,
          {
            ok: false,
            error: 'NOTE_TOO_LARGE',
            maxBytes: MAX_NOTE_CONTENT_BYTES,
            bytes: contentBytes,
            message: '单条研习笔记内容超过 60 KiB 上限',
          },
          413
        );
      }

      const usageRow = await db.get(
        `SELECT COUNT(*) AS cnt, COALESCE(SUM(length(CAST(content AS BLOB))), 0) AS total_bytes
         FROM research_notes
         WHERE user_sub = ?`,
        [userSub]
      );
      const currentCount = Number(usageRow?.cnt || 0);
      const currentTotalBytes = Number(usageRow?.total_bytes || 0);
      if (currentCount >= MAX_NOTES_PER_USER) {
        return jsonRes(
          ctx,
          {
            ok: false,
            error: 'NOTES_COUNT_EXCEEDED',
            limit: MAX_NOTES_PER_USER,
            count: currentCount,
            message: `单用户研习笔记数量已达 ${MAX_NOTES_PER_USER} 条上限`,
          },
          413
        );
      }
      if (currentTotalBytes + contentBytes > MAX_USER_NOTES_TOTAL_BYTES) {
        return jsonRes(
          ctx,
          {
            ok: false,
            error: 'NOTES_QUOTA_EXCEEDED',
            maxBytes: MAX_USER_NOTES_TOTAL_BYTES,
            currentBytes: currentTotalBytes,
            attemptedBytes: contentBytes,
            message: '单用户研习笔记总容量超过 256 KiB 上限',
          },
          413
        );
      }

      const insertRes = await db.run(
        `INSERT INTO research_notes (user_sub, title, topic_id, mode, content, updated_at)
         VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [userSub, title, topicId, mode, content]
      );

      const insertedId = Number(
        insertRes?.lastInsertRowid ?? insertRes?.lastID ?? insertRes?.meta?.last_row_id ?? 0
      );

      let row = null;
      if (insertedId > 0) {
        row = await db.get(
          `SELECT id, title, topic_id, mode, content, created_at, updated_at
           FROM research_notes
           WHERE id = ? AND user_sub = ?`,
          [insertedId, userSub]
        );
      }
      if (!row) {
        row = await db.get(
          `SELECT id, title, topic_id, mode, content, created_at, updated_at
           FROM research_notes
           WHERE user_sub = ?
           ORDER BY id DESC
           LIMIT 1`,
          [userSub]
        );
      }

      await maybeRunLazyMaintenance(ctx, db);

      return jsonRes(
        ctx,
        {
          ok: true,
          note: mapNoteRow(row) || {
            id: insertedId || Date.now(),
            title,
            topicId,
            mode,
            content,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
        201
      );
    }

    // 5.5. PUT /api/notes/:id (enforces per-user total bytes <= 256 KiB + DB quota write guard)
    const updateNoteMatch = pathname.match(/^\/api\/notes\/(\d+)$/);
    if (method === 'PUT' && updateNoteMatch) {
      const guard = await checkDbWriteGuard(ctx, db);
      if (guard.blocked) {
        return makeDbQuotaGuardResponse(ctx, guard);
      }

      const noteId = Number(updateNoteMatch[1]);
      if (!Number.isSafeInteger(noteId) || noteId <= 0) {
        return jsonRes(ctx, { ok: false, error: 'Invalid note id' }, 400);
      }

      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return jsonRes(ctx, { ok: false, error: 'Invalid JSON request body' }, 400);
      }

      const existing = await db.get(
        'SELECT id, title, topic_id, mode, content FROM research_notes WHERE id = ? AND user_sub = ?',
        [noteId, userSub]
      );
      if (!existing) {
        return jsonRes(ctx, { ok: false, error: 'Note not found' }, 404);
      }

      const title =
        body?.title !== undefined
          ? clampString(body.title, MAX_NOTE_TITLE_CHARS, existing.title || DEFAULT_NOTE_TITLE)
          : String(existing.title || DEFAULT_NOTE_TITLE);
      const topicId =
        body?.topicId !== undefined || body?.topic_id !== undefined
          ? clampString(body.topicId ?? body.topic_id, 80, '')
          : String(existing.topic_id || '');
      const mode =
        body?.mode !== undefined
          ? clampString(body.mode, 40, existing.mode || 'exegesis')
          : String(existing.mode || 'exegesis');
      const content =
        body?.content !== undefined ? String(body.content ?? '').trim() : String(existing.content || '');

      if (!content) {
        return jsonRes(ctx, { ok: false, error: 'Note content is required' }, 400);
      }
      const newBytes = utf8ByteLength(content);
      if (newBytes > MAX_NOTE_CONTENT_BYTES) {
        return jsonRes(
          ctx,
          {
            ok: false,
            error: 'NOTE_TOO_LARGE',
            maxBytes: MAX_NOTE_CONTENT_BYTES,
            bytes: newBytes,
            message: '单条研习笔记内容超过 60 KiB 上限',
          },
          413
        );
      }

      const otherRow = await db.get(
        `SELECT COALESCE(SUM(length(CAST(content AS BLOB))), 0) AS other_bytes
         FROM research_notes
         WHERE user_sub = ? AND id != ?`,
        [userSub, noteId]
      );
      const otherBytes = Number(otherRow?.other_bytes || 0);
      if (otherBytes + newBytes > MAX_USER_NOTES_TOTAL_BYTES) {
        return jsonRes(
          ctx,
          {
            ok: false,
            error: 'NOTES_QUOTA_EXCEEDED',
            maxBytes: MAX_USER_NOTES_TOTAL_BYTES,
            currentBytes: otherBytes,
            attemptedBytes: newBytes,
            message: '单用户研习笔记总容量超过 256 KiB 上限',
          },
          413
        );
      }

      await db.run(
        `UPDATE research_notes
         SET title = ?, topic_id = ?, mode = ?, content = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND user_sub = ?`,
        [title, topicId, mode, content, noteId, userSub]
      );

      const updatedRow = await db.get(
        `SELECT id, title, topic_id, mode, content, created_at, updated_at
         FROM research_notes
         WHERE id = ? AND user_sub = ?`,
        [noteId, userSub]
      );

      return jsonRes(ctx, {
        ok: true,
        note: mapNoteRow(updatedRow),
      });
    }

    // 6. DELETE /api/notes/:id
    const deleteNoteMatch = pathname.match(/^\/api\/notes\/(\d+)$/);
    if (method === 'DELETE' && deleteNoteMatch) {
      const noteId = Number(deleteNoteMatch[1]);
      if (!Number.isSafeInteger(noteId) || noteId <= 0) {
        return jsonRes(ctx, { ok: false, error: 'Invalid note id' }, 400);
      }

      const existing = await db.get(
        'SELECT id FROM research_notes WHERE id = ? AND user_sub = ?',
        [noteId, userSub]
      );
      if (!existing) {
        return jsonRes(ctx, { ok: false, error: 'Note not found' }, 404);
      }

      await db.run(
        'DELETE FROM research_notes WHERE id = ? AND user_sub = ?',
        [noteId, userSub]
      );

      return jsonRes(ctx, { ok: true, deleted: true, id: noteId });
    }

    // 7. POST /api/ai/log (and alias POST /api/usage; guarded by DB quota write guard)
    if (method === 'POST' && (pathname === '/api/ai/log' || pathname === '/api/usage')) {
      const guard = await checkDbWriteGuard(ctx, db);
      if (guard.blocked) {
        return makeDbQuotaGuardResponse(ctx, guard);
      }

      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return jsonRes(ctx, { ok: false, error: 'Invalid JSON request body' }, 400);
      }

      const action = clampString(body?.action, 64, 'research');
      const model = clampString(body?.model, 120, 'platform-ai');
      const charsIn = toSafeInt(body?.charsIn ?? body?.chars_in, 0, 5_000_000);
      const charsOut = toSafeInt(body?.charsOut ?? body?.chars_out, 0, 5_000_000);
      const topicId = clampString(body?.topicId ?? body?.topic_id, 80, '');

      await db.run(
        `INSERT INTO ai_usage_logs (user_sub, action, model, chars_in, chars_out, topic_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userSub, action, model, charsIn, charsOut, topicId]
      );

      await maybeRunLazyMaintenance(ctx, db);

      return jsonRes(ctx, { ok: true }, 201);
    }

    // 8. GET /api/usage (and alias GET /api/ai/log)
    if (method === 'GET' && (pathname === '/api/usage' || pathname === '/api/ai/log')) {
      const agg = await db.get(
        `SELECT
           COUNT(*) AS total_calls,
           COALESCE(SUM(chars_in), 0) AS total_chars_in,
           COALESCE(SUM(chars_out), 0) AS total_chars_out
         FROM ai_usage_logs
         WHERE user_sub = ?`,
        [userSub]
      );

      const rows = await db.all(
        `SELECT id, action, model, chars_in, chars_out, topic_id, created_at
         FROM ai_usage_logs
         WHERE user_sub = ?
         ORDER BY id DESC
         LIMIT 20`,
        [userSub]
      );

      return jsonRes(ctx, {
        ok: true,
        userSub,
        summary: {
          totalCalls: Number(agg?.total_calls || 0),
          totalCharsIn: Number(agg?.total_chars_in || 0),
          totalCharsOut: Number(agg?.total_chars_out || 0),
        },
        recent: rows.map((r) => ({
          id: Number(r.id),
          action: String(r.action || ''),
          model: String(r.model || ''),
          charsIn: Number(r.chars_in || 0),
          charsOut: Number(r.chars_out || 0),
          topicId: String(r.topic_id || ''),
          createdAt: String(r.created_at || ''),
        })),
      });
    }

    // 9. POST /api/fp/events (guarded by DB quota write guard)
    if (method === 'POST' && pathname === '/api/fp/events') {
      const guard = await checkDbWriteGuard(ctx, db);
      if (guard.blocked) {
        return makeDbQuotaGuardResponse(ctx, guard);
      }

      let parsed;
      try {
        parsed = await readJsonBodyWithSize(req);
      } catch {
        return jsonRes(ctx, { ok: false, error: 'Invalid JSON request body' }, 400);
      }

      if (parsed.bytes > MAX_FP_BATCH_BYTES) {
        return jsonRes(ctx, { ok: false, error: 'FP events payload exceeds 64KB limit' }, 413);
      }

      const body = parsed.body;
      const items = Array.isArray(body)
        ? body
        : Array.isArray(body?.events)
          ? body.events
          : body && typeof body === 'object' && (body.eventId || body.event_id || body.domain || body.subtype || body.kind)
            ? [body]
            : null;

      if (!items || items.length === 0) {
        return jsonRes(ctx, { ok: false, error: 'Expected event object or non-empty events array' }, 400);
      }
      if (items.length > MAX_FP_BATCH_COUNT) {
        return jsonRes(ctx, { ok: false, error: `Maximum ${MAX_FP_BATCH_COUNT} events per batch` }, 400);
      }

      // Server-authoritative owner traffic tagging (never trust client-supplied isAdmin)
      const adminCtx = await resolveAdminContext(ctx, db);
      const isOwnerSubMatch = !adminCtx.isAdmin && (await isAdminOwnerSubAsync(ctx, db, userSub));
      const isAdminTraffic = Boolean(adminCtx.isAdmin || isOwnerSubMatch);
      const isAdminFlag = isAdminTraffic ? 1 : 0;

      let accepted = 0;
      for (const raw of items) {
        if (!raw || typeof raw !== 'object') continue;
        const capabilityDim = inferCapabilityDim(raw);
        const domain = clampString(raw.domain, 40, capabilityDim === 'prediction' ? 'poe_sim' : 'dojo_fp');
        const subtype = clampString(raw.subtype ?? raw.kind, 64, capabilityDim);
        const eventId = clampString(
          raw.eventId ?? raw.event_id,
          100,
          `fp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
        );
        const topicId = clampString(raw.topicId ?? raw.topic_id, 80, '');
        const pillarId = clampString(raw.pillarId ?? raw.pillar_id, 80, '');
        const labId = clampString(raw.labId ?? raw.lab_id, 80, '');
        const questionId = clampString(raw.questionId ?? raw.question_id ?? raw.qId, 80, '');
        const score = clamp01(raw.score ?? (raw.passed ? 1 : 0));
        const errRaw = raw.errorMag ?? raw.error_mag ?? raw.errorMetric;
        const errorMag = errRaw !== undefined && errRaw !== null && Number.isFinite(Number(errRaw))
          ? Number(errRaw)
          : null;

        let metaObj = {};
        try {
          if (typeof raw.meta_json === 'string' && raw.meta_json.trim()) {
            const parsedMeta = JSON.parse(raw.meta_json);
            if (parsedMeta && typeof parsedMeta === 'object' && !Array.isArray(parsedMeta)) {
              metaObj = { ...parsedMeta };
            }
          } else if (raw.meta && typeof raw.meta === 'object' && !Array.isArray(raw.meta)) {
            metaObj = { ...raw.meta };
          }
        } catch {
          metaObj = {};
        }

        delete metaObj.isAdmin;
        delete metaObj.adminViewMode;
        delete metaObj.adminAuth;
        metaObj.isAdmin = isAdminFlag;
        if (isAdminTraffic) {
          metaObj.adminViewMode = adminCtx.isAdmin ? adminCtx.viewMode : 'sso_sub';
          metaObj.adminAuth = adminCtx.isAdmin
            ? String(adminCtx.session?.authMethod || 'cookie')
            : 'owner_sub';
        }

        let metaJson = JSON.stringify({ isAdmin: isAdminFlag });
        try {
          const serializedMeta = JSON.stringify(metaObj);
          metaJson = utf8ByteLength(serializedMeta) <= MAX_FP_META_BYTES
            ? serializedMeta
            : JSON.stringify({ isAdmin: isAdminFlag });
        } catch {
          metaJson = JSON.stringify({ isAdmin: isAdminFlag });
        }

        const createdAt = raw.createdAt || raw.created_at
          ? toIsoString(raw.createdAt || raw.created_at)
          : new Date().toISOString();

        const res = await db.run(
          `INSERT OR IGNORE INTO fp_events (
             user_sub, event_id, domain, subtype, capability_dim,
             topic_id, pillar_id, lab_id, question_id, score, error_mag, meta_json, is_admin, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            userSub,
            eventId,
            domain,
            subtype,
            capabilityDim,
            topicId,
            pillarId,
            labId,
            questionId,
            score,
            errorMag,
            metaJson,
            isAdminFlag,
            createdAt,
          ]
        );
        const changes = Number(res?.changes ?? res?.meta?.changes ?? 1);
        if (changes > 0) accepted += 1;
      }

      await maybeRunLazyMaintenance(ctx, db);

      const radar = await recomputeAndStoreRadar(db, userSub);
      return jsonRes(ctx, { ok: true, accepted, isAdmin: isAdminTraffic, radar }, 201);
    }

    // 10. GET /api/fp/radar
    if (method === 'GET' && pathname === '/api/fp/radar') {
      const radar = await recomputeAndStoreRadar(db, userSub);
      return jsonRes(ctx, {
        ok: true,
        userSub,
        radar,
        updatedAt: radar.updatedAt,
      });
    }

    // 11. GET /api/fp/events
    if (method === 'GET' && pathname === '/api/fp/events') {
      const qs = getQueryParams(req);
      const topicId = clampString(qs.get('topicId') || qs.get('topic_id'), 80, '');
      const domain = clampString(qs.get('domain'), 40, '');
      const capabilityDim = clampString(qs.get('capabilityDim') || qs.get('capability_dim'), 40, '');
      const excludeAdmin = qs.get('excludeAdmin') === '1' || qs.get('exclude_admin') === '1';
      const onlyAdmin = qs.get('onlyAdmin') === '1' || qs.get('only_admin') === '1';
      const limit = toSafeInt(qs.get('limit') || 50, 1, 200);

      const where = ['user_sub = ?'];
      const params = [userSub];
      if (topicId) {
        where.push('topic_id = ?');
        params.push(topicId);
      }
      if (domain) {
        where.push('domain = ?');
        params.push(domain);
      }
      if (capabilityDim) {
        where.push('capability_dim = ?');
        params.push(capabilityDim);
      }
      if (excludeAdmin && !onlyAdmin) {
        where.push('COALESCE(is_admin, 0) = 0');
      } else if (onlyAdmin && !excludeAdmin) {
        where.push('COALESCE(is_admin, 0) = 1');
      }
      params.push(limit);

      const rows = await db.all(
        `SELECT id, event_id, domain, subtype, capability_dim, topic_id, pillar_id,
                lab_id, question_id, score, error_mag, meta_json, is_admin, created_at
         FROM fp_events
         WHERE ${where.join(' AND ')}
         ORDER BY id DESC
         LIMIT ?`,
        params
      );

      return jsonRes(ctx, {
        ok: true,
        userSub,
        events: rows.map(mapFpEventRow).filter(Boolean),
      });
    }

    return jsonRes(ctx, { ok: false, error: `Route not found: ${method} ${pathname}` }, 404);
  } catch (err) {
    return jsonRes(
      ctx,
      { ok: false, error: err?.message || 'Internal server error' },
      500
    );
  }
}
