// 求是天枢 · PraxisForge V2.15.0 — 六季精研专栏书架视图
// S1《破局者地图》术·做事 + S2《变局里的坐标》势·看世 + S3《书房的读法》源·读法 + S4《条件的重量》限·条件 + S5《日子的实情》民·生活 + S6《落地的静气》心·破耗
// 移动端 2×3 紧凑书脊矩阵 · 平板 3×2 · 桌面端 6 列等宽 · 7-SKU 货架与动态净实付补差/免网关直领 · S6 落地破局三步卡与无判分情境对照
import * as albumsMod from './data/albums-data.js';
import { HISTORY_ERAS, HISTORY_MILESTONES, WORKSHOPS } from './data/history-cases-data.js';
import { RADIO_BY_ID } from './data/radio-manifest.js';
import { SITE_CONFIG } from './core/site-config.js';
import { getAuthState, startSsoLogin, trackEvent } from './sso-ai.js';

const LAST_ORDER_KEY = 'pf_last_album_order_v21';
const RADIO_SYNC_CHANNEL = 'praxisforge_radio_sync_v2';
const HISTORY_BY_ID = Object.fromEntries((HISTORY_MILESTONES || []).map((m) => [m.id, m]));
const HISTORY_ERA_BY_ID = Object.fromEntries((HISTORY_ERAS || []).map((e) => [e.id, e]));
const WORKSHOP_BY_ID = Object.fromEntries((WORKSHOPS || []).map((w) => [w.id, w]));

const ALL_SEASONS_SKU = 'all-seasons-6';
const ALL_SEASONS_MARKETING_COPY = '解锁 36 讲付费精研（折合 ¥1.05/付费讲）＋ 36 讲永久免费';

const FALLBACK_SEASON_SPECS = {
  'breaker-map': {
    slug: 'breaker-map',
    sku: 'breaker-map-s1',
    season: 1,
    code: 'S1',
    seasonLabel: '第一季',
    title: '破局者地图',
    spineTag: '术·做事',
    channel: 'column-s1',
    epPrefix: 'bm',
    redeemPrefix: 'PFBM',
    priceDisplay: '¥9.9',
    originalPriceDisplay: '¥29.9',
    earlyBirdLabel: '首发早鸟价',
    narrator: '云希（AI 演播室政论播报音色）',
    subtitle: '毛泽东思想方法论解现实困局 · 12 讲深度政论音频专栏',
    mobSubtitle: '毛泽东思想方法论解现实困局 · 12 讲',
    worksChip: '📚 贯通 16 篇毛主席经典原著',
    cutLabel: '痛点切口',
    actionCardName: '行动坐标卡',
    actionCardBtnLabel: '行动坐标卡',
    actionCardSeal: '行动坐标卡',
    caseToggleDesk: '延伸案例 / 情境对照',
    caseToggleMob: '延伸案例',
    isNew: false,
  },
  'coord-in-change': {
    slug: 'coord-in-change',
    sku: 'coord-in-change-s2',
    season: 2,
    code: 'S2',
    seasonLabel: '第二季',
    title: '变局里的坐标',
    spineTag: '势·看世',
    channel: 'column-s2',
    epPrefix: 'cc',
    redeemPrefix: 'PFCC',
    priceDisplay: '¥9.9',
    originalPriceDisplay: '¥29.9',
    earlyBirdLabel: '首发早鸟价',
    narrator: '云希（AI 演播室政论播报音色）',
    subtitle: '识势 · 明辨 · 融通 · 安顿 · 12 讲当代变局政论音频专栏',
    mobSubtitle: '识势·明辨·融通·安顿 · 12 讲',
    worksChip: '📚 贯通 22 篇毛主席经典原著（《毛选》+《文集》+《早期文稿》）',
    unitChip: '🏛️ 识势 · 明辨 · 融通 · 安顿',
    cutLabel: '坐标切口',
    actionCardName: '行动坐标卡',
    actionCardBtnLabel: '行动坐标卡',
    actionCardSeal: '行动坐标卡',
    caseToggleDesk: '延伸情境对照',
    caseToggleMob: '情境对照',
    isNew: false,
  },
  'study-readings': {
    slug: 'study-readings',
    sku: 'study-readings-s3',
    season: 3,
    code: 'S3',
    seasonLabel: '第三季',
    title: '书房的读法',
    spineTag: '源·读法',
    channel: 'column-s3',
    epPrefix: 'sr',
    redeemPrefix: 'PFSR',
    priceDisplay: '¥9.9',
    originalPriceDisplay: '¥29.9',
    earlyBirdLabel: '首发早鸟价',
    narrator: '云希（纯单口人文精读音色）',
    subtitle: '毛泽东读书批注与经典对读方法论 · 12 讲过程式精读专栏',
    mobSubtitle: '辨源·证史·听文·归现场 · 12 讲',
    worksChip: '📜 贯通 24 部读书批注馆与经典对读原典',
    unitChip: '📖 辨谁在说 · 史料检验 · 听文字 · 回现场',
    cutLabel: '精读切口',
    actionCardName: '读法三动作卡',
    actionCardBtnLabel: '读法三动作卡',
    actionCardSeal: '读法三动作卡',
    caseToggleDesk: '延伸情境对照',
    caseToggleMob: '情境对照',
    isNew: false,
  },
  'weight-of-conditions': {
    slug: 'weight-of-conditions',
    sku: 'weight-of-conditions-s4',
    season: 4,
    code: 'S4',
    seasonLabel: '第四季',
    title: '条件的重量',
    spineTag: '限·条件',
    channel: 'column-s4',
    epPrefix: 'wc',
    redeemPrefix: 'PFWC',
    priceDisplay: '¥9.9',
    originalPriceDisplay: '¥29.9',
    earlyBirdLabel: '创刊早鸟价',
    narrator: '云希（AI 历史实证单口主讲音色）',
    subtitle: '历史硬约束下的政策抉择、制度纠偏与民生落地 · 12 讲深度历史精研专栏',
    mobSubtitle: '根·账·限·界 · 12 讲历史实证精研',
    worksChip: '📜 贯通 12 篇权威定本文献与 18 座历史脉络里程碑',
    unitChip: '⚖️ 根·生存条件 · 账·政策算账 · 限·制度约束 · 界·建设边界',
    cutLabel: '历史约束切口',
    actionCardName: '条件辨析三步卡',
    actionCardBtnLabel: '条件辨析三步卡',
    actionCardSeal: '条件辨析三步卡',
    caseToggleDesk: '历史可选集与边界对照',
    caseToggleMob: '可选集对照',
    isNew: false,
  },
  'real-life-ledger': {
    slug: 'real-life-ledger',
    sku: 'real-life-ledger-s5',
    season: 5,
    code: 'S5',
    seasonLabel: '第五季',
    title: '日子的实情',
    spineTag: '民·生活',
    channel: 'column-s5',
    epPrefix: 'rl',
    redeemPrefix: 'PFRL',
    priceDisplay: '¥9.9',
    originalPriceDisplay: '¥29.9',
    earlyBirdLabel: '创刊早鸟价',
    narrator: '云希（AI 现代人文书房主讲音色）',
    subtitle: '从日常、家计、婚制与劳动入手，看见普通人生活背后的社会关系 · 12 讲深度社会调查专栏',
    mobSubtitle: '日常·家计·婚制·劳动 · 12 讲社会调查',
    worksChip: '📜 贯通毛选定本、农村调查、延安书信与集体立法史料',
    unitChip: '📒 日常与分寸 · 家计与兜底 · 婚制与自主 · 劳动与共生',
    cutLabel: '生活实账切口',
    actionCardName: '生活实账三步卡',
    actionCardBtnLabel: '生活实账三步卡',
    actionCardSeal: '生活实账三步卡',
    caseToggleDesk: '历史与现实边界对照 / 四层分离辨析',
    caseToggleMob: '边界对照',
    isNew: false,
  },
  'grounded-calm': {
    slug: 'grounded-calm',
    sku: 'grounded-calm-s6',
    season: 6,
    code: 'S6',
    seasonLabel: '第六季',
    title: '落地的静气',
    spineTag: '心·破耗',
    channel: 'column-s6',
    epPrefix: 'gc',
    redeemPrefix: 'PFGC',
    priceDisplay: '¥9.9',
    originalPriceDisplay: '¥29.9',
    earlyBirdLabel: '创刊早鸟价',
    narrator: '云希（AI 现代人文书房主讲音色）',
    subtitle: '精神内耗与认知破局 · 破焦虑、止内耗、克拖延、戒瞎忙 · 12 讲深度思维音频专栏',
    mobSubtitle: '破焦虑·破内耗·破拖延·破瞎忙 · 12 讲',
    worksChip: '📜 贯通《毛选》一至四卷与经典文献的实践破局方法论',
    unitChip: '🌿 破焦虑 · 破内耗 · 破拖延 · 破盲目努力',
    cutLabel: '破耗切口',
    actionCardName: '落地破局三步卡',
    actionCardBtnLabel: '落地破局三步卡',
    actionCardSeal: '落地破局三步卡',
    caseToggleDesk: '无判分延伸情境对照',
    caseToggleMob: '情境对照',
    isNew: true,
  },
};

const FALLBACK_BUNDLES = {
  'all-seasons-6': {
    sku: 'all-seasons-6',
    tier: 'all',
    title: '六季全辑通票（S1+S2+S3+S4+S5+S6）',
    shortTitle: '六季全辑通票（S1+S2+S3+S4+S5+S6）',
    subtitle: ALL_SEASONS_MARKETING_COPY,
    marketingCopy: ALL_SEASONS_MARKETING_COPY,
    albumSlugs: ['breaker-map', 'coord-in-change', 'study-readings', 'weight-of-conditions', 'real-life-ledger', 'grounded-calm'],
    amountCents: '3790',
    priceDisplay: '¥37.9',
    originalPriceDisplay: '¥179.4',
    paidEpisodesCount: 36,
    freeEpisodesCount: 36,
    badge: '六季通票 · 折合 ¥1.05/付费讲',
  },
};

const SEASON_ORDER =
  Array.isArray(albumsMod.ALBUM_ORDER) && albumsMod.ALBUM_ORDER.length
    ? albumsMod.ALBUM_ORDER
    : ['breaker-map', 'coord-in-change', 'study-readings', 'weight-of-conditions', 'real-life-ledger', 'grounded-calm'];

const ALBUMS_BY_SLUG_RAW = albumsMod.ALBUMS_BY_SLUG || albumsMod.ALBUMS || {};
const ALBUM_EPISODES_BY_ID = albumsMod.ALBUM_EPISODES_BY_ID || {};
const S6_IS_FULL_READY = Number(ALBUMS_BY_SLUG_RAW['grounded-calm']?.audioReadyCount || 0) >= 12;
const S5_IS_FULL_READY = Number(ALBUMS_BY_SLUG_RAW['real-life-ledger']?.audioReadyCount || 0) >= 12;
const S4_IS_FULL_READY = Number(ALBUMS_BY_SLUG_RAW['weight-of-conditions']?.audioReadyCount || 0) >= 12;
const DEFAULT_ALBUM_SLUG = S6_IS_FULL_READY && SEASON_ORDER.includes('grounded-calm')
  ? 'grounded-calm'
  : S5_IS_FULL_READY && SEASON_ORDER.includes('real-life-ledger')
    ? 'real-life-ledger'
    : S4_IS_FULL_READY && SEASON_ORDER.includes('weight-of-conditions')
      ? 'weight-of-conditions'
      : SEASON_ORDER.includes('study-readings') && ALBUMS_BY_SLUG_RAW['study-readings']
        ? 'study-readings'
        : SEASON_ORDER.includes('coord-in-change')
          ? 'coord-in-change'
          : SEASON_ORDER[0] || 'breaker-map';

function getSeasonSpec(slug) {
  const base = FALLBACK_SEASON_SPECS[slug] || FALLBACK_SEASON_SPECS['breaker-map'];
  const data = ALBUMS_BY_SLUG_RAW[slug] || {};
  return {
    ...base,
    ...data,
    slug: data.slug || base.slug,
    sku: data.sku || base.sku,
    title: data.title || base.title,
    spineTag: data.shortTheme || data.spineTag || base.spineTag,
    code: data.seasonCode || base.code,
    seasonLabel: data.seasonLabel || base.seasonLabel,
    priceDisplay: data.priceDisplay || base.priceDisplay || '¥9.9',
    originalPriceDisplay: data.originalPriceDisplay || base.originalPriceDisplay || '¥29.9',
  };
}

function getEpisodesForSlug(slug) {
  if (typeof albumsMod.getEpisodesByAlbumSlug === 'function') {
    const list = albumsMod.getEpisodesByAlbumSlug(slug);
    if (Array.isArray(list) && list.length) return list;
  }
  const all = albumsMod.ALL_ALBUM_EPISODES || [];
  return all.filter((ep) => ep && ep.albumSlug === slug);
}

const CASE_MODE_META = {
  fact_check: {
    label: '原文核对',
    tagClass: 'is-fact',
    guide: '对照原著出处核验要点 · 点选任一项可高亮聚焦',
    explainTitle: '原文对照尺子',
  },
  tradeoff: {
    label: '条件取舍',
    tagClass: 'is-tradeoff',
    guide: '视现实条件与代价权衡路径 · 点选可聚焦对照，不判对错',
    explainTitle: '条件权衡与原著尺子',
  },
  editorial: {
    label: '编者解读 / 边界对照',
    tagClass: 'is-editorial',
    guide: '明确标注底线排除依据与原著解读 · 供结合现实对照',
    explainTitle: '编者解读与原著尺子',
  },
};

const SOURCE_LEVEL_LABELS = {
  A: 'A 级亲笔批注',
  'A待核': 'A 级待核 · 史源说明',
  B: 'B 级谈话 / 回忆录',
  C: 'C 级权威定本',
  C1: 'C1 定本逐字核验',
  C2: 'C2 双源核定',
  E: '五四早期探索文稿（建党前）· E级定本',
  L: '集体立法/政令文献 · L级史源（非个人语录）',
  classic: '典籍原文',
  '典籍原文': '典籍原文',
  'B＋典籍原文': 'B 级谈话 + 典籍原文',
  '典籍原文＋B': '典籍原文 + B 级讲话',
};

function getCaseModeMeta(mode, { isS4 = false, isS5 = false, isS6 = false } = {}) {
  if (isS6) {
    if (mode === 'tradeoff') {
      return {
        label: '破局路径对照',
        tagClass: 'is-tradeoff',
        guide: '对照不同应对路径的文献依据与实践代价 · 点选仅作聚焦，零判分',
        explainTitle: '落地破局与原著尺子',
      };
    }
    return {
      label: '理论边界与当代对照',
      tagClass: 'is-editorial',
      guide: '明确区分革命史原境与当代个人解难题边界 · 反对鸡汤与职场权谋，零判分',
      explainTitle: '边界辨析与当代对照',
    };
  }
  if (isS5) {
    if (mode === 'tradeoff') {
      return {
        label: '历史与现实边界对照',
        tagClass: 'is-tradeoff',
        guide: '对照不同生活路径的历史依据、集体立法史与现行司法边界 · 零判分、不作婚恋打分',
        explainTitle: '生活实账与边界对照',
      };
    }
    return {
      label: '四层分离辨析',
      tagClass: 'is-editorial',
      guide: '严格区分历史材料、集体立法、现行司法解释与编者当代对照推演',
      explainTitle: '四层分离辨析与边界',
    };
  }
  if (isS4) {
    if (mode === 'tradeoff') {
      return {
        label: '历史可选集对照',
        tagClass: 'is-tradeoff',
        guide: '对照当时历史约束下的可选路径与代价 · 标注文献可证或编者推演，不判对错',
        explainTitle: '历史可选集复盘与约束边界',
      };
    }
    return {
      label: '适用边界与失效条件',
      tagClass: 'is-editorial',
      guide: '辨析制度与政策的适用前提与失效条件 · 明确区分史源依据与编者反事实推演',
      explainTitle: '适用边界与失效条件剖析',
    };
  }
  return CASE_MODE_META[mode] || CASE_MODE_META.editorial;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBookTitle(title) {
  const s = String(title || '').trim();
  if (!s) return '';
  if (s.startsWith('《') && s.endsWith('》')) return s;
  return `《${s}》`;
}

function formatCentsYuan(cents) {
  const n = Number(cents);
  if (!Number.isFinite(n)) return '¥0';
  const yuan = n / 100;
  return `¥${Number.isInteger(yuan) ? yuan : yuan.toFixed(1)}`;
}

function buildAuthHeaders(extra = {}) {
  const headers = { ...extra };
  try {
    const auth = getAuthState();
    if (auth?.loggedIn && auth?.token) {
      headers.Authorization = `Bearer ${auth.token}`;
    }
  } catch {
    // ignore
  }
  return headers;
}

function makeInitialSeasonStatus(radioPlayer, slug) {
  const rState = radioPlayer?.getState?.() || {};
  const entBySlug = rState.albumEntitlements?.[slug];
  return {
    unlocked: Boolean(entBySlug ? entBySlug.unlocked : rState.albumUnlocked),
    promoFree: Boolean(entBySlug ? entBySlug.promoFree : rState.albumPromoFree),
    unlockSource: String(entBySlug?.unlockSource || 'none'),
    promoLabel: '',
    promoNotice: null,
    hasSyncedStatus: false,
    entitlement: null,
    serverEpisodesMap: new Map(),
    audioReadyCount: 0,
    uploadedEpIds: null,
  };
}

function notifyEntitlementUpdated(bySlug, extra = {}) {
  const anyUnlocked = Object.values(bySlug).some((s) => Boolean(s?.unlocked || s?.promoFree || s?.unlockSource === 'admin'));
  const anyPromoFree = Object.values(bySlug).some((s) => Boolean(s?.promoFree));
  const detail = {
    albumSlug: extra.albumSlug || DEFAULT_ALBUM_SLUG,
    bySlug,
    unlocked: anyUnlocked,
    promoFree: anyPromoFree,
    adminContext: extra.adminContext || null,
    ...extra,
  };
  try {
    window.dispatchEvent(new CustomEvent('praxisforge:album-entitlement', { detail }));
  } catch {
    // ignore
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(RADIO_SYNC_CHANNEL);
      bc.postMessage({
        type: 'album_entitlement',
        role: 'main',
        albumSlug: detail.albumSlug,
        bySlug,
        adminContext: extra.adminContext || null,
        unlocked: anyUnlocked,
        promoFree: anyPromoFree,
        ts: Date.now(),
      });
      bc.close();
    }
  } catch {
    // ignore
  }
}

export function initColumnView({ el, toast, navigate, radioPlayer }) {
  const initialStatusBySlug = {};
  for (const slug of SEASON_ORDER) {
    initialStatusBySlug[slug] = makeInitialSeasonStatus(radioPlayer, slug);
  }

  const ui = {
    activeSlug: DEFAULT_ALBUM_SLUG,
    statusBySlug: initialStatusBySlug,
    bundles: { ...FALLBACK_BUNDLES, ...(albumsMod.SEASON_BUNDLES || {}) },
    ownedSlugs: [],
    pricingTable: [],
    pricingBySku: {},
    upgradeQuotes: {},
    adminContext: { isAdmin: false, viewMode: 'visitor', bypassActive: false },
    loadingStatus: true,
    filter: 'all', // 'all' | 'free' | 'paid'
    openActionCards: new Set(), // 独立折叠：行动坐标卡 / 读法三动作卡 / 条件辨析三步卡（默认全折叠）
    openCasePanels: new Set(), // 独立折叠：延伸情境对照 / 历史可选集对照（默认全折叠）
    focusedCaseOpt: {}, // { `${epId}-${qIdx}`: optIdx } 仅视觉聚焦，绝不判分
    focusedEpId: '', // 深链跳转时的柔和聚焦标识
    modal: null, // null | 'checkout' | 'redeem'
    selectedCheckoutSku: getSeasonSpec(DEFAULT_ALBUM_SLUG).sku,
    checkoutBusy: false,
    directClaimBusy: false,
    redeemBusy: false,
    redeemError: '',
    redeemInput: '',
    recentRedeemCode: '',
    recentOrderNo: '',
    recentOrderTitle: '',
    confirmBusy: false,
    mobileIntroOpen: false, // 移动端默认折叠长导语/徽章/学风声明，首屏直达连播与首讲
  };

  function getActiveAlbum() {
    return getSeasonSpec(ui.activeSlug);
  }

  function getActiveEpisodes() {
    return getEpisodesForSlug(ui.activeSlug);
  }

  function getSeasonStatus(slug = ui.activeSlug) {
    if (!ui.statusBySlug[slug]) {
      ui.statusBySlug[slug] = makeInitialSeasonStatus(radioPlayer, slug);
    }
    return ui.statusBySlug[slug];
  }

  function getCompactStatusSummary() {
    const out = {};
    for (const slug of SEASON_ORDER) {
      const st = ui.statusBySlug[slug];
      const unlockSource = String(
        st?.unlockSource || (ui.adminContext?.bypassActive ? 'admin' : st?.promoFree ? 'promo' : st?.unlocked ? 'entitlement' : 'none')
      );
      out[slug] = {
        unlocked: Boolean(st?.unlocked || st?.promoFree || unlockSource === 'admin'),
        promoFree: Boolean(st?.promoFree),
        unlockSource,
      };
    }
    return out;
  }

  function isEpisodeAudioReady(ep, st) {
    const srv = st?.serverEpisodesMap?.get?.(ep.id);
    if (srv && typeof srv.audioReady === 'boolean') return srv.audioReady;
    if (Array.isArray(st?.readyEpIds)) return st.readyEpIds.includes(ep.id);
    if (Array.isArray(st?.uploadedEpIds)) return st.uploadedEpIds.includes(ep.id);
    return ep.audioReady !== false;
  }

  function isEpisodeTeaserReady(ep, st) {
    const srv = st?.serverEpisodesMap?.get?.(ep.id);
    if (srv && typeof srv.teaserReady === 'boolean') return srv.teaserReady;
    if (ep.teaserReady === false) return false;
    return Boolean(ep.teaserUrl);
  }

  function resolvePromoNoticeConfig(album, st) {
    // 温和无倒计时公告栏槽位（纯数据驱动，支持后端字符串或结构化对象，绝无倒计时催购）
    const candidate =
      st?.promoNotice ||
      album?.promoNotice ||
      SITE_CONFIG?.promoSwitchNotice ||
      (typeof window !== 'undefined' ? window.__PF_PROMO_NOTICE__ : null);
    if (!candidate) return null;
    if (typeof candidate === 'string') {
      const text = candidate.trim();
      if (!text) return null;
      return {
        switchDate: '',
        title: `${album.code} 专栏温和公告`,
        text,
      };
    }
    if (typeof candidate !== 'object') return null;
    const switchDate = String(candidate.switchDate || candidate.effectiveDate || '').trim();
    const rawText = String(candidate.text || '').trim();
    if (!switchDate && !rawText) return null;
    if (Array.isArray(candidate.slugs) && candidate.slugs.length && !candidate.slugs.includes(album.slug)) {
      return null;
    }
    return {
      switchDate,
      title: String(candidate.title || '创刊限免切换预告'),
      text:
        rawText ||
        `本专栏将于 ${switchDate} 00:00 恢复常规「奇数讲永久免费 · 偶数讲早鸟解锁」机制；所有奇数讲与免费导听层永久免费，老读者升级六季全辑通票自动按已核实净实付补差。`,
    };
  }

  function syncHashToActive(epId = '') {
    const targetHash = epId ? `#column/${ui.activeSlug}/${epId}` : `#column/${ui.activeSlug}`;
    if (window.location.hash !== targetHash) {
      try {
        window.history.replaceState(null, '', targetHash);
      } catch {
        // ignore
      }
    }
  }

  function switchSeason(slug, { updateHash = true } = {}) {
    const nextSlug = SEASON_ORDER.includes(slug) ? slug : DEFAULT_ALBUM_SLUG;
    if (ui.activeSlug !== nextSlug) {
      ui.activeSlug = nextSlug;
      ui.filter = 'all';
      ui.focusedEpId = '';
      ui.mobileIntroOpen = false;
      ui.selectedCheckoutSku = getSeasonSpec(nextSlug).sku;
    }
    if (updateHash) syncHashToActive();
    render();
    trackEvent('column_season_switch', 'column', nextSlug);
  }

  async function fetchAlbumsOverview() {
    const res = await fetch('/api/albums', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data?.adminContext && typeof data.adminContext === 'object') {
      ui.adminContext = {
        isAdmin: Boolean(data.adminContext.isAdmin),
        viewMode: data.adminContext.viewMode === 'admin' ? 'admin' : 'visitor',
        bypassActive: Boolean(data.adminContext.bypassActive),
      };
      if (ui.adminContext.bypassActive && ui.modal === 'checkout') {
        ui.modal = null;
      }
    } else {
      ui.adminContext = { isAdmin: false, viewMode: 'visitor', bypassActive: false };
    }
    if (Array.isArray(data?.ownedSlugs)) {
      ui.ownedSlugs = data.ownedSlugs.slice();
    }
    if (data?.bundle && typeof data.bundle === 'object' && data.bundle.sku) {
      ui.bundles[data.bundle.sku] = { ...FALLBACK_BUNDLES[data.bundle.sku], ...data.bundle };
    }
    if (data?.bundles && typeof data.bundles === 'object') {
      ui.bundles = { ...FALLBACK_BUNDLES, ...ui.bundles, ...data.bundles };
    }
    if (Array.isArray(data?.pricingTable)) {
      ui.pricingTable = data.pricingTable.slice();
      const bySku = {};
      for (const row of data.pricingTable) {
        if (row?.sku) bySku[row.sku] = row;
      }
      ui.pricingBySku = { ...ui.pricingBySku, ...bySku };
    }
    if (data?.pricingBySku && typeof data.pricingBySku === 'object') {
      ui.pricingBySku = { ...ui.pricingBySku, ...data.pricingBySku };
    }
    if (data?.upgradeQuotes && typeof data.upgradeQuotes === 'object') {
      ui.upgradeQuotes = { ...data.upgradeQuotes };
    } else {
      ui.upgradeQuotes = {};
    }
    if (Array.isArray(data?.albums)) {
      const readyPatch = {};
      for (const a of data.albums) {
        if (!a?.slug) continue;
        const st = getSeasonStatus(a.slug);
        st.promoFree = Boolean(a.promoFree);
        st.promoLabel = String(a.promoLabel || '');
        st.promoNotice = a.promoNotice ?? null;
        st.unlockSource = String(
          a.unlockSource || (ui.adminContext.bypassActive ? 'admin' : st.promoFree ? 'promo' : a.unlocked ? 'entitlement' : 'none')
        );
        st.unlocked = Boolean(a.unlocked || st.promoFree || st.unlockSource === 'admin');
        st.hasSyncedStatus = true;
        st.entitlement = a.entitlement || null;
        st.audioReadyCount = Number(a.audioReadyCount ?? a.uploadedAudioCount ?? 0);
        const readyIds = Array.isArray(a.readyEpIds)
          ? a.readyEpIds
          : Array.isArray(a.uploadedEpIds)
            ? a.uploadedEpIds
            : null;
        if (readyIds) {
          st.readyEpIds = readyIds.slice();
          st.uploadedEpIds = readyIds.slice();
          const readySet = new Set(readyIds);
          for (const ep of getEpisodesForSlug(a.slug)) {
            readyPatch[ep.id] = readySet.has(ep.id);
          }
        }
      }
      if (Object.keys(readyPatch).length) {
        radioPlayer?.setAlbumAudioReadyMap?.(readyPatch);
      }
    }
    return data;
  }

  async function fetchOneAlbumStatus(slug) {
    const res = await fetch(`/api/albums/${encodeURIComponent(slug)}`, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data?.adminContext && typeof data.adminContext === 'object') {
      ui.adminContext = {
        isAdmin: Boolean(data.adminContext.isAdmin),
        viewMode: data.adminContext.viewMode === 'admin' ? 'admin' : 'visitor',
        bypassActive: Boolean(data.adminContext.bypassActive),
      };
    }
    const st = getSeasonStatus(slug);
    st.promoFree = Boolean(data?.promoFree);
    st.promoLabel = String(data?.promoLabel || '');
    st.promoNotice = data?.promoNotice ?? null;
    st.unlockSource = String(
      data?.unlockSource || (ui.adminContext.bypassActive ? 'admin' : st.promoFree ? 'promo' : data?.unlocked ? 'entitlement' : 'none')
    );
    st.unlocked = Boolean(data?.unlocked || st.promoFree || st.unlockSource === 'admin');
    st.hasSyncedStatus = true;
    st.entitlement = data?.entitlement || null;
    st.audioReadyCount = Number(data?.audioReadyCount ?? data?.uploadedAudioCount ?? 0);
    st.serverEpisodesMap = new Map(
      Array.isArray(data?.episodes) ? data.episodes.map((e) => [e.epId, e]) : []
    );
    if (data?.bundle && typeof data.bundle === 'object' && data.bundle.sku) {
      ui.bundles[data.bundle.sku] = { ...FALLBACK_BUNDLES[data.bundle.sku], ...data.bundle };
    }
    if (data?.bundles && typeof data.bundles === 'object') {
      ui.bundles = { ...FALLBACK_BUNDLES, ...ui.bundles, ...data.bundles };
    }
    if (Array.isArray(data?.pricingTable)) {
      ui.pricingTable = data.pricingTable.slice();
      for (const row of data.pricingTable) {
        if (row?.sku) ui.pricingBySku[row.sku] = row;
      }
    }
    if (data?.pricingBySku && typeof data.pricingBySku === 'object') {
      ui.pricingBySku = { ...ui.pricingBySku, ...data.pricingBySku };
    }
    if (data?.upgradeQuotes && typeof data.upgradeQuotes === 'object') {
      ui.upgradeQuotes = { ...ui.upgradeQuotes, ...data.upgradeQuotes };
    }
    const readyPatch = {};
    if (Array.isArray(data?.episodes)) {
      for (const e of data.episodes) {
        if (e?.epId && typeof e.audioReady === 'boolean') {
          readyPatch[e.epId] = e.audioReady;
        }
      }
      radioPlayer?.setAlbumAudioReadyMap?.(readyPatch);
    }
    ui.statusBySlug[slug] = st;
    return st;
  }

  async function fetchAlbumStatus({ silent = true } = {}) {
    ui.loadingStatus = true;
    try {
      const results = await Promise.allSettled([
        fetchAlbumsOverview(),
        ...SEASON_ORDER.map((slug) => fetchOneAlbumStatus(slug)),
      ]);
      const anyOk = results.some((r) => r.status === 'fulfilled');
      if (!anyOk && !silent) {
        toast?.('专栏状态同步失败，请稍后刷新重试。', 'warn');
      }
      const summary = getCompactStatusSummary();
      if (radioPlayer) {
        if (typeof radioPlayer.setAlbumStatusBySlug === 'function') {
          radioPlayer.setAlbumStatusBySlug(summary, { adminContext: ui.adminContext });
        } else if (typeof radioPlayer.setAlbumUnlocked === 'function') {
          const cur = summary[ui.activeSlug];
          radioPlayer.setAlbumUnlocked(cur.unlocked, { promoFree: cur.promoFree, unlockSource: cur.unlockSource });
        }
      }
      notifyEntitlementUpdated(summary, { albumSlug: ui.activeSlug, adminContext: ui.adminContext });
    } catch {
      if (!silent) toast?.('专栏状态同步失败，请稍后刷新重试。', 'warn');
    } finally {
      ui.loadingStatus = false;
      render();
    }
  }

  async function confirmOrder(orderNo, { fromReturn = false } = {}) {
    const cleanOrderNo = String(orderNo || '').trim();
    if (!cleanOrderNo || ui.confirmBusy) return { ok: false };
    ui.confirmBusy = true;
    render();
    try {
      const res = await fetch('/api/albums/orders/confirm', {
        method: 'POST',
        credentials: 'same-origin',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
        body: JSON.stringify({ orderNo: cleanOrderNo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (fromReturn) {
          toast?.(data?.message || data?.error || '订单核验未通过，请稍后重试或联系客服。', 'warn');
        }
        return { ok: false, data };
      }
      if (data?.paid && data?.unlocked) {
        const slugs = Array.isArray(data.albumSlugs) && data.albumSlugs.length
          ? data.albumSlugs
          : [data.albumSlug || ui.activeSlug];
        for (const s of slugs) {
          getSeasonStatus(s).unlocked = true;
        }
        ui.recentRedeemCode = String(data.redeemCode || '');
        ui.recentOrderNo = String(data.orderNo || cleanOrderNo);
        ui.recentOrderTitle = slugs.length >= 6
          ? '六季全辑通票（S1+S2+S3+S4+S5+S6 共 72 讲）'
          : slugs.length === 5
            ? '五季全辑通票（S1+S2+S3+S4+S5 共 60 讲）'
            : slugs.length === 4
              ? '四部曲全辑通票（S1+S2+S3+S4 共 48 讲）'
              : slugs.length === 3
                ? '三季思想全辑通票（36 讲）'
                : slugs.length === 2
                  ? `双季思想联票（${slugs.map((s) => getSeasonSpec(s).code).join('+')} 共 24 讲）`
                  : `《${getSeasonSpec(slugs[0]).title}》全辑 12 讲`;
        ui.modal = null;
        try {
          sessionStorage.removeItem(LAST_ORDER_KEY);
        } catch {
          // ignore
        }
        const summary = getCompactStatusSummary();
        radioPlayer?.setAlbumStatusBySlug?.(summary);
        notifyEntitlementUpdated(summary, { orderNo: ui.recentOrderNo, albumSlug: slugs[0] });
        toast?.(`🎉 解锁成功！${ui.recentOrderTitle}已永久开放，请复制保存您的专属激活码。`, 'success');
        trackEvent('album_unlock_success', 'column', ui.recentOrderNo);
        await fetchAlbumStatus({ silent: true });
        return { ok: true, data };
      }
      if (fromReturn) {
        toast?.(`订单状态：${data?.status || '待支付'}，完成支付后将自动解锁。`, 'info');
      }
      return { ok: false, data };
    } catch {
      if (fromReturn) toast?.('网络波动导致查单失败，请刷新页面重试。', 'warn');
      return { ok: false };
    } finally {
      ui.confirmBusy = false;
      render();
    }
  }

  async function handlePaidReturnIfPresent() {
    const params = new URLSearchParams(window.location.search || '');
    const isPaidReturn = params.get('paid_return') === '1';
    const queryOrderNo = String(params.get('orderNo') || params.get('order_no') || '').trim();
    let storedOrderNo = '';
    try {
      storedOrderNo = String(sessionStorage.getItem(LAST_ORDER_KEY) || '').trim();
    } catch {
      storedOrderNo = '';
    }
    const targetOrderNo = queryOrderNo || (isPaidReturn ? storedOrderNo : '');
    if (!isPaidReturn && !queryOrderNo) return false;

    try {
      const cleanUrl = `${window.location.pathname}${window.location.hash || `#column/${ui.activeSlug}`}`;
      window.history.replaceState(null, '', cleanUrl);
    } catch {
      // ignore
    }

    if (targetOrderNo) {
      await confirmOrder(targetOrderNo, { fromReturn: true });
      return true;
    }
    await fetchAlbumStatus({ silent: true });
    return true;
  }

  async function refreshUpgradeQuoteForSku(targetSku) {
    try {
      const res = await fetch('/api/albums/upgrade-quote', {
        method: 'POST',
        credentials: 'same-origin',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
        body: JSON.stringify({ targetSku }),
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      if (data?.ok && data.quote?.quoteToken) {
        ui.upgradeQuotes[targetSku] = data.quote;
        return data.quote;
      }
    } catch {
      // ignore
    }
    return null;
  }

  function getAllSeasonsPricingInfo() {
    const bundle = ui.bundles[ALL_SEASONS_SKU] || FALLBACK_BUNDLES[ALL_SEASONS_SKU];
    const row = ui.pricingBySku?.[ALL_SEASONS_SKU] || null;
    const quote = ui.upgradeQuotes?.[ALL_SEASONS_SKU] || null;
    const paidCents = Number(quote?.paidCents ?? row?.paidCents ?? 0);
    const payableCents = Number(
      quote?.payableCents ?? quote?.dueCents ?? row?.payableCents ?? bundle?.amountCents ?? 3790
    );
    const payableDisplay =
      quote?.payableDisplay ||
      row?.payableDisplay ||
      (paidCents > 0 ? formatCentsYuan(payableCents) : bundle?.priceDisplay || '¥37.9');
    const directClaimEligible = Boolean(
      quote?.directClaimEligible ?? row?.directClaimEligible ?? (paidCents >= 3790 && payableCents <= 0)
    );
    return {
      bundle,
      row,
      quote,
      paidCents,
      paidDisplay: quote?.paidDisplay || formatCentsYuan(paidCents),
      payableCents,
      payableDisplay,
      directClaimEligible,
      hasDiscount: paidCents > 0,
      owned: Boolean(row?.owned) || SEASON_ORDER.every((s) => ui.ownedSlugs.includes(s)),
      quoteToken: quote?.quoteToken || row?.quoteToken || null,
    };
  }

  async function directClaimAllSeasons() {
    if (ui.directClaimBusy || ui.checkoutBusy) return;
    ui.directClaimBusy = true;
    render();
    try {
      const res = await fetch('/api/albums/direct-claim', {
        method: 'POST',
        credentials: 'same-origin',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
        body: JSON.stringify({ targetSku: ALL_SEASONS_SKU }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.unlocked) {
        toast?.(data?.message || data?.error || '免网关直领未通过，请刷新确认已购记录后重试。', 'warn');
        return;
      }
      const slugs = Array.isArray(data.albumSlugs) && data.albumSlugs.length
        ? data.albumSlugs
        : SEASON_ORDER;
      for (const s of slugs) {
        getSeasonStatus(s).unlocked = true;
      }
      ui.recentRedeemCode = String(data.redeemCode || '');
      ui.recentOrderNo = String(data.orderNo || '');
      ui.recentOrderTitle = '六季全辑通票（S1+S2+S3+S4+S5+S6 · 免网关直领）';
      ui.modal = null;
      const summary = getCompactStatusSummary();
      radioPlayer?.setAlbumStatusBySlug?.(summary);
      notifyEntitlementUpdated(summary, { orderNo: ui.recentOrderNo, albumSlug: ui.activeSlug });
      toast?.('🎉 免网关一键升级成功！六季全辑已永久解锁，请保存您的 PFA6 恢复激活码。', 'success');
      trackEvent('album_direct_claim_success', 'column', ui.recentOrderNo || ALL_SEASONS_SKU);
      await fetchAlbumStatus({ silent: true });
    } catch {
      toast?.('直领通道连接异常，请稍后重试。', 'error');
    } finally {
      ui.directClaimBusy = false;
      render();
    }
  }

  async function startCheckout(skuOverride = '') {
    if (ui.checkoutBusy) return;
    const sku = String(skuOverride || ui.selectedCheckoutSku || getActiveAlbum().sku).trim();
    if (sku === ALL_SEASONS_SKU && getAllSeasonsPricingInfo().directClaimEligible) {
      await directClaimAllSeasons();
      return;
    }
    ui.checkoutBusy = true;
    render();
    try {
      let quote = ui.upgradeQuotes?.[sku] || null;
      if (quote && quote.expiresAt && Date.parse(quote.expiresAt) - Date.now() < 60 * 1000) {
        quote = (await refreshUpgradeQuoteForSku(sku)) || quote;
      }
      const reqBody = {
        sku,
        returnSlug: ui.activeSlug,
      };
      const token = quote?.quoteToken || ui.pricingBySku?.[sku]?.quoteToken || '';
      if (token) {
        reqBody.quoteToken = token;
      }
      const res = await fetch('/api/albums/checkout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
        body: JSON.stringify(reqBody),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.directClaim && data?.unlocked) {
        const slugs = Array.isArray(data.albumSlugs) && data.albumSlugs.length ? data.albumSlugs : SEASON_ORDER;
        for (const s of slugs) getSeasonStatus(s).unlocked = true;
        ui.recentRedeemCode = String(data.redeemCode || '');
        ui.recentOrderNo = String(data.orderNo || '');
        ui.recentOrderTitle = '六季全辑通票（S1+S2+S3+S4+S5+S6 · 免网关直领）';
        ui.modal = null;
        const summary = getCompactStatusSummary();
        radioPlayer?.setAlbumStatusBySlug?.(summary);
        notifyEntitlementUpdated(summary, { orderNo: ui.recentOrderNo, albumSlug: ui.activeSlug });
        toast?.('🎉 免网关一键升级成功！六季全辑已永久解锁。', 'success');
        await fetchAlbumStatus({ silent: true });
        ui.checkoutBusy = false;
        render();
        return;
      }
      if (res.status === 409 && data?.error === 'ADMIN_SELF_PURCHASE_BLOCKED') {
        toast?.('当前处于站长全免视角，全季已开放畅听；如需实测购买流程，请先在顶栏切换至「访客视角」。', 'info');
        ui.modal = null;
        ui.checkoutBusy = false;
        render();
        return;
      }
      if (!res.ok || !data?.checkoutUrl) {
        toast?.(data?.message || data?.error || '发起支付失败，请稍后重试。', 'error');
        ui.checkoutBusy = false;
        render();
        return;
      }
      try {
        if (data.orderNo) sessionStorage.setItem(LAST_ORDER_KEY, String(data.orderNo));
      } catch {
        // ignore
      }
      trackEvent('album_checkout_start', 'column', sku);
      window.location.href = String(data.checkoutUrl);
    } catch {
      toast?.('收银台连接异常，请稍后重试。', 'error');
      ui.checkoutBusy = false;
      render();
    }
  }

  async function submitRedeem(rawCode) {
    const code = String(rawCode || '').trim();
    if (!code) {
      ui.redeemError = '请输入您的专属激活码（如 PFGC / PFA6 / PFRL / PFA5 / PFWC / PFA4 / PFBM / PFCC / PFSR - XXXX - XXXX）';
      render();
      return;
    }
    ui.redeemBusy = true;
    ui.redeemError = '';
    render();
    try {
      const res = await fetch('/api/albums/redeem', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.unlocked) {
        ui.redeemError = data?.message || data?.error || '激活码无效，请核对后重试';
        ui.redeemBusy = false;
        render();
        return;
      }
      const slugs = Array.isArray(data.albumSlugs) && data.albumSlugs.length
        ? data.albumSlugs
        : [data.albumSlug || ui.activeSlug];
      for (const s of slugs) {
        getSeasonStatus(s).unlocked = true;
      }
      ui.modal = null;
      ui.redeemInput = '';
      ui.redeemError = '';
      const summary = getCompactStatusSummary();
      radioPlayer?.setAlbumStatusBySlug?.(summary);
      notifyEntitlementUpdated(summary, { orderNo: data.orderNo || '', albumSlug: slugs[0] });
      const label = slugs.length >= 6
        ? '六季全辑通票（S1+S2+S3+S4+S5+S6 共 72 讲）'
        : slugs.length === 5
          ? '五季全辑通票（S1+S2+S3+S4+S5 共 60 讲）'
          : slugs.length === 4
            ? '四部曲全辑通票（S1+S2+S3+S4 共 48 讲）'
            : slugs.length === 3
              ? '三季思想全辑（36 讲）'
              : slugs.length === 2
                ? `双季思想联票（${slugs.map((s) => getSeasonSpec(s).code).join('+')} 共 24 讲）`
                : `《${getSeasonSpec(slugs[0]).title}》全辑 12 讲`;
      toast?.(`✓ 激活码核验通过！${label}已恢复解锁。`, 'success');
      trackEvent('album_redeem_success', 'column', slugs.join(','));
      await fetchAlbumStatus({ silent: true });
    } catch {
      ui.redeemError = '网络异常，请稍后重试';
    } finally {
      ui.redeemBusy = false;
      render();
    }
  }

  function getCheckoutOptionsForModal(album) {
    const options = [];
    const activeOwned = ui.ownedSlugs.includes(album.slug);
    const activeSt = getSeasonStatus(album.slug);

    // 7-SKU 货架：仅提供当前单季（S1–S6 各 ¥9.9）与六季全辑通票（all-seasons-6 ¥37.9），已下架 all-seasons-5/4 及旧双联/三季新购
    if (!activeOwned && !activeSt.promoFree) {
      const singleRow = ui.pricingBySku?.[album.sku] || null;
      options.push({
        sku: album.sku,
        tier: 'single',
        title: `《${album.title}》单季全辑（${album.code}）`,
        desc: `解锁本季 6 讲付费精研 ＋ 6 讲永久免费 · 含 12 张${album.actionCardName}`,
        badge: album.earlyBirdLabel || '单季早鸟价',
        priceDisplay: singleRow?.payableDisplay || album.priceDisplay || '¥9.9',
        originalPriceDisplay: album.originalPriceDisplay || '¥29.9',
        quote: null,
        directClaimEligible: false,
      });
    }

    const allInfo = getAllSeasonsPricingInfo();
    if (allInfo.bundle && !allInfo.owned) {
      const marketingCopy = allInfo.bundle.marketingCopy || ALL_SEASONS_MARKETING_COPY;
      if (allInfo.directClaimEligible) {
        options.push({
          sku: ALL_SEASONS_SKU,
          tier: 'all',
          title: '六季全辑通票（S1+S2+S3+S4+S5+S6 · 免网关直领）',
          desc: `已核实累计净实付 ${allInfo.paidDisplay}（≥ ¥37.9），免支付网关一键直领六季全辑（不退款），同步签发 PFA6 恢复激活码`,
          badge: `免网关一键升级 · 已实付 ${allInfo.paidDisplay}`,
          priceDisplay: '¥0',
          originalPriceDisplay: allInfo.bundle.priceDisplay || '¥37.9',
          quote: allInfo.quote || allInfo.row,
          directClaimEligible: true,
        });
      } else if (allInfo.hasDiscount) {
        options.push({
          sku: ALL_SEASONS_SKU,
          tier: 'all',
          title: '升级六季全辑通票（S1+S2+S3+S4+S5+S6）',
          desc: `已购净实付抵扣 ${allInfo.paidDisplay} · 补差 ${allInfo.payableDisplay} 即收齐六季（${marketingCopy}）`,
          badge: `老读者净实付补差 · 抵扣 ${allInfo.paidDisplay}`,
          priceDisplay: allInfo.payableDisplay,
          originalPriceDisplay: allInfo.bundle.priceDisplay || '¥37.9',
          quote: allInfo.quote || allInfo.row,
          directClaimEligible: false,
        });
      } else {
        options.push({
          sku: ALL_SEASONS_SKU,
          tier: 'all',
          title: allInfo.bundle.title || '六季全辑通票（S1+S2+S3+S4+S5+S6）',
          desc: marketingCopy,
          badge: '六季通票 · 折合 ¥1.05/付费讲',
          priceDisplay: allInfo.bundle.priceDisplay || '¥37.9',
          originalPriceDisplay: allInfo.bundle.originalPriceDisplay || '¥179.4',
          quote: null,
          directClaimEligible: false,
        });
      }
    }

    return options;
  }

  function renderSeasonSpineBarHtml() {
    return `
      <nav class="pf-col-season-switcher pf-col-spine-bar is-six-spine" role="tablist" aria-label="六季精研专栏书脊矩阵">
        ${SEASON_ORDER.map((slug) => {
          const spec = getSeasonSpec(slug);
          const isActive = ui.activeSlug === slug;
          const st = getSeasonStatus(slug);
          const eps = getEpisodesForSlug(slug);
          const readyCnt = st.audioReadyCount || eps.filter((e) => e.audioReady !== false).length;
          const countText = readyCnt > 0 && readyCnt < eps.length ? `${readyCnt}/${eps.length}讲` : `${eps.length || 12}讲`;
          const ariaLabel = `${spec.code} ${spec.spineTag} · ${spec.title} (${countText})`;
          return `
            <button
              type="button"
              class="pf-col-season-tab pf-col-spine-item is-${escapeHtml(spec.code.toLowerCase())} ${isActive ? 'active' : ''}"
              role="tab"
              aria-selected="${isActive ? 'true' : 'false'}"
              aria-label="${escapeHtml(ariaLabel)}"
              data-col-switch-season="${escapeHtml(slug)}"
            >
              <span class="pf-col-spine-top">
                <span class="pf-col-season-code">${escapeHtml(spec.code)}</span>
                <span class="pf-col-spine-tag">${escapeHtml(spec.spineTag)}</span>
                ${spec.isNew ? '<span class="pf-col-season-new">新</span>' : ''}
              </span>
              <span class="pf-col-spine-sub">
                <span class="pf-col-spine-title">${escapeHtml(spec.title)}</span>
                <span class="pf-col-season-count">(${countText})</span>
              </span>
            </button>
          `;
        }).join('')}
      </nav>
    `;
  }

  function renderPromoNoticeSlotHtml(album, st) {
    const notice = resolvePromoNoticeConfig(album, st);
    if (!notice) return '';
    return `
      <section class="pf-col-promo-notice" role="note" aria-label="专栏价格机制温和公告">
        <span class="pf-column-seal-tag">${escapeHtml(notice.title)}</span>
        <p class="pf-col-promo-notice-text">${escapeHtml(notice.text)}</p>
      </section>
    `;
  }

  function renderQuoteCardHtml(ep) {
    const qc = ep.quoteCard;
    if (!qc || typeof qc !== 'object') return '';

    const rawText = String(qc.text || '').trim();
    const quoteLevel = String(qc.quoteLevel || qc.level || '').trim();

    // S4 / S5 专属：定本原据卡（renderMode === 'quote' 且 quoteLevel 为 C1 / C2 / E / L）
    const isVerifiedQuoteByLevel =
      qc.renderMode === 'quote' &&
      (quoteLevel === 'C1' || quoteLevel === 'C2' || quoteLevel === 'E' || quoteLevel === 'L') &&
      Boolean(rawText) &&
      !qc.isEditorNote;

    if (isVerifiedQuoteByLevel) {
      const citationParts = [
        qc.edition ? `底本：${qc.edition}` : '',
        qc.volume ? `卷册：${qc.volume}` : '',
        qc.locator ? `定位：${qc.locator}` : '',
      ].filter(Boolean);
      const sourceLine = String(qc.sourceLine || '').trim() || citationParts.join(' · ');

      let cardVariantCls = 'is-verified-c';
      let badgeVariantCls = 'is-c';
      let defaultBadgeLabel = '定本原据卡 · C级定本·卷页可核';
      let levelPillText = quoteLevel === 'C2' ? 'C2 双源核定' : 'C1 定本逐字核验';

      if (quoteLevel === 'E') {
        cardVariantCls = 'is-verified-e';
        badgeVariantCls = 'is-e';
        defaultBadgeLabel = '五四早期探索文稿（建党前）· E级定本';
        levelPillText = 'E 级早期探索定本';
      } else if (quoteLevel === 'L') {
        cardVariantCls = 'is-verified-l';
        badgeVariantCls = 'is-l';
        defaultBadgeLabel = '集体立法/政令文献 · L级史源（非个人语录）';
        levelPillText = 'L 级集体立法文献';
      }

      const badgeLabel = String(qc.badgeText || qc.badgeLabel || '').trim() || defaultBadgeLabel;
      const stageOrCollectiveNotice = String(qc.stageNotice || qc.collectiveNotice || '').trim();

      return `
        <div class="pf-col-quote-card ${cardVariantCls}" aria-label="${escapeHtml(badgeLabel)}">
          <div class="pf-col-quote-head">
            <span class="pf-col-quote-seal ${badgeVariantCls}">${escapeHtml(badgeLabel)}</span>
            <span class="pf-col-quote-level-badge ${badgeVariantCls}">${escapeHtml(levelPillText)}</span>
          </div>
          <blockquote class="pf-col-quote-text is-c">「${escapeHtml(rawText)}」</blockquote>
          ${
            sourceLine
              ? `<div class="pf-col-quote-meta is-c">卷页出处：${escapeHtml(sourceLine)}</div>`
              : ''
          }
          ${
            stageOrCollectiveNotice
              ? `<div class="pf-col-quote-stage-notice">${escapeHtml(stageOrCollectiveNotice)}</div>`
              : ''
          }
        </div>
      `;
    }

    const isVerifiedAQuote =
      qc.status === 'verified' &&
      quoteLevel === 'A' &&
      Boolean(rawText) &&
      qc.renderMode !== 'source_note';

    if (isVerifiedAQuote) {
      const citationParts = [
        qc.edition ? `底本：${qc.edition}` : '',
        qc.volume ? `卷册：${qc.volume}` : '',
        qc.locator ? `定位：${qc.locator}` : '',
      ].filter(Boolean);

      return `
        <div class="pf-col-quote-card is-verified-a" aria-label="亲笔批注引文卡">
          <div class="pf-col-quote-head">
            <span class="pf-col-quote-seal">亲笔批注引文卡</span>
            <span class="pf-col-quote-level-badge is-a">A 级底本核验</span>
          </div>
          <blockquote class="pf-col-quote-text">「${escapeHtml(rawText)}」</blockquote>
          ${
            citationParts.length
              ? `<div class="pf-col-quote-meta">${escapeHtml(citationParts.join(' · '))}</div>`
              : ''
          }
        </div>
      `;
    }

    // 自动降级渲染为素雅克制的「史源说明卡」（严禁渲染逐字朱批引文块）
    const levelKey = quoteLevel;
    const levelLabel =
      qc.status === 'downgraded' && levelKey === 'A'
        ? 'A 级未核得单页底本 · 已降级史源说明'
        : SOURCE_LEVEL_LABELS[levelKey] || (levelKey ? `史源级别：${levelKey}` : '史源说明');
    const sourceMetaParts = [
      qc.edition ? `底本：${qc.edition}` : '',
      qc.volume ? `卷册：${qc.volume}` : '',
      qc.locator ? `出处：${qc.locator}` : '',
    ].filter(Boolean);
    const noteText =
      String(qc.sourceNote || '').trim() ||
      (sourceMetaParts.length
        ? sourceMetaParts.join(' · ')
        : '本讲严格区分典籍原文、谈话/回忆与编者解读，未核得单页纸本原批注时不作逐字朱批摘引。');

    return `
      <div class="pf-col-quote-card is-source-note" aria-label="史源说明卡">
        <div class="pf-col-quote-head">
          <span class="pf-col-source-tag">史源说明卡</span>
          <span class="pf-col-quote-level-badge">${escapeHtml(levelLabel)}</span>
        </div>
        <p class="pf-col-source-note-body">${escapeHtml(noteText)}</p>
        ${
          sourceMetaParts.length && qc.sourceNote
            ? `<div class="pf-col-quote-meta">${escapeHtml(sourceMetaParts.join(' · '))}</div>`
            : ''
        }
      </div>
    `;
  }

  function renderNoteRefsHtml(ep, { compact = false } = {}) {
    const refs = Array.isArray(ep.noteRefs) ? ep.noteRefs.filter((r) => r && r.noteId) : [];
    if (!refs.length) return '';
    return `
      <div class="pf-col-noterefs-row ${compact ? 'is-compact' : ''}" aria-label="直达读书批注馆">
        <span class="pf-col-noterefs-label">📜 直达读书批注馆：</span>
        <div class="pf-col-noterefs-chips">
          ${refs
            .map((ref) => {
              const title = formatBookTitle(ref.bookTitle || ref.title || ref.noteId);
              const relTag = ref.relation === 'anchor' ? '本讲锚定 · ' : '';
              return `<button type="button" class="pf-col-noteref-pill" data-col-jump="#notes?focus=${encodeURIComponent(ref.noteId)}">${escapeHtml(relTag)}${escapeHtml(title)} →</button>`;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  function renderS4AssetFunnelHtml(ep, { compact = false } = {}) {
    const preListenIds = Array.isArray(ep.preListenRadioIds) ? ep.preListenRadioIds.filter(Boolean) : [];
    const historyIds = Array.isArray(ep.historyRefs) ? ep.historyRefs.filter(Boolean) : [];
    const workshopIds = Array.isArray(ep.workshopRefs) ? ep.workshopRefs.filter(Boolean) : [];
    const crossRefs = Array.isArray(ep.crossSeasonRefs) ? ep.crossSeasonRefs.filter((r) => r && r.episodeId) : [];
    const isEp10S4 = ep.id === 'wc-10';
    const isEp10S2 = ep.id === 'cc-10';
    if (!preListenIds.length && !historyIds.length && !workshopIds.length && !crossRefs.length && !isEp10S4 && !isEp10S2) return '';

    const rState = radioPlayer?.getState?.() || {};

    const preListenHtml = preListenIds.length
      ? `
        <div class="pf-col-funnel-group">
          <span class="pf-col-funnel-label">🎧 前置背景导听：</span>
          <div class="pf-col-noterefs-chips">
            ${preListenIds
              .map((tid) => {
                const tr = RADIO_BY_ID[tid];
                const label = tr ? tr.title : tid;
                const isPlaying = rState.activeTrackId === tid && Boolean(rState.isPlaying || rState.remotePopupPlaying);
                return `<button type="button" class="pf-col-funnel-pill is-radio ${isPlaying ? 'is-playing' : ''}" data-col-play-radio="${escapeHtml(tid)}" title="免费电台前置导听：${escapeHtml(label)}">${isPlaying ? '⏸ 正在播：' : '▶ '}${escapeHtml(label)}</button>`;
              })
              .join('')}
          </div>
        </div>
      `
      : '';

    const historyHtml = historyIds.length
      ? `
        <div class="pf-col-funnel-group">
          <span class="pf-col-funnel-label">🧭 历史脉络里程碑：</span>
          <div class="pf-col-noterefs-chips">
            ${historyIds
              .map((mid) => {
                const ms = HISTORY_BY_ID[mid];
                const era = HISTORY_ERA_BY_ID[mid];
                const label = ms ? `${ms.year || ''} · ${ms.title}` : era ? `${era.range || ''} · ${era.label}` : mid;
                return `<button type="button" class="pf-col-funnel-pill is-history" data-col-jump="#history?focus=${encodeURIComponent(mid)}">${escapeHtml(label)} →</button>`;
              })
              .join('')}
          </div>
        </div>
      `
      : '';

    const workshopHtml = !compact && workshopIds.length
      ? `
        <div class="pf-col-funnel-group">
          <span class="pf-col-funnel-label">🏛️ 关联实战工坊：</span>
          <div class="pf-col-noterefs-chips">
            ${workshopIds
              .map((wid) => {
                const ws = WORKSHOP_BY_ID[wid];
                const label = ws ? `${ws.code || 'WS'} · ${ws.title}` : wid;
                return `<button type="button" class="pf-col-funnel-pill is-workshop" data-col-jump="#history/workshop/${encodeURIComponent(wid)}">${escapeHtml(label)} →</button>`;
              })
              .join('')}
          </div>
        </div>
      `
      : '';

    const crossSeasonHtml = crossRefs.length
      ? crossRefs
          .map((ref) => {
            const seasonNum = ref.season || '';
            const epNum = ref.ep || (String(ref.episodeId).match(/\d+$/)?.[0] ? Number(String(ref.episodeId).match(/\d+$/)[0]) : '');
            const defaultSlug =
              seasonNum === 1 ? 'breaker-map' :
              seasonNum === 2 ? 'coord-in-change' :
              seasonNum === 3 ? 'study-readings' :
              seasonNum === 4 ? 'weight-of-conditions' :
              seasonNum === 5 ? 'real-life-ledger' :
              seasonNum === 6 ? 'grounded-calm' : '';
            const targetHash = ref.routeHash || ((ref.albumSlug || defaultSlug) ? `#column/${ref.albumSlug || defaultSlug}/${ref.episodeId}` : `#column/${ref.episodeId}`);
            const rawTitle = ref.episodeTitle ? `《${ref.episodeTitle}》` : (ref.workTitle || ref.episodeId);
            const btnLabel = seasonNum && epNum ? `S${seasonNum} 第${epNum}讲${rawTitle} →` : `${rawTitle} →`;
            const labelText = ref.relation === 'same-plenum-division' ? '🔗 同出七届三中全会专题分工：' : '🔗 跨季专题对读：';
            const descText = ref.note || '';
            return `
        <div class="pf-col-cross-season-note">
          <span class="pf-col-funnel-label">${escapeHtml(labelText)}</span>
          ${descText ? `<span class="pf-col-cross-season-desc">${escapeHtml(descText)}</span>` : ''}
          <button type="button" class="pf-col-funnel-pill is-cross-season" data-col-jump="${escapeHtml(targetHash)}">${escapeHtml(btnLabel)}</button>
        </div>
      `;
          })
          .join('')
      : isEp10S4
        ? `
        <div class="pf-col-cross-season-note">
          <span class="pf-col-funnel-label">🔗 同出七届三中全会专题分工：</span>
          <span class="pf-col-cross-season-desc">本讲专讲财经基本好转「三个条件」硬账本；团结策略请对读</span>
          <button type="button" class="pf-col-funnel-pill is-cross-season" data-col-jump="#column/coord-in-change/cc-10">S2 第10讲《不要四面出击》→</button>
        </div>
      `
        : isEp10S2
          ? `
        <div class="pf-col-cross-season-note">
          <span class="pf-col-funnel-label">🔗 同出七届三中全会专题分工：</span>
          <span class="pf-col-cross-season-desc">财经基本好转「三个条件」硬账本与财政收支约束请对读</span>
          <button type="button" class="pf-col-funnel-pill is-cross-season" data-col-jump="#column/weight-of-conditions/wc-10">S4 第10讲《财经基本好转的三个硬条件》→</button>
        </div>
      `
          : '';

    return `
      <div class="pf-col-funnel-wrap ${compact ? 'is-compact' : ''}" aria-label="站内关联资产导流">
        ${preListenHtml}
        ${historyHtml}
        ${workshopHtml}
        ${crossSeasonHtml}
      </div>
    `;
  }

  function renderUnitWorkshopsFooterHtml(unitName, unitEps) {
    const wsIdSet = new Set();
    for (const ep of unitEps) {
      if (Array.isArray(ep.workshopRefs)) {
        for (const wid of ep.workshopRefs) {
          if (wid) wsIdSet.add(wid);
        }
      }
    }
    const wsList = [...wsIdSet].map((wid) => WORKSHOP_BY_ID[wid]).filter(Boolean);
    if (!wsList.length) return '';
    return `
      <div class="pf-col-unit-workshop-bar" aria-label="${escapeHtml(unitName)}单元实战工坊反链">
        <div class="pf-col-unit-ws-head">
          <span class="pf-column-seal-tag">单元末实战工坊导流</span>
          <span class="pf-col-unit-ws-name">${escapeHtml(unitName)} · 从历史约束精研步入 6 大实战工坊</span>
        </div>
        <div class="pf-col-noterefs-chips">
          ${wsList
            .map(
              (ws) =>
                `<button type="button" class="pf-col-funnel-pill is-workshop" data-col-jump="#history/workshop/${encodeURIComponent(ws.id)}">🏛️ ${escapeHtml(ws.code || 'WS')} · ${escapeHtml(ws.title)} →</button>`
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderActionCardHtml(ep, album) {
    const card = ep.actionCard;
    if (!card || !Array.isArray(card.steps) || !card.steps.length) return '';
    const isS6 = album.slug === 'grounded-calm' || ep.season === 6;
    const isS5 = album.slug === 'real-life-ledger' || ep.season === 5;
    const isS4 = album.slug === 'weight-of-conditions' || ep.season === 4;
    const isS3 = album.slug === 'study-readings' || ep.season === 3;
    const defaultTitle = isS6 ? '落地破局三步卡' : isS5 ? '生活实账三步卡' : isS4 ? '条件辨析三步卡' : isS3 ? '读法三动作卡' : '行动坐标卡';
    const sealText = isS6 ? '落地破局三步卡' : isS5 ? '生活实账三步卡' : isS4 ? '条件辨析三步卡' : isS3 ? '读法三动作卡' : '行动坐标卡';
    const icon = isS6 ? '🌿' : isS5 ? '📒' : isS4 ? '⚖️' : isS3 ? '📖' : '🧭';
    return `
      <div class="pf-col-action-card ${isS6 ? 'is-s6-calm' : isS5 ? 'is-s5-ledger' : isS4 ? 'is-s4-conditions' : isS3 ? 'is-s3-reading' : ''}">
        <div class="pf-col-action-head">
          <span class="pf-col-action-title">${icon} ${escapeHtml(card.title || defaultTitle)}</span>
          <span class="pf-column-seal-tag">${sealText} · ${String(ep.ep).padStart(2, '0')}</span>
        </div>
        <ol class="pf-col-action-steps">
          ${card.steps
            .map(
              (step, idx) => `
              <li>
                <span class="pf-col-step-num">${idx + 1}</span>
                <span>${escapeHtml(step)}</span>
              </li>
            `
            )
            .join('')}
        </ol>
      </div>
    `;
  }

  function renderWorkRefsHtml(ep) {
    const refs = Array.isArray(ep.workRefs) ? ep.workRefs : [];
    if (!refs.length) return '';
    return `
      <div class="pf-col-works-row">
        <span style="font-size:12px;font-weight:700;color:var(--af-ink-3);">📚 关联原著直连：</span>
        ${refs
          .map((ref) => {
            const bookTitle = formatBookTitle(ref.title);
            const volLabel = ref.sourceVolume
              ? ` <span class="pf-col-work-vol">· ${escapeHtml(ref.sourceVolume)}</span>`
              : '';
            const topicBtn = ref.topicId
              ? `<button type="button" class="af-btn af-btn-secondary af-btn-xs" data-col-jump="#curriculum/${escapeHtml(ref.topicId)}">✦ 星图深读 ${escapeHtml(bookTitle)}</button>`
              : '';
            const archiveBtn = ref.workId
              ? `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-col-jump="#curriculum/archive/${escapeHtml(ref.workId)}">📖 著作全库 ${escapeHtml(bookTitle)}${volLabel}</button>`
              : '';
            return `${topicBtn}${archiveBtn}`;
          })
          .join('')}
      </div>
    `;
  }

  function renderFourLayerSeparationHtml(ep) {
    const fl = ep.fourLayerSeparation;
    if (!fl || typeof fl !== 'object') return '';
    const isS6 = ep.albumSlug === 'grounded-calm' || ep.season === 6;
    const layers = Array.isArray(fl)
      ? fl
      : isS6
        ? [
            { label: '历史原境与文献层', text: fl.historicalMaterial || fl.historical || fl.history },
            { label: '当代处境对照层', text: fl.contemporaryContext || fl.contemporaryEvidence || fl.contemporary },
            { label: '理论与方法边界层', text: fl.theoreticalBoundary || fl.methodBoundary || fl.currentLaw || fl.law },
            { label: '编者当代对照判断层', text: fl.editorialJudgment || fl.editorialPerspective || fl.editorialReflection || fl.editorial },
          ].filter((item) => item && String(item.text || '').trim())
        : [
            { label: '历史材料层（文献/调查）', text: fl.historicalMaterial || fl.historical || fl.history },
            { label: '当代实证 / 集体立法层', text: fl.contemporaryEvidence || fl.collectiveLegislation || fl.legislation },
            { label: '现行法律与司法边界层', text: fl.currentLaw || fl.currentJudicial || fl.judicial || fl.law },
            { label: '编者当代对照推演层', text: fl.editorialJudgment || fl.editorialPerspective || fl.editorialReflection || fl.editorial || fl.contemporary },
          ].filter((item) => item && String(item.text || '').trim());
    if (!layers.length) return '';
    const headTitle = isS6
      ? '🧭 四层分离辨析（历史原境 · 当代处境 · 理论边界 · 编者判断）'
      : '🧭 四层分离辨析（史料 · 当代实证 · 现行法律 · 当代对照）';
    return `
      <div class="pf-col-four-layer-card" aria-label="四层分离辨析">
        <div class="pf-col-four-layer-head">
          <span class="pf-col-four-layer-title">${headTitle}</span>
          <span class="pf-column-seal-tag">零判分 · 严守历史与现实边界</span>
        </div>
        <div class="pf-col-four-layer-grid">
          ${layers
            .map(
              (item) => `
            <div class="pf-col-four-layer-item">
              <span class="pf-col-four-layer-label">${escapeHtml(item.label || item.title || '辨析维度')}</span>
              <div>${escapeHtml(item.text || item.content || '')}</div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderCasesHtml(ep, album) {
    const list = Array.isArray(ep.quiz) ? ep.quiz : [];
    const fourLayerHtml = renderFourLayerSeparationHtml(ep);
    if (!list.length && !fourLayerHtml) return '';
    const isS6 = album?.slug === 'grounded-calm' || ep.albumSlug === 'grounded-calm' || ep.season === 6;
    const isS5 = album?.slug === 'real-life-ledger' || ep.albumSlug === 'real-life-ledger' || ep.season === 5;
    const isS4 = album?.slug === 'weight-of-conditions' || ep.albumSlug === 'weight-of-conditions' || ep.season === 4;
    const casesHtml = list
      .map((q, qIdx) => {
        const mode = ['fact_check', 'tradeoff', 'editorial'].includes(q.mode) ? q.mode : 'editorial';
        const meta = getCaseModeMeta(mode, { isS4, isS5, isS6 });
        const excludedSet = new Set(Array.isArray(q.excludedIdx) ? q.excludedIdx : []);
        const optionNotes = Array.isArray(q.optionNotes) ? q.optionNotes : [];
        const optionEvidence = Array.isArray(q.optionEvidence) ? q.optionEvidence : [];
        const refIdx = Number(q.answer);
        const focusKey = `${ep.id}-${qIdx}`;
        const focusedIdx = ui.focusedCaseOpt[focusKey];

        return `
          <div class="pf-col-case-card pf-col-case-${mode} ${isS4 || isS5 || isS6 ? 'is-s4-case' : ''}">
            <div class="pf-col-case-head">
              <div class="pf-col-case-head-left">
                <span class="pf-col-mode-tag ${meta.tagClass}">${escapeHtml(meta.label)}</span>
                <span class="pf-col-case-index">${isS6 ? (mode === 'tradeoff' ? '破局路径对照' : '边界与当代对照') : isS5 ? (mode === 'tradeoff' ? '实账路径对照' : '边界与四层辨析') : isS4 ? (mode === 'tradeoff' ? '可选集对照' : '边界与失效') : `情境 ${qIdx + 1}`} · ${qIdx + 1}/${list.length}</span>
              </div>
              <span class="pf-col-case-guide">${escapeHtml(meta.guide)}</span>
            </div>
            <div class="pf-col-case-q">${escapeHtml(q.question)}</div>
            <div class="pf-col-case-opts">
              ${(q.options || [])
                .map((opt, oIdx) => {
                  const isExcluded = excludedSet.has(oIdx);
                  const isRef = !isExcluded && oIdx === refIdx;
                  const isFocused = focusedIdx === oIdx;
                  const note = optionNotes[oIdx] || '';
                  const evText = String(optionEvidence[oIdx] || '').trim();
                  const isDocEvidence = evText.startsWith('文献可证');
                  const isLegEvidence = evText.startsWith('集体立法可证');
                  const isJudEvidence = evText.startsWith('现行司法解释可证');
                  const evBadgeCls = isDocEvidence
                    ? 'is-doc'
                    : isLegEvidence
                      ? 'is-legislation'
                      : isJudEvidence
                        ? 'is-judicial'
                        : 'is-counterfactual';
                  const evIcon = isDocEvidence ? '📜 ' : isLegEvidence ? '⚖️ ' : isJudEvidence ? '🏛️ ' : '✎ ';
                  const letter = String.fromCharCode(65 + oIdx);

                  let tagLabel = '对照视角';
                  let tagClass = 'is-note';
                  if (isS6) {
                    if (isExcluded) {
                      tagLabel = '内耗/越界警示';
                      tagClass = 'is-excluded';
                    } else if (mode === 'tradeoff') {
                      tagLabel = isRef ? '落地破局路径' : '对照路径';
                      tagClass = isRef ? 'is-ref' : 'is-path';
                    } else {
                      tagLabel = isRef ? '原著边界尺子' : '当代对照推演';
                      tagClass = isRef ? 'is-ref' : 'is-note';
                    }
                  } else if (isS5) {
                    if (isExcluded) {
                      tagLabel = '边界警示对照';
                      tagClass = 'is-excluded';
                    } else if (mode === 'tradeoff') {
                      tagLabel = isRef ? '实账稳健路径' : '对照路径';
                      tagClass = isRef ? 'is-ref' : 'is-path';
                    } else {
                      tagLabel = isRef ? '史源与边界核对' : '当代对照推演';
                      tagClass = isRef ? 'is-ref' : 'is-note';
                    }
                  } else if (isS4) {
                    if (isExcluded) {
                      tagLabel = '越界代价对照';
                      tagClass = 'is-excluded';
                    } else if (mode === 'tradeoff') {
                      tagLabel = isRef ? '定本采纳路径' : '备选对照路径';
                      tagClass = isRef ? 'is-ref' : 'is-path';
                    } else {
                      tagLabel = isRef ? '定本适用边界' : '失效条件辨析';
                      tagClass = isRef ? 'is-ref' : 'is-note';
                    }
                  } else if (isExcluded) {
                    tagLabel = '底线排除 · 依据';
                    tagClass = 'is-excluded';
                  } else if (mode === 'fact_check') {
                    tagLabel = isRef ? '原著印证' : '原文对照';
                    tagClass = isRef ? 'is-ref' : 'is-note';
                  } else if (mode === 'tradeoff') {
                    tagLabel = isRef ? '原著优先路径' : '条件路径';
                    tagClass = isRef ? 'is-ref' : 'is-path';
                  } else {
                    tagLabel = isRef ? '原著尺子 · 编者建议' : '编者辨析';
                    tagClass = isRef ? 'is-ref' : 'is-note';
                  }

                  const optCls = [
                    'pf-col-case-opt',
                    isExcluded ? 'is-excluded' : '',
                    isRef ? 'is-ref-path' : '',
                    isFocused ? 'is-focused' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');

                  return `
                    <button
                      type="button"
                      class="${optCls}"
                      data-col-case-focus="${escapeHtml(ep.id)}"
                      data-q-idx="${qIdx}"
                      data-opt-idx="${oIdx}"
                      aria-pressed="${isFocused ? 'true' : 'false'}"
                    >
                      <div class="pf-col-case-opt-top">
                        <span class="pf-col-case-opt-text"><strong>${letter}.</strong> ${escapeHtml(opt)}</span>
                        <span class="pf-col-opt-tag ${tagClass}">${escapeHtml(tagLabel)}</span>
                      </div>
                      ${
                        evText
                          ? `<div class="pf-col-evidence-row">
                              <span class="pf-col-evidence-badge ${evBadgeCls}">
                                ${evIcon}${escapeHtml(evText)}
                              </span>
                            </div>`
                          : ''
                      }
                      ${
                        note
                          ? `<div class="pf-col-case-opt-note">${escapeHtml(note)}</div>`
                          : ''
                      }
                    </button>
                  `;
                })
                .join('')}
            </div>
            ${
              q.explain
                ? `<div class="pf-col-case-explain"><strong>【${escapeHtml(meta.explainTitle)}】</strong>${escapeHtml(q.explain)}</div>`
                : ''
            }
          </div>
        `;
      })
      .join('');
    return `${casesHtml}${fourLayerHtml}`;
  }

  function renderEpisodeCardHtml(ep, album, st) {
    const isCardOpen = ui.openActionCards.has(ep.id);
    const isCasesOpen = ui.openCasePanels.has(ep.id);
    const isAnyOpen = isCardOpen || isCasesOpen;
    const isFocusedEp = ui.focusedEpId === ep.id;
    const caseCount = Array.isArray(ep.quiz) ? ep.quiz.length : 0;
    const hasFourLayer = Boolean(ep.fourLayerSeparation && typeof ep.fourLayerSeparation === 'object');
    const isS6 = album.slug === 'grounded-calm' || ep.season === 6;
    const isS5 = album.slug === 'real-life-ledger' || ep.season === 5;
    const isS4 = album.slug === 'weight-of-conditions' || ep.season === 4;
    const hasActionCardDrawer = Boolean(
      (ep.actionCard && Array.isArray(ep.actionCard.steps) && ep.actionCard.steps.length) ||
      ep.summary ||
      (Array.isArray(ep.workRefs) && ep.workRefs.length) ||
      (Array.isArray(ep.workshopRefs) && ep.workshopRefs.length)
    );
    const quoteCardHtml = renderQuoteCardHtml(ep);
    const rState = radioPlayer?.getState?.() || {};
    const isCurrent = rState.activeTrackId === ep.id;
    const isPlaying = isCurrent && Boolean(rState.isPlaying || rState.remotePopupPlaying);
    const isAdminFree = st.unlockSource === 'admin' || Boolean(ui.adminContext?.bypassActive);
    const canPlayFull = ep.free || st.unlocked || st.promoFree || isAdminFree;
    const epNumStr = String(ep.ep).padStart(2, '0');
    const audioReady = isEpisodeAudioReady(ep, st);
    const teaserReady = isEpisodeTeaserReady(ep, st);
    const isComingSoon = canPlayFull ? !audioReady : !teaserReady && !audioReady;

    const statusBadge = isComingSoon
      ? `<span class="af-badge af-badge-mono pf-col-coming-badge">⏳ 精制制作中 · 敬请期待</span>`
      : ep.free
        ? `<span class="af-badge af-badge-emerald"><span class="pf-col-desk-txt">✓ 永久免费完整听</span><span class="pf-col-mob-txt">✓ 永久免费</span></span>`
        : isAdminFree
          ? `<span class="af-badge pf-col-admin-badge"><span class="pf-col-desk-txt">印 站长全免畅听</span><span class="pf-col-mob-txt">站长全免</span></span>`
          : st.promoFree
            ? `<span class="af-badge af-badge-emerald"><span class="pf-col-desk-txt">创刊限时全免（原价${escapeHtml(album.originalPriceDisplay)}）</span><span class="pf-col-mob-txt">限时全免</span></span>`
            : st.unlocked
              ? `<span class="af-badge af-badge-emerald"><span class="pf-col-desk-txt">✓ 已解锁 · 完整版</span><span class="pf-col-mob-txt">✓ 已解锁</span></span>`
              : `<span class="af-badge af-badge-gold"><span class="pf-col-desk-txt">早鸟解锁 / 45秒完整句尾试听</span><span class="pf-col-mob-txt">45s试听 · ${escapeHtml(album.priceDisplay)}</span></span>`;

    const playBtnLabel = isComingSoon
      ? '⏳ 精制制作中 · 敬请期待'
      : canPlayFull
        ? isPlaying
          ? '⏸ 正在播放'
          : isCurrent
            ? '▶ 继续收听完整版'
            : ep.free
              ? '▶ 免费完整听'
              : isAdminFree
                ? '▶ 站长全免畅听'
                : st.promoFree
                  ? '▶ 限时免费完整听'
                  : '▶ 收听完整版'
        : isPlaying
          ? '⏸ 正在试听 45s 完整句尾'
          : '▶ 45秒完整句尾试听';

    const unitBadge = ep.unit
      ? `<span class="af-badge pf-col-unit-badge">${escapeHtml(ep.unit)}</span>`
      : '';

    const actionToggleLabel = album.actionCardBtnLabel || '行动坐标卡';
    const caseToggleDeskLabel = `▾ ${album.caseToggleDesk || '延伸情境对照'} (${caseCount})`;
    const caseToggleMobLabel = `▾ ${album.caseToggleMob || '情境对照'} (${caseCount})`;

    return `
      <article class="pf-col-ep-card ${isAnyOpen ? 'is-expanded' : ''} ${isPlaying ? 'is-playing' : ''} ${isFocusedEp ? 'is-focused-ep' : ''} ${isComingSoon ? 'is-coming-soon' : ''}" id="col-ep-${escapeHtml(ep.id)}" data-ep-card="${escapeHtml(ep.id)}">
        <div class="pf-col-ep-head">
          <div class="pf-col-ep-left">
            <span class="pf-col-ep-num ${ep.free ? 'is-free' : 'is-paid'}">${epNumStr}</span>
            <div class="pf-col-ep-meta-wrap">
              <div class="pf-col-ep-badges">
                ${unitBadge}
                ${statusBadge}
                ${!isComingSoon ? `<span class="af-badge af-badge-mono tabular-nums">${escapeHtml(ep.durationLabel || '06:30')}</span>` : ''}
                ${(ep.maoWorks || []).map((w) => `<span class="af-badge pf-col-work-badge">${escapeHtml(formatBookTitle(w))}</span>`).join('')}
              </div>
              <h3 class="pf-col-ep-title" data-col-toggle-card="${escapeHtml(ep.id)}">
                第 ${epNumStr} 讲 · ${escapeHtml(ep.title)}
              </h3>
              ${ep.painPoint ? `<div class="pf-col-ep-pain">${escapeHtml(album.cutLabel || '切口')}：${escapeHtml(ep.painPoint)}</div>` : ''}
              ${renderNoteRefsHtml(ep, { compact: true })}
              ${renderS4AssetFunnelHtml(ep, { compact: true })}
            </div>
          </div>

          <div class="pf-col-ep-actions">
            ${
              isComingSoon
                ? `<button
                    type="button"
                    class="af-btn af-btn-ghost af-btn-sm pf-col-ep-play-btn is-coming-soon"
                    data-col-coming-soon="${escapeHtml(ep.id)}"
                  >
                    ${playBtnLabel}
                  </button>`
                : `<button
                    type="button"
                    class="af-btn ${canPlayFull ? 'af-btn-primary' : 'af-btn-secondary'} af-btn-sm pf-col-ep-play-btn"
                    data-col-play="${escapeHtml(ep.id)}"
                    data-play-mode="${canPlayFull ? 'full' : 'teaser'}"
                  >
                    ${playBtnLabel}
                  </button>`
            }
            ${
              !canPlayFull && !isComingSoon
                ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm pf-col-ep-unlock-btn" style="color:var(--af-accent);font-weight:700;" data-col-open-modal="checkout">${escapeHtml(album.priceDisplay)} 解锁</button>`
                : ''
            }
            <div class="pf-col-dual-toggles" role="group" aria-label="第 ${epNumStr} 讲配套内容开关">
              ${
                hasActionCardDrawer
                  ? `<button
                      type="button"
                      class="af-btn af-btn-ghost af-btn-sm pf-col-toggle-btn ${isCardOpen ? 'is-active' : ''}"
                      data-col-toggle-card="${escapeHtml(ep.id)}"
                      aria-expanded="${isCardOpen ? 'true' : 'false'}"
                    >
                      ${isCardOpen ? `▴ 收起${escapeHtml(actionToggleLabel)}` : `▾ ${escapeHtml(actionToggleLabel)}`}
                    </button>`
                  : ''
              }
              ${
                caseCount || hasFourLayer
                  ? `<button
                      type="button"
                      class="af-btn af-btn-ghost af-btn-sm pf-col-toggle-btn ${isCasesOpen ? 'is-active' : ''}"
                      data-col-toggle-cases="${escapeHtml(ep.id)}"
                      aria-expanded="${isCasesOpen ? 'true' : 'false'}"
                    >
                      ${
                        isCasesOpen
                          ? '▴ 收起边界对照'
                          : `<span class="pf-col-desk-txt">${caseToggleDeskLabel}</span><span class="pf-col-mob-txt">${caseToggleMobLabel}</span>`
                      }
                    </button>`
                  : ''
              }
            </div>
          </div>
        </div>

        ${
          quoteCardHtml
            ? `<div class="pf-col-ep-quote-slot">${quoteCardHtml}</div>`
            : ''
        }

        ${
          isCardOpen
            ? `
          <div class="pf-col-ep-body pf-col-ep-body-card">
            ${ep.summary ? `<p class="pf-col-ep-summary">${escapeHtml(ep.summary)}</p>` : ''}
            ${renderActionCardHtml(ep, album)}
            ${renderWorkRefsHtml(ep)}
            ${renderNoteRefsHtml(ep, { compact: false })}
            ${renderS4AssetFunnelHtml(ep, { compact: false })}
          </div>
        `
            : ''
        }

        ${
          isCasesOpen
            ? `
          <div class="pf-col-ep-body pf-col-ep-body-cases">
            <div class="pf-col-cases-intro">
              <span class="pf-column-seal-tag">${isS6 ? '落地破局 · 无判分延伸情境对照' : isS5 ? '生活实账与四层分离辨析' : isS4 ? '历史可选集与边界对照' : '延伸情境对照'}</span>
              <span class="pf-col-cases-note">${
                isS6
                  ? '免登录、免作答即可直读文献可证依据与当代破耗路径对照；严守革命史原境与当代个人解难题边界，零判分、反对鸡汤与职场权谋。'
                  : isS5
                    ? '免登录、免先选即可直读历史材料、集体立法、现行司法解释与编者当代对照推演四层分离剖析；每条路径明示出处类别，零判分。'
                    : isS4
                      ? '免登录、免先选即可直读历史可选集与失效边界剖析；每条路径明示「文献可证」或「编者反事实推演」，零判分。'
                      : '免登录、免作答即可直读原著对照剖析与边界依据；点选任一项仅作聚焦标记，不设对错判分。'
              }</span>
            </div>
            ${renderCasesHtml(ep, album)}
          </div>
        `
            : ''
        }
      </article>
    `;
  }

  function renderUpgradeHintBoxHtml() {
    const allInfo = getAllSeasonsPricingInfo();
    if (allInfo.owned || !allInfo.hasDiscount) return '';

    if (allInfo.directClaimEligible) {
      return `
        <div class="pf-col-upgrade-strip is-direct-claim" aria-label="老读者免网关直领六季全辑权益">
          <span>✨ 检测到历史累计净实付 <strong>${escapeHtml(allInfo.paidDisplay)}</strong>（≥ ¥37.9），可免支付网关一键直领六季全辑通票！</span>
        </div>
      `;
    }

    return `
      <div class="pf-col-upgrade-strip" aria-label="老读者净实付补差权益">
        <span>✨ 检测到已购净实付 <strong>${escapeHtml(allInfo.paidDisplay)}</strong>：升六季全辑通票仅需补差 <strong>${escapeHtml(allInfo.payableDisplay)}</strong>（服务端实时抵扣）</span>
      </div>
    `;
  }

  function renderModalHtml() {
    if (!ui.modal) return '';
    const album = getActiveAlbum();

    if (ui.modal === 'checkout') {
      const auth = getAuthState();
      const options = getCheckoutOptionsForModal(album);
      const validSkus = options.map((o) => o.sku);
      const selectedSku = validSkus.includes(ui.selectedCheckoutSku)
        ? ui.selectedCheckoutSku
        : validSkus[0] || album.sku;
      const selectedOpt = options.find((o) => o.sku === selectedSku) || options[0];
      const isDirectClaim = Boolean(selectedOpt?.directClaimEligible);
      const ctaLabel = selectedOpt
        ? isDirectClaim
          ? '🎁 免支付网关一键直领六季全辑通票'
          : selectedOpt.quote
            ? `补差支付 ${selectedOpt.priceDisplay} · 立即升级六季通票`
            : `立即支付 ${selectedOpt.priceDisplay} · 解锁${selectedOpt.tier === 'all' ? '六季全辑通票（36讲付费+36讲永免）' : `《${album.title}》`}`
        : `立即支付 ${album.priceDisplay}`;

      return `
        <div class="pf-col-modal-backdrop" data-col-modal-backdrop>
          <div class="pf-col-modal" role="dialog" aria-modal="true" aria-labelledby="pf-checkout-title">
            <div class="pf-col-modal-head">
              <h3 id="pf-checkout-title" class="pf-col-modal-title">订阅六季精研专栏 · 永久畅听</h3>
              <button type="button" class="af-drawer-close" data-col-close-modal aria-label="关闭购买弹窗">×</button>
            </div>
            <div class="pf-col-modal-body">
              ${
                ui.ownedSlugs.length > 0
                  ? `<div class="pf-col-upgrade-strip">
                      <span>✓ 已核实持有：${ui.ownedSlugs.map((s) => `《${escapeHtml(getSeasonSpec(s).title)}》`).join('、')} · 升级六季通票已自动扣除历史净实付</span>
                    </div>`
                  : ''
              }
              <div class="pf-col-sku-list" role="radiogroup" aria-label="选择 7-SKU 专栏订阅或补差方案">
                ${options
                  .map((opt) => {
                    const isSel = opt.sku === selectedSku;
                    return `
                      <button
                        type="button"
                        class="pf-col-sku-option ${isSel ? 'is-selected' : ''} ${opt.quote ? 'is-upgrade' : ''}"
                        data-col-pick-sku="${escapeHtml(opt.sku)}"
                        aria-pressed="${isSel ? 'true' : 'false'}"
                      >
                        <div style="min-width:0;">
                          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                            <span style="font-weight:750;font-size:14px;color:var(--af-ink);">${escapeHtml(opt.title)}</span>
                            ${opt.badge ? `<span class="pf-price-badge">${escapeHtml(opt.badge)}</span>` : ''}
                          </div>
                          <div style="font-size:12px;color:var(--af-ink-3);margin-top:3px;line-height:1.48;">${escapeHtml(opt.desc)}</div>
                        </div>
                        <div class="pf-price-inline">
                          <span class="pf-price-now" ${opt.directClaimEligible ? 'style="color:var(--af-emerald);"' : ''}>${escapeHtml(opt.priceDisplay)}</span>
                          ${opt.originalPriceDisplay ? `<span class="pf-price-orig">${escapeHtml(opt.originalPriceDisplay)}</span>` : ''}
                        </div>
                      </button>
                    `;
                  })
                  .join('')}
              </div>

              <div class="pf-col-sso-box">
                ${
                  auth.loggedIn
                    ? `<span>✓ 已登录从简账号 <strong>${escapeHtml(auth.displayName)}</strong>，订单将自动绑定账号标识</span>`
                    : `
                      <div style="flex:1 1 220px;">
                        <strong style="color:var(--af-ink);">可选：先一键登录从简平台</strong>
                        <div style="margin-top:2px;">登录可同步云端研习档案与订单标识；也可直接免登录订阅。</div>
                      </div>
                      <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-col-sso-login>🔑 一键登录</button>
                    `
                }
              </div>

              <div class="pf-col-notice-box">
                <strong>📌 跨设备找回提示：</strong>支付或直领成功后将生成专属激活码（新前缀 <code>PFGC/PFA6</code> 与全套历史前缀 <code>PFRL/PFA5/PFWC/PFA4/PFBM/PFCC/PFSR/PFBD/PFB2/PFBS/PFBC/PFAS</code> 均 100% 兼容核销）。请复制妥善保存。
              </div>

              <div style="display:flex;flex-direction:column;gap:8px;margin-top:2px;">
                ${
                  isDirectClaim
                    ? `<button type="button" class="pf-col-cta-gold" data-col-direct-claim="${escapeHtml(ALL_SEASONS_SKU)}" ${ui.directClaimBusy ? 'disabled' : ''}>
                        ${ui.directClaimBusy ? '正在免网关直领…' : escapeHtml(ctaLabel)}
                      </button>`
                    : `<button type="button" class="pf-col-cta-gold" data-col-confirm-checkout="${escapeHtml(selectedSku)}" ${ui.checkoutBusy ? 'disabled' : ''}>
                        ${ui.checkoutBusy ? '正在前往收银台…' : escapeHtml(ctaLabel)}
                      </button>`
                }
                <button type="button" class="af-btn af-btn-ghost af-btn-sm" data-col-open-modal="redeem">
                  已有激活码？点此直接恢复已购权益 →
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (ui.modal === 'redeem') {
      return `
        <div class="pf-col-modal-backdrop" data-col-modal-backdrop>
          <div class="pf-col-modal" role="dialog" aria-modal="true" aria-labelledby="pf-redeem-title">
            <div class="pf-col-modal-head">
              <h3 id="pf-redeem-title" class="pf-col-modal-title">恢复已购 · 输入专属激活码</h3>
              <button type="button" class="af-drawer-close" data-col-close-modal aria-label="关闭激活码弹窗">×</button>
            </div>
            <div class="pf-col-modal-body">
              <p style="margin:0;font-size:13px;color:var(--af-ink-2);line-height:1.65;">
                输入您订阅任意单季、六季通票或历史五季/四季通票/联票后保存的专属激活码（全面兼容新前缀 <code>PFGC</code> / <code>PFA6</code> 与历史前缀 <code>PFRL</code> / <code>PFA5</code> / <code>PFWC</code> / <code>PFA4</code> / <code>PFBM</code> / <code>PFCC</code> / <code>PFSR</code> / <code>PFBD</code> / <code>PFB2</code> / <code>PFBS</code> / <code>PFBC</code> / <code>PFAS</code>），验证通过后主站与跨站悬浮随身听同步解锁。
              </p>
              <form id="pf-col-redeem-form" style="display:flex;flex-direction:column;gap:10px;">
                <input
                  type="text"
                  name="code"
                  class="af-input"
                  placeholder="PFGC / PFA6 / PFRL / PFA5 / PFWC / PFA4 / PFBM / PFCC / PFSR - XXXX - XXXX"
                  value="${escapeHtml(ui.redeemInput)}"
                  autocomplete="off"
                  style="font-family:var(--af-font-mono);font-size:15px;letter-spacing:0.06em;text-transform:uppercase;"
                  required
                />
                ${
                  ui.redeemError
                    ? `<div style="font-size:12.5px;color:var(--af-crimson);font-weight:600;">⚠ ${escapeHtml(ui.redeemError)}</div>`
                    : ''
                }
                <button type="submit" class="pf-col-cta-gold" ${ui.redeemBusy ? 'disabled' : ''}>
                  ${ui.redeemBusy ? '核验激活码中…' : '立即校验并恢复权益'}
                </button>
              </form>
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  function render() {
    if (!el) return;
    const album = getActiveAlbum();
    const episodes = getActiveEpisodes();
    const st = getSeasonStatus(album.slug);
    const allInfo = getAllSeasonsPricingInfo();
    const allBundle = allInfo.bundle || FALLBACK_BUNDLES[ALL_SEASONS_SKU];
    const allMarketingCopy = allBundle.marketingCopy || ALL_SEASONS_MARKETING_COPY;

    const filteredEps = episodes.filter((ep) => {
      if (ui.filter === 'free') return ep.free;
      if (ui.filter === 'paid') return !ep.free;
      return true;
    });

    const readyEpisodes = episodes.filter((ep) => isEpisodeAudioReady(ep, st));
    const totalMin = Math.round((Number(album.totalDurationSec) || episodes.reduce((s, e) => s + (Number(e.durationSec) || 380), 0) || 4800) / 60);
    const rState = radioPlayer?.getState?.() || {};
    const firstReadyEp = readyEpisodes[0] || episodes[0] || null;
    const firstEpId = firstReadyEp?.id || `${album.epPrefix}-01`;
    const activeColEp = rState.activeTrackId && ALBUM_EPISODES_BY_ID[rState.activeTrackId]?.albumSlug === album.slug
      ? ALBUM_EPISODES_BY_ID[rState.activeTrackId]
      : null;
    const isColPlaying = Boolean(activeColEp && (rState.isPlaying || rState.remotePopupPlaying));
    const quickPlayEp = activeColEp || firstReadyEp;
    const quickPlayEpId = quickPlayEp ? quickPlayEp.id : firstEpId;
    const quickPlayEpNum = quickPlayEp ? String(quickPlayEp.ep).padStart(2, '0') : '01';
    const quickPlayReady = quickPlayEp ? isEpisodeAudioReady(quickPlayEp, st) : false;
    const isAdminFree = st.unlockSource === 'admin' || Boolean(ui.adminContext?.bypassActive);
    const quickPlayCanFull = quickPlayEp ? (quickPlayEp.free || st.unlocked || st.promoFree || isAdminFree) : true;
    const quickPlayLabel = !quickPlayReady
      ? '⏳ 首播样片精制中'
      : activeColEp
        ? (isColPlaying ? `⏸ 暂停第 ${quickPlayEpNum} 讲` : `▶ 续播第 ${quickPlayEpNum} 讲`)
        : (isAdminFree || st.promoFree || st.unlocked ? `▶ 从第 ${quickPlayEpNum} 讲开始连播` : `▶ 免费听第 ${quickPlayEpNum} 讲`);

    const freeCount = episodes.filter((e) => e.free).length;
    const paidCount = episodes.length - freeCount;

    const mobileBenefitHtml = isAdminFree
      ? `
        <div class="pf-col-mobile-benefit pf-col-mobile-benefit-admin">
          <div class="pf-col-mob-benefit-left">
            <span class="pf-col-mob-pill pf-col-mob-pill-admin">站长全免畅听</span>
            <span class="pf-col-mob-perk is-free">全辑 ${episodes.length || 12}/${episodes.length || 12} 讲开放</span>
          </div>
          <span class="pf-col-mob-order">读者态：${st.promoFree ? '限免' : escapeHtml(album.priceDisplay)}</span>
        </div>
      `
      : st.promoFree
        ? `
        <div class="pf-col-mobile-benefit">
          <div class="pf-col-mob-benefit-left">
            <span class="pf-col-mob-pill is-free">限时全免</span>
            <span class="pf-col-mob-price is-free">¥0</span>
            <span class="pf-price-orig">原价${escapeHtml(album.originalPriceDisplay)}</span>
          </div>
          <span class="pf-col-mob-perk is-free">${readyEpisodes.length < episodes.length && readyEpisodes.length > 0 ? `已上线${readyEpisodes.length}/${episodes.length}讲` : `${episodes.length}讲免费畅听`}</span>
        </div>
      `
        : st.unlocked
          ? `
        <div class="pf-col-mobile-benefit">
          <div class="pf-col-mob-benefit-left">
            <span class="pf-col-mob-pill is-free">已永久解锁</span>
            <span class="pf-col-mob-perk is-free">全辑 ${episodes.length} 讲畅听</span>
          </div>
          ${
            allInfo.directClaimEligible && !allInfo.owned
              ? `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-col-direct-claim="${escapeHtml(ALL_SEASONS_SKU)}" style="color:var(--af-emerald);font-weight:700;padding:2px 6px;">免网关直领六季</button>`
              : allInfo.hasDiscount && !allInfo.owned
                ? `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-col-open-modal="checkout" style="color:var(--af-accent);font-weight:700;padding:2px 6px;">补差${escapeHtml(allInfo.payableDisplay)}升六季</button>`
                : (st.entitlement?.orderNo ? `<span class="pf-col-mob-order">已购权益</span>` : '')
          }
        </div>
      `
          : ui.loadingStatus && !st.hasSyncedStatus
            ? `
        <div class="pf-col-mobile-benefit">
          <span class="pf-col-mob-perk">正在同步专栏开放状态…</span>
        </div>
      `
            : `
        <div class="pf-col-mobile-benefit">
          <div class="pf-col-mob-benefit-left">
            <span class="pf-col-mob-pill is-paid">${escapeHtml(album.earlyBirdLabel || '早鸟价')}</span>
            <span class="pf-col-mob-price">${escapeHtml(album.priceDisplay)}</span>
            <span class="pf-price-orig">原价${escapeHtml(album.originalPriceDisplay)}</span>
          </div>
          <span class="pf-col-mob-perk">${
            allInfo.directClaimEligible
              ? '老读者免网关直领六季'
              : allInfo.hasDiscount
                ? `补差${escapeHtml(allInfo.payableDisplay)}升六季`
                : `六季通票${escapeHtml(allBundle.priceDisplay)}`
          }</span>
        </div>
      `;

    const mobileCtaHtml = isAdminFree || st.promoFree || st.unlocked
      ? `
        <div class="pf-col-mobile-cta-row">
          <button type="button" class="pf-col-cta-gold pf-col-mob-play-cta" ${quickPlayReady ? `data-col-play="${escapeHtml(quickPlayEpId)}" data-play-mode="${quickPlayCanFull ? 'full' : 'teaser'}"` : `data-col-coming-soon="${escapeHtml(quickPlayEpId)}"`}>
            ${quickPlayLabel}
          </button>
          <button type="button" class="af-btn af-btn-secondary pf-col-mob-side-cta" data-col-float-popup aria-label="开启跨站独立悬浮窗听专栏">
            🪟 悬浮窗
          </button>
        </div>
      `
      : ui.loadingStatus && !st.hasSyncedStatus
        ? `
        <div class="pf-col-mobile-cta-row">
          <button type="button" class="pf-col-cta-gold pf-col-mob-play-cta" data-col-play="${escapeHtml(firstEpId)}" data-play-mode="full">
            ▶ 免费听第 ${quickPlayEpNum} 讲
          </button>
        </div>
      `
        : `
        <div class="pf-col-mobile-cta-row">
          <button type="button" class="pf-col-cta-gold pf-col-mob-play-cta" ${quickPlayReady ? `data-col-play="${escapeHtml(quickPlayEpId)}" data-play-mode="${quickPlayCanFull ? 'full' : 'teaser'}"` : `data-col-coming-soon="${escapeHtml(quickPlayEpId)}"`}>
            ${quickPlayLabel}
          </button>
          ${
            allInfo.directClaimEligible
              ? `<button type="button" class="af-btn af-btn-secondary pf-col-mob-side-cta" data-col-direct-claim="${escapeHtml(ALL_SEASONS_SKU)}">🎁 免网关直领</button>`
              : `<button type="button" class="af-btn af-btn-secondary pf-col-mob-side-cta" data-col-open-modal="checkout">✨ ${allInfo.hasDiscount ? `补差${escapeHtml(allInfo.payableDisplay)}` : `${escapeHtml(album.priceDisplay)}解锁`}</button>`
          }
        </div>
      `;

    const hasUpgradeAction = allInfo.hasDiscount && !allInfo.owned;

    // Build episode list HTML (for S4, append unit-end 6 大实战工坊导流卡 at the end of each unit)
    const isS4Active = album.slug === 'weight-of-conditions';
    let episodeListHtml = '';
    if (filteredEps.length) {
      if (isS4Active && ui.filter === 'all') {
        const chunks = [];
        let unitBuf = [];
        let curUnit = '';
        for (let i = 0; i < filteredEps.length; i++) {
          const ep = filteredEps[i];
          const epUnit = ep.unit || '';
          if (curUnit && epUnit !== curUnit) {
            chunks.push(renderUnitWorkshopsFooterHtml(curUnit, unitBuf));
            unitBuf = [];
          }
          curUnit = epUnit;
          unitBuf.push(ep);
          chunks.push(renderEpisodeCardHtml(ep, album, st));
        }
        if (curUnit && unitBuf.length) {
          chunks.push(renderUnitWorkshopsFooterHtml(curUnit, unitBuf));
        }
        episodeListHtml = chunks.join('');
      } else {
        episodeListHtml = filteredEps.map((ep) => renderEpisodeCardHtml(ep, album, st)).join('');
      }
    } else {
      episodeListHtml = `<div class="af-empty">当前季次课程目录正在同步中，敬请期待。</div>`;
    }

    el.innerHTML = `
      <div class="pf-col-shell ${ui.mobileIntroOpen ? 'is-mobile-intro-open' : ''}">
        ${renderSeasonSpineBarHtml()}
        ${renderPromoNoticeSlotHtml(album, st)}

        <section class="pf-col-hero" aria-label="精研专栏简介">
          <div class="pf-col-hero-main">
            <div class="pf-col-eyebrow">
              <span class="pf-column-seal-tag">精研专栏 · ${escapeHtml(album.code)} · ${escapeHtml(album.spineTag)}</span>
              <span class="af-badge af-badge-mono"><span class="pf-col-desk-txt">${episodes.length || 12} 讲深拆 · 约 ${totalMin} 分钟</span><span class="pf-col-mob-txt">${episodes.length || 12} 讲 · 约 ${totalMin} 分钟</span></span>
              <span class="af-badge ${isAdminFree ? 'pf-col-admin-badge' : 'af-badge-emerald'} pf-col-eyebrow-promo">${
                isAdminFree
                  ? `印 站长全免畅听 · ${episodes.length || 12}/${episodes.length || 12} 讲全开放`
                  : st.promoFree
                    ? `🎁 创刊限时全免（原价 ${escapeHtml(album.originalPriceDisplay)}）`
                    : '奇数讲 01/03/05/07/09/11 永久免费完整听'
              }</span>
            </div>
            <h1 class="pf-col-title">《${escapeHtml(album.title)}》</h1>
            <p class="pf-col-subtitle">
              <span class="pf-col-desk-txt">${escapeHtml(album.subtitle)}</span>
              <span class="pf-col-mob-txt">${escapeHtml(album.mobSubtitle || album.subtitle)}</span>
            </p>
            <div class="pf-col-mobile-quick">
              ${mobileBenefitHtml}
              ${mobileCtaHtml}
              <button
                type="button"
                class="pf-col-mobile-intro-toggle"
                data-col-toggle-mobile-intro
                aria-expanded="${ui.mobileIntroOpen ? 'true' : 'false'}"
              >
                <span>${ui.mobileIntroOpen ? '收起专栏导语与学风声明' : '展开专栏导语与学风声明'}</span>
                <span class="pf-col-toggle-caret" aria-hidden="true">${ui.mobileIntroOpen ? '▴' : '▾'}</span>
              </button>
            </div>
            <p class="pf-col-lead">${escapeHtml(album.lead || album.subtitle)}</p>
            <div class="pf-col-spec-chips">
              <span class="pf-col-spec-chip">🎙️ 主播：${escapeHtml(album.narrator)}</span>
              ${album.unitChip ? `<span class="pf-col-spec-chip">${escapeHtml(album.unitChip)}</span>` : ''}
              <span class="pf-col-spec-chip">${album.slug === 'grounded-calm' ? '🌿' : album.slug === 'real-life-ledger' ? '📒' : album.slug === 'weight-of-conditions' ? '⚖️' : album.slug === 'study-readings' ? '📖' : '🧭'} ${episodes.length || 12} 张${escapeHtml(album.actionCardName)}</span>
              ${album.worksChip ? `<span class="pf-col-spec-chip">${escapeHtml(album.worksChip)}</span>` : ''}
              <span class="pf-col-spec-chip">🪟 兼容跨站悬浮随身听</span>
            </div>
          </div>

          <aside class="pf-col-hero-card" aria-label="专栏解锁与权益操作">
            ${
              isAdminFree
                ? `
              <div class="pf-col-admin-banner">
                <div class="pf-col-admin-banner-head">
                  <span class="pf-col-admin-seal">站长 · 全免畅听</span>
                  <span class="pf-col-admin-count tabular-nums">${episodes.length || 12}/${episodes.length || 12} 讲全开放</span>
                </div>
                <strong class="pf-col-admin-banner-title">《${escapeHtml(album.title)}》全辑站长畅听已启用</strong>
                <p class="pf-col-admin-banner-desc">
                  当前处于站长全免视角，全站 160 讲与本季全部 ${episodes.length || 12} 讲直出完整高清音频（读者真实态：${st.promoFree ? '限时全免' : `单季 ${escapeHtml(album.priceDisplay)} / 六季通票 ${escapeHtml(allBundle.priceDisplay)}`}）。如需验收普通访客付费墙，请在顶栏切换「访客视角」。
                </p>
              </div>
              <div class="pf-col-cta-stack">
                <button type="button" class="pf-col-cta-gold" ${quickPlayReady ? `data-col-play="${escapeHtml(quickPlayEpId)}" data-play-mode="full"` : `data-col-coming-soon="${escapeHtml(quickPlayEpId)}"`}>
                  ${quickPlayLabel}
                </button>
                <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-col-float-popup>
                  🪟 开启跨站独立悬浮窗听专栏
                </button>
              </div>
            `
                : st.promoFree
                ? `
              <div class="pf-col-price-box">
                <div class="pf-col-price-top">
                  <span class="pf-price-badge">创刊冷启动 · 限时全免</span>
                  <span class="pf-col-price-note-emerald">免登录 · 奇偶讲全开放</span>
                </div>
                <div class="pf-col-price-row">
                  <span class="pf-col-price-big" style="color:var(--af-emerald);">¥0</span>
                  <span class="pf-price-orig">原价 ${escapeHtml(album.originalPriceDisplay)}</span>
                </div>
                <div style="font-size:12.5px;color:var(--af-ink-2);line-height:1.58;">
                  奇数讲永久免费，偶数讲当前创刊限时全免开放（原价 ${escapeHtml(album.originalPriceDisplay)}）。${readyEpisodes.length < episodes.length && readyEpisodes.length > 0 ? `当前已上线 ${readyEpisodes.length} 讲样片音频，其余讲次精制制作中。` : '含完整正片、配套动作卡与无判分延伸情境对照。'}
                </div>
              </div>
              <div class="pf-col-cta-stack">
                <button type="button" class="pf-col-cta-gold" ${quickPlayReady ? `data-col-play="${escapeHtml(quickPlayEpId)}" data-play-mode="full"` : `data-col-coming-soon="${escapeHtml(quickPlayEpId)}"`}>
                  ${quickPlayLabel}
                </button>
                <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-col-float-popup>
                  🪟 开启跨站独立悬浮窗听专栏
                </button>
              </div>
            `
                : st.unlocked
                  ? `
              <div class="pf-col-unlocked-banner">
                <strong style="font-size:15px;">✓ 已永久解锁《${escapeHtml(album.title)}》全辑 ${episodes.length || 12} 讲</strong>
                <span style="font-size:12.5px;color:var(--af-ink-2);">
                  您已享有全部完整高清音频流、${escapeHtml(album.actionCardName)}与跨站悬浮窗连播权限。
                  ${st.entitlement?.orderNo ? `订单号：<code>${escapeHtml(st.entitlement.orderNo)}</code>` : ''}
                </span>
              </div>
              ${renderUpgradeHintBoxHtml()}
              <div class="pf-col-cta-stack">
                <button type="button" class="pf-col-cta-gold" ${quickPlayReady ? `data-col-play="${escapeHtml(quickPlayEpId)}" data-play-mode="full"` : `data-col-coming-soon="${escapeHtml(quickPlayEpId)}"`}>
                  ${quickPlayLabel}
                </button>
                ${
                  allInfo.directClaimEligible && !allInfo.owned
                    ? `<button type="button" class="af-btn af-btn-secondary af-btn-sm" data-col-direct-claim="${escapeHtml(ALL_SEASONS_SKU)}" ${ui.directClaimBusy ? 'disabled' : ''}>
                        ${ui.directClaimBusy ? '正在免网关直领…' : '🎁 免网关一键升级六季全辑通票'}
                      </button>`
                    : hasUpgradeAction
                      ? `<button type="button" class="af-btn af-btn-secondary af-btn-sm" data-col-open-modal="checkout">
                          ✨ 补差 ${escapeHtml(allInfo.payableDisplay)} 升级六季全辑通票
                        </button>`
                      : `<button type="button" class="af-btn af-btn-secondary af-btn-sm" data-col-float-popup>
                          🪟 开启跨站独立悬浮窗听专栏
                        </button>`
                }
              </div>
            `
                  : ui.loadingStatus && !st.hasSyncedStatus
                    ? `
              <div class="pf-col-price-box">
                <div style="font-size:13px;color:var(--af-ink-2);padding:14px 4px;text-align:center;">
                  正在同步专栏开放状态…
                </div>
              </div>
            `
                    : `
              <div class="pf-col-price-box">
                <div class="pf-col-price-top">
                  <span class="pf-price-badge">${escapeHtml(album.earlyBirdLabel || '单季早鸟价')}</span>
                  <span class="pf-col-price-note-muted">7-SKU 极简货架 · 永久有效</span>
                </div>
                <div class="pf-col-price-row">
                  <span class="pf-col-price-big">${escapeHtml(album.priceDisplay)}</span>
                  <span class="pf-price-orig">原价 ${escapeHtml(album.originalPriceDisplay)}</span>
                </div>
                <div style="font-size:12.5px;color:var(--af-ink-2);line-height:1.56;">
                  单季 ${escapeHtml(album.priceDisplay)} · 六季全辑通票 <strong>${escapeHtml(allBundle.priceDisplay)}</strong>（原价 ${escapeHtml(allBundle.originalPriceDisplay)}）：${escapeHtml(allMarketingCopy)}。
                </div>
                ${renderUpgradeHintBoxHtml()}
              </div>
              <div class="pf-col-cta-stack">
                ${
                  allInfo.directClaimEligible
                    ? `<button type="button" class="pf-col-cta-gold" data-col-direct-claim="${escapeHtml(ALL_SEASONS_SKU)}" ${ui.directClaimBusy ? 'disabled' : ''}>
                        ${ui.directClaimBusy ? '正在免网关直领…' : '🎁 免支付网关一键直领六季全辑通票'}
                      </button>`
                    : `<button type="button" class="pf-col-cta-gold" data-col-open-modal="checkout">
                        ${allInfo.hasDiscount ? `✨ 补差 ${escapeHtml(allInfo.payableDisplay)} 升级六季通票 / 订阅本季` : `✨ 单季 ${escapeHtml(album.priceDisplay)} / 六季通票 ${escapeHtml(allBundle.priceDisplay)}`}
                      </button>`
                }
                <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-col-open-modal="redeem">
                  🔑 恢复已购 / 输入激活码
                </button>
              </div>
            `
            }
          </aside>
        </section>

        <section
          class="pf-col-ethos-banner"
          aria-label="专栏学风与价值导向声明"
          style="padding:13px 18px;border-radius:var(--af-radius-md);background:var(--af-formula-bg);border:1px solid var(--pf-gold-border);border-left:3.5px solid var(--af-accent);display:flex;flex-direction:column;gap:5px;"
        >
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="pf-column-seal-tag">专栏学风与价值导向声明</span>
            <span style="font-size:11.5px;color:var(--af-ink-3);letter-spacing:0.03em;">求真务实 · 人民立场 · 史源明晰 · 团结共进</span>
          </div>
          <p style="margin:0;font-size:13px;color:var(--af-ink-2);line-height:1.68;">
            本专栏坚持辩证唯物主义与历史唯物主义，始终景仰毛主席，严格区分革命历史语境与当代人民内部协作边界；坚持权威定本原文、亲笔批注、谈话回忆与编者反事实推演清晰分界，反对厚黑权谋与精致利己，倡导求真务实、实干兴业、团结共进。
          </p>
        </section>

        ${
          ui.recentRedeemCode
            ? `
          <section class="pf-col-redeem-success-card" aria-label="专属激活码保存提示">
            <div style="flex:1 1 320px;min-width:0;">
              <div style="font-size:12px;font-weight:750;color:var(--af-emerald);margin-bottom:4px;">
                🎉 解锁成功 · 请立即复制保存您的跨设备专属激活码
              </div>
              <div style="font-size:13px;color:var(--af-ink-2);line-height:1.6;">
                ${escapeHtml(ui.recentOrderTitle || '全辑')}已立即可听。更换手机/电脑或清理缓存后，点击「恢复已购 / 输入激活码」即可秒速找回（系统数据库仅存哈希摘要，请务必妥善保存）。
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span class="pf-redeem-code-pill" id="pf-redeem-code-value">${escapeHtml(ui.recentRedeemCode)}</span>
              <button type="button" class="af-btn af-btn-primary af-btn-sm" data-col-copy-code="${escapeHtml(ui.recentRedeemCode)}">
                📋 一键复制激活码
              </button>
            </div>
          </section>
        `
            : ''
        }

        <section class="pf-col-toolbar" aria-label="专栏集数筛选">
          <div class="pf-col-toolbar-head">
            <span class="af-wb-label">EPISODES · ${escapeHtml(album.code)} ${escapeHtml(album.seasonLabel)} · ${episodes.length || 12} 讲课程大纲与${escapeHtml(album.actionCardName)}</span>
            <h2 class="pf-col-toolbar-title">${
              isAdminFree
                ? `<span class="pf-col-desk-txt">全部 ${episodes.length || 12} 讲 · 站长全免畅听模式（奇偶讲 12/12 全轨开放）</span><span class="pf-col-mob-txt">全部 ${episodes.length || 12} 讲 · 站长全免畅听</span>`
                : st.promoFree
                  ? `<span class="pf-col-desk-txt">全部 ${episodes.length || 12} 讲 · 奇数讲永久免费，偶数讲创刊限时全免</span><span class="pf-col-mob-txt">全部 ${episodes.length || 12} 讲 · 创刊限时全免</span>`
                  : `<span class="pf-col-desk-txt">全部 ${episodes.length || 12} 讲 · 奇数讲永久免费，偶数讲支持 45 秒完整句尾试听</span><span class="pf-col-mob-txt">全部 ${episodes.length || 12} 讲 · 奇数讲永久免费</span>`
            }</h2>
          </div>
          <div class="pf-col-filter-pills">
            <button type="button" class="af-pill ${ui.filter === 'all' ? 'active' : ''}" data-col-filter="all">全部 ${episodes.length || 12} 讲</button>
            <button type="button" class="af-pill ${ui.filter === 'free' ? 'active' : ''}" data-col-filter="free">永久免费 (${freeCount})</button>
            <button type="button" class="af-pill ${ui.filter === 'paid' ? 'active' : ''}" data-col-filter="paid">${isAdminFree ? `站长全免 (${paidCount})` : st.promoFree ? `创刊限免 (${paidCount})` : `早鸟专享 (${paidCount})`}</button>
          </div>
        </section>

        <section class="pf-col-ep-list" aria-label="${escapeHtml(album.title)}课程列表">
          ${episodeListHtml}
        </section>
      </div>

      ${renderModalHtml()}
    `;
  }

  // Event delegation
  el?.addEventListener('click', async (e) => {
    const seasonTab = e.target.closest('[data-col-switch-season]');
    if (seasonTab) {
      switchSeason(seasonTab.dataset.colSwitchSeason, { updateHash: true });
      return;
    }

    const closeBtn = e.target.closest('[data-col-close-modal]');
    if (closeBtn) {
      ui.modal = null;
      ui.redeemError = '';
      render();
      return;
    }

    const backdrop = e.target.closest('[data-col-modal-backdrop]');
    if (backdrop && e.target === backdrop) {
      ui.modal = null;
      ui.redeemError = '';
      render();
      return;
    }

    const openModalBtn = e.target.closest('[data-col-open-modal]');
    if (openModalBtn) {
      ui.modal = openModalBtn.dataset.colOpenModal || 'checkout';
      const opts = getCheckoutOptionsForModal(getActiveAlbum());
      ui.selectedCheckoutSku = opts[0]?.sku || getActiveAlbum().sku;
      ui.redeemError = '';
      render();
      return;
    }

    const pickSkuBtn = e.target.closest('[data-col-pick-sku]');
    if (pickSkuBtn) {
      ui.selectedCheckoutSku = pickSkuBtn.dataset.colPickSku || getActiveAlbum().sku;
      render();
      return;
    }

    const ssoBtn = e.target.closest('[data-col-sso-login]');
    if (ssoBtn) {
      await startSsoLogin('column_checkout', { onUnavailable: (m) => toast?.(m, 'warn') });
      return;
    }

    const directClaimBtn = e.target.closest('[data-col-direct-claim]');
    if (directClaimBtn) {
      await directClaimAllSeasons();
      return;
    }

    const checkoutBtn = e.target.closest('[data-col-confirm-checkout]');
    if (checkoutBtn) {
      await startCheckout(checkoutBtn.dataset.colConfirmCheckout || '');
      return;
    }

    const radioBtn = e.target.closest('[data-col-play-radio]');
    if (radioBtn) {
      e.stopPropagation();
      const tid = radioBtn.dataset.colPlayRadio;
      if (tid) {
        if (typeof radioPlayer?.toggleTrack === 'function') {
          radioPlayer.toggleTrack(tid);
        } else {
          radioPlayer?.playTrack?.(tid);
        }
        render();
      }
      return;
    }

    const copyBtn = e.target.closest('[data-col-copy-code]');
    if (copyBtn) {
      const code = copyBtn.dataset.colCopyCode || '';
      if (code) {
        try {
          await navigator.clipboard.writeText(code);
          toast?.(`已复制专属激活码：${code}`, 'success');
        } catch {
          toast?.(`请手动选中复制激活码：${code}`, 'info');
        }
      }
      return;
    }

    const toggleMobileIntroBtn = e.target.closest('[data-col-toggle-mobile-intro]');
    if (toggleMobileIntroBtn) {
      ui.mobileIntroOpen = !ui.mobileIntroOpen;
      render();
      return;
    }

    const filterBtn = e.target.closest('[data-col-filter]');
    if (filterBtn) {
      ui.filter = filterBtn.dataset.colFilter || 'all';
      render();
      return;
    }

    const comingSoonBtn = e.target.closest('[data-col-coming-soon]');
    if (comingSoonBtn) {
      const epId = comingSoonBtn.dataset.colComingSoon;
      const epObj = ALBUM_EPISODES_BY_ID[epId];
      toast?.(`「${epObj ? `第 ${String(epObj.ep).padStart(2, '0')} 讲 · ${epObj.title}` : '本讲'}」正在精制制作中 · 敬请期待，您可先展开查看史源说明与读法动作卡。`, 'info');
      return;
    }

    const toggleCardBtn = e.target.closest('[data-col-toggle-card]');
    if (toggleCardBtn) {
      const epId = toggleCardBtn.dataset.colToggleCard;
      if (epId) {
        if (ui.openActionCards.has(epId)) ui.openActionCards.delete(epId);
        else ui.openActionCards.add(epId);
        render();
      }
      return;
    }

    const toggleCasesBtn = e.target.closest('[data-col-toggle-cases]');
    if (toggleCasesBtn) {
      const epId = toggleCasesBtn.dataset.colToggleCases;
      if (epId) {
        if (ui.openCasePanels.has(epId)) ui.openCasePanels.delete(epId);
        else ui.openCasePanels.add(epId);
        render();
      }
      return;
    }

    const playBtn = e.target.closest('[data-col-play]');
    if (playBtn) {
      const epId = playBtn.dataset.colPlay;
      const mode = playBtn.dataset.playMode || 'full';
      const epObj = ALBUM_EPISODES_BY_ID[epId];
      const epSlug = epObj?.albumSlug || ui.activeSlug;
      const st = getSeasonStatus(epSlug);
      const effectiveUnlocked = Boolean(st.unlocked || st.promoFree || st.unlockSource === 'admin' || ui.adminContext?.bypassActive);
      const canPlayFull = Boolean(epObj?.free || effectiveUnlocked);
      if (epObj && canPlayFull && !isEpisodeAudioReady(epObj, st)) {
        toast?.(`「第 ${String(epObj.ep).padStart(2, '0')} 讲 · ${epObj.title}」正在精制制作中 · 敬请期待。`, 'info');
        return;
      }
      if (epObj && !canPlayFull && !isEpisodeTeaserReady(epObj, st) && !isEpisodeAudioReady(epObj, st)) {
        toast?.(`「第 ${String(epObj.ep).padStart(2, '0')} 讲 · ${epObj.title}」试听正在精制制作中 · 敬请期待。`, 'info');
        return;
      }
      // 保持纯净连续听读：点击播放绝不强制展开行动坐标卡或延伸情境对照区
      if (radioPlayer && typeof radioPlayer.playAlbumEpisode === 'function') {
        radioPlayer.playAlbumEpisode(epId, {
          forceTeaser: mode === 'teaser' && !effectiveUnlocked,
          unlocked: effectiveUnlocked,
          albumSlug: epSlug,
        });
      } else if (radioPlayer && typeof radioPlayer.toggleTrack === 'function') {
        const spec = getSeasonSpec(epSlug);
        radioPlayer.toggleTrack(epId, { channel: spec.channel });
      }
      render();
      return;
    }

    const floatBtn = e.target.closest('[data-col-float-popup]');
    if (floatBtn) {
      radioPlayer?.openFloatingPlayer?.('popup');
      return;
    }

    const jumpBtn = e.target.closest('[data-col-jump]');
    if (jumpBtn) {
      e.stopPropagation();
      navigate?.(jumpBtn.dataset.colJump);
      return;
    }

    const caseFocusBtn = e.target.closest('[data-col-case-focus]');
    if (caseFocusBtn) {
      const epId = caseFocusBtn.dataset.colCaseFocus;
      const qIdx = Number(caseFocusBtn.dataset.qIdx || 0);
      const optIdx = Number(caseFocusBtn.dataset.optIdx || 0);
      const key = `${epId}-${qIdx}`;
      ui.focusedCaseOpt[key] = ui.focusedCaseOpt[key] === optIdx ? undefined : optIdx;
      render();
      return;
    }
  });

  el?.addEventListener('submit', async (e) => {
    if (e.target.id !== 'pf-col-redeem-form') return;
    e.preventDefault();
    const fd = new FormData(e.target);
    const code = String(fd.get('code') || '').trim();
    ui.redeemInput = code;
    await submitRedeem(code);
  });

  // Subscribe to radio player state changes to sync playing buttons
  radioPlayer?.subscribe?.((_rState, reason) => {
    if (reason === 'time') return;
    if (el?.classList.contains('active')) render();
  });

  // Initial render + async tri-season status sync
  render();
  fetchAlbumStatus({ silent: true });

  function openAlbum(slug = '', epId = '') {
    let targetSlug = '';
    let targetEpId = String(epId || '').trim();

    if (slug && ALBUM_EPISODES_BY_ID[slug] && !SEASON_ORDER.includes(slug)) {
      targetEpId = slug;
      targetSlug = ALBUM_EPISODES_BY_ID[slug].albumSlug;
    } else if (slug && SEASON_ORDER.includes(slug)) {
      targetSlug = slug;
    } else if (targetEpId && ALBUM_EPISODES_BY_ID[targetEpId]) {
      targetSlug = ALBUM_EPISODES_BY_ID[targetEpId].albumSlug;
    } else {
      targetSlug = DEFAULT_ALBUM_SLUG;
    }

    ui.activeSlug = targetSlug;
    ui.selectedCheckoutSku = getSeasonSpec(targetSlug).sku;

    if (targetEpId && ALBUM_EPISODES_BY_ID[targetEpId]) {
      ui.filter = 'all';
      ui.focusedEpId = targetEpId;
      render();
      requestAnimationFrame(() => {
        const target = document.getElementById(`col-ep-${targetEpId}`);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    } else {
      ui.focusedEpId = '';
      render();
    }
    fetchAlbumStatus({ silent: true });
  }

  return {
    render,
    refresh() {
      render();
      fetchAlbumStatus({ silent: true });
    },
    openAlbum,
    openEpisode(epId = '') {
      openAlbum('', epId);
    },
    openCheckoutModal(slug = '') {
      if (slug && SEASON_ORDER.includes(slug)) ui.activeSlug = slug;
      const opts = getCheckoutOptionsForModal(getActiveAlbum());
      ui.selectedCheckoutSku = opts[0]?.sku || getActiveAlbum().sku;
      ui.modal = 'checkout';
      render();
    },
    openRedeemModal() {
      ui.modal = 'redeem';
      render();
    },
    handlePaidReturnIfPresent,
    getActiveSlug() {
      return ui.activeSlug;
    },
    getUnlocked(slug = ui.activeSlug) {
      const st = getSeasonStatus(slug);
      return Boolean(st.unlocked || st.promoFree || st.unlockSource === 'admin' || ui.adminContext?.bypassActive);
    },
    getPromoFree(slug = ui.activeSlug) {
      const st = getSeasonStatus(slug);
      return Boolean(st.promoFree);
    },
    getUnlockSource(slug = ui.activeSlug) {
      const st = getSeasonStatus(slug);
      return String(st.unlockSource || (ui.adminContext?.bypassActive ? 'admin' : st.promoFree ? 'promo' : st.unlocked ? 'entitlement' : 'none'));
    },
    getAdminContext() {
      return { ...(ui.adminContext || { isAdmin: false, viewMode: 'visitor', bypassActive: false }) };
    },
    getStatusBySlug() {
      return getCompactStatusSummary();
    },
  };
}
