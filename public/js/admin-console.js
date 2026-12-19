// 求是天枢 · PraxisForge V2.15.0 — 站长身份会话、从简 SSO 自动识别/绑定、双视角切换、流量过滤与四分页管理台
// 契约：api_v210_contract.md 第三章（零前端提权、全部依赖服务端 HttpOnly Cookie pf_admin_session）
import {
  getAuthState,
  setAdminTelemetrySuppressed,
  startSsoLogin,
  verifyExistingSsoForAdmin,
} from './sso-ai.js';

const RADIO_SYNC_CHANNEL = 'praxisforge_radio_sync_v2';
const ADMIN_SSO_INTENT_KEY = 'pf_admin_sso_intent';

const GIFT_SKU_OPTIONS = [
  { sku: 'grounded-calm-s6', label: '第六季《落地的静气》单季 (PFGC)' },
  { sku: 'all-seasons-6', label: '六季全辑通票 S1–S6 共 72 讲 (PFA6)' },
  { sku: 'real-life-ledger-s5', label: '第五季《日子的实情》单季 (PFRL)' },
  { sku: 'breaker-map-s1', label: '第一季《破局者地图》单季 (PFBM)' },
  { sku: 'coord-in-change-s2', label: '第二季《变局里的坐标》单季 (PFCC)' },
  { sku: 'study-readings-s3', label: '第三季《书房的读法》单季 (PFSR)' },
  { sku: 'weight-of-conditions-s4', label: '第四季《条件的重量》单季 (PFWC)' },
];

const SEASON_LABELS = {
  'breaker-map': 'S1 破局者地图',
  'coord-in-change': 'S2 变局里的坐标',
  'study-readings': 'S3 书房的读法',
  'weight-of-conditions': 'S4 条件的重量',
  'real-life-ledger': 'S5 日子的实情',
  'grounded-calm': 'S6 落地的静气',
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n < 0) return '0 B';
  if (n >= 1024 * 1024 * 1024) return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GiB`;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MiB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${Math.round(n)} B`;
}

function formatYuanFromCents(cents) {
  const n = Number(cents);
  if (!Number.isFinite(n)) return '¥0';
  const y = n / 100;
  return `¥${Number.isInteger(y) ? y : y.toFixed(2).replace(/\.?0+$/, '')}`;
}

function formatTimestamp(val) {
  if (!val) return '—';
  let ms = 0;
  if (typeof val === 'number') {
    ms = val < 1e12 ? val * 1000 : val;
  } else if (/^\d+$/.test(String(val).trim())) {
    const num = Number(val);
    ms = num < 1e12 ? num * 1000 : num;
  } else {
    const parsed = Date.parse(String(val));
    if (Number.isFinite(parsed)) ms = parsed;
    else return String(val);
  }
  try {
    const d = new Date(ms);
    const pad = (x) => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return String(val);
  }
}

function broadcastAdminChange(reason = 'admin_change') {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(RADIO_SYNC_CHANNEL);
      bc.postMessage({
        type: 'admin_session_change',
        role: 'main',
        reason,
        ts: Date.now(),
      });
      bc.close();
    }
  } catch {
    // ignore
  }
}

class AdminConsoleController {
  constructor() {
    this.toastFn = null;
    this.openDrawerFn = null;
    this.closeDrawersFn = null;
    this.onStateChangeFn = null;
    this.initialized = false;
    this.modalRoot = null;

    this.state = {
      checked: false,
      isAdmin: false,
      viewMode: 'visitor', // 'admin' | 'visitor'
      effectiveAdminAccess: false,
      session: null,
      passcodeLoginEnabled: true,

      loginModalOpen: false,
      loginBusy: false,
      loginError: '',
      showPasscode: false,
      ssoChecking: false,
      unmatchedSsoSub: '',
      unmatchedSsoName: '',
      bindCurrentSsoOnLogin: true,
      replaceEnvOnBind: false,

      consoleOpen: false,
      activeTab: 'overview', // 'overview' | 'promo' | 'orders' | 'session'
      overviewLoading: false,
      overviewError: '',
      overview: null,

      busyKey: '',
      lastMaintenanceNote: '',

      giftSku: 'grounded-calm-s6',
      giftNote: '',
      giftBusy: false,
      giftError: '',
      lastIssuedGift: null,
    };
  }

  _toast(msg, type = 'info') {
    if (typeof this.toastFn === 'function') this.toastFn(msg, type);
  }

  _notifyChange(reason = 'session') {
    this.renderChrome();
    if (this.state.consoleOpen || this.state.loginModalOpen) {
      this.renderModals();
    }
    try {
      window.dispatchEvent(
        new CustomEvent('praxisforge:admin-change', {
          detail: { reason, ...this.getState() },
        })
      );
    } catch {
      // ignore
    }
    if (typeof this.onStateChangeFn === 'function') {
      try {
        this.onStateChangeFn(reason, this.getState());
      } catch {
        // isolate subscriber errors
      }
    }
  }

  getState() {
    return {
      checked: this.state.checked,
      isAdmin: this.state.isAdmin,
      viewMode: this.state.viewMode,
      effectiveAdminAccess: this.state.effectiveAdminAccess,
      session: this.state.session ? { ...this.state.session } : null,
      passcodeLoginEnabled: this.state.passcodeLoginEnabled,
      consoleOpen: this.state.consoleOpen,
      loginModalOpen: this.state.loginModalOpen,
      activeTab: this.state.activeTab,
    };
  }

  isAdmin() {
    return Boolean(this.state.isAdmin);
  }

  isEffectiveAdminAccess() {
    return Boolean(this.state.isAdmin && this.state.effectiveAdminAccess && this.state.viewMode === 'admin');
  }

  getViewMode() {
    return this.state.viewMode;
  }

  init({ toast = null, openDrawer = null, closeDrawers = null, onStateChange = null } = {}) {
    this.toastFn = toast;
    this.openDrawerFn = openDrawer;
    this.closeDrawersFn = closeDrawers;
    this.onStateChangeFn = onStateChange;

    if (this.initialized) return;
    this.initialized = true;

    this._ensureModalRoot();
    this._bindGlobalEvents();
    this.renderChrome();
    this.refreshSession({ silent: true, triggerChangeIfAdmin: true });
  }

  _ensureModalRoot() {
    if (typeof document === 'undefined') return;
    let root = document.getElementById('pf-admin-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'pf-admin-modal-root';
      document.body.appendChild(root);
    }
    this.modalRoot = root;
  }

  _bindGlobalEvents() {
    if (typeof document === 'undefined') return;

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.state.loginModalOpen) {
          this.closeLoginModal();
        } else if (this.state.consoleOpen) {
          this.closeConsole();
        }
      }
    });

    // Topbar & visitor preview bar delegation
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-pf-admin-chrome]');
      if (!btn) return;
      const act = btn.dataset.pfAdminChrome;
      if (act === 'open-console') {
        this.openConsole('overview');
      } else if (act === 'switch-to-visitor') {
        await this.setViewMode('visitor');
      } else if (act === 'switch-to-admin') {
        await this.setViewMode('admin');
      }
    });

    // Modal root delegation
    this.modalRoot?.addEventListener('click', async (e) => {
      const backdrop = e.target.closest('[data-admin-backdrop]');
      if (backdrop && e.target === backdrop) {
        const which = backdrop.dataset.adminBackdrop;
        if (which === 'login') this.closeLoginModal();
        else if (which === 'console') this.closeConsole();
        return;
      }

      const closeBtn = e.target.closest('[data-admin-close]');
      if (closeBtn) {
        const which = closeBtn.dataset.adminClose;
        if (which === 'login') this.closeLoginModal();
        else if (which === 'console') this.closeConsole();
        return;
      }

      const togglePwd = e.target.closest('[data-admin-toggle-passcode]');
      if (togglePwd) {
        this.state.showPasscode = !this.state.showPasscode;
        const inp = this.modalRoot.querySelector('#pf-admin-passcode-input');
        if (inp) inp.type = this.state.showPasscode ? 'text' : 'password';
        togglePwd.textContent = this.state.showPasscode ? '隐藏' : '显示';
        return;
      }

      const tabBtn = e.target.closest('[data-admin-tab]');
      if (tabBtn) {
        const tab = tabBtn.dataset.adminTab;
        if (['overview', 'promo', 'orders', 'session'].includes(tab)) {
          this.state.activeTab = tab;
          this.renderModals();
        }
        return;
      }

      const actBtn = e.target.closest('[data-admin-action]');
      if (!actBtn) return;
      const act = actBtn.dataset.adminAction;

      if (act === 'refresh-overview') {
        await this.fetchOverview({ silent: false });
      } else if (act === 'set-view-mode') {
        const mode = actBtn.dataset.mode === 'visitor' ? 'visitor' : 'admin';
        await this.setViewMode(mode);
      } else if (act === 'toggle-view-mode') {
        const next = this.state.viewMode === 'admin' ? 'visitor' : 'admin';
        await this.setViewMode(next);
      } else if (act === 'logout') {
        await this.logout();
      } else if (act === 'maintenance') {
        await this.runMaintenance();
      } else if (act === 'set-promo') {
        const albumSlug = actBtn.dataset.slug || '';
        const mode = actBtn.dataset.mode || '';
        if (albumSlug && mode) {
          await this.updatePromoMode(albumSlug, mode);
        }
      } else if (act === 'sso-recognize') {
        await this.tryAutoRecognizeViaSso({ interactive: true, slot: 'admin_login_modal' });
      } else if (act === 'bind-current-sso') {
        await this.bindCurrentSsoAccount({ replaceEnvSubs: actBtn.dataset.replaceEnv === '1' });
      } else if (act === 'remove-sso-sub') {
        const sub = actBtn.dataset.sub || '';
        if (sub) await this.removeBoundSsoSub(sub);
      } else if (act === 'toggle-ignore-env') {
        const ignoreEnv = actBtn.dataset.ignore === '1';
        await this.setIgnoreEnvSsoSubs(ignoreEnv);
      } else if (act === 'copy-gift-code') {
        const code = actBtn.dataset.code || '';
        if (code) {
          try {
            await navigator.clipboard.writeText(code);
            this._toast(`已复制赠礼激活码：${code}`, 'success');
          } catch {
            this._toast(`请手动复制激活码：${code}`, 'info');
          }
        }
      } else if (act === 'revoke-entitlement') {
        const orderNo = actBtn.dataset.orderNo || '';
        if (orderNo) {
          await this.revokeGiftEntitlement(orderNo);
        }
      }
    });

    this.modalRoot?.addEventListener('submit', async (e) => {
      if (e.target.id === 'pf-admin-login-form') {
        e.preventDefault();
        const fd = new FormData(e.target);
        const passcode = String(fd.get('passcode') || '');
        const bindCurrentSso = fd.get('bindCurrentSso') === 'on';
        const replaceEnvSubs = fd.get('replaceEnvSubs') === 'on';
        this.state.bindCurrentSsoOnLogin = bindCurrentSso;
        this.state.replaceEnvOnBind = replaceEnvSubs;
        await this.submitPasscodeLogin(passcode, { bindCurrentSso, replaceEnvSubs });
        return;
      }
      if (e.target.id === 'pf-admin-gift-form') {
        e.preventDefault();
        const fd = new FormData(e.target);
        const sku = String(fd.get('sku') || 'grounded-calm-s6').trim();
        const note = String(fd.get('note') || '').trim();
        this.state.giftSku = sku;
        this.state.giftNote = note;
        await this.issueGiftCode(sku, note);
      }
    });
  }

  async refreshSession({ silent = true, triggerChangeIfAdmin = false } = {}) {
    try {
      const res = await fetch('/api/admin/session', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || !ct.includes('application/json')) {
        this.state.checked = true;
        this.state.isAdmin = false;
        this.state.viewMode = 'visitor';
        this.state.effectiveAdminAccess = false;
        this.state.session = null;
        this.renderChrome();
        return this.getState();
      }
      const data = await res.json();
      const prevAdmin = this.state.isAdmin;
      const prevView = this.state.viewMode;
      const prevAccess = this.state.effectiveAdminAccess;

      this.state.checked = true;
      this.state.isAdmin = Boolean(data?.isAdmin);
      this.state.viewMode = data?.viewMode === 'admin' ? 'admin' : 'visitor';
      this.state.effectiveAdminAccess = Boolean(data?.effectiveAdminAccess);
      this.state.session = data?.session || null;
      if (typeof data?.passcodeLoginEnabled === 'boolean') {
        this.state.passcodeLoginEnabled = data.passcodeLoginEnabled;
      }
      if (!this.state.isAdmin && this.state.consoleOpen) {
        this.state.consoleOpen = false;
      }

      const changed =
        prevAdmin !== this.state.isAdmin ||
        prevView !== this.state.viewMode ||
        prevAccess !== this.state.effectiveAdminAccess;

      if (changed || (triggerChangeIfAdmin && this.state.isAdmin)) {
        this._notifyChange('session_sync');
      } else {
        this.renderChrome();
      }
      return this.getState();
    } catch {
      this.state.checked = true;
      this.renderChrome();
      if (!silent) this._toast('无法连接站长会话服务（当前可能为本地离线模式）。', 'warn');
      return this.getState();
    }
  }

  openLoginModal() {
    this.closeDrawersFn?.();
    this.state.loginModalOpen = true;
    this.state.loginError = '';
    this.state.showPasscode = false;
    this.renderModals();
    document.body.classList.add('af-drawer-lock');
    requestAnimationFrame(() => {
      document.getElementById('pf-admin-passcode-input')?.focus();
    });
  }

  closeLoginModal() {
    this.state.loginModalOpen = false;
    this.state.loginError = '';
    this.state.loginBusy = false;
    this.renderModals();
    if (!this.state.consoleOpen) {
      document.body.classList.remove('af-drawer-lock');
    }
  }

  applySessionSnapshot(session, { broadcast = true } = {}) {
    if (!session || typeof session !== 'object') return;
    this.state.checked = true;
    this.state.isAdmin = true;
    this.state.viewMode = session.viewMode === 'visitor' ? 'visitor' : 'admin';
    this.state.effectiveAdminAccess = this.state.viewMode === 'admin';
    this.state.session = { ...session };
    this.state.unmatchedSsoSub = '';
    this.state.unmatchedSsoName = '';
    this.state.loginModalOpen = false;
    this.state.loginBusy = false;
    this.state.loginError = '';
    if (typeof document !== 'undefined' && !this.state.consoleOpen) {
      document.body.classList.remove('af-drawer-lock');
    }
    if (broadcast) broadcastAdminChange('sso_login');
    this._notifyChange('sso_login');
  }

  handlePostSsoBootstrap(cb) {
    let hadAdminSsoIntent = false;
    try {
      hadAdminSsoIntent = sessionStorage.getItem(ADMIN_SSO_INTENT_KEY) === '1';
      if (cb?.handled) sessionStorage.removeItem(ADMIN_SSO_INTENT_KEY);
    } catch {
      // ignore
    }

    if (cb?.handled && cb.ok) {
      if (cb.isAdmin && cb.adminSession) {
        this.applySessionSnapshot(cb.adminSession, { broadcast: true });
        return;
      }
      const sub = String(cb.ssoSub || cb.user?.sub || '').trim();
      const auth = getAuthState();
      if (sub) {
        this.state.unmatchedSsoSub = sub;
        this.state.unmatchedSsoName = auth.displayName || '';
      }
      if (hadAdminSsoIntent) {
        this.state.bindCurrentSsoOnLogin = true;
        this.openLoginModal();
      }
      return;
    }

    // No OAuth callback in URL: if browser already holds an SSO token in sessionStorage
    // (e.g. logged in before V2.10 or after a tab reload), silently ask server to verify & upgrade.
    const auth = getAuthState();
    if (auth.loggedIn && auth.token) {
      setTimeout(() => {
        if (!this.state.isAdmin) {
          this.tryAutoRecognizeViaSso({ interactive: false });
        }
      }, 250);
    }
  }

  async tryAutoRecognizeViaSso({ interactive = false, slot = 'admin_entry' } = {}) {
    if (this.state.ssoChecking) return { ok: false, busy: true };
    const auth = getAuthState();

    if (!auth.loggedIn || !auth.token) {
      if (!interactive) return { ok: false, isAdmin: false };
      try {
        sessionStorage.setItem(ADMIN_SSO_INTENT_KEY, '1');
      } catch {
        // ignore
      }
      this.closeLoginModal();
      this.closeDrawersFn?.();
      await startSsoLogin(slot, {
        onUnavailable: (msg) => this._toast(msg, 'warn'),
      });
      return { ok: true, redirected: true };
    }

    this.state.ssoChecking = true;
    this.state.loginError = '';
    if (this.state.loginModalOpen) this.renderModals();
    try {
      const res = await verifyExistingSsoForAdmin();
      if (res.ok && res.isAdmin && res.adminSession) {
        this.state.ssoChecking = false;
        this.applySessionSnapshot(res.adminSession, { broadcast: true });
        this._toast('✓ 已通过从简账号自动识别站长身份，全站 160 讲已开启全免畅听。', 'success');
        return { ok: true, isAdmin: true };
      }
      if (res.ok && res.verified && !res.isAdmin) {
        this.state.ssoChecking = false;
        this.state.unmatchedSsoSub = String(res.ssoSub || auth.userSub || '').trim();
        this.state.unmatchedSsoName = auth.displayName || '';
        this.state.bindCurrentSsoOnLogin = true;
        if (interactive) {
          this.openLoginModal();
          this._toast('已核验当前从简账号，但尚未加入本站站长白名单；输入一次站长口令即可自动绑定。', 'info');
        } else {
          this._notifyChange('sso_unmatched');
        }
        return { ok: true, isAdmin: false, ssoSub: this.state.unmatchedSsoSub };
      }

      // Token invalid/expired (401/403)
      this.state.ssoChecking = false;
      if (interactive) {
        try {
          sessionStorage.setItem(ADMIN_SSO_INTENT_KEY, '1');
        } catch {
          // ignore
        }
        this.closeLoginModal();
        this.closeDrawersFn?.();
        await startSsoLogin(slot, {
          onUnavailable: (msg) => this._toast(msg, 'warn'),
        });
        return { ok: true, redirected: true };
      }
      return { ok: false, isAdmin: false };
    } catch {
      this.state.ssoChecking = false;
      if (this.state.loginModalOpen) this.renderModals();
      if (interactive) this._toast('从简身份核验请求失败，请稍后重试或使用站长口令登录。', 'warn');
      return { ok: false, isAdmin: false };
    }
  }

  async bindCurrentSsoAccount({ replaceEnvSubs = false } = {}) {
    const auth = getAuthState();
    if (!auth.loggedIn || !auth.token) {
      this._toast('当前浏览器尚未登录从简账号，正在跳转从简 SSO 授权…', 'info');
      try {
        sessionStorage.setItem(ADMIN_SSO_INTENT_KEY, '1');
      } catch {
        // ignore
      }
      await startSsoLogin('admin_console_bind', { onUnavailable: (m) => this._toast(m, 'warn') });
      return;
    }
    this.state.busyKey = 'sso-bind';
    this.renderModals();
    try {
      const res = await fetch('/api/admin/sso-owners', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ action: 'bind_token', token: auth.token, replaceEnvSubs }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        this._toast(data?.message || data?.error || `绑定失败 (HTTP ${res.status})`, 'error');
        return;
      }
      if (this.state.overview) {
        this.state.overview.ssoOwners = data.ssoOwners;
      }
      this.state.unmatchedSsoSub = '';
      this._toast(`✓ 已绑定从简站长账号：${data.boundSub}，今后使用该账号登录将自动识别站长！`, 'success');
    } catch {
      this._toast('网络异常，未能绑定当前从简账号。', 'error');
    } finally {
      this.state.busyKey = '';
      this.renderModals();
    }
  }

  async removeBoundSsoSub(sub) {
    this.state.busyKey = `sso-rm-${sub}`;
    this.renderModals();
    try {
      const res = await fetch('/api/admin/sso-owners', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ action: 'remove_sub', sub }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        this._toast(data?.message || data?.error || `移除失败 (HTTP ${res.status})`, 'error');
        return;
      }
      if (this.state.overview) {
        this.state.overview.ssoOwners = data.ssoOwners;
      }
      this._toast(`已移除绑定账号：${sub}`, 'info');
    } catch {
      this._toast('网络异常，未能移除绑定账号。', 'error');
    } finally {
      this.state.busyKey = '';
      this.renderModals();
    }
  }

  async setIgnoreEnvSsoSubs(ignoreEnv) {
    this.state.busyKey = 'sso-ignore-env';
    this.renderModals();
    try {
      const res = await fetch('/api/admin/sso-owners', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ action: 'set_ignore_env', ignoreEnv: Boolean(ignoreEnv) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        this._toast(data?.message || data?.error || `切换失败 (HTTP ${res.status})`, 'error');
        return;
      }
      if (this.state.overview) {
        this.state.overview.ssoOwners = data.ssoOwners;
      }
      this._toast(ignoreEnv ? '已停用环境变量旧默认白名单，仅认已核验绑定账号。' : '已恢复合并环境变量白名单。', 'success');
    } catch {
      this._toast('网络异常，切换失败。', 'error');
    } finally {
      this.state.busyKey = '';
      this.renderModals();
    }
  }

  async submitPasscodeLogin(passcode, { bindCurrentSso = false, replaceEnvSubs = false } = {}) {
    const clean = String(passcode || '').trim();
    if (!clean) {
      this.state.loginError = '请输入站长口令。';
      this.renderModals();
      return;
    }
    if (this.state.loginBusy) return;
    this.state.loginBusy = true;
    this.state.loginError = '';
    this.renderModals();

    const auth = getAuthState();
    const payload = { passcode: clean };
    if (bindCurrentSso && auth.loggedIn && auth.token) {
      payload.bindSsoToken = auth.token;
      payload.replaceEnvSubs = Boolean(replaceEnvSubs);
    }

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        if (res.status === 429 || data?.error === 'ADMIN_RATE_LIMITED') {
          const sec = Number(data?.retryAfterSec || 900);
          this.state.loginError =
            data?.message || `尝试次数过多，请 ${Math.ceil(sec / 60)} 分钟后再试。`;
        } else if (res.status === 503 || data?.error === 'ADMIN_PASSCODE_NOT_CONFIGURED') {
          this.state.loginError = '当前站点尚未配置站长口令（ADMIN_PASSCODE_HASH），请使用从简 SSO 站长账号登录。';
        } else {
          this.state.loginError = data?.message || '站长口令不正确，请核对后重试。';
        }
        this.state.loginBusy = false;
        this.renderModals();
        return;
      }

      this.state.checked = true;
      this.state.isAdmin = true;
      this.state.viewMode = data?.viewMode === 'visitor' ? 'visitor' : 'admin';
      this.state.effectiveAdminAccess = Boolean(data?.effectiveAdminAccess ?? (this.state.viewMode === 'admin'));
      this.state.session = data?.session || null;
      this.state.unmatchedSsoSub = '';
      this.state.loginBusy = false;
      this.state.loginModalOpen = false;
      this.state.loginError = '';

      document.body.classList.remove('af-drawer-lock');
      this.renderModals();
      broadcastAdminChange('login');
      this._notifyChange('login');
      if (data?.boundSsoSub) {
        this._toast(`✓ 站长已验证，并已绑定从简账号（${data.boundSsoSub}），下次登录将自动识别！`, 'success');
      } else if (data?.bindSsoWarning) {
        this._toast(`✓ 口令登录成功（提示：${data.bindSsoWarning}）`, 'info');
      } else {
        this._toast('✓ 站长身份已核验，全站 160 讲已开启全免畅听。', 'success');
      }
    } catch {
      this.state.loginError = '网络连接异常，无法完成站长口令核验。';
      this.state.loginBusy = false;
      this.renderModals();
    }
  }

  async openConsole(tab = 'overview') {
    if (!this.state.isAdmin) {
      this.openLoginModal();
      return;
    }
    this.closeDrawersFn?.();
    this.state.consoleOpen = true;
    if (['overview', 'promo', 'orders', 'session'].includes(tab)) {
      this.state.activeTab = tab;
    }
    document.body.classList.add('af-drawer-lock');
    this.renderModals();
    await this.fetchOverview({ silent: true });
  }

  closeConsole() {
    this.state.consoleOpen = false;
    this.renderModals();
    if (!this.state.loginModalOpen) {
      document.body.classList.remove('af-drawer-lock');
    }
  }

  async fetchOverview({ silent = true } = {}) {
    if (!this.state.isAdmin) return null;
    this.state.overviewLoading = true;
    this.state.overviewError = '';
    if (this.state.consoleOpen) this.renderModals();

    try {
      const res = await fetch('/api/admin/overview', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 403 || data?.error === 'ADMIN_REQUIRED') {
        this.state.isAdmin = false;
        this.state.viewMode = 'visitor';
        this.state.effectiveAdminAccess = false;
        this.state.session = null;
        this.state.consoleOpen = false;
        document.body.classList.remove('af-drawer-lock');
        this._notifyChange('session_expired');
        this._toast('站长会话已失效，请重新登录。', 'warn');
        return null;
      }
      if (!res.ok || !data?.ok) {
        this.state.overviewError = data?.message || data?.error || `加载总览失败 (HTTP ${res.status})`;
        if (!silent) this._toast(this.state.overviewError, 'warn');
        return null;
      }
      this.state.overview = data;
      if (data.adminSession) {
        this.state.session = data.adminSession;
        this.state.viewMode = data.adminSession.viewMode === 'admin' ? 'admin' : 'visitor';
        this.state.effectiveAdminAccess = this.state.viewMode === 'admin';
      }
      this.renderChrome();
      return data;
    } catch {
      this.state.overviewError = '拉取管理台数据失败，请稍后点击刷新。';
      if (!silent) this._toast(this.state.overviewError, 'warn');
      return null;
    } finally {
      this.state.overviewLoading = false;
      if (this.state.consoleOpen) this.renderModals();
    }
  }

  async setViewMode(mode) {
    const targetMode = mode === 'visitor' ? 'visitor' : 'admin';
    if (!this.state.isAdmin || this.state.busyKey === 'view-mode') return;
    this.state.busyKey = 'view-mode';
    if (this.state.consoleOpen) this.renderModals();

    try {
      const res = await fetch('/api/admin/view-mode', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ mode: targetMode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        this._toast(data?.message || data?.error || '切换视角失败，请稍后重试。', 'error');
        return;
      }
      this.state.viewMode = data.viewMode === 'admin' ? 'admin' : 'visitor';
      this.state.effectiveAdminAccess = Boolean(data.effectiveAdminAccess ?? (this.state.viewMode === 'admin'));
      if (data.session) this.state.session = data.session;
      if (this.state.overview?.adminSession) {
        this.state.overview.adminSession = {
          ...this.state.overview.adminSession,
          viewMode: this.state.viewMode,
        };
      }
      broadcastAdminChange(`view_mode_${this.state.viewMode}`);
      this._notifyChange('view_mode');
      this._toast(
        this.state.viewMode === 'visitor'
          ? '👁️ 已切换至真实访客视角：付费墙与试听状态按普通读者实时生效。'
          : '🏛️ 已切回站长全免视角：全站 160 讲恢复全轨畅听。',
        'success'
      );
    } catch {
      this._toast('网络异常，切换视角失败。', 'error');
    } finally {
      this.state.busyKey = '';
      if (this.state.consoleOpen) this.renderModals();
    }
  }

  async logout() {
    if (this.state.busyKey === 'logout') return;
    this.state.busyKey = 'logout';
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
    } catch {
      // clear local state even if offline
    } finally {
      this.state.busyKey = '';
      this.state.isAdmin = false;
      this.state.viewMode = 'visitor';
      this.state.effectiveAdminAccess = false;
      this.state.session = null;
      this.state.overview = null;
      this.state.consoleOpen = false;
      document.body.classList.remove('af-drawer-lock');
      this.renderModals();
      broadcastAdminChange('logout');
      this._notifyChange('logout');
      this._toast('已安全退出站长会话，恢复普通读者视角。', 'info');
    }
  }

  async runMaintenance() {
    if (this.state.busyKey === 'maintenance') return;
    this.state.busyKey = 'maintenance';
    this.state.lastMaintenanceNote = '';
    this.renderModals();

    try {
      const beforeBytes = Number(this.state.overview?.db?.dbSizeBytes || 0);
      const res = await fetch('/api/admin/maintenance', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        this._toast(data?.message || data?.error || '数据库维护失败。', 'error');
        return;
      }
      const afterBytes = Number(data?.db?.dbSizeBytes ?? beforeBytes);
      const diff = Math.max(0, beforeBytes - afterBytes);
      this.state.lastMaintenanceNote =
        diff > 0
          ? `已完成 VACUUM 与空间整理，释放 ${formatBytes(diff)}，当前占用 ${formatBytes(afterBytes)}。`
          : `已完成 SQLite 健康整理与压缩，当前占用 ${formatBytes(afterBytes)}。`;
      if (this.state.overview && data.db) {
        this.state.overview.db = { ...this.state.overview.db, ...data.db };
      }
      this._toast('✓ 数据库维护与压缩已完成。', 'success');
      await this.fetchOverview({ silent: true });
    } catch {
      this._toast('网络异常，数据库维护未能完成。', 'error');
    } finally {
      this.state.busyKey = '';
      if (this.state.consoleOpen) this.renderModals();
    }
  }

  async updatePromoMode(albumSlug, mode) {
    const key = `promo:${albumSlug}:${mode}`;
    if (this.state.busyKey) return;
    this.state.busyKey = key;
    this.renderModals();

    try {
      const res = await fetch('/api/admin/promo', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ albumSlug, mode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        this._toast(data?.message || data?.error || '更新商业开关失败。', 'error');
        return;
      }
      if (Array.isArray(data?.seasons) && this.state.overview) {
        this.state.overview.seasons = data.seasons;
      } else {
        await this.fetchOverview({ silent: true });
      }
      broadcastAdminChange('promo_update');
      this._notifyChange('promo_update');
      const modeName = mode === 'free' ? '限时全免' : mode === 'paid' ? '早鸟收费' : '环境变量默认';
      const targetName = albumSlug === 'all' ? '全部六季' : SEASON_LABELS[albumSlug] || albumSlug;
      this._toast(`✓ 已将 ${targetName} 设为「${modeName}」，站内专栏已同步刷新。`, 'success');
    } catch {
      this._toast('网络异常，商业开关未能保存。', 'error');
    } finally {
      this.state.busyKey = '';
      if (this.state.consoleOpen) this.renderModals();
    }
  }

  async issueGiftCode(sku, note) {
    if (this.state.giftBusy) return;
    this.state.giftBusy = true;
    this.state.giftError = '';
    this.renderModals();

    try {
      const res = await fetch('/api/admin/gift-code', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ sku, note }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data?.code) {
        this.state.giftError = data?.message || data?.error || '签发赠礼激活码失败。';
        return;
      }
      this.state.lastIssuedGift = {
        code: data.code,
        sku: data.sku || sku,
        orderNo: data.orderNo || '',
        note: data.note || note || '',
        createdAt: data.createdAt || new Date().toISOString(),
      };
      this.state.giftNote = '';
      this._toast(`🎁 赠码签发成功：${data.code}`, 'success');
      await this.fetchOverview({ silent: true });
    } catch {
      this.state.giftError = '网络异常，签发赠码失败。';
    } finally {
      this.state.giftBusy = false;
      if (this.state.consoleOpen) this.renderModals();
    }
  }

  async revokeGiftEntitlement(orderNo) {
    const key = `revoke:${orderNo}`;
    if (this.state.busyKey) return;
    this.state.busyKey = key;
    this.renderModals();

    try {
      const res = await fetch('/api/admin/entitlements/revoke', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ orderNo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        this._toast(data?.message || data?.error || '作废赠码失败。', 'error');
        return;
      }
      this._toast(`✓ 已作废赠码权益：${orderNo}`, 'success');
      broadcastAdminChange('entitlement_revoke');
      this._notifyChange('entitlement_revoke');
      await this.fetchOverview({ silent: true });
    } catch {
      this._toast('网络异常，作废操作未完成。', 'error');
    } finally {
      this.state.busyKey = '';
      if (this.state.consoleOpen) this.renderModals();
    }
  }

  // ==================== CHROME RENDERING (TOPBAR BADGE + VISITOR PREVIEW BAR) ====================

  renderChrome() {
    const isAdmin = Boolean(this.state.isAdmin);
    setAdminTelemetrySuppressed(isAdmin);
    if (typeof document === 'undefined') return;
    const isVisitorPreview = isAdmin && this.state.viewMode === 'visitor';

    document.body.classList.toggle('pf-is-admin', isAdmin);
    document.body.classList.toggle('pf-admin-visitor-preview', isVisitorPreview);

    const topbarSlot = document.getElementById('pf-admin-topbar-slot');
    if (topbarSlot) {
      if (!isAdmin) {
        topbarSlot.hidden = true;
        topbarSlot.innerHTML = '';
      } else {
        topbarSlot.hidden = false;
        topbarSlot.innerHTML = isVisitorPreview
          ? `
            <div class="pf-admin-pill-group is-visitor" role="group" aria-label="站长视角控制">
              <button type="button" class="pf-admin-seal-btn is-visitor" data-pf-admin-chrome="open-console" title="打开站长管理台（当前处于访客预览视角）">
                <span class="pf-admin-seal-chop" aria-hidden="true">视</span>
                <span class="pf-admin-seal-text-desk">访客视角</span>
                <span class="pf-admin-seal-text-mob">访客</span>
              </button>
              <button type="button" class="pf-admin-mode-btn is-restore" data-pf-admin-chrome="switch-to-admin" title="立即切回站长全免畅听模式">
                回站长全免
              </button>
            </div>
          `
          : `
            <div class="pf-admin-pill-group is-admin" role="group" aria-label="站长全免与管理入口">
              <button type="button" class="pf-admin-seal-btn is-admin" data-pf-admin-chrome="open-console" title="打开求是天枢站长管理台">
                <span class="pf-admin-seal-chop" aria-hidden="true">印</span>
                <span class="pf-admin-seal-text-desk">站长 · 全免</span>
                <span class="pf-admin-seal-text-mob">站长</span>
              </button>
              <button type="button" class="pf-admin-mode-btn" data-pf-admin-chrome="switch-to-visitor" title="切换至真实访客视角验收付费墙与试听">
                访客视角
              </button>
            </div>
          `;
      }
    }

    const visitorBarHost = document.getElementById('pf-admin-visitor-bar-host');
    if (visitorBarHost) {
      if (!isVisitorPreview) {
        visitorBarHost.hidden = true;
        visitorBarHost.innerHTML = '';
      } else {
        visitorBarHost.hidden = false;
        visitorBarHost.innerHTML = `
          <div class="pf-admin-visitor-bar" role="status" aria-live="polite">
            <div class="pf-admin-visitor-bar-info">
              <span class="pf-admin-visitor-dot" aria-hidden="true"></span>
              <span>当前处于<strong>真实访客视角</strong>（付费墙与 45s 试听按普通读者生效）</span>
            </div>
            <div class="pf-admin-visitor-bar-actions">
              <button type="button" class="pf-admin-vb-btn is-primary" data-pf-admin-chrome="switch-to-admin">切回站长全免</button>
              <button type="button" class="pf-admin-vb-btn" data-pf-admin-chrome="open-console">站长管理台</button>
            </div>
          </div>
        `;
      }
    }
  }

  // ==================== ACCOUNT DRAWER SUBTLE ENTRY ====================

  renderAccountSectionHtml() {
    if (!this.state.isAdmin) {
      const auth = getAuthState();
      const detectedSub = this.state.unmatchedSsoSub || (auth.loggedIn ? auth.userSub : '');
      const subHint = this.state.unmatchedSsoSub
        ? `当前从简账号 <code>${escapeHtml(this.state.unmatchedSsoSub)}</code> 尚未加入站长白名单，用口令登录一次即可自动绑定`
        : auth.loggedIn
          ? `检测到已登录从简账号（<code>${escapeHtml(detectedSub)}</code>），点击立即识别或用口令登录绑定`
          : '点「从简 SSO 识别」自动授权，或直接用站长口令登录';
      return `
        <section class="pf-admin-drawer-entry" aria-label="站长管理入口">
          <div class="pf-admin-drawer-entry-text">
            <span class="pf-admin-drawer-entry-title">站长管理入口</span>
            <span class="pf-admin-drawer-entry-sub">${subHint}</span>
          </div>
          <div class="pf-admin-drawer-entry-actions">
            <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-acc-action="admin-sso-login">
              🔑 从简 SSO 识别
            </button>
            <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-acc-action="open-admin-login">
              站长口令登录
            </button>
          </div>
        </section>
      `;
    }

    const isVisitor = this.state.viewMode === 'visitor';
    return `
      <section class="pf-admin-drawer-entry is-active" aria-label="站长会话快捷管理">
        <div class="pf-admin-drawer-entry-head">
          <div>
            <div class="pf-admin-drawer-entry-title">
              <span class="pf-admin-mini-chop" aria-hidden="true">印</span>
              已认证站长 · ${escapeHtml(this.state.session?.displayName || '站长')}
            </div>
            <div class="pf-admin-drawer-entry-sub">
              当前视角：${isVisitor ? '真实访客视角（验收付费墙）' : '站长全免畅听视角（160 讲全开）'}
            </div>
          </div>
        </div>
        <div class="pf-admin-drawer-entry-actions">
          <button type="button" class="af-btn af-btn-primary af-btn-xs" data-acc-action="open-admin-console">打开站长管理台</button>
          <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-acc-action="toggle-admin-view-mode">
            ${isVisitor ? '切回站长全免' : '切换访客视角'}
          </button>
          <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-acc-action="admin-logout">退出站长</button>
        </div>
      </section>
    `;
  }

  // ==================== MODALS RENDERING ====================

  renderModals() {
    if (!this.modalRoot) this._ensureModalRoot();
    if (!this.modalRoot) return;

    if (this.state.loginModalOpen) {
      this.modalRoot.innerHTML = this._renderLoginModalHtml();
      return;
    }

    if (this.state.consoleOpen && this.state.isAdmin) {
      this.modalRoot.innerHTML = this._renderConsoleModalHtml();
      return;
    }

    this.modalRoot.innerHTML = '';
  }

  _renderLoginModalHtml() {
    const auth = getAuthState();
    const detectedSub = this.state.unmatchedSsoSub || (auth.loggedIn ? auth.userSub : '');
    const hasSsoSession = Boolean(auth.loggedIn && auth.token);
    return `
      <div class="pf-admin-backdrop" data-admin-backdrop="login">
        <div class="pf-admin-dialog pf-admin-login-dialog" role="dialog" aria-modal="true" aria-labelledby="pf-admin-login-title">
          <div class="pf-admin-dialog-head">
            <div class="pf-admin-dialog-title-wrap">
              <span class="pf-admin-head-chop" aria-hidden="true">印</span>
              <div>
                <h2 id="pf-admin-login-title" class="pf-admin-dialog-title">站长身份核验</h2>
                <p class="pf-admin-dialog-sub">求是天枢 PraxisForge · V2.15.0 管理台与全免畅听入口</p>
              </div>
            </div>
            <button type="button" class="pf-admin-close-btn" data-admin-close="login" aria-label="关闭站长登录弹窗">×</button>
          </div>

          <form id="pf-admin-login-form" class="pf-admin-login-body">
            <div class="pf-admin-sso-box">
              <div class="pf-admin-sso-box-head">
                <span class="pf-admin-sso-box-title">通道一 · 从简账号 SSO 自动识别</span>
                <button
                  type="button"
                  class="af-btn af-btn-secondary af-btn-xs"
                  data-admin-action="sso-recognize"
                  ${this.state.ssoChecking || this.state.loginBusy ? 'disabled' : ''}
                >
                  ${this.state.ssoChecking ? '核验中…' : hasSsoSession ? '🔑 立即验证当前从简账号' : '🔑 登录从简账号并识别'}
                </button>
              </div>
              <p class="pf-admin-sso-box-sub">
                ${
                  this.state.unmatchedSsoSub
                    ? `已核验当前从简账号 <code>${escapeHtml(this.state.unmatchedSsoSub)}</code>，但它尚未登记到本站站长白名单。请在下方输入一次站长口令完成自动绑定，之后即可永久免口令自动识别。`
                    : hasSsoSession
                      ? `当前浏览器已登录从简账号 <strong>${escapeHtml(auth.displayName)}</strong>（<code>${escapeHtml(detectedSub)}</code>），点击右侧按钮立即由服务端验真识别。`
                      : '子站与从简主站跨域名隔离，首次进入需点击右侧按钮完成一次从简 SSO 授权，站长账号将自动签发 30 天免口令会话。'
                }
              </p>
            </div>

            <div class="pf-admin-divider">或使用通道二：站长管理口令${hasSsoSession ? '（同时绑定当前从简账号）' : ''}</div>

            <div class="pf-admin-field">
              <label class="pf-admin-label" for="pf-admin-passcode-input">站长管理口令</label>
              <div class="pf-admin-input-row">
                <input
                  id="pf-admin-passcode-input"
                  name="passcode"
                  type="${this.state.showPasscode ? 'text' : 'password'}"
                  class="af-input pf-admin-input"
                  placeholder="请输入站长口令"
                  autocomplete="current-password"
                  required
                  ${this.state.loginBusy ? 'disabled' : ''}
                />
                <button type="button" class="af-btn af-btn-ghost af-btn-xs pf-admin-eye-btn" data-admin-toggle-passcode>
                  ${this.state.showPasscode ? '隐藏' : '显示'}
                </button>
              </div>
            </div>

            ${
              hasSsoSession
                ? `
                  <label class="pf-admin-checkbox-row">
                    <input type="checkbox" name="bindCurrentSso" ${this.state.bindCurrentSsoOnLogin ? 'checked' : ''} />
                    <span>核验口令后，自动将当前从简账号（<code>${escapeHtml(detectedSub)}</code>）绑定为本站站长，下次使用 SSO 直接自动识别</span>
                  </label>
                  <label class="pf-admin-checkbox-row">
                    <input type="checkbox" name="replaceEnvSubs" ${this.state.replaceEnvOnBind ? 'checked' : ''} />
                    <span>同时停用环境变量中的旧默认白名单（若此前预填的 <code>clv_…</code> 并非您本人账号，建议勾选）</span>
                  </label>
                `
                : ''
            }

            ${
              this.state.loginError
                ? `<div class="pf-admin-alert is-error" role="alert">⚠ ${escapeHtml(this.state.loginError)}</div>`
                : ''
            }

            <div class="pf-admin-login-actions">
              <button type="button" class="af-btn af-btn-ghost af-btn-sm" data-admin-close="login">取消</button>
              <button type="submit" class="af-btn af-btn-primary af-btn-sm" ${this.state.loginBusy ? 'disabled' : ''}>
                ${this.state.loginBusy ? '核验中…' : hasSsoSession ? '核验口令并进入站长模式' : '核验并进入站长模式'}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  _renderConsoleModalHtml() {
    const ov = this.state.overview;
    const isVisitor = this.state.viewMode === 'visitor';
    const tab = this.state.activeTab;

    return `
      <div class="pf-admin-backdrop" data-admin-backdrop="console">
        <div class="pf-admin-dialog pf-admin-console-dialog" role="dialog" aria-modal="true" aria-labelledby="pf-admin-console-title">
          <div class="pf-admin-dialog-head">
            <div class="pf-admin-dialog-title-wrap">
              <span class="pf-admin-head-chop" aria-hidden="true">枢</span>
              <div style="min-width:0;">
                <div class="pf-admin-title-row">
                  <h2 id="pf-admin-console-title" class="pf-admin-dialog-title">求是天枢 · 站长管理台</h2>
                  <span class="pf-admin-ver-badge tabular-nums">V${escapeHtml(ov?.version || '2.15.0')} · 4站合1</span>
                </div>
                <p class="pf-admin-dialog-sub">单站 SQLite 200 MiB 全量音频架构 · 商业开关 · 赠码台账 · 双视角验收</p>
              </div>
            </div>

            <div class="pf-admin-head-actions">
              <button
                type="button"
                class="pf-admin-head-mode-btn ${isVisitor ? 'is-visitor' : 'is-admin'}"
                data-admin-action="toggle-view-mode"
                ${this.state.busyKey === 'view-mode' ? 'disabled' : ''}
              >
                ${isVisitor ? '👁️ 访客视角 · 点此回全免' : '🏛️ 站长全免 · 切访客视角'}
              </button>
              <button
                type="button"
                class="af-btn af-btn-ghost af-btn-xs"
                data-admin-action="refresh-overview"
                ${this.state.overviewLoading ? 'disabled' : ''}
                title="刷新管理台实时数据"
              >
                ${this.state.overviewLoading ? '同步中…' : '↻ 刷新'}
              </button>
              <button type="button" class="pf-admin-close-btn" data-admin-close="console" aria-label="关闭站长管理台">×</button>
            </div>
          </div>

          <nav class="pf-admin-tabs" role="tablist" aria-label="站长管理台标签页">
            <button type="button" class="pf-admin-tab ${tab === 'overview' ? 'active' : ''}" role="tab" aria-selected="${tab === 'overview'}" data-admin-tab="overview">
              总览与存储
            </button>
            <button type="button" class="pf-admin-tab ${tab === 'promo' ? 'active' : ''}" role="tab" aria-selected="${tab === 'promo'}" data-admin-tab="promo">
              六季商业开关
            </button>
            <button type="button" class="pf-admin-tab ${tab === 'orders' ? 'active' : ''}" role="tab" aria-selected="${tab === 'orders'}" data-admin-tab="orders">
              赠码与订单
            </button>
            <button type="button" class="pf-admin-tab ${tab === 'session' ? 'active' : ''}" role="tab" aria-selected="${tab === 'session'}" data-admin-tab="session">
              视角与会话
            </button>
          </nav>

          <div class="pf-admin-console-body">
            ${
              this.state.overviewError
                ? `<div class="pf-admin-alert is-error" style="margin-bottom:12px;">⚠ ${escapeHtml(this.state.overviewError)}</div>`
                : ''
            }
            ${
              this.state.overviewLoading && !ov
                ? `<div class="pf-admin-loading">正在读取单站 SQLite 与运营指标…</div>`
                : tab === 'overview'
                  ? this._renderTabOverview(ov)
                  : tab === 'promo'
                    ? this._renderTabPromo(ov)
                    : tab === 'orders'
                      ? this._renderTabOrders(ov)
                      : this._renderTabSession(ov)
            }
          </div>
        </div>
      </div>
    `;
  }

  _renderTabOverview(ov) {
    const db = ov?.db || {};
    const media = ov?.media || {};
    const stats = ov?.stats || {};
    const quotaBytes = Number(db.quotaBytes || 209715200);
    const dbSizeBytes = Number(db.dbSizeBytes || 0);
    const liveBytes = Number(db.liveBytes ?? dbSizeBytes);
    const freelistBytes = Number(db.freelistBytes || 0);
    const usageRatio = Number.isFinite(Number(db.usageRatio))
      ? Number(db.usageRatio)
      : quotaBytes > 0
        ? dbSizeBytes / quotaBytes
        : 0;
    const pct = Math.min(100, Math.max(0, usageRatio * 100));
    const usageTone = pct >= 85 ? 'is-danger' : pct >= 65 ? 'is-warn' : 'is-ok';

    const staticMaoxuan = Number(media.staticMaoxuanCount ?? 0);
    const staticDeepOrigin = Number(media.staticDeepOriginCount ?? 0);
    const staticTeaser = Number(media.staticTeaserCount ?? 36);
    const radioAudioCount = Number(media.radioAudioCount ?? 0);
    const albumAudioCount = Number(media.albumAudioCount ?? 0);
    const expectedAlbumCount = Number(media.expectedAlbumAudioCount ?? 72);
    const expectedTotalTracks = Number(media.expectedTotalTracks ?? 162);
    const totalPlayable = Number(media.totalPlayableTracks ?? staticMaoxuan + staticDeepOrigin + radioAudioCount + albumAudioCount);
    const bySlug = media.albumAudioBySlug || {};
    const seasonSlugs = ['breaker-map', 'coord-in-change', 'study-readings', 'weight-of-conditions', 'real-life-ledger', 'grounded-calm'];
    const radioAud = ov?.radioAudience || null;
    const raToday = radioAud?.today || {};
    const ra7d = radioAud?.last7d || {};
    const raAdmin = radioAud?.filteredAdmin || {};
    const raTopTracks = Array.isArray(raToday.topTracks) ? raToday.topTracks : [];

    return `
      <div class="pf-admin-stack">
        <div class="pf-admin-kpi-grid">
          <article class="pf-admin-kpi-card">
            <span class="pf-admin-kpi-label">SQLite 单库容量</span>
            <strong class="pf-admin-kpi-val tabular-nums">${escapeHtml(formatBytes(dbSizeBytes))}</strong>
            <span class="pf-admin-kpi-sub tabular-nums">配额 ${escapeHtml(formatBytes(quotaBytes))} · ${pct.toFixed(1)}%</span>
          </article>

          <article class="pf-admin-kpi-card">
            <span class="pf-admin-kpi-label">单站全量可播音频</span>
            <strong class="pf-admin-kpi-val tabular-nums">${totalPlayable} / ${expectedTotalTracks} 讲</strong>
            <span class="pf-admin-kpi-sub tabular-nums">${staticMaoxuan > 0 ? `${staticMaoxuan} 静态 + ` : ''}${radioAudioCount} 导听 + ${albumAudioCount} 专栏</span>
          </article>

          <article class="pf-admin-kpi-card">
            <span class="pf-admin-kpi-label">有效权益 / 赠码</span>
            <strong class="pf-admin-kpi-val tabular-nums">${Number(stats.entitlementsActive || 0)}</strong>
            <span class="pf-admin-kpi-sub tabular-nums">其中赠码 ${Number(stats.entitlementsGift || 0)} · 成交意图 ${Number(stats.paymentIntentsFulfilled || 0)}/${Number(stats.paymentIntentsTotal || 0)}</span>
          </article>

          <article class="pf-admin-kpi-card">
            <span class="pf-admin-kpi-label">今日外部真实听众</span>
            <strong class="pf-admin-kpi-val tabular-nums">${Number(raToday.listeners || 0)} 人</strong>
            <span class="pf-admin-kpi-sub tabular-nums">起播 ${Number(raToday.playStarts || 0)} · 完播 ${Number(raToday.completes || 0)} · 已过滤站长 ${Number(raAdmin.todayPlayStarts || 0)} 次</span>
          </article>
        </div>

        <section class="pf-admin-card">
          <div class="pf-admin-card-head">
            <div>
              <h3 class="pf-admin-card-title">音频听众实况（已自动过滤站长流量）</h3>
              <p class="pf-admin-card-sub">
                统计口径：北京时间 ${escapeHtml(radioAud?.bjDate || '今日')} · 服务端校验 <code>pf_admin_session</code> 自动打标 <code>is_admin=1</code>，无论站长处于全免或访客预览视角均自动剔除
              </p>
            </div>
            <span class="pf-admin-status-pill is-ok">自动过滤生效</span>
          </div>

          <div class="pf-admin-audio-grid">
            <div class="pf-admin-audio-tile">
              <span class="pf-admin-audio-tag">今日外部听众（去重）</span>
              <strong class="tabular-nums">${Number(raToday.listeners || 0)} 人</strong>
              <span class="pf-admin-audio-meta tabular-nums">起播 ${Number(raToday.playStarts || 0)} · 完播 ${Number(raToday.completes || 0)}${Number(raToday.teaserCompletes || 0) > 0 ? ` · 试听完播 ${Number(raToday.teaserCompletes)}` : ''}</span>
            </div>
            <div class="pf-admin-audio-tile">
              <span class="pf-admin-audio-tag">近 7 日外部听众（去重）</span>
              <strong class="tabular-nums">${Number(ra7d.listeners || 0)} 人</strong>
              <span class="pf-admin-audio-meta tabular-nums">起播 ${Number(ra7d.playStarts || 0)} · 完播 ${Number(ra7d.completes || 0)}</span>
            </div>
            <div class="pf-admin-audio-tile">
              <span class="pf-admin-audio-tag">已自动过滤站长流量</span>
              <strong class="tabular-nums">${Number(raAdmin.todayPlayStarts || 0)} / ${Number(raAdmin.last7dPlayStarts || 0)} 次起播</strong>
              <span class="pf-admin-audio-meta tabular-nums">今日 ${Number(raAdmin.todayEvents || 0)} 条 · 近 7 日 ${Number(raAdmin.last7dEvents || 0)} 条</span>
            </div>
          </div>

          <div class="pf-admin-season-chips">
            ${
              raTopTracks.length
                ? raTopTracks
                    .map(
                      (t) => `
                        <span class="pf-admin-season-chip tabular-nums">
                          <span>${escapeHtml(t.trackId)}</span>
                          <strong>${Number(t.listeners || 0)}人/${Number(t.playStarts || 0)}播${Number(t.completes || 0) > 0 ? `/${Number(t.completes)}完` : ''}</strong>
                        </span>
                      `
                    )
                    .join('')
                : `<span class="pf-admin-season-chip"><span>今日暂无外部访客起播记录</span></span>`
            }
          </div>
        </section>

        <section class="pf-admin-card">
          <div class="pf-admin-card-head">
            <div>
              <h3 class="pf-admin-card-title">SQLite 存储与 200 MiB 配额监控</h3>
              <p class="pf-admin-card-sub">
                架构模式：<code>${escapeHtml(ov?.storageMode || 'single-site-sqlite')}</code> ·
                外站兜底：<strong>${media.legacyFallbackActive ? '临时开启 (LEGACY_MEDIA_FALLBACK=1)' : '已彻底关闭（零外挂子站 · 零 302）'}</strong>
              </p>
            </div>
            <span class="pf-admin-status-pill ${db.writeGuardActive ? 'is-danger' : 'is-ok'}">
              ${db.writeGuardActive ? '写保护已触发 (≥90%)' : '写入通道健康'}
            </span>
          </div>

          <div class="pf-admin-meter-wrap">
            <div class="pf-admin-meter-track" role="progressbar" aria-valuenow="${pct.toFixed(1)}" aria-valuemin="0" aria-valuemax="100">
              <div class="pf-admin-meter-fill ${usageTone}" style="width:${pct.toFixed(2)}%;"></div>
            </div>
            <div class="pf-admin-meter-meta tabular-nums">
              <span>总占用：<strong>${escapeHtml(formatBytes(dbSizeBytes))}</strong></span>
              <span>有效数据：${escapeHtml(formatBytes(liveBytes))}</span>
              <span>可回收页：${escapeHtml(formatBytes(freelistBytes))}</span>
              <span>总配额：${escapeHtml(formatBytes(quotaBytes))}</span>
            </div>
          </div>

          <div class="pf-admin-maint-row">
            <div class="pf-admin-maint-note">
              ${
                this.state.lastMaintenanceNote
                  ? escapeHtml(this.state.lastMaintenanceNote)
                  : '定期执行 VACUUM 与索引压缩可回收空闲页、保持单站音频读写低延迟。'
              }
            </div>
            <button
              type="button"
              class="af-btn af-btn-secondary af-btn-sm"
              data-admin-action="maintenance"
              ${this.state.busyKey === 'maintenance' ? 'disabled' : ''}
            >
              ${this.state.busyKey === 'maintenance' ? '压缩维护中…' : '🧹 数据库维护与压缩'}
            </button>
          </div>
        </section>

        <section class="pf-admin-card">
          <div class="pf-admin-card-head">
            <div>
              <h3 class="pf-admin-card-title">单站全量音频资产分布（目标 ${expectedTotalTracks} 讲）</h3>
              <p class="pf-admin-card-sub">全量 ${expectedTotalTracks} 讲主站 SQLite BLOB 分片存储 + ${staticTeaser} 条静态试听，彻底告别外部媒体子站</p>
            </div>
          </div>

          <div class="pf-admin-audio-grid">
            <div class="pf-admin-audio-tile">
              <span class="pf-admin-audio-tag">SQLite · 专栏试听</span>
              <strong class="tabular-nums">${Number(media.dbTeaserCount ?? 36)} 条</strong>
              <span class="pf-admin-audio-meta">45s 完整句尾试听 · /api/audio/*-teaser.mp3</span>
            </div>
            <div class="pf-admin-audio-tile">
              <span class="pf-admin-audio-tag">SQLite · radio_audio</span>
              <strong class="tabular-nums">${radioAudioCount} / ${staticMaoxuan > 0 ? 52 : Number(media.expectedRadioTracks ?? 89)} 讲</strong>
              <span class="pf-admin-audio-meta">占用 ${escapeHtml(formatBytes(media.radioAudioBytes || 0))} · 含思想溯源长时深讲</span>
            </div>
            <div class="pf-admin-audio-tile">
              <span class="pf-admin-audio-tag">SQLite · album_audio</span>
              <strong class="tabular-nums">${albumAudioCount} / ${expectedAlbumCount} 讲</strong>
              <span class="pf-admin-audio-meta">占用 ${escapeHtml(formatBytes(media.albumAudioBytes || 0))} · 六季专栏</span>
            </div>
          </div>

          <div class="pf-admin-season-chips">
            ${seasonSlugs
              .map((slug) => {
                const cnt = Number(bySlug[slug] ?? 0);
                return `
                  <span class="pf-admin-season-chip tabular-nums ${cnt >= 12 ? 'is-full' : ''}">
                    <span>${escapeHtml(SEASON_LABELS[slug] || slug)}</span>
                    <strong>${cnt}/12</strong>
                  </span>
                `;
              })
              .join('')}
          </div>
        </section>
      </div>
    `;
  }

  _renderTabPromo(ov) {
    const seasons = Array.isArray(ov?.seasons) ? ov.seasons : [];
    const busy = Boolean(this.state.busyKey);

    return `
      <div class="pf-admin-stack">
        <section class="pf-admin-card">
          <div class="pf-admin-card-head">
            <div>
              <h3 class="pf-admin-card-title">六季商业开关（实时持久化至 site_settings）</h3>
              <p class="pf-admin-card-sub">
                支持逐季或一键切换「限时全免 / 早鸟收费 / 恢复环境变量默认」；修改后立即同步至专栏页与随身听，无须重新发版。
              </p>
            </div>
            <div class="pf-admin-batch-actions">
              <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-admin-action="set-promo" data-slug="all" data-mode="free" ${busy ? 'disabled' : ''}>
                全部限时全免
              </button>
              <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-admin-action="set-promo" data-slug="all" data-mode="env-default" ${busy ? 'disabled' : ''}>
                全部恢复默认
              </button>
            </div>
          </div>

          <div class="pf-admin-promo-list">
            ${
              seasons.length
                ? seasons
                    .map((s) => {
                      const slug = s.slug || '';
                      const hasOverride = s.dbOverride !== null && s.dbOverride !== undefined;
                      const overrideIsFree = s.dbOverride === true || s.dbOverride === '1' || s.dbOverride === 1;
                      const currentMode = !hasOverride ? 'env-default' : overrideIsFree ? 'free' : 'paid';
                      const effectiveFree = Boolean(s.effectivePromoFree);
                      const sourceText = !hasOverride
                        ? `环境变量默认（${s.envPromoFree ? '限时全免' : '早鸟收费'}）`
                        : overrideIsFree
                          ? '管理台覆写：限时全免'
                          : '管理台覆写：早鸟收费';

                      return `
                        <article class="pf-admin-promo-row">
                          <div class="pf-admin-promo-info">
                            <div class="pf-admin-promo-head">
                              <span class="pf-admin-season-code">S${escapeHtml(s.season ?? '')}</span>
                              <strong class="pf-admin-promo-title">《${escapeHtml(s.title || slug)}》</strong>
                              <span class="pf-admin-status-pill ${effectiveFree ? 'is-ok' : 'is-gold'}">
                                ${effectiveFree ? '当前生效：限时全免' : `当前生效：早鸟 ${escapeHtml(s.priceDisplay || '¥9.9')}`}
                              </span>
                            </div>
                            <div class="pf-admin-promo-meta tabular-nums">
                              <span>配置来源：<strong>${escapeHtml(sourceText)}</strong></span>
                              <span>音频就绪：${Number(s.audioCount ?? 0)}/${Number(s.totalEpisodes ?? 12)} 讲</span>
                              <span>定价：${escapeHtml(s.priceDisplay || '¥9.9')}（原价 ${escapeHtml(s.originalPriceDisplay || '¥29.9')}）</span>
                            </div>
                          </div>

                          <div class="pf-admin-promo-controls" role="group" aria-label="${escapeHtml(s.title || slug)} 商业模式切换">
                            <button
                              type="button"
                              class="pf-admin-seg-btn ${currentMode === 'free' ? 'is-active is-free' : ''}"
                              data-admin-action="set-promo"
                              data-slug="${escapeHtml(slug)}"
                              data-mode="free"
                              ${busy ? 'disabled' : ''}
                            >
                              限时全免
                            </button>
                            <button
                              type="button"
                              class="pf-admin-seg-btn ${currentMode === 'paid' ? 'is-active is-paid' : ''}"
                              data-admin-action="set-promo"
                              data-slug="${escapeHtml(slug)}"
                              data-mode="paid"
                              ${busy ? 'disabled' : ''}
                            >
                              早鸟收费
                            </button>
                            <button
                              type="button"
                              class="pf-admin-seg-btn ${currentMode === 'env-default' ? 'is-active' : ''}"
                              data-admin-action="set-promo"
                              data-slug="${escapeHtml(slug)}"
                              data-mode="env-default"
                              ${busy ? 'disabled' : ''}
                            >
                              恢复默认
                            </button>
                          </div>
                        </article>
                      `;
                    })
                    .join('')
                : `<div class="pf-admin-empty">暂无季次商业开关数据，请点击右上角「刷新」。</div>`
            }
          </div>
        </section>
      </div>
    `;
  }

  _renderTabOrders(ov) {
    const intents = Array.isArray(ov?.recentIntents) ? ov.recentIntents : [];
    const entitlements = Array.isArray(ov?.recentEntitlements) ? ov.recentEntitlements : [];
    const platformOrders = ov?.platformOrders || { available: false, items: [], note: '' };
    const lastGift = this.state.lastIssuedGift;

    return `
      <div class="pf-admin-stack">
        <!-- 1. Gift Code Issuer -->
        <section class="pf-admin-card">
          <div class="pf-admin-card-head">
            <div>
              <h3 class="pf-admin-card-title">一键签发赠礼激活码</h3>
              <p class="pf-admin-card-sub">库内仅存 SHA-256 哈希，金额恒为 ¥0（防套利补差抵扣），并支持在下方台账中随时一键作废。</p>
            </div>
          </div>

          <form id="pf-admin-gift-form" class="pf-admin-gift-form">
            <div class="pf-admin-gift-grid">
              <div class="pf-admin-field">
                <label class="pf-admin-label" for="pf-admin-gift-sku">选择专栏 / 通票 SKU</label>
                <select id="pf-admin-gift-sku" name="sku" class="af-model-select pf-admin-select">
                  ${GIFT_SKU_OPTIONS.map(
                    (opt) =>
                      `<option value="${escapeHtml(opt.sku)}" ${this.state.giftSku === opt.sku ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`
                  ).join('')}
                </select>
              </div>
              <div class="pf-admin-field">
                <label class="pf-admin-label" for="pf-admin-gift-note">赠码备注（可选）</label>
                <input
                  id="pf-admin-gift-note"
                  name="note"
                  type="text"
                  class="af-input pf-admin-input"
                  placeholder="例如：书友赠礼 / 内部试听"
                  value="${escapeHtml(this.state.giftNote)}"
                  maxlength="60"
                  autocomplete="off"
                />
              </div>
              <div class="pf-admin-gift-submit-wrap">
                <button type="submit" class="af-btn af-btn-primary af-btn-sm" ${this.state.giftBusy ? 'disabled' : ''}>
                  ${this.state.giftBusy ? '签发中…' : '🎁 签发赠礼激活码'}
                </button>
              </div>
            </div>
            ${
              this.state.giftError
                ? `<div class="pf-admin-alert is-error">⚠ ${escapeHtml(this.state.giftError)}</div>`
                : ''
            }
          </form>

          ${
            lastGift
              ? `
            <div class="pf-admin-gift-result" role="status">
              <div class="pf-admin-gift-result-info">
                <span class="pf-admin-status-pill is-ok">新签发赠码</span>
                <code class="pf-admin-gift-code">${escapeHtml(lastGift.code)}</code>
                <span class="pf-admin-gift-meta">单号：${escapeHtml(lastGift.orderNo)} · SKU：${escapeHtml(lastGift.sku)}${lastGift.note ? ` · 备注：${escapeHtml(lastGift.note)}` : ''}</span>
              </div>
              <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-admin-action="copy-gift-code" data-code="${escapeHtml(lastGift.code)}">
                📋 一键复制激活码
              </button>
            </div>
          `
              : ''
          }
        </section>

        <!-- 2. Entitlements & Gift Revocation -->
        <section class="pf-admin-card">
          <div class="pf-admin-card-head">
            <div>
              <h3 class="pf-admin-card-title">权益台账与赠码管理（最近 ${entitlements.length} 条）</h3>
              <p class="pf-admin-card-sub">仅允许作废 <code>ADMIN-GIFT-*</code> 赠礼权益，实付订单受后端强制保护不可撤销。</p>
            </div>
          </div>

          ${
            entitlements.length
              ? `
            <div class="pf-admin-table-wrap">
              <table class="pf-admin-table">
                <thead>
                  <tr>
                    <th>单号</th>
                    <th>季次 / SKU</th>
                    <th>持有人 / 备注</th>
                    <th>金额</th>
                    <th>状态</th>
                    <th>时间</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  ${entitlements
                    .map((row) => {
                      const orderNo = String(row.orderNo || row.order_no || '');
                      const sku = String(row.sku || row.albumSlug || row.album_slug || '—');
                      const buyer = String(row.buyerSub || row.buyer_sub || '—');
                      const amountCents = Number(row.amountCents ?? row.amount_cents ?? 0);
                      const supersededBy = String(row.supersededBy || row.superseded_by || '');
                      const createdAt = formatTimestamp(row.createdAt || row.created_at);
                      const isGift = orderNo.startsWith('ADMIN-GIFT-');
                      const isRevoked = Boolean(supersededBy);
                      const revoking = this.state.busyKey === `revoke:${orderNo}`;

                      return `
                        <tr class="${isRevoked ? 'is-muted-row' : ''}">
                          <td class="pf-admin-mono-cell">${escapeHtml(orderNo)}</td>
                          <td>${escapeHtml(sku)}</td>
                          <td>${escapeHtml(buyer)}</td>
                          <td class="tabular-nums">${isGift ? '¥0 (赠码)' : escapeHtml(formatYuanFromCents(amountCents))}</td>
                          <td>
                            <span class="pf-admin-status-pill ${isRevoked ? 'is-muted' : isGift ? 'is-gold' : 'is-ok'}">
                              ${isRevoked ? (supersededBy === 'REVOKED_BY_ADMIN' ? '已作废' : '已置换') : '有效'}
                            </span>
                          </td>
                          <td class="tabular-nums">${escapeHtml(createdAt)}</td>
                          <td>
                            ${
                              isGift && !isRevoked
                                ? `<button type="button" class="af-btn af-btn-danger af-btn-xs" data-admin-action="revoke-entitlement" data-order-no="${escapeHtml(orderNo)}" ${revoking ? 'disabled' : ''}>${revoking ? '作废中…' : '作废'}</button>`
                                : isGift
                                  ? `<span class="pf-admin-muted-txt">已作废</span>`
                                  : `<span class="pf-admin-muted-txt">实付受保护</span>`
                            }
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          `
              : `<div class="pf-admin-empty">暂无权益记录。</div>`
          }
        </section>

        <!-- 3. Payment Intents Read-Only -->
        <section class="pf-admin-card">
          <div class="pf-admin-card-head">
            <div>
              <h3 class="pf-admin-card-title">订单意图对账表（只读 · 最近 ${intents.length} 条）</h3>
              <p class="pf-admin-card-sub">记录站内发起的收银台意向与履约核销状态</p>
            </div>
          </div>

          ${
            intents.length
              ? `
            <div class="pf-admin-table-wrap">
              <table class="pf-admin-table">
                <thead>
                  <tr>
                    <th>订单号</th>
                    <th>SKU</th>
                    <th>应付金额</th>
                    <th>状态</th>
                    <th>用户标识</th>
                    <th>创建时间</th>
                  </tr>
                </thead>
                <tbody>
                  ${intents
                    .map((row) => {
                      const orderNo = String(row.orderNo || row.order_no || '—');
                      const sku = String(row.sku || row.albumSlug || row.album_slug || '—');
                      const amountCents = Number(row.amountCents ?? row.amount_cents ?? 0);
                      const status = String(row.status || 'pending');
                      const buyer = String(row.buyerSub || row.buyer_sub || '—');
                      const createdAt = formatTimestamp(row.createdAt || row.created_at);
                      const isDone = status === 'fulfilled' || status === 'paid';
                      return `
                        <tr>
                          <td class="pf-admin-mono-cell">${escapeHtml(orderNo)}</td>
                          <td>${escapeHtml(sku)}</td>
                          <td class="tabular-nums">${escapeHtml(formatYuanFromCents(amountCents))}</td>
                          <td><span class="pf-admin-status-pill ${isDone ? 'is-ok' : 'is-muted'}">${escapeHtml(status)}</span></td>
                          <td>${escapeHtml(buyer)}</td>
                          <td class="tabular-nums">${escapeHtml(createdAt)}</td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          `
              : `<div class="pf-admin-empty">暂无订单意图记录。</div>`
          }
        </section>

        <!-- 4. Platform Direct Payment Orders (Fault-Tolerant) -->
        <section class="pf-admin-card">
          <div class="pf-admin-card-head">
            <div>
              <h3 class="pf-admin-card-title">平台直付流水区</h3>
              <p class="pf-admin-card-sub">从简平台支付网关实时对账视图（未配置直付凭据时自动降级为只读提示）</p>
            </div>
            <span class="pf-admin-status-pill ${platformOrders.available ? 'is-ok' : 'is-muted'}">
              ${platformOrders.available ? '已连通' : '降级只读'}
            </span>
          </div>

          ${
            platformOrders.available && Array.isArray(platformOrders.items) && platformOrders.items.length > 0
              ? `
            <div class="pf-admin-table-wrap">
              <table class="pf-admin-table">
                <thead>
                  <tr>
                    <th>平台单号</th>
                    <th>商品 / SKU</th>
                    <th>金额</th>
                    <th>状态</th>
                    <th>时间</th>
                  </tr>
                </thead>
                <tbody>
                  ${platformOrders.items
                    .map(
                      (item) => `
                    <tr>
                      <td class="pf-admin-mono-cell">${escapeHtml(item.orderNo || item.order_no || item.id || '—')}</td>
                      <td>${escapeHtml(item.title || item.sku || '—')}</td>
                      <td class="tabular-nums">${item.amountDisplay ? escapeHtml(item.amountDisplay) : escapeHtml(formatYuanFromCents(item.amountCents ?? item.amount_cents ?? 0))}</td>
                      <td><span class="pf-admin-status-pill is-ok">${escapeHtml(item.status || 'paid')}</span></td>
                      <td class="tabular-nums">${escapeHtml(formatTimestamp(item.paidAt || item.createdAt || item.created_at))}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `
              : `<div class="pf-admin-empty">${escapeHtml(platformOrders.note || '当前节点暂未接入平台直付流水查询接口或暂无流水记录，您仍可通过上方本地订单意图与权益台账完整对账。')}</div>`
          }
        </section>
      </div>
    `;
  }

  _renderTabSession(ov) {
    const sess = ov?.adminSession || this.state.session || {};
    const authMethod =
      sess.authMethod === 'sso'
        ? '从简平台 SSO 站长白名单（服务端验票）'
        : '站长加密口令认证（ADMIN_PASSCODE_HASH）';
    const isAdminMode = this.state.viewMode === 'admin';

    return `
      <div class="pf-admin-stack">
        <section class="pf-admin-card">
          <div class="pf-admin-card-head">
            <div>
              <h3 class="pf-admin-card-title">当前站长会话凭证</h3>
              <p class="pf-admin-card-sub">由服务端签发的 <code>HttpOnly; SameSite=Lax</code> HMAC-SHA256 会话 Cookie 保护，前端无法篡改提权</p>
            </div>
            <span class="pf-admin-status-pill is-ok">会话有效</span>
          </div>

          <dl class="pf-admin-session-dl">
            <div>
              <dt>身份角色</dt>
              <dd><strong>站长 (${escapeHtml(sess.role || 'owner')})</strong></dd>
            </div>
            <div>
              <dt>认证方式</dt>
              <dd>${escapeHtml(authMethod)}</dd>
            </div>
            <div>
              <dt>显示名称</dt>
              <dd>${escapeHtml(sess.displayName || '站长')}</dd>
            </div>
            <div>
              <dt>主体标识 (sub)</dt>
              <dd><code>${escapeHtml(sess.sub || 'owner')}</code></dd>
            </div>
            <div>
              <dt>签发时间</dt>
              <dd class="tabular-nums">${escapeHtml(formatTimestamp(sess.iat))}</dd>
            </div>
            <div>
              <dt>有效期至</dt>
              <dd class="tabular-nums">${escapeHtml(formatTimestamp(sess.exp))}</dd>
            </div>
          </dl>
        </section>

        <section class="pf-admin-card">
          <div class="pf-admin-card-head">
            <div>
              <h3 class="pf-admin-card-title">双视角即时切换</h3>
              <p class="pf-admin-card-sub">切换视角后将重签会话中的 <code>viewMode</code> 并立即同步主站专栏、随身听与悬浮窗。</p>
            </div>
          </div>

          <div class="pf-admin-mode-cards">
            <button
              type="button"
              class="pf-admin-mode-card ${isAdminMode ? 'is-selected' : ''}"
              data-admin-action="set-view-mode"
              data-mode="admin"
              ${this.state.busyKey === 'view-mode' ? 'disabled' : ''}
            >
              <div class="pf-admin-mode-card-head">
                <strong>🏛️ 站长全免视角</strong>
                ${isAdminMode ? '<span class="pf-admin-status-pill is-ok">当前启用</span>' : ''}
              </div>
              <p>全站 160 讲与六季 72 讲专栏无限制畅听，隐藏购买按钮并屏蔽防误自刷下单，便于日常复听与质检。</p>
            </button>

            <button
              type="button"
              class="pf-admin-mode-card ${!isAdminMode ? 'is-selected is-visitor' : ''}"
              data-admin-action="set-view-mode"
              data-mode="visitor"
              ${this.state.busyKey === 'view-mode' ? 'disabled' : ''}
            >
              <div class="pf-admin-mode-card-head">
                <strong>👁️ 真实访客视角</strong>
                ${!isAdminMode ? '<span class="pf-admin-status-pill is-gold">当前启用</span>' : ''}
              </div>
              <p>严格按普通读者身份校验付费墙（如 S6 ¥9.9 / 六季通票 ¥37.9 与 45s 试听），但仍保留管理台访问权。</p>
            </button>
          </div>
        </section>

        <section class="pf-admin-card">
          <div class="pf-admin-card-head">
            <div>
              <h3 class="pf-admin-card-title">从简 SSO 站长自动识别白名单</h3>
              <p class="pf-admin-card-sub">登记在此的从简子站 <code>clv_…</code> 账号通过 SSO 登录时，服务端将自动核验并签发 30 天站长会话。</p>
            </div>
            <button
              type="button"
              class="af-btn af-btn-primary af-btn-xs"
              data-admin-action="bind-current-sso"
              ${this.state.busyKey === 'sso-bind' ? 'disabled' : ''}
            >
              ${this.state.busyKey === 'sso-bind' ? '绑定中…' : '+ 绑定当前从简账号'}
            </button>
          </div>
          ${(() => {
            const ssoOwners = ov?.ssoOwners || { envSubs: [], dbSubs: [], ignoreEnv: false, effectiveSubs: [] };
            const envSubs = Array.isArray(ssoOwners.envSubs) ? ssoOwners.envSubs : [];
            const dbSubs = Array.isArray(ssoOwners.dbSubs) ? ssoOwners.dbSubs : [];
            const ignoreEnv = Boolean(ssoOwners.ignoreEnv);
            const rows = [
              ...dbSubs.map(
                (s) => `
                <div class="pf-admin-sub-item">
                  <span><code>${escapeHtml(s)}</code> <span class="pf-admin-status-pill is-ok">已核验绑定 (SQLite)</span></span>
                  <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-admin-action="remove-sso-sub" data-sub="${escapeHtml(s)}" ${this.state.busyKey === `sso-rm-${s}` ? 'disabled' : ''}>移除</button>
                </div>`
              ),
              ...envSubs.map(
                (s) => `
                <div class="pf-admin-sub-item">
                  <span><code>${escapeHtml(s)}</code> <span class="pf-admin-status-pill ${ignoreEnv ? '' : 'is-gold'}">${ignoreEnv ? '已停用 (环境变量)' : '环境变量配置'}</span></span>
                  ${
                    dbSubs.length > 0
                      ? `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-admin-action="toggle-ignore-env" data-ignore="${ignoreEnv ? '0' : '1'}" ${this.state.busyKey === 'sso-ignore-env' ? 'disabled' : ''}>${ignoreEnv ? '恢复生效' : '停用旧配置'}</button>`
                      : '<span style="font-size:11.5px;color:var(--af-ink-3);">请先绑定本人账号后再停用</span>'
                  }
                </div>`
              ),
            ];
            return rows.length > 0
              ? `<div class="pf-admin-sub-list">${rows.join('')}</div>`
              : '<p class="pf-admin-card-sub" style="margin-top:8px;">当前尚未登记任何 SSO 站长账号，点击右上角按钮即可绑定。</p>';
          })()}
        </section>

        <section class="pf-admin-card pf-admin-danger-card">
          <div class="pf-admin-maint-row">
            <div>
              <h3 class="pf-admin-card-title">安全退出站长会话</h3>
              <p class="pf-admin-card-sub">清除服务端 <code>pf_admin_session</code> Cookie，立即隐藏所有站长标识与管理入口。</p>
            </div>
            <button
              type="button"
              class="af-btn af-btn-danger af-btn-sm"
              data-admin-action="logout"
              ${this.state.busyKey === 'logout' ? 'disabled' : ''}
            >
              ${this.state.busyKey === 'logout' ? '正在退出…' : '安全退出站长会话'}
            </button>
          </div>
        </section>
      </div>
    `;
  }
}

export const adminConsole = new AdminConsoleController();
export default adminConsole;
