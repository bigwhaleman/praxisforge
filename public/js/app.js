// 求是天枢 · PraxisForge — 主控应用入口 (V2.4: 5 项主导航 / 书房刊物化首页 / 宣纸松烟双主题 / 三抽屉 / 随身听续播 / SSO+AI)
import { PILLARS, TOPICS } from './data/curriculum-data.js';
import { NOTE_CATEGORIES, READING_NOTES } from './data/reading-notes-data.js';
import { WORK_COLLECTIONS, WORKS_ARCHIVE } from './data/works-archive-data.js';
import {
  handleSsoCallback,
  startSsoLogin,
  logoutSso,
  getCustomAiConfig,
  saveCustomAiConfig,
  clearCustomAiConfig,
  getAiChannelState,
  getAiModelPrefs,
  saveAiModelPrefs,
  fetchCustomApiModels,
  getPlatformModelCatalog,
  getPlatformModelCatalogMeta,
  fetchPlatformModelCatalog,
  probeBackendHealth,
  buildCongjianUrl,
  trackEvent,
} from './sso-ai.js';
import { store } from './store.js';
import { mountHeroSandbox } from './sandbox.js';
import {
  radioPlayer,
  RADIO_TRACKS,
  ALBUM_RADIO_TRACKS,
  TOTAL_SITE_AUDIO_COUNT,
  getChannelStats,
} from './core/radio-player.js';
import { initCurriculumView } from './view-curriculum.js';
import { initNotesView } from './view-notes.js';
import { initHistoryView } from './view-history-cases.js';
import { initDojoView } from './view-dojo.js';
import { initResearchView } from './view-research.js';
import { initColumnView } from './view-column.js';
import { adminConsole } from './admin-console.js';
import * as albumsMod from './data/albums-data.js';
import { DEEP_ORIGIN_EPISODES } from './data/deep-origin-data.js';

const ALBUMS_BY_SLUG = albumsMod.ALBUMS_BY_SLUG || albumsMod.ALBUMS || {};
const ALBUM_EPISODES_BY_ID = albumsMod.ALBUM_EPISODES_BY_ID || {};
const ALL_ALBUM_EPISODES = albumsMod.ALL_ALBUM_EPISODES || [];
const SEASON_ORDER =
  Array.isArray(albumsMod.ALBUM_ORDER) && albumsMod.ALBUM_ORDER.length
    ? albumsMod.ALBUM_ORDER
    : ['breaker-map', 'coord-in-change', 'study-readings', 'weight-of-conditions', 'real-life-ledger', 'grounded-calm'];
const S6_IS_FULL_READY = Number(ALBUMS_BY_SLUG['grounded-calm']?.audioReadyCount || 0) >= 12;
const S5_IS_FULL_READY = Number(ALBUMS_BY_SLUG['real-life-ledger']?.audioReadyCount || 0) >= 12;
const S4_IS_FULL_READY = Number(ALBUMS_BY_SLUG['weight-of-conditions']?.audioReadyCount || 0) >= 12;
const DEFAULT_COLUMN_SLUG =
  S6_IS_FULL_READY && ALBUMS_BY_SLUG['grounded-calm']
    ? 'grounded-calm'
    : S5_IS_FULL_READY && ALBUMS_BY_SLUG['real-life-ledger']
      ? 'real-life-ledger'
      : S4_IS_FULL_READY && ALBUMS_BY_SLUG['weight-of-conditions']
        ? 'weight-of-conditions'
        : ALBUMS_BY_SLUG['study-readings']
          ? 'study-readings'
          : ALBUMS_BY_SLUG['coord-in-change']
            ? 'coord-in-change'
            : SEASON_ORDER[0] || 'breaker-map';

const SEASON_BRIEF_META = {
  'breaker-map': { code: 'S1', label: '第一季', title: '破局者地图', spineTag: '术·做事', chipCls: '' },
  'coord-in-change': { code: 'S2', label: '第二季', title: '变局里的坐标', spineTag: '势·看世', chipCls: 'is-s2' },
  'study-readings': { code: 'S3', label: '第三季', title: '书房的读法', spineTag: '源·读法', chipCls: 'is-s3' },
  'weight-of-conditions': { code: 'S4', label: '第四季', title: '条件的重量', spineTag: '限·条件', chipCls: 'is-s4' },
  'real-life-ledger': { code: 'S5', label: '第五季', title: '日子的实情', spineTag: '民·生活', chipCls: 'is-s5' },
  'grounded-calm': { code: 'S6', label: '第六季', title: '落地的静气', spineTag: '心·破耗', chipCls: 'is-s6' },
};

const CHANNEL_TO_COLUMN_SLUG = {
  'column-s1': 'breaker-map',
  'column-s2': 'coord-in-change',
  'column-s3': 'study-readings',
  'column-s4': 'weight-of-conditions',
  'column-s5': 'real-life-ledger',
  'column-s6': 'grounded-calm',
};

function getSeasonBrief(slug) {
  const base = SEASON_BRIEF_META[slug] || { code: 'S', label: '精研专栏', title: slug, spineTag: '', chipCls: '' };
  const alb = ALBUMS_BY_SLUG[slug] || {};
  return {
    ...base,
    ...alb,
    slug,
    title: alb.title || base.title,
    label: alb.seasonLabel || base.label,
    priceDisplay: alb.priceDisplay || '¥9.9',
    originalPriceDisplay: alb.originalPriceDisplay || '¥29.9',
  };
}

function getEpisodesForSeason(slug) {
  if (typeof albumsMod.getEpisodesByAlbumSlug === 'function') {
    const list = albumsMod.getEpisodesByAlbumSlug(slug);
    if (Array.isArray(list) && list.length) return list;
  }
  return ALL_ALBUM_EPISODES.filter((ep) => ep && ep.albumSlug === slug);
}

const THEME_KEY = 'praxisforge_theme_v1';
const VALID_VIEWS = ['lobby', 'curriculum', 'notes', 'history', 'dojo', 'research', 'column'];
const SISTER_POLISFORGE_URL = 'https://polisforge.congjianai.com';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const pillarMap = new Map((PILLARS || []).map((p) => [p.id, p]));
const noteCatMap = new Map((NOTE_CATEGORIES || []).map((c) => [c.id, c]));

const RECOMMENDED_ROUTES = [
  {
    id: 'route-dialectics',
    badge: '入门必修 · 4 篇',
    title: '哲学认识论与调查研究筑基线',
    desc: '《反对本本主义》→《实践论》→《矛盾论》→《改造我们的学习》',
    hash: '#curriculum/mx-oppose-bookism',
  },
  {
    id: 'route-strategy',
    badge: '战略格局 · 3 篇',
    title: '劣势破局与持久战战略思维线',
    desc: '《星星之火，可以燎原》→《中国革命战争的战略问题》→《论持久战》',
    hash: '#curriculum/mx-protracted-war',
  },
  {
    id: 'route-notes',
    badge: '读书批注 · 4 部',
    title: '毛主席经典批注与史学眼光精读线',
    desc: '《辩证法唯物论教程》→《资治通鉴》→《二十四史》→《孙子兵法》',
    hash: '#notes/note-shilokov-dialectics',
  },
  {
    id: 'route-governance',
    badge: '系统统筹 · 3 篇',
    title: '复杂组织治理与多目标权衡线',
    desc: '《党委会的工作方法》→《论十大关系》→《关于正确处理人民内部矛盾的问题》',
    hash: '#curriculum/mx-ten-relationships',
  },
];

const appState = {
  activeView: 'lobby',
  openDrawer: null, // 'quotes' | 'account' | 'radio' | null
  quoteQuery: '',
  backendHealth: { ok: false, checked: false, version: '', stats: null },
  heroSandboxCleanup: null,
  views: {},
};

// ==================== GLOBAL TOAST ====================

function toast(msg, type = 'info') {
  const host = document.getElementById('toast-container');
  if (!host || !msg) return;
  const el = document.createElement('div');
  const normType = type === 'warning' ? 'warn' : type;
  el.className = `af-toast ${normType}`;
  const icon = normType === 'success' ? '✓' : normType === 'error' ? '✕' : normType === 'warn' ? '⚠' : 'ℹ';
  el.innerHTML = `<span aria-hidden="true">${icon}</span><span>${escapeHtml(msg)}</span>`;
  el.addEventListener('click', () => el.remove());
  host.appendChild(el);
  setTimeout(() => {
    if (el.parentNode) el.remove();
  }, 3600);
}

// ==================== DUAL THEME SWITCHING ====================

function applyTheme(nextTheme, { persist = true, notifyCanvas = true } = {}) {
  const theme = nextTheme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }
  const btn = document.getElementById('btn-theme-toggle');
  if (btn) {
    btn.title = theme === 'dark' ? '切换至宣纸浅色书院主题' : '切换至深松烟夜间主题';
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
  }
  if (notifyCanvas) {
    window.dispatchEvent(new CustomEvent('praxisforge:themechange', { detail: { theme } }));
  }
}

function initThemeController() {
  const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  applyTheme(current, { persist: false, notifyCanvas: false });

  const btn = document.getElementById('btn-theme-toggle');
  if (btn) {
    btn.addEventListener('click', () => {
      const cur = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      const next = cur === 'dark' ? 'light' : 'dark';
      applyTheme(next, { persist: true, notifyCanvas: true });
      trackEvent('theme_toggle', 'topbar', next);
    });
  }
}

// ==================== LOBBY SECTIONS (EDITORIAL FLOW / RADIO QUICK-START / COLUMN / ROUTES / FEATURED NOTES) ====================

function formatClockShort(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getBookmarkedNoteIds() {
  const idSet = new Set();
  try {
    const st = store.getState?.() || {};
    if (st.bookmarkedNotes && typeof st.bookmarkedNotes === 'object') {
      Object.entries(st.bookmarkedNotes).forEach(([id, flag]) => {
        if (flag) idSet.add(id);
      });
    }
  } catch {}
  try {
    const raw = localStorage.getItem('praxisforge_reading_notes_meta_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.favIds)) {
        parsed.favIds.forEach((id) => idSet.add(id));
      }
    }
  } catch {}
  return [...idSet];
}

function renderLobbyEditorialFlow() {
  const host = document.getElementById('lobby-editorial-host');
  if (!host) return;

  const rState = radioPlayer.getState?.() || {};
  const st = store.getState?.() || {};
  const promoFree = Boolean(appState.views.column?.getPromoFree?.() || rState.albumPromoFree);

  // 1. 读一篇 — Curated editorial reading pick
  const readPick =
    TOPICS.find((t) => t.id === 'mx-practice') ||
    TOPICS.find((t) => t.id === 'mx-oppose-bookism') ||
    TOPICS[0];
  const notePick =
    READING_NOTES.find((n) => n.id === 'note-tongjian') || READING_NOTES[0];

  // 2. 听一期 — Featured audio episode (latest season ready ep priority: S3 -> S2 -> S1)
  const seasonPickOrder = [...SEASON_ORDER].reverse();
  let colEp = null;
  for (const slug of seasonPickOrder) {
    const eps = getEpisodesForSeason(slug);
    const readyFirst = eps.find((e) => e.free && e.audioReady !== false) || eps.find((e) => e.audioReady !== false);
    if (readyFirst) {
      colEp = readyFirst;
      break;
    }
  }
  if (!colEp) colEp = ALL_ALBUM_EPISODES[0] || null;
  const colEpSlug = colEp?.albumSlug || DEFAULT_COLUMN_SLUG;
  const colEpAlbum = getSeasonBrief(colEpSlug);
  const colEpPromoFree =
    typeof appState.views.column?.getPromoFree === 'function'
      ? Boolean(appState.views.column.getPromoFree(colEpSlug))
      : Boolean(rState.albumEntitlements?.[colEpSlug]?.promoFree);
  const featuredRadioTrack =
    RADIO_TRACKS.find((t) => t.id === 'mx-oppose-bookism') || RADIO_TRACKS[0] || null;
  const isFeaturedRadioPlaying =
    Boolean(rState.isPlaying) &&
    featuredRadioTrack &&
    rState.activeTrackId === featuredRadioTrack.id;
  const baseAudioCount = RADIO_TRACKS.length || 88;
  const colAudioCount = ALL_ALBUM_EPISODES.length || 72;
  const totalSiteAudio = TOTAL_SITE_AUDIO_COUNT || (baseAudioCount + colAudioCount);
  const activeSeasonsCount = SEASON_ORDER.filter((s) => Boolean(ALBUMS_BY_SLUG[s])).length || 6;
  const seasonCountLabel = activeSeasonsCount >= 6 ? '六季' : activeSeasonsCount >= 5 ? '五季' : activeSeasonsCount >= 4 ? '四季' : activeSeasonsCount >= 3 ? '三季' : activeSeasonsCount === 2 ? '双季' : '精研';

  // 3. 继续上次 — Dynamic resume from radioPlayer.getState() + store.getState().bookmarkedNotes
  const activeTrack = rState.activeTrack || null;
  const isRadioPlaying = Boolean(rState.isPlaying && activeTrack);
  const savedSec = Number(rState.currentTime || 0);
  const bookmarkedIds = getBookmarkedNoteIds();
  const bookmarkedNotes = bookmarkedIds
    .map((id) => READING_NOTES.find((n) => n.id === id))
    .filter(Boolean);
  const personalNotesCount = Array.isArray(st.notes) ? st.notes.length : 0;

  host.innerHTML = `
    <div class="af-loop-head" style="margin-bottom:14px;">
      <div>
        <span class="af-wb-label">TODAY'S DESK · 今日书房导览</span>
        <h2 style="margin-top:3px;">读一篇 · 听一期 · 继续上次</h2>
      </div>
      <div class="pf-editorial-quick-links">
        <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-jump-hash="#history/workshop">历史案例工坊 →</button>
        <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-jump-hash="#dojo">自选练习（原思辨道场）</button>
      </div>
    </div>

    <div class="pf-editorial-grid">
      <!-- Card 1: 读一篇 -->
      <article class="pf-editorial-card is-read">
        <div>
          <div class="pf-editorial-head">
            <span class="pf-editorial-kicker">01 · 读一篇</span>
            <span class="pf-editorial-meta">${escapeHtml(readPick?.volume || '《毛泽东选集》')} · ${escapeHtml(readPick?.year || '')}</span>
          </div>
          <h3 class="pf-editorial-title">《${escapeHtml(readPick?.title || '实践论')}》与读书朱批对照</h3>
          <blockquote class="pf-editorial-quote">
            「${escapeHtml(readPick?.quote?.text || readPick?.oneLiner || '通过实践而发现真理，又通过实践而证实真理和发展真理。')}」
          </blockquote>
          <p class="pf-editorial-desc">
            ${escapeHtml(readPick?.oneLiner || readPick?.subtitle || '还原写作历史现场，顺读五维方法论骨架与典籍互文。')}
          </p>
        </div>
        <div class="pf-editorial-foot">
          <button type="button" class="af-btn af-btn-primary af-btn-sm" data-jump-hash="#curriculum/${escapeHtml(readPick?.id || 'mx-practice')}">
            开始静读本篇 →
          </button>
          ${
            notePick
              ? `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-jump-hash="#notes/${escapeHtml(notePick.id)}">看《${escapeHtml(notePick.bookTitle)}》朱批</button>`
              : ''
          }
        </div>
      </article>

      <!-- Card 2: 听一期 -->
      <article class="pf-editorial-card is-listen">
        <div>
          <div class="pf-editorial-head">
            <span class="pf-editorial-kicker">02 · 听一期</span>
            <span class="pf-editorial-meta">${colEpPromoFree ? `${escapeHtml(colEpAlbum.label)}上新 · 创刊限时全免` : `${escapeHtml(colEpAlbum.label)}精选 · 主播云希`}</span>
          </div>
          <h3 class="pf-editorial-title">
            ${colEp ? `《${escapeHtml(colEpAlbum.title)}》第 ${String(colEp.ep).padStart(2, '0')} 讲：${escapeHtml(colEp.title)}` : '求是随身听 · 本期精选精讲'}
          </h3>
          <p class="pf-editorial-desc">
            ${escapeHtml(colEp?.painPoint || colEp?.summary || '用毛主席经典方法论与读书批注拆解治学与现实坐标，通勤散步可跨站悬浮连播。')}
          </p>
          ${
            featuredRadioTrack
              ? `<div class="pf-editorial-subnote">全站 ${totalSiteAudio} 讲：${baseAudioCount} 讲免费导听 + ${colAudioCount} 讲${seasonCountLabel}专栏 · 另荐 <strong>${escapeHtml(featuredRadioTrack.title)}</strong></div>`
              : ''
          }
        </div>
        <div class="pf-editorial-foot">
          <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-jump-hash="#column/${escapeHtml(colEpSlug)}/${escapeHtml(colEp?.id || 'sr-01')}">
            ▶ 免费听${escapeHtml(colEpAlbum.label)}第 ${String(colEp?.ep || 1).padStart(2, '0')} 讲
          </button>
          <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-jump-hash="#column/${escapeHtml(DEFAULT_COLUMN_SLUG)}">浏览${seasonCountLabel}书架</button>
          ${
            featuredRadioTrack
              ? `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-lobby-play-track="${escapeHtml(featuredRadioTrack.id)}">${isFeaturedRadioPlaying ? '⏸ 正在播放' : '听随身听'}</button>`
              : ''
          }
        </div>
      </article>

      <!-- Card 3: 继续上次 -->
      <article class="pf-editorial-card is-resume">
        <div>
          <div class="pf-editorial-head">
            <span class="pf-editorial-kicker">03 · 继续上次</span>
            <span class="pf-editorial-meta">续播进度 · 个人批注书签</span>
          </div>

          <div class="pf-resume-audio-box">
            ${
              activeTrack
                ? `
                  <div class="pf-resume-label">${isRadioPlaying ? '正在收听' : '上次收听断点'}</div>
                  <div class="pf-resume-title">${escapeHtml(activeTrack.title)}</div>
                  <div class="pf-resume-meta">
                    ${savedSec > 2 ? `已播至 ${formatClockShort(savedSec)} · 支持一键续播` : '随时续播 · 切页不断流'}
                  </div>
                `
                : `
                  <div class="pf-resume-label">随身听书签</div>
                  <div class="pf-resume-title">尚未开始收听，可从第一讲启程</div>
                  <div class="pf-resume-meta">播放进度将自动记在本地，下次一键续听</div>
                `
            }
          </div>

          <div class="pf-resume-bookmarks">
            <div class="pf-resume-label">
              个人批注书签${bookmarkedNotes.length ? `（${bookmarkedNotes.length}）` : ''}
            </div>
            ${
              bookmarkedNotes.length
                ? `<div class="pf-editorial-bookmark-list">
                    ${bookmarkedNotes
                      .slice(0, 3)
                      .map(
                        (n) => `
                        <button type="button" class="pf-bookmark-chip" data-jump-hash="#notes/${escapeHtml(n.id)}">
                          <span>${escapeHtml(n.bookTitle)}</span>
                          <span aria-hidden="true">→</span>
                        </button>
                      `
                      )
                      .join('')}
                  </div>`
                : `<div class="pf-resume-meta">在读书批注馆点击「收藏批注」后，常读典籍会固定在这里。</div>`
            }
          </div>
        </div>

        <div class="pf-editorial-foot">
          ${
            activeTrack
              ? `<button type="button" class="af-btn af-btn-primary af-btn-sm" data-lobby-resume-radio>
                  ${isRadioPlaying ? '⏸ 暂停当前播讲' : '▶ 一键继续收听'}
                </button>`
              : `<button type="button" class="af-btn af-btn-secondary af-btn-sm" data-lobby-play-channel="maoxuan">
                  ▶ 从毛选精讲开始听
                </button>`
          }
          <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-action="goto-research">
            ${personalNotesCount > 0 ? `我的笔记 (${personalNotesCount}) →` : '进入沙盒与 AI →'}
          </button>
        </div>
      </article>
    </div>
  `;
}

function renderLobbySisterCard() {
  const host = document.getElementById('lobby-sister-host');
  if (!host) return;

  host.innerHTML = `
    <article class="pf-sister-card">
      <div class="pf-sister-left">
        <div class="pf-sister-meta">
          <span class="pf-sister-seal-tag">姐妹书房 · 双翼互通</span>
          <span class="af-badge af-badge-gold">方法论与政经实证互文</span>
          <span class="af-badge af-badge-mono">polisforge.congjianai.com</span>
        </div>
        <h2 class="pf-sister-title">姐妹书房 · 经世天枢 PolisForge</h2>
        <p class="pf-sister-desc">
          贯通 6 大支柱 24 专题政治经济学星图、27 组宏观政经交互仿真、18 座中外史脉与 30 讲公益免费跨站随身听，与求是天枢互为方法论与政经实证双翼。
        </p>
        <div class="pf-sister-tags">
          <span class="af-loop-tag">6 支柱 24 专题星图</span>
          <span class="af-loop-tag">27 组政经交互仿真</span>
          <span class="af-loop-tag">30 讲公益免费随身听</span>
        </div>
      </div>

      <div class="pf-sister-right">
        <a
          class="af-btn af-btn-primary af-btn-sm"
          href="${SISTER_POLISFORGE_URL}"
          target="_blank"
          rel="noopener noreferrer"
          title="在新标签页打开姐妹站：经世天枢 PolisForge"
        >
          <span>前往经世天枢 ↗</span>
        </a>
        <span class="pf-sister-subnote">新标签页静心开启，不中断当前求是随身听</span>
      </div>
    </article>
  `;
}

let deepOriginArchiveOpen = false;
let activeLobbyDeepId = DEEP_ORIGIN_EPISODES?.[DEEP_ORIGIN_EPISODES.length - 1]?.id || DEEP_ORIGIN_EPISODES?.[0]?.id || '';

function getActiveLobbyDeepEpisode() {
  return (
    DEEP_ORIGIN_EPISODES.find((item) => item.id === activeLobbyDeepId) ||
    DEEP_ORIGIN_EPISODES?.[DEEP_ORIGIN_EPISODES.length - 1] ||
    DEEP_ORIGIN_EPISODES?.[0] ||
    null
  );
}

function syncLobbyDeepChapterHighlight(rState) {
  const host = document.getElementById('lobby-deep-host');
  if (!host) return;
  const ep = getActiveLobbyDeepEpisode();
  if (!ep) return;
  const isThis = rState?.activeTrackId === ep.id;
  const curSec = isThis ? Number(rState?.currentTime || 0) : -1;
  host.querySelectorAll('[data-deep-seek]').forEach((btn, idx) => {
    const startSec = Number(ep.chapters?.[idx]?.startSec ?? 0);
    const nextSec = Number(ep.chapters?.[idx + 1]?.startSec ?? Infinity);
    const active = isThis && curSec >= startSec && curSec < nextSec;
    btn.classList.toggle('is-current', active);
  });
}

function renderLobbyDeepOriginCard() {
  const host = document.getElementById('lobby-deep-host');
  if (!host) return;
  const ep = getActiveLobbyDeepEpisode();
  if (!ep) {
    host.innerHTML = '';
    return;
  }

  const rState = radioPlayer.getState?.() || {};
  const isThis = rState.activeTrackId === ep.id;
  const isPlaying = isThis && (rState.isPlaying || rState.remotePopupPlaying);
  const curSec = isThis ? Number(rState.currentTime || 0) : Number(rState.positions?.[ep.id] || 0);
  const isDone = Boolean(rState.completedIds?.has?.(ep.id));
  const durationMin = Math.max(1, Math.round(Number(ep.durationSec || 0) / 60));
  const segCount = (ep.transcript || []).filter((line) => !String(line).startsWith('【第 ')).length;
  const workShortName = ep.workRef?.shortName || ep.shortTitle || '原著';
  const workTopicId = ep.workRef?.topicId || 'mx-practice';
  const latestVol = Math.max(...DEEP_ORIGIN_EPISODES.map((item) => Number(item.vol || 1)));

  const switcherHtml =
    DEEP_ORIGIN_EPISODES.length > 1
      ? `
        <div class="pf-deep-switcher" role="tablist" aria-label="切换思想溯源长时深讲期次">
          ${[...DEEP_ORIGIN_EPISODES]
            .reverse()
            .map((item) => {
              const selected = item.id === ep.id;
              const itemPlaying = rState.activeTrackId === item.id && (rState.isPlaying || rState.remotePopupPlaying);
              const isLatest = Number(item.vol || 1) === latestVol;
              return `
                <button
                  type="button"
                  role="tab"
                  aria-selected="${selected ? 'true' : 'false'}"
                  class="pf-deep-tab ${selected ? 'is-active' : ''}"
                  data-deep-select="${escapeHtml(item.id)}"
                >
                  <span class="pf-deep-tab-vol tabular-nums">VOL.0${item.vol || 1}</span>
                  <span class="pf-deep-tab-name">${escapeHtml(item.workRef?.shortName || item.shortTitle || item.title)}</span>
                  <span class="pf-deep-tab-dur tabular-nums">${escapeHtml(item.durationLabel || '')}</span>
                  ${itemPlaying ? '<span class="pf-deep-tab-live">播放中</span>' : isLatest ? '<span class="pf-deep-tab-new">最新</span>' : ''}
                </button>
              `;
            })
            .join('')}
        </div>
      `
      : '';

  const chaptersHtml = (ep.chapters || [])
    .map((ch, idx) => {
      const nextStart = ep.chapters[idx + 1]?.startSec ?? Infinity;
      const isCur = isThis && curSec >= ch.startSec && curSec < nextStart;
      return `
        <button
          type="button"
          class="pf-deep-chapter-item ${isCur ? 'is-current' : ''}"
          data-deep-seek="${ch.startSec}"
          data-deep-track-id="${escapeHtml(ep.id)}"
          title="点击直跳第 ${ch.no} 章（${escapeHtml(ch.startLabel)}）"
        >
          <span class="pf-deep-ch-head">
            <span class="pf-deep-ch-no">0${ch.no}</span>
            <span class="pf-deep-ch-time tabular-nums">${escapeHtml(ch.startLabel)}</span>
          </span>
          <span class="pf-deep-ch-title">${escapeHtml(ch.title)}</span>
          <span class="pf-deep-ch-desc">${escapeHtml(ch.desc)}</span>
        </button>
      `;
    })
    .join('');

  const archiveHtml = deepOriginArchiveOpen
    ? `
      <div class="pf-deep-archive" id="pf-deep-archive-body">
        <div class="pf-deep-archive-block">
          <div class="pf-deep-archive-kicker">THREE SOURCES · 观点的三重历史源头</div>
          <div class="pf-deep-triad-grid">
            ${(ep.originTriad || [])
              .map(
                (item) => `
                  <div class="pf-deep-triad-card">
                    <span class="pf-deep-triad-tag">${escapeHtml(item.tag)}</span>
                    <h4 class="pf-deep-triad-title">${escapeHtml(item.title)}</h4>
                    <p class="pf-deep-triad-detail">${escapeHtml(item.detail)}</p>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>

        <div class="pf-deep-archive-block">
          <div class="pf-deep-archive-kicker">${escapeHtml(ep.quotesHeading || `CANONICAL QUOTES · ${workShortName}定本原话摘录（逐字核对）`)}</div>
          <div class="pf-deep-quotes-grid">
            ${(ep.keyQuotes || [])
              .map(
                (q) => `
                  <blockquote class="pf-deep-quote-card">
                    <div class="pf-deep-quote-label">${escapeHtml(q.label)}</div>
                    <p class="pf-deep-quote-text">“${escapeHtml(q.text)}”</p>
                    <footer class="pf-deep-quote-src">${escapeHtml(q.locator)}</footer>
                  </blockquote>
                `
              )
              .join('')}
          </div>
        </div>

        <div class="pf-deep-archive-block">
          <div class="pf-deep-archive-kicker">${escapeHtml(ep.rulersHeading || 'PRACTICE FRAMEWORK · 留在身边的当代分析标尺')}</div>
          <div class="pf-deep-rulers-grid">
            ${(ep.practiceRulers || [])
              .map(
                (r) => `
                  <div class="pf-deep-ruler-card">
                    <strong class="pf-deep-ruler-name">${escapeHtml(r.name)}</strong>
                    <p class="pf-deep-ruler-focus">${escapeHtml(r.focus)}</p>
                  </div>
                `
              )
              .join('')}
          </div>
          <p class="pf-deep-source-footnote">${escapeHtml(ep.workRef?.firstPublicNote || '')}</p>
        </div>
      </div>
    `
    : '';

  host.innerHTML = `
    <article class="pf-deep-card">
      ${switcherHtml}
      <div class="pf-deep-top">
        <div class="pf-deep-meta">
          <span class="qf-channel-pill is-deep">思想溯源 · 长时深讲 VOL.0${ep.vol || 1}</span>
          <span class="af-badge af-badge-mono tabular-nums">${escapeHtml(ep.durationLabel || '37:59')} · 全站永久免费</span>
          <span class="af-badge">${escapeHtml(ep.speakerLabel || '主播云希 · 沉稳深讲')}</span>
          ${isDone ? '<span class="af-badge af-badge-accent">✓ 已听完</span>' : ''}
        </div>
        <h2 class="pf-deep-title">${escapeHtml(ep.title)}</h2>
        <p class="pf-deep-desc">${escapeHtml(ep.summary)}</p>

        <div class="pf-deep-actions">
          <button type="button" class="af-btn af-btn-primary af-btn-sm" data-deep-play="${escapeHtml(ep.id)}">
            ${isPlaying ? '⏸ 暂停长时深讲' : curSec > 5 && !isDone ? '▶ 继续收听长时深讲' : `▶ 立即收听（${durationMin} 分钟完整版）`}
          </button>
          <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-deep-float="${escapeHtml(ep.id)}" title="在独立跨站悬浮小窗中播放长时深讲">
            🪟 独立小窗伴听
          </button>
          <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-deep-open-drawer="${escapeHtml(ep.id)}">
            📖 在随身听查看 ${segCount} 段讲义
          </button>
          <button type="button" class="af-btn af-btn-ghost af-btn-sm" data-action="goto-topic" data-topic-id="${escapeHtml(workTopicId)}">
            对照${escapeHtml(workShortName)}原著 →
          </button>
        </div>
      </div>

      <div class="pf-deep-chapters-wrap">
        <div class="pf-deep-chapters-head">
          <span class="af-wb-label">CHAPTER TIMELINE · 六大章节 · 点击直跳</span>
          <button
            type="button"
            class="af-btn af-btn-ghost af-btn-xs pf-deep-archive-btn"
            data-deep-archive-toggle
            aria-expanded="${deepOriginArchiveOpen ? 'true' : 'false'}"
          >
            ${deepOriginArchiveOpen ? '▲ 收起思想溯源精读档案' : '▾ 展开思想溯源精读档案（源头 · 原话 · 标尺）'}
          </button>
        </div>
        <div class="pf-deep-chapters-grid">${chaptersHtml}</div>
      </div>

      ${archiveHtml}
    </article>
  `;
}

function renderLobbyRadioQuickStart() {
  const host = document.getElementById('lobby-radio-host');
  if (!host) return;

  const rState = radioPlayer.getState();
  const completed = rState.completedIds;
  const baseCount = RADIO_TRACKS.length || 88;
  const colCount = ALBUM_RADIO_TRACKS.length || 72;
  const totalCount = baseCount + colCount;
  const volStats = getChannelStats('volumes', completed);
  const seasonCount = SEASON_ORDER.filter((s) => Boolean(ALBUMS_BY_SLUG[s])).length || 6;
  const seasonWord = seasonCount >= 6 ? '六季' : seasonCount >= 5 ? '五季' : seasonCount >= 4 ? '四季' : seasonCount >= 3 ? '三季' : seasonCount === 2 ? '双季' : '精研';
  const channels = [
    {
      id: 'maoxuan',
      cls: 'is-maoxuan',
      badge: '朱砂频道 · 36 讲',
      title: '《毛选》核心精讲随身听',
      desc: '精讲六大支柱 36 篇压舱名作的写作背景、主要矛盾与方法论骨架。',
      stats: getChannelStats('maoxuan', completed),
    },
    {
      id: 'notes',
      cls: 'is-notes',
      badge: '鎏金频道 · 24 讲',
      title: '毛主席读书批注深解',
      desc: '走进《资本论》《资治通鉴》《二十四史》《明史》《红楼梦》等 24 部典籍朱批现场。',
      stats: getChannelStats('notes', completed),
    },
    {
      id: 'volumes',
      cls: 'is-volumes',
      badge: `靛青频道 · ${volStats.count || 16} 讲`,
      title: '卷册全景与诗词导听',
      desc: `6 讲《毛选》一至四卷及早期/建国后文集全景导听 + ${Math.max(6, (volStats.count || 16) - 6)} 讲毛泽东经典诗词鉴赏。`,
      stats: volStats,
    },
    {
      id: 'praxis',
      cls: 'is-praxis',
      badge: '松柏频道 · 12 讲',
      title: '史脉串讲与案例工坊',
      desc: '6 座思想跃迁史碑 + 6 大历史案例工坊（解剖麻雀、弹钢琴、持久战配置等）。',
      stats: getChannelStats('praxis', completed),
    },
  ];

  host.innerHTML = `
    <div class="af-loop-head" style="margin-bottom:12px;">
      <div>
        <span class="af-wb-label">PRAXIS RADIO · 全站 ${totalCount} 讲（四频道 ${baseCount} 讲导听 + ${seasonWord} ${colCount} 讲专栏）</span>
        <h2 style="margin-top:3px;">通勤、散步、睡前闭眼听，支持跨站置顶悬浮连播</h2>
      </div>
      <div class="pf-lobby-radio-float-bar">
        <button type="button" class="af-btn af-btn-primary af-btn-xs" data-lobby-float="auto" title="开启桌面置顶悬浮随身听（支持 Document PiP / 画中画）">
          开启跨站悬浮随身听
        </button>
        <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-lobby-float="popup" title="打开独立悬浮小窗，切换其他网页或关闭主站仍不断播">
          独立悬浮小窗
        </button>
        <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-action="open-radio">
          展开全部 ${totalCount} 讲节目单 →
        </button>
      </div>
    </div>

    <div class="pf-radio-quick-grid is-four-col">
      ${channels
        .map((ch) => {
          const isChPlaying = rState.isPlaying && rState.activeTrack?.channel === ch.id;
          return `
            <article class="pf-radio-quick-card ${ch.cls}">
              <div>
                <div class="pf-radio-quick-head">
                  <span class="qf-channel-pill ${ch.cls}">${escapeHtml(ch.badge)}</span>
                  <span class="af-badge af-badge-mono tabular-nums">已听 ${ch.stats.listenedCount}/${ch.stats.count || 12} · 约 ${ch.stats.totalApproxMin || 22} 分钟</span>
                </div>
                <h3 class="pf-radio-quick-title">${escapeHtml(ch.title)}</h3>
                <p class="pf-radio-quick-desc">${escapeHtml(ch.desc)}</p>
              </div>
              <div class="pf-radio-quick-foot">
                <button type="button" class="qf-listen-btn ${ch.cls}${isChPlaying ? ' is-playing' : ''}" data-lobby-play-channel="${ch.id}">
                  ${isChPlaying ? '⏸ 正在连播' : '▶ 一键连播'}
                </button>
                <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-lobby-open-channel="${ch.id}">查看节目单</button>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderLobbyColumnGuideCard() {
  const host = document.getElementById('lobby-column-host');
  if (!host) return;
  const rState = radioPlayer.getState?.() || {};
  const hasColViewPromo = typeof appState.views.column?.getPromoFree === 'function';
  const hasColViewUnlocked = typeof appState.views.column?.getUnlocked === 'function';
  const seasonStatuses = SEASON_ORDER.map((slug) => {
    const entRec = rState.albumEntitlements?.[slug];
    return {
      slug,
      spec: getSeasonBrief(slug),
      promoFree: hasColViewPromo
        ? Boolean(appState.views.column.getPromoFree(slug))
        : Boolean(entRec ? entRec.promoFree : rState.albumPromoFree),
      unlocked: hasColViewUnlocked
        ? Boolean(appState.views.column.getUnlocked(slug))
        : Boolean(entRec ? entRec.unlocked : rState.albumUnlocked),
      epCount: getEpisodesForSeason(slug).length || 12,
    };
  });
  const allPromoFree = seasonStatuses.length > 0 && seasonStatuses.every((s) => s.promoFree);
  const promoFreeSeasons = seasonStatuses.filter((s) => s.promoFree);
  const paidSeasons = seasonStatuses.filter((s) => !s.promoFree);
  const mixedPromo = promoFreeSeasons.length > 0 && paidSeasons.length > 0;
  const isAdminFree = adminConsole.isEffectiveAdminAccess();
  const promoFree = allPromoFree;
  const unlocked = isAdminFree || allPromoFree || (seasonStatuses.length > 0 && seasonStatuses.every((s) => s.unlocked));
  const freeSeasonRangeLabel = promoFreeSeasons.length >= 2
    ? `${promoFreeSeasons[0].spec.code}–${promoFreeSeasons[promoFreeSeasons.length - 1].spec.code}`
    : promoFreeSeasons.map((s) => s.spec.code).join(' / ');
  const paidSeasonCodesLabel = paidSeasons.map((s) => s.spec.code).join(' / ');
  const totalColEps = seasonStatuses.reduce((sum, s) => sum + s.epCount, 0);
  const leadSlug = DEFAULT_COLUMN_SLUG;
  const leadSpec = getSeasonBrief(leadSlug);
  const leadEps = getEpisodesForSeason(leadSlug);
  const leadFirstEp = leadEps.find((e) => e.free && e.audioReady !== false) || leadEps[0] || null;
  const allBundle = albumsMod.ALL_SEASONS_BUNDLE || albumsMod.QUAD_SEASON_BUNDLE || {
    priceDisplay: '¥37.9',
    originalPriceDisplay: '¥179.4',
    marketingCopy: '解锁 36 讲付费精研（折合 ¥1.05/付费讲）＋ 36 讲永久免费',
  };

  host.innerHTML = `
    <article class="pf-column-lobby-card">
      <div class="pf-column-lobby-left">
        <div class="pf-column-lobby-meta">
          <span class="pf-column-seal-tag">六季精研专栏 · ${totalColEps} 讲</span>
          <span class="af-badge af-badge-emerald">${
            allPromoFree
              ? '创刊限时全免 · 奇数讲永久免费'
              : mixedPromo
                ? `${escapeHtml(freeSeasonRangeLabel)} 限时全免 · ${escapeHtml(paidSeasonCodesLabel)} 早鸟上线`
                : '36 讲奇数讲永久免费完整听'
          }</span>
          <span class="af-badge af-badge-mono">S1 · S2 · S3 · S4 · S5 · S6 · 主播云希</span>
        </div>
        <h2 class="pf-column-lobby-title">六季精研书架：术·做事 × 势·看世 × 源·读法 × 限·条件 × 民·生活 × 心·破耗</h2>
        <p class="pf-column-lobby-desc">
          由微观「术·做事」（S1 破局者地图）、中观「势·看世」（S2 变局里的坐标）、治学「源·读法」（S3 书房的读法）、历史约束「限·条件」（S4 条件的重量）、普通人日常「民·生活」（S5 日子的实情），延展至精神内耗与认知破局「心·破耗」（S6 落地的静气）。每讲附可折叠辨析/落地破局三步卡、定本原据或史源说明与无判分对照，贯通读书批注馆、18 座历史脉络里程碑与 6 大实战工坊。
        </p>
        <div class="pf-column-lobby-seasons">
          ${seasonStatuses
            .map(
              ({ slug, spec, epCount }) => `
              <button type="button" class="pf-column-lobby-season-chip ${spec.chipCls}" data-jump-hash="#column/${escapeHtml(slug)}">
                <span>${escapeHtml(spec.code)} ${escapeHtml(spec.spineTag)}（${escapeHtml(spec.title)} · ${epCount}讲）</span>
              </button>
            `
            )
            .join('')}
        </div>
      </div>
      <div class="pf-column-lobby-right">
        ${
          isAdminFree
            ? `<span class="af-badge pf-col-admin-badge" style="font-size:12.5px;padding:4px 10px;">印 站长全免畅听 · 六季 ${totalColEps} 讲全开放</span>`
            : allPromoFree
              ? `
              <div class="pf-price-inline">
                <span class="pf-price-badge">创刊限时全免</span>
                <span class="pf-price-now" style="color:var(--af-emerald);">¥0</span>
                <span class="pf-price-orig">六季原价 ${escapeHtml(allBundle.originalPriceDisplay)}</span>
              </div>
            `
              : unlocked
                ? `<span class="af-badge af-badge-emerald" style="font-size:12.5px;padding:4px 10px;">✓ 已解锁六季精研专栏完整版</span>`
                : `
                <div class="pf-price-inline">
                  <span class="pf-price-badge">${mixedPromo ? `${escapeHtml(paidSeasonCodesLabel)} 早鸟 ¥9.9 / 六季通票` : '单季 ¥9.9 / 六季通票'}</span>
                  <span class="pf-price-now">${escapeHtml(allBundle.priceDisplay)}</span>
                  <span class="pf-price-orig">原价 ${escapeHtml(allBundle.originalPriceDisplay)}</span>
                </div>
                <div style="font-size:11.5px;color:var(--af-ink-3);text-align:right;">${
                  mixedPromo
                    ? `${escapeHtml(freeSeasonRangeLabel)} 创刊限时全免 · ${escapeHtml(paidSeasonCodesLabel)} 奇数讲永免、偶数讲早鸟 ¥9.9`
                    : escapeHtml(allBundle.marketingCopy || '解锁 36 讲付费精研（折合 ¥1.05/付费讲）＋ 36 讲永久免费')
                }</div>
              `
        }
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${
            leadFirstEp
              ? `<button type="button" class="af-btn af-btn-secondary af-btn-sm" data-jump-hash="#column/${escapeHtml(leadSlug)}/${escapeHtml(leadFirstEp.id)}">
                  ▶ 免费听 ${escapeHtml(leadSpec.code)} 第 ${String(leadFirstEp.ep).padStart(2, '0')} 讲
                </button>`
              : ''
          }
          <button type="button" class="af-btn af-btn-primary af-btn-sm" data-jump-hash="#column/${escapeHtml(leadSlug)}">
            ${allPromoFree ? '进入六季书架畅听 →' : unlocked ? '进入六季书架 →' : '浏览六季书架 →'}
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderLobbyRoutesAndFeaturedNotes() {
  const routesHost = document.getElementById('lobby-routes-host');
  if (routesHost) {
    routesHost.innerHTML = RECOMMENDED_ROUTES.map(
      (r) => `
      <button type="button" class="pf-route-item" data-jump-hash="${escapeHtml(r.hash)}">
        <div style="min-width:0;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;">
            <span class="af-badge af-badge-accent">${escapeHtml(r.badge)}</span>
            <span class="pf-route-title">${escapeHtml(r.title)}</span>
          </div>
          <div class="pf-route-sub">${escapeHtml(r.desc)}</div>
        </div>
        <span style="color:var(--af-accent);font-weight:700;flex-shrink:0;" aria-hidden="true">→</span>
      </button>
    `
    ).join('');
  }

  const notesHost = document.getElementById('lobby-notes-featured-host');
  if (notesHost) {
    const featuredIds = ['note-shilokov-dialectics', 'note-tongjian', 'note-paulsen-ethics', 'note-sunzi'];
    const featured = featuredIds
      .map((id) => READING_NOTES.find((n) => n.id === id))
      .filter(Boolean);
    const list = featured.length ? featured : READING_NOTES.slice(0, 4);

    notesHost.innerHTML = list
      .map((n) => {
        const firstAnno = Array.isArray(n.maoAnnotations) && n.maoAnnotations[0] ? n.maoAnnotations[0] : null;
        return `
          <button type="button" class="pf-featured-note-card" data-jump-hash="#notes/${escapeHtml(n.id)}">
            <div class="pf-featured-note-head">
              <span class="pf-featured-note-title">${escapeHtml(n.bookTitle)}</span>
              <span class="af-badge af-badge-gold">${escapeHtml(n.readingSpan || n.period || '读书批注')}</span>
            </div>
            <div class="pf-featured-note-quote">
              ${escapeHtml(firstAnno ? `「${firstAnno.quote}」` : n.summary)}
            </div>
          </button>
        `;
      })
      .join('');
  }
}

// ==================== GLOBAL TOPBAR & EDITORIAL INDICATORS ====================

function refreshGlobalIndicators() {
  const ch = getAiChannelState();
  for (const dotId of ['nav-ai-dot', 'mobile-nav-ai-dot']) {
    const aiDot = document.getElementById(dotId);
    if (aiDot) {
      aiDot.classList.toggle('ready', Boolean(ch.ready));
      aiDot.dataset.ready = String(Boolean(ch.ready));
      aiDot.title = ch.label || 'AI 通道状态';
    }
  }

  const accBtn = document.getElementById('btn-open-account');
  if (accBtn) {
    accBtn.classList.toggle('is-connected', Boolean(ch.ready));
  }

  const accLabel = document.getElementById('account-btn-label');
  if (accLabel) {
    if (ch.channel === 'sso') accLabel.textContent = ch.auth?.displayName || '从简已登录';
    else if (ch.channel === 'custom') accLabel.textContent = '兼容接口';
    else accLabel.textContent = '账号 / 模型';
  }

  if (appState.openDrawer === 'quotes') renderQuotesDrawer();
  if (appState.activeView === 'lobby') renderLobbyEditorialFlow();
}

// ==================== DRAWER 1: QUOTES & ANNOTATIONS QUICK-LOOKUP ====================

function renderQuotesDrawer() {
  const summaryHost = document.getElementById('drawer-progress-summary');
  const listHost = document.getElementById('quote-list-host');
  if (!summaryHost || !listHost) return;

  summaryHost.innerHTML = `
    <div class="af-progress-card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <strong style="font-size:13.5px;color:var(--af-ink);">典籍与朱批总目速查</strong>
        <span class="af-badge af-badge-mono tabular-nums">${(WORKS_ARCHIVE || []).length} 篇著作全目 · ${TOPICS.length} 篇名篇 · ${READING_NOTES.length} 部朱批</span>
      </div>
    </div>
  `;

  const q = appState.quoteQuery.trim().toLowerCase();
  const colMap = new Map((WORK_COLLECTIONS || []).map((c) => [c.id, c]));

  // Combine 36 TOPICS quotes + 24 READING_NOTES red-ink annotations + 210 WORKS_ARCHIVE
  const coreEntries = [];
  for (const t of TOPICS) {
    const pillar = pillarMap.get(t.pillarId);
    coreEntries.push({
      type: 'topic',
      id: t.id,
      hash: `#curriculum/${t.id}`,
      badge: pillar?.shortName || '《毛选》',
      badgeCls: 'af-badge-accent',
      title: `${t.title}${t.year ? `（${t.year}）` : ''}`,
      quoteText: t.quote?.text || t.oneLiner || '',
      source: t.quote?.source || t.volume || '',
      searchHaystack: `${t.title} ${t.subtitle || ''} ${t.oneLiner || ''} ${t.quote?.text || ''} ${pillar?.name || ''}`.toLowerCase(),
    });
  }
  for (const n of READING_NOTES) {
    const cat = noteCatMap.get(n.categoryId);
    const firstAnno = Array.isArray(n.maoAnnotations) && n.maoAnnotations[0] ? n.maoAnnotations[0] : null;
    coreEntries.push({
      type: 'note',
      id: n.id,
      hash: `#notes/${n.id}`,
      badge: `朱批 · ${cat?.label || '读书笔记'}`,
      badgeCls: 'af-badge-gold',
      title: n.bookTitle,
      quoteText: firstAnno?.quote || n.summary || '',
      source: firstAnno?.context || n.readingSpan || '',
      searchHaystack: `${n.bookTitle} ${n.author || ''} ${n.summary || ''} ${(n.maoAnnotations || []).map((a) => `${a.quote} ${a.context}`).join(' ')} ${cat?.label || ''}`.toLowerCase(),
    });
  }

  const archiveEntries = [];
  for (const w of WORKS_ARCHIVE || []) {
    if (w.topicId) continue; // already represented in coreEntries
    const col = colMap.get(w.collectionId);
    const pillar = pillarMap.get(w.pillarId);
    archiveEntries.push({
      type: 'archive',
      id: w.id,
      hash: `#curriculum/archive/${w.id}`,
      badge: col?.shortTitle || col?.title || '著作全目',
      badgeCls: 'af-badge-mono',
      title: `${w.title}${w.year ? `（${w.year}）` : ''}`,
      quoteText: w.keyQuote || w.oneLiner || '',
      source: `${col?.title || ''} · ${w.date || w.year || ''}`,
      searchHaystack: `${w.title} ${w.year || ''} ${w.date || ''} ${w.oneLiner || ''} ${w.keyQuote || ''} ${w.deepInsight || ''} ${(w.tags || []).join(' ')} ${col?.title || ''} ${pillar?.name || ''}`.toLowerCase(),
    });
  }

  const allEntries = [...coreEntries, ...archiveEntries];
  const filtered = q ? allEntries.filter((item) => item.searchHaystack.includes(q)) : coreEntries;

  if (!filtered.length) {
    listHost.innerHTML = `<div class="af-empty" style="padding:20px;">未检索到匹配的典籍名句或朱批，请尝试更换关键词（如「实践」「矛盾」「通鉴」「调查」「沁园春」）。</div>`;
    return;
  }

  const displayList = q ? filtered.slice(0, 80) : filtered;
  const hintBanner = !q
    ? `<div style="font-size:12px;color:var(--af-ink-3);padding:4px 2px;">当前展示 ${TOPICS.length} 篇核心星图名句与 ${READING_NOTES.length} 部读书朱批；输入关键词可检索全部 ${(WORKS_ARCHIVE || []).length} 篇著作全目与诗词。</div>`
    : filtered.length > 80
      ? `<div style="font-size:12px;color:var(--af-ink-3);padding:4px 2px;">共匹配 ${filtered.length} 条结果，已展示前 80 条；请输入更精确关键词缩小范围。</div>`
      : '';

  listHost.innerHTML =
    hintBanner +
    displayList
      .map(
        (item) => `
        <article class="af-quote-drawer-item" data-quote-jump="${escapeHtml(item.hash)}">
          <div class="af-quote-drawer-head">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(item.title)}</span>
            <span class="af-badge ${item.badgeCls}">${escapeHtml(item.badge)}</span>
          </div>
          <div class="af-quote-drawer-body">“${escapeHtml(item.quoteText)}”</div>
          ${item.source ? `<div style="font-size:11.5px;color:var(--af-ink-3);text-align:right;">—— ${escapeHtml(item.source)}</div>` : ''}
        </article>
      `
      )
      .join('');
}

// ==================== DRAWER 2: ACCOUNT & MODEL INTERFACE ====================

function buildAccountSsoModelOptionsHtml(catalog, selectedId, extraSsoModels) {
  const defaultItem = catalog.find((p) => p.id === '') || { id: '', label: '平台默认（自动路由）', desc: '由从简平台自动分配' };
  let html = `
    <optgroup label="从简平台（自动路由）">
      <option value="" ${selectedId === '' ? 'selected' : ''}>${escapeHtml(defaultItem.label)}${defaultItem.desc ? ` · ${escapeHtml(defaultItem.desc)}` : ''}</option>
    </optgroup>
  `;

  const familyOrder = ['DeepSeek', 'GPT', 'Gemini', 'Kimi', '其他'];
  const buckets = new Map();
  for (const p of catalog) {
    if (!p || !p.id) continue;
    const fam = familyOrder.includes(p.family) ? p.family : '其他';
    if (!buckets.has(fam)) buckets.set(fam, []);
    buckets.get(fam).push(p);
  }

  for (const fam of familyOrder) {
    const items = buckets.get(fam);
    if (!items || !items.length) continue;
    const opts = items
      .map((p) => {
        const costTag = typeof p.costX === 'number' && Number.isFinite(p.costX) ? ` · x${p.costX}` : '';
        return `<option value="${escapeHtml(p.id)}" ${selectedId === p.id ? 'selected' : ''}>${escapeHtml(`${p.label}${costTag}`)}</option>`;
      })
      .join('');
    html += `<optgroup label="${escapeHtml(fam)}">${opts}</optgroup>`;
  }

  const extraOpts = (extraSsoModels || [])
    .map((id) => `<option value="${escapeHtml(id)}" ${selectedId === id ? 'selected' : ''}>${escapeHtml(id)} (自定义)</option>`)
    .join('');
  html += `<optgroup label="自定义模型">${extraOpts}<option value="__custom_input__">✏️ 自定义模型 ID…</option></optgroup>`;
  return html;
}

function renderAccountDrawer() {
  const host = document.getElementById('account-drawer-body');
  if (!host) return;

  const ch = getAiChannelState();
  const auth = ch.auth;
  const custom = ch.custom || getCustomAiConfig();
  const prefs = ch.prefs || getAiModelPrefs();
  const health = appState.backendHealth;
  const congjianUrl = buildCongjianUrl('account_drawer');

  const catalog = getPlatformModelCatalog();
  const catalogMeta = getPlatformModelCatalogMeta();
  const ssoPresetIds = new Set(catalog.map((p) => p.id));
  const extraSsoModels = (prefs.ssoCustomModels || []).filter((id) => id && !ssoPresetIds.has(id));
  const fetchedCustomModels = Array.isArray(prefs.customModels) ? prefs.customModels : [];
  const ssoOptionsHtml = buildAccountSsoModelOptionsHtml(catalog, prefs.ssoModel || '', extraSsoModels);

  host.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:16px;">
      <section class="af-account-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span class="af-wb-label">ACTIVE AI CHANNEL · 当前模型通道</span>
          <span class="af-status-pill ${ch.ready ? 'ready' : 'warn'}">
            <span class="af-dot" style="background:${ch.ready ? 'var(--af-emerald)' : 'var(--pf-gold)'};"></span>
            ${escapeHtml(ch.label)}
          </span>
        </div>

        <div style="font-size:13px;color:var(--af-ink-2);line-height:1.6;">
          ${
            ch.channel === 'sso'
              ? `当前使用从简账号 <strong style="color:var(--af-ink);">${escapeHtml(auth.displayName)}</strong> 授权通道（模型：<code>${escapeHtml(ch.activeModel)}</code>）。`
              : ch.channel === 'custom'
                ? `当前已激活自定义兼容接口（<code>${escapeHtml(custom.model || 'custom')}</code>）。`
                : '登录从简统一账号即可零配置使用 AI 研习台；也可直接填入任意 OpenAI 兼容 API。'
          }
        </div>

        ${
          auth.loggedIn && custom.configured
            ? `
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" class="af-btn ${ch.channel === 'sso' ? 'af-btn-primary' : 'af-btn-secondary'} af-btn-xs" data-acc-action="set-channel" data-channel="sso">
              ${ch.channel === 'sso' ? '✓ ' : ''}从简平台
            </button>
            <button type="button" class="af-btn ${ch.channel === 'custom' ? 'af-btn-primary' : 'af-btn-secondary'} af-btn-xs" data-acc-action="set-channel" data-channel="custom">
              ${ch.channel === 'custom' ? '✓ ' : ''}自定义兼容接口
            </button>
          </div>
        `
            : ''
        }

        <div class="af-form-group">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <label class="af-form-label" for="af-sso-model-select">从简平台指定模型</label>
            <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-acc-action="sync-platform-models">🔄 同步模型</button>
          </div>
          <select id="af-sso-model-select" class="af-model-select" data-acc-sso-model-select>${ssoOptionsHtml}</select>
          <div class="af-form-hint tabular-nums">已加载 ${catalogMeta.count} 款平台模型 · 来源：<code>${escapeHtml(catalogMeta.source)}</code></div>
          <div class="af-model-custom-row">
            <input type="text" class="af-input" placeholder="手动输入模型 ID，留空则恢复默认" value="${escapeHtml(prefs.ssoModel || '')}" data-acc-sso-model-input autocomplete="off" />
            <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-acc-action="save-sso-model">保存</button>
          </div>
        </div>

        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;">
          ${
            auth.loggedIn
              ? `<button type="button" class="af-btn af-btn-danger af-btn-sm" data-acc-action="sso-logout">退出从简账号</button>`
              : `<button type="button" class="af-btn af-btn-primary af-btn-sm" data-acc-action="sso-login">🔑 登录从简账号 (SSO)</button>`
          }
          <a class="af-btn af-btn-secondary af-btn-sm" href="${escapeHtml(congjianUrl)}" target="_blank" rel="noopener noreferrer">前往从简主站 ↗</a>
        </div>
      </section>

      <section class="af-account-card">
        <div>
          <span class="af-wb-label">COMPATIBLE API FALLBACK · 备选兼容接口</span>
          <p class="af-form-hint" style="margin:4px 0 0;">配置仅存储在浏览器本地 <code>localStorage</code>，不上传第三方。</p>
        </div>

        <form id="af-custom-ai-form" style="display:flex;flex-direction:column;gap:10px;">
          <div class="af-form-group">
            <label class="af-form-label" for="af-ai-baseurl">API Base URL</label>
            <input id="af-ai-baseurl" name="baseUrl" class="af-input" type="url" placeholder="https://api.openai.com/v1" value="${escapeHtml(custom.baseUrl || '')}" autocomplete="off" />
          </div>
          <div class="af-form-group">
            <label class="af-form-label" for="af-ai-key">API Key</label>
            <input id="af-ai-key" name="apiKey" class="af-input" type="password" placeholder="sk-..." value="${escapeHtml(custom.apiKey || '')}" autocomplete="off" />
          </div>
          <div class="af-form-group">
            <label class="af-form-label" for="af-ai-model">模型名称 (Model)</label>
            <input id="af-ai-model" name="model" class="af-input" type="text" placeholder="gpt-4o-mini / deepseek-reasoner" value="${escapeHtml(custom.model || '')}" autocomplete="off" />
          </div>
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;">
            <button type="submit" class="af-btn af-btn-ink af-btn-sm">保存兼容接口</button>
            <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-acc-action="fetch-custom-models">🔄 拉取模型</button>
            <button type="button" class="af-btn af-btn-ghost af-btn-sm" data-acc-action="clear-custom-ai" ${!custom.configured ? 'disabled' : ''}>清空</button>
          </div>
        </form>

        ${
          fetchedCustomModels.length > 0
            ? `<div style="display:flex;flex-wrap:wrap;gap:5px;max-height:130px;overflow-y:auto;">
                ${fetchedCustomModels
                  .slice(0, 40)
                  .map((id) => `<button type="button" class="af-chip ${custom.model === id ? 'active' : ''}" data-acc-pick-custom-model="${escapeHtml(id)}">${escapeHtml(id)}</button>`)
                  .join('')}
              </div>`
            : ''
        }
      </section>

      <section class="af-account-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span class="af-wb-label">SQLITE CLOUD SYNC · 数据与备份</span>
          <span class="af-badge ${health.ok ? 'af-badge-emerald' : 'af-badge-amber'}">
            ${health.ok ? `SQLite 在线 · v${escapeHtml(health.version || '1.0')}` : health.checked ? '本地离线模式' : '探活中…'}
          </span>
        </div>
        ${
          health.ok && health.stats
            ? `<div class="tabular-nums" style="font-size:12px;color:var(--af-ink-2);display:flex;gap:12px;flex-wrap:wrap;">
                <span>档案：${Number(health.stats.users || 0)}</span>
                <span>笔记：${Number(health.stats.notes || 0)}</span>
                <span>随身听：${Math.min(RADIO_TRACKS.length || 88, Number(health.stats.radioTracks || 0))}/${RADIO_TRACKS.length || 88}</span>
                <span>六季专栏：${Number(health.stats.albumAudioCount || 0)}/${ALL_ALBUM_EPISODES.length || 72}</span>
              </div>`
            : `<p class="af-form-hint" style="margin:0;">研习进度、读书批注收藏、道场错题与笔记默认秒存本地，在线自动静默同步 SQLite。</p>`
        }
        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;">
          <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-acc-action="sync-cloud">☁️ 云端同步</button>
          <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-acc-action="export-backup">⬇️ 导出备份</button>
          <label class="af-btn af-btn-secondary af-btn-xs" style="cursor:pointer;">
            ⬆️ 导入备份
            <input type="file" accept="application/json,.json" data-acc-import-file style="display:none;" />
          </label>
        </div>
      </section>

      ${adminConsole.renderAccountSectionHtml()}
    </div>
  `;
}

// ==================== DRAWER LIFECYCLE ====================

function closeDrawers() {
  const backdrop = document.getElementById('drawer-backdrop');
  if (backdrop) {
    backdrop.classList.remove('open');
    backdrop.dataset.open = 'false';
    backdrop.setAttribute('aria-hidden', 'true');
  }
  for (const id of ['drawer-quotes', 'drawer-account', 'drawer-radio']) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('open');
      el.setAttribute('aria-hidden', 'true');
    }
  }
  document.body.classList.remove('af-drawer-lock');
  appState.openDrawer = null;
}

function openDrawer(drawerName) {
  closeDrawers();
  const backdrop = document.getElementById('drawer-backdrop');
  const map = { quotes: 'drawer-quotes', account: 'drawer-account', radio: 'drawer-radio' };
  const target = map[drawerName] ? document.getElementById(map[drawerName]) : null;
  if (!target) return;

  appState.openDrawer = drawerName;
  if (drawerName === 'quotes') {
    renderQuotesDrawer();
  } else if (drawerName === 'radio') {
    radioPlayer.renderDrawer();
  } else if (drawerName === 'account') {
    renderAccountDrawer();
    if (!getPlatformModelCatalogMeta().syncedInSession) {
      fetchPlatformModelCatalog()
        .then(() => {
          if (appState.openDrawer === 'account') renderAccountDrawer();
          window.dispatchEvent(new CustomEvent('praxisforge:authchange'));
        })
        .catch(() => {});
    }
  }

  if (backdrop) {
    backdrop.classList.add('open');
    backdrop.dataset.open = 'true';
    backdrop.setAttribute('aria-hidden', 'false');
  }
  target.classList.add('open');
  target.setAttribute('aria-hidden', 'false');
  document.body.classList.add('af-drawer-lock');
}

// ==================== ROUTING & CROSS-VIEW NAVIGATION ====================

function setHashSilently(hashStr) {
  const normalized = hashStr.startsWith('#') ? hashStr : `#${hashStr}`;
  if (location.hash !== normalized) {
    try {
      history.replaceState(null, '', normalized);
    } catch {
      location.hash = normalized;
    }
  }
}

function switchView(viewName, { hash = null, skipRefresh = false } = {}) {
  const target = VALID_VIEWS.includes(viewName) ? viewName : 'lobby';
  appState.activeView = target;

  for (const v of VALID_VIEWS) {
    const el = document.getElementById(`view-${v}`);
    if (el) el.classList.toggle('active', v === target);
  }

  const navHighlightTarget = target === 'history' || target === 'dojo' ? 'research' : target;
  let activeDesktopBtn = null;
  document.querySelectorAll('button.nav-btn[data-view]').forEach((btn) => {
    const active = btn.dataset.view === navHighlightTarget;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-current', active ? 'page' : 'false');
    if (active) activeDesktopBtn = btn;
  });

  if (
    activeDesktopBtn &&
    typeof window !== 'undefined' &&
    window.innerWidth > 768 &&
    window.innerWidth <= 1024 &&
    typeof activeDesktopBtn.scrollIntoView === 'function'
  ) {
    try {
      activeDesktopBtn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    } catch {
      activeDesktopBtn.scrollIntoView({ inline: 'center', block: 'nearest' });
    }
  }

  document.querySelectorAll('.pf-mobile-tab[data-view]').forEach((btn) => {
    const active = btn.dataset.view === navHighlightTarget;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-current', active ? 'page' : 'false');
  });

  if (hash !== false) {
    setHashSilently(typeof hash === 'string' && hash ? hash : `#${target}`);
  }

  if (target === 'lobby') {
    if (!appState.heroSandboxCleanup) {
      const sandboxHost = document.getElementById('hero-sandbox-host');
      if (sandboxHost) {
        appState.heroSandboxCleanup = mountHeroSandbox(sandboxHost, {
          onJumpTopic: (tid) => navigate(`#curriculum/${tid}`),
        });
      }
    }
    renderLobbyEditorialFlow();
    renderLobbyDeepOriginCard();
    renderLobbyRadioQuickStart();
    renderLobbyColumnGuideCard();
  } else if (!skipRefresh) {
    const ctrl = appState.views[target];
    if (ctrl && typeof ctrl.refresh === 'function') ctrl.refresh();
    else if (ctrl && typeof ctrl.render === 'function') ctrl.render();
  }

  window.scrollTo({ top: 0, behavior: 'auto' });
  trackEvent('view_switch', 'nav', target);
}

/**
 * Unified navigate(target, params) supporting BOTH hash strings (`#curriculum/mx-practice`)
 * and view names (`'curriculum', { topicId: 'mx-practice' }`).
 */
function navigate(target, params = {}) {
  if (typeof target === 'string' && target.startsWith('#')) {
    const clean = target.replace(/^#/, '').trim();
    const qIdx = clean.indexOf('?');
    const pathPart = qIdx >= 0 ? clean.slice(0, qIdx) : clean;
    const queryStr = qIdx >= 0 ? clean.slice(qIdx + 1) : '';
    const queryParams = new URLSearchParams(queryStr);
    const parts = pathPart.split('/').filter(Boolean);
    const [viewPart, sub1, sub2] = parts;
    if (CHANNEL_TO_COLUMN_SLUG[viewPart]) {
      const slug = CHANNEL_TO_COLUMN_SLUG[viewPart];
      const epId = sub1 ? decodeURIComponent(sub1) : '';
      const targetHash = epId ? `#column/${slug}/${epId}` : `#column/${slug}`;
      switchView('column', { hash: targetHash, skipRefresh: true });
      if (typeof appState.views.column?.openAlbum === 'function') {
        appState.views.column.openAlbum(slug, epId);
      } else {
        appState.views.column?.openEpisode?.(epId);
      }
      return;
    }
    if (!VALID_VIEWS.includes(viewPart)) {
      switchView('lobby', { hash: '#lobby' });
      return;
    }
    if (viewPart === 'curriculum') {
      if (sub1 === 'archive') {
        const workId = sub2 ? decodeURIComponent(sub2) : '';
        switchView('curriculum', {
          hash: workId ? `#curriculum/archive/${encodeURIComponent(workId)}` : '#curriculum/archive',
          skipRefresh: true,
        });
        appState.views.curriculum?.openArchive?.(workId);
      } else {
        switchView('curriculum', { hash: sub1 ? `#curriculum/${sub1}` : '#curriculum', skipRefresh: Boolean(sub1) });
        if (sub1) appState.views.curriculum?.openTopic?.(decodeURIComponent(sub1));
      }
      return;
    }
    if (viewPart === 'notes') {
      const focusParam = queryParams.get('focus') || '';
      const noteId = focusParam || (sub1 ? decodeURIComponent(sub1) : '');
      const targetHash = focusParam
        ? `#notes?focus=${encodeURIComponent(focusParam)}`
        : noteId
          ? `#notes/${encodeURIComponent(noteId)}`
          : '#notes';
      switchView('notes', { hash: targetHash, skipRefresh: Boolean(noteId) });
      if (noteId) appState.views.notes?.openNote?.(noteId, { highlight: true });
      return;
    }
    if (viewPart === 'history') {
      const focusParam = queryParams.get('focus') || '';
      if (sub1 === 'workshop' || sub1 === 'workshops') {
        const wid = sub2 ? decodeURIComponent(sub2) : '';
        switchView('history', { hash: wid ? `#history/workshop/${wid}` : '#history/workshop', skipRefresh: true });
        appState.views.history?.setSubTab?.('workshops');
        if (wid) appState.views.history?.openWorkshop?.(wid);
      } else if (focusParam) {
        switchView('history', { hash: `#history?focus=${encodeURIComponent(focusParam)}`, skipRefresh: true });
        appState.views.history?.openMilestone?.(focusParam, { highlight: true });
      } else {
        switchView('history', { hash: '#history', skipRefresh: true });
        appState.views.history?.setSubTab?.('history');
        appState.views.history?.refresh?.();
      }
      return;
    }
    if (viewPart === 'dojo') {
      switchView('dojo', { hash: sub1 ? `#dojo/${sub1}` : '#dojo', skipRefresh: Boolean(sub1) });
      if (sub1) appState.views.dojo?.startTopic?.(decodeURIComponent(sub1));
      return;
    }
    if (viewPart === 'research') {
      switchView('research', { hash: '#research', skipRefresh: Boolean(params && (params.prompt || params.mode)) });
      if (params && (params.prompt || params.mode || params.topicId || params.noteId)) {
        appState.views.research?.openWithPrompt?.(params);
      }
      return;
    }
    if (viewPart === 'column') {
      let slug = sub1 ? decodeURIComponent(sub1) : DEFAULT_COLUMN_SLUG;
      let epId = sub2 ? decodeURIComponent(sub2) : '';
      if (slug && !SEASON_ORDER.includes(slug) && !ALBUMS_BY_SLUG[slug] && ALBUM_EPISODES_BY_ID[slug]) {
        epId = slug;
        slug = ALBUM_EPISODES_BY_ID[slug].albumSlug;
      }
      if (!SEASON_ORDER.includes(slug) && !ALBUMS_BY_SLUG[slug]) slug = DEFAULT_COLUMN_SLUG;
      const targetHash = epId ? `#column/${slug}/${epId}` : `#column/${slug}`;
      switchView('column', { hash: targetHash, skipRefresh: true });
      if (typeof appState.views.column?.openAlbum === 'function') {
        appState.views.column.openAlbum(slug, epId);
      } else {
        appState.views.column?.openEpisode?.(epId);
      }
      return;
    }
    switchView(viewPart, { hash: `#${clean}` });
    return;
  }

  // Object/viewName form
  const viewName = VALID_VIEWS.includes(target) ? target : 'lobby';
  if (viewName === 'curriculum' && params?.archiveWorkId !== undefined) {
    navigate(params.archiveWorkId ? `#curriculum/archive/${encodeURIComponent(params.archiveWorkId)}` : '#curriculum/archive');
  } else if (viewName === 'curriculum' && params?.topicId) {
    navigate(`#curriculum/${params.topicId}`);
  } else if (viewName === 'notes' && params?.noteId) {
    navigate(`#notes/${params.noteId}`);
  } else if (viewName === 'history' && (params?.workshopId || params?.subTab === 'workshops')) {
    navigate(params?.workshopId ? `#history/workshop/${params.workshopId}` : '#history/workshop');
  } else if (viewName === 'dojo' && params?.topicId) {
    navigate(`#dojo/${params.topicId}`);
  } else if (viewName === 'research') {
    switchView('research', { hash: '#research', skipRefresh: Boolean(params && (params.prompt || params.mode)) });
    if (params && (params.prompt || params.mode || params.topicId || params.noteId)) {
      appState.views.research?.openWithPrompt?.(params);
    }
  } else {
    switchView(viewName);
  }
}

const nav = {
  navigate,
  openTopic: (id) => navigate(`#curriculum/${id}`),
  openNote: (id) => navigate(`#notes/${id}`),
  openWorkshop: (id = '') => navigate(id ? `#history/workshop/${id}` : '#history/workshop'),
  openDojo: (topicId = '') => navigate(topicId ? `#dojo/${topicId}` : '#dojo'),
  openResearch: (opts = {}) => navigate('research', opts),
  openDrawer,
  closeDrawers,
  toast,
};

function applyHashRoute({ isInitial = false } = {}) {
  const rawHash = location.hash.trim();
  if (!rawHash || rawHash === '#' || rawHash === '#lobby') {
    if (isInitial || appState.activeView !== 'lobby') {
      switchView('lobby', { hash: false });
    }
    return;
  }
  navigate(rawHash);
}

// ==================== GLOBAL EVENT WIRING ====================

function wireGlobalEvents() {
  document.querySelectorAll('button.nav-btn[data-view], .pf-mobile-tab[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(`#${btn.dataset.view}`));
  });

  // Mobile Lobby Collapsible Sandbox Panel
  const mobileSandboxBtn = document.getElementById('btn-mobile-sandbox-toggle');
  const mobileSandboxWrap = document.getElementById('pf-hero-sandbox-wrap');
  if (mobileSandboxBtn && mobileSandboxWrap) {
    mobileSandboxBtn.addEventListener('click', () => {
      const next = mobileSandboxWrap.dataset.mobileExpanded !== 'true';
      mobileSandboxWrap.dataset.mobileExpanded = String(next);
      mobileSandboxBtn.setAttribute('aria-expanded', String(next));
      const lbl = mobileSandboxBtn.querySelector('[data-toggle-label]');
      if (lbl) lbl.textContent = next ? '收起推演 ▴' : '展开推演 ▾';
      if (next) {
        requestAnimationFrame(() => {
          window.dispatchEvent(new Event('resize'));
          window.dispatchEvent(
            new CustomEvent('praxisforge:themechange', {
              detail: { theme: document.documentElement.dataset.theme || 'light' },
            })
          );
        });
      }
    });
  }

  // Mobile Lobby Collapsible More Threads & Tools Panel
  const mobileMoreBtn = document.getElementById('btn-mobile-more-toggle');
  const mobileMoreWrap = document.getElementById('pf-lobby-more-wrap');
  if (mobileMoreBtn && mobileMoreWrap) {
    mobileMoreBtn.addEventListener('click', () => {
      const next = mobileMoreWrap.dataset.mobileExpanded !== 'true';
      mobileMoreWrap.dataset.mobileExpanded = String(next);
      mobileMoreBtn.setAttribute('aria-expanded', String(next));
      const lbl = mobileMoreBtn.querySelector('[data-toggle-label]');
      if (lbl) lbl.textContent = next ? '收起更多 ▴' : '展开更多 ▾';
    });
  }

  document.getElementById('btn-open-radio')?.addEventListener('click', () => openDrawer('radio'));
  document.getElementById('btn-open-quotes')?.addEventListener('click', () => openDrawer('quotes'));
  document.getElementById('btn-open-account')?.addEventListener('click', () => openDrawer('account'));
  document.getElementById('drawer-backdrop')?.addEventListener('click', closeDrawers);

  document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
    btn.addEventListener('click', closeDrawers);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && appState.openDrawer) closeDrawers();
  });

  document.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-action]');
    if (actionBtn) {
      const act = actionBtn.dataset.action || '';
      if (act === 'open-radio') { openDrawer('radio'); return; }
      if (act === 'goto-workshop') { navigate('#history/workshop'); return; }
      if (act.startsWith('goto-')) {
        const v = act.slice(5);
        if (VALID_VIEWS.includes(v)) { navigate(`#${v}`); return; }
      }
    }

    const jumpHashEl = e.target.closest('[data-jump-hash]');
    if (jumpHashEl) {
      navigate(jumpHashEl.dataset.jumpHash);
      return;
    }

    const lobbyFloatBtn = e.target.closest('[data-lobby-float]');
    if (lobbyFloatBtn) {
      const mode = lobbyFloatBtn.dataset.lobbyFloat;
      if (typeof radioPlayer.openFloatingPlayer === 'function') {
        radioPlayer.openFloatingPlayer(mode === 'auto' ? undefined : mode);
      } else {
        openDrawer('radio');
      }
      return;
    }

    const lobbyPlayCh = e.target.closest('[data-lobby-play-channel]');
    if (lobbyPlayCh) {
      radioPlayer.playChannel(lobbyPlayCh.dataset.lobbyPlayChannel);
      return;
    }

    const lobbyOpenCh = e.target.closest('[data-lobby-open-channel]');
    if (lobbyOpenCh) {
      radioPlayer.openRadioDrawer(lobbyOpenCh.dataset.lobbyOpenChannel);
      return;
    }

    const deepSelectBtn = e.target.closest('[data-deep-select]');
    if (deepSelectBtn) {
      const nextId = deepSelectBtn.dataset.deepSelect;
      if (nextId && nextId !== activeLobbyDeepId) {
        activeLobbyDeepId = nextId;
        renderLobbyDeepOriginCard();
      }
      return;
    }

    const deepPlayBtn = e.target.closest('[data-deep-play]');
    if (deepPlayBtn) {
      const tid = deepPlayBtn.dataset.deepPlay;
      if (tid) radioPlayer.toggleTrack?.(tid, { channel: 'deep' });
      return;
    }

    const deepSeekBtn = e.target.closest('[data-deep-seek]');
    if (deepSeekBtn) {
      const tid = deepSeekBtn.dataset.deepTrackId || getActiveLobbyDeepEpisode()?.id;
      const sec = Math.max(0, Number(deepSeekBtn.dataset.deepSeek) || 0);
      if (tid) {
        radioPlayer.playTrack?.(tid, { channel: 'deep', resumeFromSec: sec, openBar: true });
      }
      return;
    }

    const deepFloatBtn = e.target.closest('[data-deep-float]');
    if (deepFloatBtn) {
      const tid = deepFloatBtn.dataset.deepFloat;
      if (tid) {
        const rState = radioPlayer.getState?.() || {};
        if (rState.activeTrackId !== tid) {
          radioPlayer.playTrack?.(tid, { channel: 'deep', openBar: true });
        }
        radioPlayer.openPopupPlayer?.();
      }
      return;
    }

    const deepDrawerBtn = e.target.closest('[data-deep-open-drawer]');
    if (deepDrawerBtn) {
      const rawAttr = deepDrawerBtn.dataset.deepOpenDrawer;
      const tid = rawAttr && rawAttr !== 'deep' ? rawAttr : getActiveLobbyDeepEpisode()?.id;
      if (tid && radioPlayer.getState?.().activeTrackId !== tid) {
        radioPlayer.playTrack?.(tid, { channel: 'deep', openBar: true });
      }
      openDrawer('radio', { channel: 'deep' });
      return;
    }

    if (e.target.closest('[data-deep-archive-toggle]')) {
      deepOriginArchiveOpen = !deepOriginArchiveOpen;
      renderLobbyDeepOriginCard();
      return;
    }

    const gotoTopicBtn = e.target.closest('[data-action="goto-topic"]');
    if (gotoTopicBtn && gotoTopicBtn.dataset.topicId) {
      navigate(`#curriculum/${gotoTopicBtn.dataset.topicId}`);
      return;
    }

    const lobbyPlayTrack = e.target.closest('[data-lobby-play-track]');
    if (lobbyPlayTrack) {
      const tid = lobbyPlayTrack.dataset.lobbyPlayTrack;
      if (tid) {
        if (typeof radioPlayer.toggleTrack === 'function') radioPlayer.toggleTrack(tid);
        else radioPlayer.playTrack?.(tid);
      }
      return;
    }

    if (e.target.closest('[data-lobby-resume-radio]')) {
      const rState = radioPlayer.getState?.() || {};
      if (rState.activeTrackId) {
        if (typeof radioPlayer.togglePlay === 'function') radioPlayer.togglePlay();
        else if (typeof radioPlayer.toggleTrack === 'function') radioPlayer.toggleTrack(rState.activeTrackId);
        else radioPlayer.playTrack?.(rState.activeTrackId);
      } else {
        radioPlayer.playChannel?.('maoxuan');
      }
      return;
    }

    const quoteJump = e.target.closest('[data-quote-jump]');
    if (quoteJump) {
      const h = quoteJump.dataset.quoteJump;
      closeDrawers();
      navigate(h);
    }
  });

  // Quotes search input
  document.getElementById('quote-search-input')?.addEventListener('input', (e) => {
    appState.quoteQuery = e.target.value || '';
    renderQuotesDrawer();
  });

  // Account drawer actions
  const accountBody = document.getElementById('account-drawer-body');
  if (accountBody) {
    accountBody.addEventListener('click', async (e) => {
      const pickChip = e.target.closest('[data-acc-pick-custom-model]');
      if (pickChip) {
        const pickedModel = String(pickChip.dataset.accPickCustomModel || '').trim();
        if (pickedModel) {
          const inp = document.getElementById('af-ai-model');
          if (inp) inp.value = pickedModel;
          const cur = getCustomAiConfig();
          if (cur.configured) {
            saveCustomAiConfig({ ...cur, model: pickedModel });
            refreshGlobalIndicators();
            renderAccountDrawer();
            window.dispatchEvent(new CustomEvent('praxisforge:authchange'));
            toast(`已选择兼容模型：${pickedModel}`, 'success');
          }
        }
        return;
      }

      const btn = e.target.closest('[data-acc-action]');
      if (!btn) return;
      const act = btn.dataset.accAction;

      if (act === 'sso-login') {
        await startSsoLogin('account_drawer', { onUnavailable: (m) => toast(m, 'warn') });
      } else if (act === 'sso-logout') {
        await logoutSso();
        await adminConsole.refreshSession({ silent: true });
        refreshGlobalIndicators();
        renderAccountDrawer();
        window.dispatchEvent(new CustomEvent('praxisforge:authchange'));
        toast('已退出从简账号登录。', 'info');
      } else if (act === 'open-admin-login') {
        adminConsole.openLoginModal();
      } else if (act === 'admin-sso-login') {
        await adminConsole.tryAutoRecognizeViaSso({ interactive: true, slot: 'account_drawer_admin' });
      } else if (act === 'open-admin-console') {
        adminConsole.openConsole('overview');
      } else if (act === 'toggle-admin-view-mode') {
        const nextMode = adminConsole.getViewMode() === 'admin' ? 'visitor' : 'admin';
        await adminConsole.setViewMode(nextMode);
      } else if (act === 'admin-logout') {
        await adminConsole.logout();
      } else if (act === 'set-channel') {
        saveAiModelPrefs({ preferredChannel: btn.dataset.channel === 'custom' ? 'custom' : 'sso' });
        refreshGlobalIndicators();
        renderAccountDrawer();
        window.dispatchEvent(new CustomEvent('praxisforge:authchange'));
        toast('已切换优先 AI 模型通道。', 'success');
      } else if (act === 'sync-platform-models') {
        btn.disabled = true;
        try {
          const res = await fetchPlatformModelCatalog({ force: true });
          const cnt = Array.isArray(res?.models) ? res.models.filter((m) => Boolean(m?.id)).length : 0;
          renderAccountDrawer();
          toast(`已同步 ${cnt} 款平台模型 (${res?.source || 'fallback'})`, 'success');
        } finally {
          if (btn.isConnected) btn.disabled = false;
        }
      } else if (act === 'save-sso-model') {
        const inp = accountBody.querySelector('[data-acc-sso-model-input]');
        const mid = String(inp?.value || '').trim();
        saveAiModelPrefs({ ssoModel: mid });
        refreshGlobalIndicators();
        renderAccountDrawer();
        toast(mid ? `已保存指定模型：${mid}` : '已恢复平台默认自动路由', 'success');
      } else if (act === 'fetch-custom-models') {
        const formEl = document.getElementById('af-custom-ai-form');
        if (formEl) {
          const fd = new FormData(formEl);
          const baseUrl = String(fd.get('baseUrl') || '').trim();
          const apiKey = String(fd.get('apiKey') || '').trim();
          const model = String(fd.get('model') || '').trim();
          if (baseUrl && apiKey) saveCustomAiConfig({ baseUrl, apiKey, model });
        }
        btn.disabled = true;
        try {
          const res = await fetchCustomApiModels();
          if (res.ok) { toast(`已拉取 ${res.models.length} 个可用模型！`, 'success'); renderAccountDrawer(); }
          else toast(res.error || '拉取失败', 'warn');
        } finally {
          if (btn.isConnected) btn.disabled = false;
        }
      } else if (act === 'clear-custom-ai') {
        clearCustomAiConfig();
        saveAiModelPrefs({ preferredChannel: 'auto', customModels: [] });
        refreshGlobalIndicators();
        renderAccountDrawer();
        window.dispatchEvent(new CustomEvent('praxisforge:authchange'));
        toast('已清空自定义接口配置。', 'info');
      } else if (act === 'sync-cloud') {
        const ok = await store.syncWithCloud();
        toast(ok ? '已同步至云端 SQLite。' : '当前为本地离线模式，数据已安全保存在本地。', ok ? 'success' : 'warn');
      } else if (act === 'export-backup') {
        const blob = new Blob([store.exportJson()], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `praxisforge-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        toast('已导出研习档案 JSON 备份。', 'success');
      }
    });

    accountBody.addEventListener('submit', (e) => {
      if (e.target.id !== 'af-custom-ai-form') return;
      e.preventDefault();
      const fd = new FormData(e.target);
      const baseUrl = String(fd.get('baseUrl') || '').trim();
      const apiKey = String(fd.get('apiKey') || '').trim();
      const model = String(fd.get('model') || '').trim();
      if (!baseUrl || !apiKey) { toast('请完整填写 API Base URL 与 API Key。', 'warn'); return; }
      saveCustomAiConfig({ baseUrl, apiKey, model });
      refreshGlobalIndicators();
      renderAccountDrawer();
      window.dispatchEvent(new CustomEvent('praxisforge:authchange'));
      toast('兼容接口已保存，可直接在 AI 研习台使用！', 'success');
    });

    accountBody.addEventListener('change', async (e) => {
      if (e.target.matches('[data-acc-sso-model-select]')) {
        const val = String(e.target.value || '').trim();
        if (val === '__custom_input__') {
          accountBody.querySelector('[data-acc-sso-model-input]')?.focus();
          return;
        }
        saveAiModelPrefs({ ssoModel: val });
        refreshGlobalIndicators();
        renderAccountDrawer();
        toast(val ? `已切换平台模型：${val}` : '已切换为平台默认模型', 'success');
        return;
      }
      if (!e.target.matches('[data-acc-import-file]')) return;
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const ok = store.importJson(await file.text());
        if (ok) {
          refreshGlobalIndicators();
          appState.views[appState.activeView]?.refresh?.();
          toast('备份已成功恢复！', 'success');
        } else {
          toast('备份文件格式无效。', 'error');
        }
      } catch {
        toast('读取备份失败。', 'error');
      } finally {
        e.target.value = '';
      }
    });
  }

  window.addEventListener('hashchange', () => applyHashRoute({ isInitial: false }));

  window.addEventListener('praxisforge:ask-coach', (ev) => {
    const d = ev?.detail || {};
    navigate('research', {
      mode: 'socratic',
      topicId: d.topicId || '',
      prompt: `我刚在方法论沙盒「${d.title || d.labId || ''}」中做了推演${d.simSnapshot?.prediction ? `（我关注了视角：${d.simSnapshot.prediction}）` : ''}，想请你一起聊聊背后的矛盾转化逻辑与适用边界。`,
    });
  });

  window.addEventListener('praxisforge:authchange', () => {
    refreshGlobalIndicators();
    if (appState.openDrawer === 'account') renderAccountDrawer();
    appState.views.research?.refresh?.();
    appState.views.column?.refresh?.();
  });

  window.addEventListener('praxisforge:album-entitlement', () => {
    renderLobbyColumnGuideCard();
    renderLobbyEditorialFlow();
  });
}

// ==================== BOOTSTRAP ====================

async function bootstrap() {
  initThemeController();
  wireGlobalEvents();

  // 1. Handle SSO OAuth callback (V2.12.1: server-side exchange may issue HttpOnly admin session or return unmatched sub)
  let ssoCallbackResult = null;
  try {
    const cb = await handleSsoCallback();
    ssoCallbackResult = cb;
    if (cb?.handled) {
      if (cb.ok) {
        const ch = getAiChannelState();
        if (cb.isAdmin) {
          toast(`欢迎回来，站长 ${ch.auth?.displayName || ''}！全站 160 讲已开启全免畅听。`, 'success');
        } else {
          toast(`欢迎回来，${ch.auth?.displayName || '从简用户'}！平台模型通道已就绪。`, 'success');
        }
      } else if (cb.error) {
        toast(cb.error, 'error');
      }
    }
  } catch {
    // never block startup
  }

  // 2. Initialize store
  try {
    await store.init();
  } catch {
    // fallback safely
  }

  // 3. Initialize persistent PraxisRadio engine (84 base + 24 dual-season column = 108)
  radioPlayer.init({ nav, navigate, toast, openDrawer, closeDrawers });
  const totalRadioCount = TOTAL_SITE_AUDIO_COUNT || ((RADIO_TRACKS.length || 84) + (ALL_ALBUM_EPISODES.length || 24));
  const syncRadioEntryIndicators = (rState) => {
    const btnRadio = document.getElementById('btn-open-radio');
    if (btnRadio) {
      btnRadio.classList.toggle('is-playing', Boolean(rState?.isPlaying));
      btnRadio.title =
        rState?.isPlaying && rState?.activeTrack
          ? `正在播放：${rState.activeTrack.title}（点击展开随身听）`
          : `打开求是随身听电台（全站 ${totalRadioCount} 讲 · 支持跨站悬浮播放）`;
    }
    const heroRadioBtn = document.getElementById('btn-hero-radio');
    if (heroRadioBtn) {
      heroRadioBtn.classList.toggle('is-playing', Boolean(rState?.isPlaying));
      const desktopSpan = heroRadioBtn.querySelector('.pf-hero-radio-desktop');
      const mobileSpan = heroRadioBtn.querySelector('.pf-hero-radio-mobile');
      if (desktopSpan) {
        desktopSpan.textContent =
          rState?.isPlaying && rState?.activeTrack
            ? `⏸ 正在收听 · ${rState.activeTrack.title}`
            : `求是随身听（${totalRadioCount} 讲 · 跨站悬浮）`;
      }
      if (mobileSpan) {
        mobileSpan.textContent =
          rState?.isPlaying && rState?.activeTrack
            ? '⏸ 正在收听'
            : `随身听 · ${totalRadioCount} 讲`;
      }
    }
    if (appState.activeView === 'lobby') {
      renderLobbyEditorialFlow();
      renderLobbyDeepOriginCard();
      renderLobbyRadioQuickStart();
    }
  };
  radioPlayer.subscribe((rState, reason) => {
    if (reason === 'time') {
      if (appState.activeView === 'lobby') syncLobbyDeepChapterHighlight(rState);
      return;
    }
    syncRadioEntryIndicators(rState);
  });
  syncRadioEntryIndicators(radioPlayer.getState());

  // 4. Initialize all sub-views with unified ctx per CONTRACTS.md
  const baseCtx = { store, toast, navigate, radioPlayer, openDrawer, closeDrawers, nav };
  const safeInit = (key, fn, elId) => {
    try {
      const el = document.getElementById(elId);
      if (el && typeof fn === 'function') {
        appState.views[key] = fn({ ...baseCtx, el, container: el });
      }
    } catch (err) {
      console.error(`[PraxisForge] Failed to init view ${key}:`, err);
    }
  };

  safeInit('curriculum', initCurriculumView, 'view-curriculum');
  safeInit('notes', initNotesView, 'view-notes');
  safeInit('history', initHistoryView, 'view-history');
  safeInit('dojo', initDojoView, 'view-dojo');
  safeInit('research', initResearchView, 'view-research');
  safeInit('column', initColumnView, 'view-column');

  // 4.5. Mount V2.12.1 Admin Console & zero-error session probe (GET /api/admin/session always HTTP 200)
  adminConsole.init({
    toast,
    openDrawer,
    closeDrawers,
    onStateChange: () => {
      if (appState.openDrawer === 'account') renderAccountDrawer();
      appState.views.column?.refresh?.();
      radioPlayer.syncAllAlbumsStatus?.({ broadcast: true });
      if (appState.activeView === 'lobby') {
        renderLobbyColumnGuideCard();
        renderLobbyEditorialFlow();
      }
    },
  });
  adminConsole.handlePostSsoBootstrap(ssoCallbackResult);

  // 5. Render Lobby components & Hero Sandbox
  renderLobbyEditorialFlow();
  renderLobbyDeepOriginCard();
  renderLobbySisterCard();
  renderLobbyRadioQuickStart();
  renderLobbyColumnGuideCard();
  renderLobbyRoutesAndFeaturedNotes();
  const heroSandboxHost = document.getElementById('hero-sandbox-host');
  if (heroSandboxHost) {
    appState.heroSandboxCleanup = mountHeroSandbox(heroSandboxHost, {
      onJumpTopic: (tid) => navigate(`#curriculum/${tid}`),
    });
  }

  // 6. Subscribe to store updates (zero radar rendering)
  store.subscribe(() => refreshGlobalIndicators());
  refreshGlobalIndicators();

  // 7. Resolve initial route (and handle payment return callback ?paid_return=1)
  const initialSearch = new URLSearchParams(window.location.search || '');
  if (initialSearch.get('paid_return') === '1' || initialSearch.get('orderNo')) {
    const returnHash = location.hash && location.hash.startsWith('#column')
      ? location.hash
      : `#column/${DEFAULT_COLUMN_SLUG}`;
    navigate(returnHash);
    appState.views.column?.handlePaidReturnIfPresent?.();
  } else {
    applyHashRoute({ isInitial: true });
  }

  // 8. Probe SQLite backend health asynchronously (no cloud radar fetch/render)
  probeBackendHealth()
    .then((res) => {
      appState.backendHealth = {
        ok: Boolean(res?.ok),
        checked: true,
        version: res?.version || '',
        stats: res?.stats || null,
      };
      if (appState.openDrawer === 'account') renderAccountDrawer();
    })
    .catch(() => {
      appState.backendHealth = { ok: false, checked: true, version: '', stats: null };
    });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
