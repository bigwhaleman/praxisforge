// 求是天枢 · PraxisForge — 匿名访客独立标识
// 背景：此前所有未登录访客一律发送 X-Visitor-Sub: guest，服务端据此整行覆盖 user_states，
// 导致匿名访客的学习状态互相覆盖、互相可见，且行为数据无法按人分析。
// 本模块为每个浏览器生成一个持久随机 ID（anon-<uuid>），仅存 localStorage，不含任何个人信息。

const LS_ANON_ID_KEY = 'praxisforge_anon_id_v1';
const SESSION_TOKEN_KEY = 'oc_visitor_tok';
const SESSION_USER_KEY = 'oc_visitor_user';
const ANON_ID_RE = /^[a-zA-Z0-9._:-]{8,64}$/;

function randomId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // fall through
  }
  const bytes = new Uint8Array(16);
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
  } catch {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getAnonId() {
  try {
    if (typeof localStorage === 'undefined') return '';
    let id = localStorage.getItem(LS_ANON_ID_KEY) || '';
    if (!ANON_ID_RE.test(id)) {
      id = randomId();
      localStorage.setItem(LS_ANON_ID_KEY, id);
    }
    return id;
  } catch {
    return '';
  }
}

export function getAnonSub() {
  const id = getAnonId();
  return id ? `anon-${id}` : 'guest';
}

// 供不加载 sso-ai.js 的页面（如跨站悬浮窗 float-player.html）使用：
// 先读 sessionStorage 中的从简登录态，未登录则回退匿名 ID。
export function resolveVisitorSub() {
  try {
    const token = sessionStorage.getItem(SESSION_TOKEN_KEY) || '';
    if (token) {
      const user = JSON.parse(sessionStorage.getItem(SESSION_USER_KEY) || 'null');
      const sub = String(user?.sub || user?.id || user?.uid || '').trim();
      if (sub) return sub;
    }
  } catch {
    // ignore
  }
  return getAnonSub();
}
