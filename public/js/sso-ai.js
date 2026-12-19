// 求是天枢 · PraxisForge — Congjian SSO (PKCE S256) + Dual-Channel AI Streaming + Telemetry

import { getAnonSub } from './core/anon-id.js';

export const SITE_SLUG = 'praxisforge';
export const CONGJIAN_ORIGIN = 'https://claudeai.chat';

const STORAGE_TOKEN = 'oc_visitor_tok';
const STORAGE_USER = 'oc_visitor_user';
const STORAGE_STATE = 'oc_oauth_state';
const STORAGE_VERIFIER = 'oc_pkce_verifier';
const STORAGE_RETURN_HASH = 'oc_oauth_return_hash';

export const LS_CUSTOM_AI_KEY = 'praxisforge_custom_ai_v1';
export const LS_USAGE_KEY = 'praxisforge_usage_v1';
export const LS_AI_PREF_KEY = 'praxisforge_ai_pref_v1';
export const LS_PLATFORM_MODELS_KEY = 'praxisforge_platform_models_v1';

const PLATFORM_MODELS_TTL_MS = 10 * 60 * 1000;
const PLATFORM_MODEL_FAMILY_ORDER = ['DeepSeek', 'GPT', 'Gemini', 'Kimi', '其他'];

const DEFAULT_PLATFORM_MODEL_ITEM = {
  id: '',
  label: '平台默认（自动路由）',
  desc: '由从简平台自动分配',
  family: '自动路由',
  costX: null,
};

export const PLATFORM_MODEL_PRESETS = [
  DEFAULT_PLATFORM_MODEL_ITEM,
  {
    id: 'deepseek-v4-flash',
    label: 'DeepSeek V4.1 Flash (1M)',
    rawName: 'DeepSeek V4.1 Flash (1M)',
    family: 'DeepSeek',
    provider: 'opencodego',
    contextWindow: 1000000,
    costX: 0.5,
    tier: 'budget',
    desc: 'DeepSeek 1M 上下文',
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
    desc: 'GPT 轻量高速',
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
    desc: 'GPT 均衡推理',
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
    desc: 'GPT 旗舰深度研习',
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
    desc: 'Gemini 1M 轻量均衡',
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
    desc: 'Gemini 1M 进阶推理',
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
    desc: 'Gemini 1M 旗舰推理',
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
    desc: 'Kimi 256K 长文研读',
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
    desc: 'Kimi 512K 专业推理',
  },
];

let platformCatalogMemory = {
  models: null,
  source: 'fallback',
  syncedAt: null,
  expiresAt: 0,
  syncedInSession: false,
};
let platformCatalogInFlight = null;

function inferCatalogFamily(raw = {}) {
  const explicit = String(raw.family || '').trim();
  if (PLATFORM_MODEL_FAMILY_ORDER.includes(explicit)) return explicit;
  const id = String(raw.id || '').toLowerCase();
  const provider = String(raw.provider || raw.provider_id || '').toLowerCase();
  const name = String(raw.label || raw.rawName || raw.display_name || '').toLowerCase();
  if (id.includes('deepseek') || name.includes('deepseek') || provider.includes('deepseek')) return 'DeepSeek';
  if (id.includes('gpt') || name.includes('gpt') || provider === 'codex' || provider === 'openai') return 'GPT';
  if (id.includes('gemini') || name.includes('gemini')) return 'Gemini';
  if (id.includes('kimi') || /^k\d/i.test(id) || name.includes('kimi') || provider === 'moonshot') return 'Kimi';
  return '其他';
}

function normalizeCatalogModelList(rawList) {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of rawList) {
    if (!raw || typeof raw !== 'object') continue;
    const id = String(raw.id || '').trim();
    if (!id || seen.has(id)) continue;
    const rawName = String(raw.rawName || raw.display_name || raw.label || id).trim();
    if (/orchestrator/i.test(id) || /orchestrator/i.test(rawName)) continue;
    seen.add(id);

    let label = String(raw.label || rawName || id)
      .trim()
      .replace(/\s*\(Antigravity\)\s*$/i, '')
      .trim();
    if (/-1m$/i.test(id) && !/1m\b/i.test(label) && !/\(1m\)/i.test(label)) {
      label = `${label} (1M)`;
    }

    const costRaw = raw.costX !== undefined && raw.costX !== null ? raw.costX : raw.cost_x;
    const costNum = costRaw !== undefined && costRaw !== null ? Number(costRaw) : NaN;
    const costX = Number.isFinite(costNum) ? costNum : null;
    const ctxRaw = raw.contextWindow !== undefined ? raw.contextWindow : raw.context_window;
    const ctxNum = ctxRaw !== undefined && ctxRaw !== null ? Number(ctxRaw) : NaN;
    const contextWindow = Number.isFinite(ctxNum) && ctxNum > 0 ? Math.round(ctxNum) : null;
    const tier =
      raw.tier ||
      (costX === null ? 'balanced' : costX <= 0.5 ? 'budget' : costX <= 2.0 ? 'balanced' : 'flagship');

    out.push({
      id,
      label: label || id,
      rawName,
      family: inferCatalogFamily(raw),
      provider: String(raw.provider || raw.provider_id || '').trim(),
      contextWindow,
      costX,
      tier,
      desc: String(raw.desc || '').trim(),
    });
  }

  out.sort((a, b) => {
    const fa = PLATFORM_MODEL_FAMILY_ORDER.indexOf(a.family);
    const fb = PLATFORM_MODEL_FAMILY_ORDER.indexOf(b.family);
    const famDiff = (fa === -1 ? 99 : fa) - (fb === -1 ? 99 : fb);
    if (famDiff !== 0) return famDiff;
    const ca = typeof a.costX === 'number' ? a.costX : Infinity;
    const cb = typeof b.costX === 'number' ? b.costX : Infinity;
    if (ca !== cb) return ca - cb;
    return a.id.localeCompare(b.id);
  });

  return out;
}

function readCachedPlatformCatalogFromStorage() {
  try {
    const raw = localStorage.getItem(LS_PLATFORM_MODELS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const savedAt = Number(parsed?.savedAt || 0);
    if (!savedAt || Date.now() - savedAt > PLATFORM_MODELS_TTL_MS) return null;
    const normalized = normalizeCatalogModelList(parsed?.models);
    if (normalized.length === 0) return null;
    return {
      models: [DEFAULT_PLATFORM_MODEL_ITEM, ...normalized],
      source: parsed?.source || 'cache',
      syncedAt: parsed?.syncedAt || new Date(savedAt).toISOString(),
      expiresAt: savedAt + PLATFORM_MODELS_TTL_MS,
    };
  } catch {
    return null;
  }
}

export function getPlatformModelCatalog() {
  if (
    Array.isArray(platformCatalogMemory.models) &&
    platformCatalogMemory.models.length > 1 &&
    (platformCatalogMemory.syncedInSession || Date.now() < platformCatalogMemory.expiresAt)
  ) {
    return platformCatalogMemory.models;
  }
  const fromStorage = readCachedPlatformCatalogFromStorage();
  if (fromStorage) {
    platformCatalogMemory = {
      ...platformCatalogMemory,
      models: fromStorage.models,
      source: fromStorage.source,
      syncedAt: fromStorage.syncedAt,
      expiresAt: fromStorage.expiresAt,
    };
    return fromStorage.models;
  }
  return PLATFORM_MODEL_PRESETS;
}

export function getPlatformModelCatalogMeta() {
  const catalog = getPlatformModelCatalog();
  const realCount = catalog.filter((m) => Boolean(m?.id)).length;
  return {
    source: platformCatalogMemory.models ? platformCatalogMemory.source : 'fallback',
    syncedAt: platformCatalogMemory.syncedAt,
    syncedInSession: Boolean(platformCatalogMemory.syncedInSession),
    count: realCount,
  };
}

export async function fetchPlatformModelCatalog({ force = false } = {}) {
  if (
    !force &&
    platformCatalogMemory.syncedInSession &&
    Array.isArray(platformCatalogMemory.models) &&
    platformCatalogMemory.models.length > 1 &&
    Date.now() < platformCatalogMemory.expiresAt
  ) {
    return {
      models: platformCatalogMemory.models,
      source: 'cache',
      syncedAt: platformCatalogMemory.syncedAt,
    };
  }

  if (platformCatalogInFlight && !force) return platformCatalogInFlight;

  const reqPromise = (async () => {
    const endpoint = force ? '/api/ai/models?refresh=1' : '/api/ai/models';
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 7000) : null;
    try {
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: controller ? controller.signal : undefined,
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || !ct.includes('application/json')) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const normalized = normalizeCatalogModelList(data?.models);
      if (normalized.length === 0) throw new Error('Empty catalog');
      const fullModels = [DEFAULT_PLATFORM_MODEL_ITEM, ...normalized];
      const source = ['live', 'cache', 'fallback'].includes(data?.source) ? data.source : 'live';
      const syncedAt = data?.syncedAt || new Date().toISOString();
      const now = Date.now();
      platformCatalogMemory = {
        models: fullModels,
        source,
        syncedAt,
        expiresAt: now + PLATFORM_MODELS_TTL_MS,
        syncedInSession: true,
      };
      try {
        localStorage.setItem(
          LS_PLATFORM_MODELS_KEY,
          JSON.stringify({ models: normalized, source, syncedAt, savedAt: now })
        );
      } catch {
        // ignore storage quota errors
      }
      return { models: fullModels, source, syncedAt };
    } catch {
      const fallbackModels = getPlatformModelCatalog();
      const syncedAt = platformCatalogMemory.syncedAt || new Date().toISOString();
      platformCatalogMemory = {
        ...platformCatalogMemory,
        models: fallbackModels,
        source: 'fallback',
        syncedAt,
        syncedInSession: true,
      };
      return { models: fallbackModels, source: 'fallback', syncedAt };
    } finally {
      if (timer) clearTimeout(timer);
      if (platformCatalogInFlight === reqPromise) platformCatalogInFlight = null;
    }
  })();

  if (!force) platformCatalogInFlight = reqPromise;
  return reqPromise;
}

let backendAvailable = true;

export function setBackendAvailable(flag) {
  backendAvailable = Boolean(flag);
}

export function isBackendAvailable() {
  return backendAvailable;
}

function base64UrlEncode(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function generateCodeVerifier() {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return base64UrlEncode(arr);
}

async function computeS256Challenge(verifier) {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return base64UrlEncode(new Uint8Array(digest));
}

export function buildCongjianUrl(from = 'site') {
  return `${CONGJIAN_ORIGIN}/?ref=${encodeURIComponent(SITE_SLUG)}&from=${encodeURIComponent(from)}`;
}

// ============================================================================
// Local OpenAI-Compatible API Config (localStorage only)
// ============================================================================

export function getCustomAiConfig() {
  try {
    const raw = localStorage.getItem(LS_CUSTOM_AI_KEY);
    if (!raw) return { baseUrl: '', apiKey: '', model: '', configured: false };
    const parsed = JSON.parse(raw);
    const baseUrl = String(parsed?.baseUrl || '').trim();
    const apiKey = String(parsed?.apiKey || '').trim();
    const model = String(parsed?.model || '').trim();
    return { baseUrl, apiKey, model, configured: Boolean(baseUrl && apiKey) };
  } catch {
    return { baseUrl: '', apiKey: '', model: '', configured: false };
  }
}

export function saveCustomAiConfig({ baseUrl = '', apiKey = '', model = '' } = {}) {
  const clean = {
    baseUrl: String(baseUrl || '').trim().replace(/\/+$/, ''),
    apiKey: String(apiKey || '').trim(),
    model: String(model || '').trim() || 'gpt-4o-mini',
  };
  try {
    localStorage.setItem(LS_CUSTOM_AI_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
  return { ...clean, configured: Boolean(clean.baseUrl && clean.apiKey) };
}

export function clearCustomAiConfig() {
  try {
    localStorage.removeItem(LS_CUSTOM_AI_KEY);
  } catch {
    // ignore
  }
}

function resolveChatCompletionsEndpoint(baseUrl) {
  const clean = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!clean) return '';
  if (/\/chat\/completions$/i.test(clean)) return clean;
  if (/\/v\d+$/i.test(clean)) return `${clean}/chat/completions`;
  return `${clean}/v1/chat/completions`;
}

function resolveModelsEndpoint(baseUrl) {
  const clean = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!clean) return '';
  if (/\/chat\/completions$/i.test(clean)) return clean.replace(/\/chat\/completions$/i, '/models');
  if (/\/models$/i.test(clean)) return clean;
  if (/\/v\d+$/i.test(clean)) return `${clean}/models`;
  return `${clean}/v1/models`;
}

function sanitizeStringList(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const s = String(item || '').trim();
    if (s && !seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
  }
  return out;
}

export function getAiModelPrefs() {
  const fallback = {
    preferredChannel: 'auto',
    ssoModel: '',
    customModels: [],
    ssoCustomModels: [],
  };
  try {
    const raw = localStorage.getItem(LS_AI_PREF_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const preferredChannel = ['auto', 'sso', 'custom'].includes(parsed?.preferredChannel)
      ? parsed.preferredChannel
      : 'auto';
    return {
      preferredChannel,
      ssoModel: String(parsed?.ssoModel || '').trim(),
      customModels: sanitizeStringList(parsed?.customModels),
      ssoCustomModels: sanitizeStringList(parsed?.ssoCustomModels),
    };
  } catch {
    return fallback;
  }
}

export function saveAiModelPrefs(patch = {}) {
  const cur = getAiModelPrefs();
  const nextPreferred =
    patch && Object.prototype.hasOwnProperty.call(patch, 'preferredChannel')
      ? ['auto', 'sso', 'custom'].includes(patch.preferredChannel)
        ? patch.preferredChannel
        : cur.preferredChannel
      : cur.preferredChannel;
  const nextSsoModel =
    patch && Object.prototype.hasOwnProperty.call(patch, 'ssoModel')
      ? String(patch.ssoModel || '').trim()
      : cur.ssoModel;
  const nextCustomModels =
    patch && Object.prototype.hasOwnProperty.call(patch, 'customModels')
      ? sanitizeStringList(patch.customModels)
      : cur.customModels;
  let nextSsoCustomModels =
    patch && Object.prototype.hasOwnProperty.call(patch, 'ssoCustomModels')
      ? sanitizeStringList(patch.ssoCustomModels)
      : cur.ssoCustomModels;

  const catalog = getPlatformModelCatalog();
  if (
    nextSsoModel &&
    !catalog.some((p) => p.id === nextSsoModel) &&
    !nextSsoCustomModels.includes(nextSsoModel)
  ) {
    nextSsoCustomModels = [nextSsoModel, ...nextSsoCustomModels].slice(0, 20);
  }

  const next = {
    preferredChannel: nextPreferred,
    ssoModel: nextSsoModel,
    customModels: nextCustomModels,
    ssoCustomModels: nextSsoCustomModels,
  };
  try {
    localStorage.setItem(LS_AI_PREF_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export async function fetchCustomApiModels() {
  const custom = getCustomAiConfig();
  if (!custom.configured) {
    return { ok: false, models: [], error: '请先填写并保存兼容接口的 API Base URL 与 API Key。' };
  }

  const primaryEndpoint = resolveModelsEndpoint(custom.baseUrl);
  const cleanBase = String(custom.baseUrl || '').trim().replace(/\/+$/, '');
  const candidates = [primaryEndpoint];
  if (cleanBase && !/\/v\d+$/i.test(cleanBase) && !/\/models$/i.test(cleanBase) && !/\/chat\/completions$/i.test(cleanBase)) {
    const alt = `${cleanBase}/models`;
    if (alt !== primaryEndpoint) candidates.push(alt);
  }

  let lastError = '';
  for (const endpoint of candidates) {
    try {
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${custom.apiKey}`,
          Accept: 'application/json',
        },
      });
      if (!res.ok) {
        lastError = `HTTP ${res.status}`;
        continue;
      }
      const data = await res.json().catch(() => null);
      const rawList = Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.models)
          ? data.models
          : Array.isArray(data)
            ? data
            : [];
      const ids = sanitizeStringList(
        rawList.map((item) => (typeof item === 'string' ? item : item?.id || item?.name || ''))
      ).sort((a, b) => a.localeCompare(b));
      if (ids.length === 0) {
        lastError = '接口返回了空的模型列表';
        continue;
      }
      saveAiModelPrefs({ customModels: ids });
      return { ok: true, models: ids, endpoint };
    } catch (err) {
      lastError = err?.message || '网络请求失败';
    }
  }

  return {
    ok: false,
    models: [],
    error: `拉取可用模型列表失败（${lastError || '接口不支持 /models'}），您仍可手动输入模型名称。`,
  };
}

// ============================================================================
// Attribution Events (/__oc_event)
// ============================================================================

let adminTelemetrySuppressed = false;

export function setAdminTelemetrySuppressed(flag) {
  adminTelemetrySuppressed = Boolean(flag);
}

export function isAdminTelemetrySuppressed() {
  return adminTelemetrySuppressed;
}

export function trackEvent(name, slot = '', target = '') {
  if (!backendAvailable) return;
  if (adminTelemetrySuppressed) return;
  try {
    const payload = JSON.stringify({
      event: name,
      name,
      slot,
      target,
      slug: SITE_SLUG,
      path: `${location.pathname}${location.search}`,
      ts: Date.now(),
    });
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/__oc_event', blob);
    } else if (typeof fetch === 'function') {
      fetch('/__oc_event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // never break user flows
  }
}

// ============================================================================
// Auth State & Dual-Channel Readiness
// ============================================================================

export function maskDisplayName(user) {
  if (!user || typeof user !== 'object') return '从简用户';
  const raw = String(
    user.nickname || user.name || user.username || user.email || user.phone || user.sub || '从简用户'
  ).trim();
  if (!raw) return '从简用户';
  if (raw.includes('@')) {
    const [local, domain] = raw.split('@');
    const safeLocal = local.length <= 2 ? `${local[0] || '*'}*` : `${local.slice(0, 2)}***`;
    return `${safeLocal}@${domain}`;
  }
  if (/^\+?\d{7,}$/.test(raw)) {
    return `${raw.slice(0, 3)}****${raw.slice(-4)}`;
  }
  if (raw.length > 14) return `${raw.slice(0, 10)}…`;
  return raw;
}

export function getAuthState() {
  try {
    const token = sessionStorage.getItem(STORAGE_TOKEN) || '';
    const userRaw = sessionStorage.getItem(STORAGE_USER) || '';
    let user = null;
    if (userRaw) {
      try {
        user = JSON.parse(userRaw);
      } catch {
        user = null;
      }
    }
    const loggedIn = Boolean(token);
    const userSub = loggedIn ? String(user?.sub || user?.id || user?.uid || 'member') : 'guest';
    return {
      loggedIn,
      token,
      user,
      userSub,
      displayName: loggedIn ? maskDisplayName(user) : '未登录',
    };
  } catch {
    return { loggedIn: false, token: '', user: null, userSub: 'guest', displayName: '未登录' };
  }
}

export function getAiChannelState() {
  const auth = getAuthState();
  const custom = getCustomAiConfig();
  const prefs = getAiModelPrefs();

  let channel = 'none';
  if (prefs.preferredChannel === 'custom' && custom.configured) {
    channel = 'custom';
  } else if (prefs.preferredChannel === 'sso' && auth.loggedIn) {
    channel = 'sso';
  } else if (auth.loggedIn) {
    channel = 'sso';
  } else if (custom.configured) {
    channel = 'custom';
  }

  if (channel === 'sso') {
    const activeModel = prefs.ssoModel || '平台默认';
    return {
      ready: true,
      channel: 'sso',
      label: prefs.ssoModel ? `从简平台 (${prefs.ssoModel})` : '从简平台模型已授权',
      activeModel,
      auth,
      custom,
      prefs,
    };
  }
  if (channel === 'custom') {
    const activeModel = custom.model || 'custom';
    return {
      ready: true,
      channel: 'custom',
      label: `兼容接口 (${activeModel})`,
      activeModel,
      auth,
      custom,
      prefs,
    };
  }
  return {
    ready: false,
    channel: 'none',
    label: '未授权模型接口',
    activeModel: '',
    auth,
    custom,
    prefs,
  };
}

export function logoutSso() {
  try {
    sessionStorage.removeItem(STORAGE_TOKEN);
    sessionStorage.removeItem(STORAGE_USER);
  } catch {
    // ignore
  }
  trackEvent('sso_logout', 'header', '');
  if (typeof fetch === 'function') {
    return fetch('/api/admin/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      keepalive: true,
    })
      .then(() => ({ ok: true }))
      .catch(() => ({ ok: false }));
  }
  return Promise.resolve({ ok: true });
}

async function probeEdgeSsoMounted() {
  if (!backendAvailable) return false;
  try {
    const res = await fetch('/__oc_site_auth/login?probe=1', {
      method: 'GET',
      redirect: 'manual',
      cache: 'no-store',
    });
    return res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400);
  } catch {
    return false;
  }
}

export async function startSsoLogin(slot = 'header_cta', { onUnavailable } = {}) {
  trackEvent('sso_login_start', slot, '/__oc_site_auth/login');
  const mounted = await probeEdgeSsoMounted();
  if (!mounted) {
    const msg =
      '当前节点暂未挂载从简 SSO 网关（/__oc_site_auth），您可在「账号与模型接口」抽屉中填入 OpenAI 兼容 API Key 立即开启 AI 研习台。';
    if (typeof onUnavailable === 'function') onUnavailable(msg);
    return { ok: false, code: 'EDGE_SSO_UNAVAILABLE', message: msg };
  }

  const state =
    typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const verifier = generateCodeVerifier();
  const challenge = await computeS256Challenge(verifier);

  sessionStorage.setItem(STORAGE_STATE, state);
  sessionStorage.setItem(STORAGE_VERIFIER, verifier);
  if (location.hash) {
    try {
      sessionStorage.setItem(STORAGE_RETURN_HASH, location.hash);
    } catch {
      // ignore
    }
  }

  const redirect = `${location.pathname}${location.search}`;
  location.href =
    `/__oc_site_auth/login?redirect=${encodeURIComponent(redirect)}` +
    `&state=${encodeURIComponent(state)}` +
    `&code_challenge=${encodeURIComponent(challenge)}` +
    `&code_challenge_method=S256` +
    `&scope=profile%20ai`;
  return { ok: true };
}

function cleanOAuthParamsFromUrl() {
  try {
    const url = new URL(location.href);
    const keys = ['code', 'state', 'error', 'error_description'];
    let mutated = false;
    for (const k of keys) {
      if (url.searchParams.has(k)) {
        url.searchParams.delete(k);
        mutated = true;
      }
    }
    let restoredHash = url.hash;
    try {
      const savedHash = sessionStorage.getItem(STORAGE_RETURN_HASH) || '';
      if (savedHash) {
        sessionStorage.removeItem(STORAGE_RETURN_HASH);
        if (!restoredHash && savedHash.startsWith('#')) {
          restoredHash = savedHash;
          mutated = true;
        }
      }
    } catch {
      // ignore
    }
    if (mutated) {
      const next = `${url.pathname}${url.search ? url.search : ''}${restoredHash}`;
      history.replaceState({}, document.title, next);
    }
  } catch {
    // ignore
  }
}

export async function handleSsoCallback() {
  const params = new URLSearchParams(location.search);
  const code = params.get('code');
  const state = params.get('state');
  const error = params.get('error');

  if (error) {
    const desc = params.get('error_description') || error;
    cleanOAuthParamsFromUrl();
    return { handled: true, ok: false, error: `从简授权未完成：${desc}` };
  }

  if (!code) return { handled: false, ok: false };

  const savedState = sessionStorage.getItem(STORAGE_STATE);
  const codeVerifier = sessionStorage.getItem(STORAGE_VERIFIER);

  cleanOAuthParamsFromUrl();
  sessionStorage.removeItem(STORAGE_STATE);
  sessionStorage.removeItem(STORAGE_VERIFIER);

  if (!savedState || !codeVerifier || state !== savedState) {
    return { handled: true, ok: false, error: '登录状态校验失败（state 或 PKCE 不匹配），请重新点击登录。' };
  }

  // V2.10.0: 优先走同源后端 /api/auth/sso-exchange，由服务端验票并按 ADMIN_OWNER_SUBS 签发 HttpOnly 站长会话
  let shouldFallbackDirect = false;
  try {
    const exchangeRes = await fetch('/api/auth/sso-exchange', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ code, code_verifier: codeVerifier }),
    });
    const ct = (exchangeRes.headers.get('content-type') || '').toLowerCase();
    const isMissingRoute =
      exchangeRes.status === 404 ||
      exchangeRes.status === 405 ||
      exchangeRes.status === 501 ||
      !ct.includes('application/json');

    if (isMissingRoute) {
      shouldFallbackDirect = true;
    } else {
      const data = await exchangeRes.json().catch(() => ({}));
      const token = data.token || data.access_token || '';
      const user = data.user || data.profile || {};
      if (!exchangeRes.ok || !token) {
        return {
          handled: true,
          ok: false,
          error: data.message || data.error || `授权换票失败 (HTTP ${exchangeRes.status})`,
        };
      }
      sessionStorage.setItem(STORAGE_TOKEN, token);
      sessionStorage.setItem(STORAGE_USER, JSON.stringify(user));
      trackEvent('sso_login_success', 'oauth_callback', SITE_SLUG);
      return {
        handled: true,
        ok: true,
        user,
        ssoSub: String(data.ssoSub || user?.sub || '').trim(),
        adminReason: String(data.adminReason || ''),
        isAdmin: Boolean(data.isAdmin),
        adminSession: data.adminSession || null,
      };
    }
  } catch {
    // 本地静态无后端场景：优雅降级至原直连换票
    shouldFallbackDirect = true;
  }

  if (!shouldFallbackDirect) {
    return { handled: true, ok: false, error: '从简授权换票未能完成，请重试。' };
  }

  try {
    const tokenEndpoint = `${CONGJIAN_ORIGIN}/api/sites/oauth/token?slug=${encodeURIComponent(SITE_SLUG)}`;
    const res = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, code_verifier: codeVerifier }),
    });
    const data = await res.json().catch(() => ({}));
    const token = data.token || data.access_token || '';
    const user = data.user || data.profile || {};

    if (!res.ok || !token) {
      return { handled: true, ok: false, error: data.message || data.error || `授权换票失败 (HTTP ${res.status})` };
    }

    sessionStorage.setItem(STORAGE_TOKEN, token);
    sessionStorage.setItem(STORAGE_USER, JSON.stringify(user));
    trackEvent('sso_login_success', 'oauth_callback', SITE_SLUG);
    return {
      handled: true,
      ok: true,
      user,
      ssoSub: String(user?.sub || '').trim(),
      adminReason: 'direct_fallback',
      isAdmin: false,
      adminSession: null,
    };
  } catch (err) {
    return { handled: true, ok: false, error: `网络异常，无法完成从简授权：${err?.message || '请稍后重试'}` };
  }
}

export async function verifyExistingSsoForAdmin() {
  const auth = getAuthState();
  if (!auth.loggedIn || !auth.token) {
    return { ok: false, verified: false, status: 0, error: 'NO_SSO_TOKEN', isAdmin: false };
  }
  try {
    const res = await fetch('/api/auth/sso-verify', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        verified: false,
        status: res.status,
        error: String(data?.error || 'SSO_VERIFY_FAILED'),
        message: String(data?.message || `从简凭证核验失败 (HTTP ${res.status})`),
        isAdmin: false,
      };
    }
    if (data?.user && typeof data.user === 'object') {
      try {
        sessionStorage.setItem(STORAGE_USER, JSON.stringify(data.user));
      } catch {
        // ignore
      }
    }
    return {
      ok: true,
      verified: Boolean(data?.verified),
      status: res.status,
      isAdmin: Boolean(data?.isAdmin),
      user: data?.user || auth.user,
      ssoSub: String(data?.ssoSub || data?.user?.sub || auth.userSub || '').trim(),
      adminReason: String(data?.adminReason || ''),
      adminSession: data?.adminSession || null,
    };
  } catch (err) {
    return {
      ok: false,
      verified: false,
      status: 0,
      error: 'NETWORK_ERROR',
      message: `网络连接异常：${err?.message || '请重试'}`,
      isAdmin: false,
    };
  }
}

// ============================================================================
// Backend Health Probe & Usage Telemetry
// ============================================================================

export async function probeBackendHealth() {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 4500) : null;
  try {
    const res = await fetch('/api/health', {
      method: 'GET',
      cache: 'no-store',
      signal: controller ? controller.signal : undefined,
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !ct.includes('application/json')) {
      setBackendAvailable(false);
      return { ok: false };
    }
    const data = await res.json().catch(() => null);
    if (data && data.ok) {
      setBackendAvailable(true);
      return {
        ok: true,
        service: data.service || SITE_SLUG,
        version: data.version || '1.0.0',
        stats: data.stats || { users: 0, notes: 0, aiCalls: 0, radioTracks: 0 },
      };
    }
    setBackendAvailable(false);
    return { ok: false };
  } catch {
    setBackendAvailable(false);
    return { ok: false };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function appendLocalUsageEvent(evt) {
  try {
    const raw = localStorage.getItem(LS_USAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const safeList = Array.isArray(list) ? list : [];
    safeList.unshift({
      id: Date.now(),
      userSub: evt.userSub || 'guest',
      action: evt.action || 'research',
      model: evt.model || 'platform-ai',
      charsIn: Math.max(0, Math.round(Number(evt.charsIn) || 0)),
      charsOut: Math.max(0, Math.round(Number(evt.charsOut) || 0)),
      topicId: evt.topicId || '',
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    });
    localStorage.setItem(LS_USAGE_KEY, JSON.stringify(safeList.slice(0, 200)));
  } catch {
    // ignore
  }
}

export function getLocalUsageStats() {
  try {
    const raw = localStorage.getItem(LS_USAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const safeList = Array.isArray(list) ? list : [];
    let totalCharsIn = 0;
    let totalCharsOut = 0;
    for (const item of safeList) {
      totalCharsIn += Math.max(0, Number(item?.charsIn) || 0);
      totalCharsOut += Math.max(0, Number(item?.charsOut) || 0);
    }
    return { totalCalls: safeList.length, totalCharsIn, totalCharsOut, recent: safeList.slice(0, 20) };
  } catch {
    return { totalCalls: 0, totalCharsIn: 0, totalCharsOut: 0, recent: [] };
  }
}

export async function recordUsage({ action = 'research', model = 'platform-ai', charsIn = 0, charsOut = 0, topicId = '' } = {}) {
  const auth = getAuthState();
  const userSub = auth.loggedIn && auth.userSub && auth.userSub !== 'guest' ? auth.userSub : getAnonSub();
  const payload = {
    userSub,
    action,
    model: model || 'platform-ai',
    charsIn: Math.max(0, Math.round(charsIn)),
    charsOut: Math.max(0, Math.round(charsOut)),
    topicId: topicId || '',
  };
  appendLocalUsageEvent(payload);
  if (!backendAvailable) return;
  try {
    await fetch('/api/ai/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Visitor-Sub': userSub },
      body: JSON.stringify(payload),
    });
  } catch {
    // Local usage already recorded
  }
}

// ============================================================================
// Dual-Channel Streaming AI Caller
// ============================================================================

export class PlatformAiError extends Error {
  constructor(
    message,
    { code = 'AI_ERROR', status = 0, rechargeUrl = '', requestedModel = '', model = '', finishReason = '' } = {}
  ) {
    super(message);
    this.name = 'PlatformAiError';
    this.code = code;
    this.status = status;
    this.rechargeUrl = rechargeUrl;
    this.requestedModel = requestedModel;
    this.model = model;
    this.finishReason = finishReason;
  }
}

function firstNonEmpty(...vals) {
  for (const v of vals) {
    if (typeof v === 'string' && v.length > 0) return v;
  }
  return '';
}

function extractContentField(val) {
  if (typeof val === 'string') return { text: val, reasoning: '' };
  if (!Array.isArray(val)) return { text: '', reasoning: '' };
  let text = '';
  let reasoning = '';
  for (const part of val) {
    if (typeof part === 'string') {
      text += part;
      continue;
    }
    if (!part || typeof part !== 'object') continue;
    const pType = String(part.type || '').toLowerCase();
    if (pType === 'thinking' || pType === 'reasoning' || pType === 'thought' || pType === 'reasoning_content') {
      reasoning += firstNonEmpty(part.thinking, part.reasoning, part.reasoning_content, part.text, part.content);
    } else {
      text += firstNonEmpty(part.text, part.content, part.value);
      const extraReason = firstNonEmpty(part.thinking, part.reasoning, part.reasoning_content);
      if (extraReason) reasoning += extraReason;
    }
  }
  return { text, reasoning };
}

export function extractChunkParts(parsed) {
  if (!parsed || typeof parsed !== 'object') {
    return { text: '', reasoning: '', model: '', finishReason: '', error: '' };
  }
  const model = firstNonEmpty(parsed.model, parsed.response?.model);
  const choice = Array.isArray(parsed.choices) ? parsed.choices[0] : null;
  const deltaObj = choice?.delta && typeof choice.delta === 'object' ? choice.delta : null;
  const msgObj = choice?.message && typeof choice.message === 'object' ? choice.message : null;

  let error = '';
  if (parsed.error) {
    error =
      typeof parsed.error === 'string'
        ? parsed.error
        : firstNonEmpty(parsed.error.message, parsed.error.code, JSON.stringify(parsed.error));
  } else if (parsed.type === 'error') {
    error = firstNonEmpty(parsed.error?.message, parsed.message, '流式响应返回错误');
  }

  const finishReason = firstNonEmpty(
    choice?.finish_reason,
    parsed.finish_reason,
    parsed.stop_reason,
    parsed.delta?.stop_reason,
    parsed.response?.status === 'incomplete' ? 'length' : ''
  );

  const deltaContent = extractContentField(deltaObj?.content);
  const msgContent = extractContentField(msgObj?.content);
  const topContent = extractContentField(parsed.content);

  const responseTextDelta = parsed.type === 'response.output_text.delta' ? parsed.delta : '';
  const anthropicTextDelta =
    parsed.type === 'content_block_delta' && parsed.delta?.type === 'text_delta' ? parsed.delta?.text : '';
  const anthropicThinkingDelta =
    parsed.type === 'content_block_delta' && parsed.delta?.type === 'thinking_delta' ? parsed.delta?.thinking : '';
  const responseReasonDelta =
    parsed.type === 'response.reasoning_summary_text.delta' || parsed.type === 'response.reasoning.delta'
      ? parsed.delta
      : '';

  const text = firstNonEmpty(
    deltaContent.text,
    msgContent.text,
    choice?.text,
    typeof responseTextDelta === 'string' ? responseTextDelta : '',
    anthropicTextDelta,
    parsed.output_text,
    parsed.delta?.text,
    topContent.text
  );

  const reasoning = firstNonEmpty(
    deltaObj?.reasoning_content,
    deltaObj?.reasoning,
    deltaObj?.thinking,
    deltaContent.reasoning,
    msgObj?.reasoning_content,
    msgObj?.reasoning,
    msgObj?.thinking,
    msgContent.reasoning,
    anthropicThinkingDelta,
    typeof responseReasonDelta === 'string' ? responseReasonDelta : '',
    parsed.reasoning_content,
    parsed.reasoning,
    parsed.thinking,
    topContent.reasoning
  );

  return { text, reasoning, model, finishReason, error };
}

function getPartialTagSuffixLength(str, tag) {
  const lower = str.toLowerCase();
  const maxLen = Math.min(lower.length, tag.length - 1);
  for (let len = maxLen; len >= 1; len -= 1) {
    if (lower.endsWith(tag.slice(0, len))) return len;
  }
  return 0;
}

function createThinkSplitter({ onText, onReasoning }) {
  let inThink = false;
  let carry = '';

  const push = (chunk) => {
    if (!chunk) return;
    carry += chunk;
    while (carry.length > 0) {
      if (!inThink) {
        const match = /<think>/i.exec(carry);
        if (match) {
          const before = carry.slice(0, match.index);
          if (before) onText(before);
          carry = carry.slice(match.index + match[0].length);
          inThink = true;
          continue;
        }
        const suffixLen = getPartialTagSuffixLength(carry, '<think>');
        const safe = suffixLen > 0 ? carry.slice(0, carry.length - suffixLen) : carry;
        if (safe) onText(safe);
        carry = suffixLen > 0 ? carry.slice(carry.length - suffixLen) : '';
        break;
      } else {
        const match = /<\/think>/i.exec(carry);
        if (match) {
          const before = carry.slice(0, match.index);
          if (before) onReasoning(before);
          carry = carry.slice(match.index + match[0].length);
          inThink = false;
          continue;
        }
        const suffixLen = getPartialTagSuffixLength(carry, '</think>');
        const safe = suffixLen > 0 ? carry.slice(0, carry.length - suffixLen) : carry;
        if (safe) onReasoning(safe);
        carry = suffixLen > 0 ? carry.slice(carry.length - suffixLen) : '';
        break;
      }
    }
  };

  const flush = () => {
    if (!carry) return;
    if (inThink) onReasoning(carry);
    else onText(carry);
    carry = '';
  };

  return { push, flush };
}

async function consumeChatStreamResponse(res, fallbackModel, callbacks = {}) {
  const onDelta = typeof callbacks === 'function' ? callbacks : callbacks?.onDelta;
  const onReasoning = typeof callbacks === 'function' ? null : callbacks?.onReasoning;

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  let fullText = '';
  let fullReasoning = '';
  let detectedModel = fallbackModel || 'platform-ai';
  let finishReason = '';
  let streamError = '';

  const emitText = (delta) => {
    if (!delta) return;
    fullText += delta;
    if (typeof onDelta === 'function') onDelta(delta, fullText);
  };

  const emitReasoning = (rDelta) => {
    if (!rDelta) return;
    fullReasoning += rDelta;
    if (typeof onReasoning === 'function') onReasoning(rDelta, fullReasoning);
  };

  const thinkSplitter = createThinkSplitter({ onText: emitText, onReasoning: emitReasoning });

  const handleParsedChunk = (parsed) => {
    const parts = extractChunkParts(parsed);
    if (parts.model) detectedModel = parts.model;
    if (parts.finishReason) finishReason = parts.finishReason;
    if (parts.error) streamError = parts.error;
    if (parts.reasoning) emitReasoning(parts.reasoning);
    if (parts.text) thinkSplitter.push(parts.text);
  };

  if (contentType.includes('text/html')) {
    throw new PlatformAiError(
      '当前边缘节点未挂载模型接口（返回了网页而非流式响应），请打开「账号与模型接口」填入兼容 API。',
      { code: 'EDGE_AI_UNAVAILABLE', status: res.status }
    );
  }

  if (contentType.includes('application/json') || !res.body) {
    const payload = await res.json().catch(() => ({}));
    handleParsedChunk(payload);
    thinkSplitter.flush();
    return { text: fullText, reasoning: fullReasoning, model: detectedModel, finishReason, streamError };
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let rawWhole = '';
  let sawSseData = false;

  const processLine = (rawLine) => {
    const line = rawLine.trim();
    if (!line || line.startsWith(':') || !line.startsWith('data:')) return;
    sawSseData = true;
    const dataStr = line.slice(5).trim();
    if (!dataStr || dataStr === '[DONE]') return;
    try {
      handleParsedChunk(JSON.parse(dataStr));
    } catch {
      // ignore partial lines
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    const decoded = decoder.decode(value, { stream: true });
    buffer += decoded;
    if (rawWhole.length < 65536) rawWhole += decoded;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';
    for (const line of lines) processLine(line);
  }
  const tail = decoder.decode();
  buffer += tail;
  if (rawWhole.length < 65536) rawWhole += tail;
  if (buffer.trim()) {
    for (const line of buffer.split(/\r?\n/)) processLine(line);
  }

  if (!sawSseData && !fullText && !fullReasoning && !streamError && rawWhole.trim().startsWith('{')) {
    try {
      handleParsedChunk(JSON.parse(rawWhole.trim()));
    } catch {
      // ignore
    }
  }

  thinkSplitter.flush();
  return { text: fullText, reasoning: fullReasoning, model: detectedModel, finishReason, streamError };
}

async function readErrorDetail(res) {
  let errDetail = '';
  try {
    const clone = typeof res.clone === 'function' ? res.clone() : res;
    const errJson = await clone.json();
    errDetail = errJson?.error?.message || errJson?.message || (typeof errJson?.error === 'string' ? errJson.error : '');
  } catch {
    try {
      errDetail = await res.text();
    } catch {
      errDetail = '';
    }
  }
  return String(errDetail || '').trim();
}

export async function callPlatformAiStream({
  messages,
  temperature = 0.45,
  maxTokens = 4096,
  model,
  channel,
  action = 'research',
  topicId = '',
  onDelta,
  onReasoning,
  onDone,
  signal,
} = {}) {
  const auth = getAuthState();
  const custom = getCustomAiConfig();
  const prefs = getAiModelPrefs();

  if (!auth.loggedIn && !custom.configured) {
    throw new PlatformAiError(
      '请先登录从简账号，或在右上角「账号与模型接口」中填入 OpenAI 兼容 API Key。',
      { code: 'AUTH_REQUIRED', status: 401 }
    );
  }

  const charsIn = Array.isArray(messages)
    ? messages.reduce((sum, m) => sum + String(m?.content || '').length, 0)
    : 0;

  const desiredChannel = ['sso', 'custom'].includes(channel)
    ? channel
    : ['sso', 'custom'].includes(prefs.preferredChannel)
      ? prefs.preferredChannel
      : 'auto';

  let primaryChannel = 'none';
  if (desiredChannel === 'custom' && custom.configured) primaryChannel = 'custom';
  else if (desiredChannel === 'sso' && auth.loggedIn && auth.token) primaryChannel = 'sso';
  else if (auth.loggedIn && auth.token) primaryChannel = 'sso';
  else if (custom.configured) primaryChannel = 'custom';

  const requestedSsoModel =
    model !== undefined ? String(model || '').trim() : String(prefs.ssoModel || '').trim();
  const requestedCustomModel =
    model !== undefined && String(model || '').trim()
      ? String(model).trim()
      : custom.model || 'gpt-4o-mini';

  const sendChannelRequest = async ({ targetChannel, stream, includeMaxTokens }) => {
    if (targetChannel === 'sso') {
      const body = { messages, stream, temperature };
      if (includeMaxTokens && Number(maxTokens) > 0) body.max_tokens = Math.round(Number(maxTokens));
      if (requestedSsoModel) body.model = requestedSsoModel;
      return fetch('/__oc_site_ai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.token}` },
        body: JSON.stringify(body),
        signal,
      });
    }
    const endpoint = resolveChatCompletionsEndpoint(custom.baseUrl);
    const body = { model: requestedCustomModel, messages, stream, temperature };
    if (includeMaxTokens && Number(maxTokens) > 0) body.max_tokens = Math.round(Number(maxTokens));
    return fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custom.apiKey}` },
      body: JSON.stringify(body),
      signal,
    });
  };

  let res = null;
  let usedChannel = primaryChannel;
  let fallbackModelName = primaryChannel === 'custom' ? requestedCustomModel : requestedSsoModel || 'platform-ai';
  let usedMaxTokens = true;

  if (primaryChannel === 'sso') {
    try {
      const proxyRes = await sendChannelRequest({ targetChannel: 'sso', stream: true, includeMaxTokens: true });
      const ct = (proxyRes.headers.get('content-type') || '').toLowerCase();
      const edgeUnavailable =
        ct.includes('text/html') ||
        proxyRes.status === 405 ||
        proxyRes.status === 501 ||
        (proxyRes.status === 404 && !requestedSsoModel && !ct.includes('application/json'));

      if (edgeUnavailable) {
        if (custom.configured && channel !== 'sso') {
          res = null;
        } else {
          throw new PlatformAiError(
            '当前边缘节点尚未挂载 `/__oc_site_ai` 代理，请在「账号与模型接口」填入兼容 API 地址与 Key 后立即使用。',
            { code: 'EDGE_AI_UNAVAILABLE', status: proxyRes.status }
          );
        }
      } else {
        res = proxyRes;
        usedChannel = 'sso';
        fallbackModelName = requestedSsoModel || 'platform-ai';
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw new PlatformAiError('已中断本次研习生成。', { code: 'ABORTED' });
      if (err instanceof PlatformAiError) throw err;
      if (!custom.configured || channel === 'sso') {
        throw new PlatformAiError(`连接平台模型服务失败：${err?.message || '请检查网络'}`, { code: 'NETWORK_ERROR' });
      }
    }
  }

  if (!res && custom.configured) {
    const endpoint = resolveChatCompletionsEndpoint(custom.baseUrl);
    fallbackModelName = requestedCustomModel;
    usedChannel = 'custom';
    try {
      res = await sendChannelRequest({ targetChannel: 'custom', stream: true, includeMaxTokens: true });
    } catch (err) {
      if (err?.name === 'AbortError') throw new PlatformAiError('已中断本次研习生成。', { code: 'ABORTED' });
      throw new PlatformAiError(`无法连接自定义模型接口（${endpoint}）：${err?.message || '请检查 Base URL'}`, {
        code: 'NETWORK_ERROR',
      });
    }
  }

  if (!res) {
    throw new PlatformAiError('暂无可用的模型通道，请登录从简或配置兼容 API。', { code: 'AUTH_REQUIRED' });
  }

  let cachedErrDetail = '';
  if (res.status === 400) {
    cachedErrDetail = await readErrorDetail(res);
    if (/max_tokens/i.test(cachedErrDetail)) {
      usedMaxTokens = false;
      cachedErrDetail = '';
      try {
        res = await sendChannelRequest({ targetChannel: usedChannel, stream: true, includeMaxTokens: false });
      } catch (err) {
        if (err?.name === 'AbortError') throw new PlatformAiError('已中断本次研习生成。', { code: 'ABORTED' });
        throw new PlatformAiError(`重试模型请求失败：${err?.message || '请检查网络'}`, { code: 'NETWORK_ERROR' });
      }
    }
  }

  if (res.status === 401) {
    if (usedChannel === 'sso') {
      try {
        sessionStorage.removeItem(STORAGE_TOKEN);
        sessionStorage.removeItem(STORAGE_USER);
      } catch {
        // ignore
      }
      throw new PlatformAiError('从简账号授权已过期，请重新登录后再调用平台模型。', { code: 'AUTH_EXPIRED', status: 401 });
    }
    throw new PlatformAiError('自定义模型 API Key 鉴权失败 (HTTP 401)，请检查配置。', { code: 'CUSTOM_AUTH_ERROR', status: 401 });
  }

  if (res.status === 402 || res.status === 429) {
    const rechargeUrl = buildCongjianUrl('quota_tip');
    trackEvent('ai_quota_limit', action, String(res.status));
    const msg =
      res.status === 402
        ? '当前账号 AI 额度不足，请前往从简补充额度后继续研习。'
        : '当前请求频率过高或额度受限，请稍候重试。';
    throw new PlatformAiError(msg, { code: 'QUOTA_EXCEEDED', status: res.status, rechargeUrl });
  }

  if (!res.ok) {
    const errDetail = cachedErrDetail || (await readErrorDetail(res));
    if (usedChannel === 'sso' && requestedSsoModel && [400, 403, 404].includes(res.status)) {
      throw new PlatformAiError(
        `指定模型「${requestedSsoModel}」暂不可用 (HTTP ${res.status}${errDetail ? `：${errDetail}` : ''})，可一键切回「平台默认」。`,
        { code: 'MODEL_UNAVAILABLE', status: res.status, requestedModel: requestedSsoModel }
      );
    }
    throw new PlatformAiError(errDetail || `模型接口请求失败 (HTTP ${res.status})`, {
      code: 'HTTP_ERROR',
      status: res.status,
    });
  }

  let streamed;
  try {
    streamed = await consumeChatStreamResponse(res, fallbackModelName, { onDelta, onReasoning });
  } catch (err) {
    if (err?.name === 'AbortError') throw new PlatformAiError('已中断本次研习生成。', { code: 'ABORTED' });
    if (err instanceof PlatformAiError) throw err;
    throw new PlatformAiError(`流式读取中断：${err?.message || '请重试'}`, { code: 'STREAM_ERROR' });
  }

  // Non-streaming fallback when SSE returns empty text & reasoning
  if (!streamed.text && !streamed.reasoning && !streamed.streamError && !signal?.aborted) {
    try {
      const nonStreamRes = await sendChannelRequest({
        targetChannel: usedChannel,
        stream: false,
        includeMaxTokens: usedMaxTokens,
      });
      if (nonStreamRes && nonStreamRes.ok) {
        const fallbackParsed = await consumeChatStreamResponse(
          nonStreamRes,
          streamed.model || fallbackModelName,
          { onDelta, onReasoning }
        );
        if (fallbackParsed.text || fallbackParsed.reasoning || fallbackParsed.streamError) {
          streamed = fallbackParsed;
        }
      }
    } catch (fallbackErr) {
      if (fallbackErr?.name === 'AbortError') throw new PlatformAiError('已中断本次研习生成。', { code: 'ABORTED' });
    }
  }

  const fullText = streamed.text || '';
  const fullReasoning = streamed.reasoning || '';
  const detectedModel = streamed.model || fallbackModelName;
  const finishReason = streamed.finishReason || '';

  if (!fullText && !fullReasoning) {
    if (streamed.streamError) {
      throw new PlatformAiError(`模型流式响应报错：${streamed.streamError}`, {
        code: 'STREAM_ERROR',
        model: detectedModel,
        finishReason,
      });
    }
    throw new PlatformAiError(`模型返回了空内容（model: ${detectedModel}），请重试或切换模型。`, {
      code: 'EMPTY_RESPONSE',
      model: detectedModel,
      finishReason,
    });
  }

  recordUsage({
    action,
    model: detectedModel,
    charsIn,
    charsOut: fullText.length || fullReasoning.length,
    topicId,
  });
  trackEvent('platform_ai_call', action, detectedModel);

  const result = {
    text: fullText,
    reasoning: fullReasoning,
    reasoningOnly: !fullText && Boolean(fullReasoning),
    finishReason,
    model: detectedModel,
    channel: usedChannel,
  };
  if (typeof onDone === 'function') onDone(result);
  return result;
}

export function extractJsonFromAiText(rawText) {
  if (!rawText || typeof rawText !== 'string') throw new Error('模型返回内容为空');
  let cleaned = rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) cleaned = fenceMatch[1].trim();

  const tryParse = (str) => {
    try {
      return JSON.parse(str);
    } catch {
      return JSON.parse(str.replace(/,\s*([}\]])/g, '$1'));
    }
  };

  try {
    return tryParse(cleaned);
  } catch {
    const firstObj = cleaned.indexOf('{');
    const lastObj = cleaned.lastIndexOf('}');
    const firstArr = cleaned.indexOf('[');
    const lastArr = cleaned.lastIndexOf(']');
    const candidates = [];
    if (firstObj !== -1 && lastObj > firstObj) candidates.push(cleaned.slice(firstObj, lastObj + 1));
    if (firstArr !== -1 && lastArr > firstArr) candidates.push(cleaned.slice(firstArr, lastArr + 1));
    for (const c of candidates) {
      try {
        return tryParse(c);
      } catch {
        // continue
      }
    }
    throw new Error('无法解析模型返回的 JSON 结构，请重试。');
  }
}
