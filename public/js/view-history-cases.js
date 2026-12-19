// 求是天枢 · PraxisForge — 思想史脉（18里程碑）与历史案例工坊（6大工坊）双视图 (V2.4: 全关开放、案例对照、零评测写入)
import { HISTORY_ERAS, HISTORY_MILESTONES, WORKSHOPS } from './data/history-cases-data.js';
import { TOPICS } from './data/curriculum-data.js';
import { READING_NOTES } from './data/reading-notes-data.js';
import { RADIO_BY_ID, RADIO_TRACKS } from './data/radio-manifest.js';
import {
  ALBUMS_BY_SLUG,
  getAlbumEpisodesForHistory,
  getAlbumEpisodesForWorkshop,
} from './data/albums-data.js';
import { mountLab, resolveLabModel } from './labs/praxis-labs.js';
import * as svgPanMod from './core/svg-pan-bar.js';
import * as radioMod from './core/radio-player.js';
import * as storeMod from './store.js';

const WS_PROGRESS_KEY = 'praxisforge_workshops_progress_v1';
const HISTORY_MOBILE_STYLE_ID = 'pf-history-mobile-css';

function injectHistoryMobileStyle() {
  if (typeof document === 'undefined' || document.getElementById(HISTORY_MOBILE_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = HISTORY_MOBILE_STYLE_ID;
  style.textContent = `
    @media (max-width: 768px) {
      #view-history .af-page {
        gap: 12px;
      }

      #view-history .af-page-head {
        gap: 8px;
      }

      #view-history .af-page-title {
        font-size: 20px;
        line-height: 1.24;
      }

      #view-history .af-page-sub {
        margin-top: 4px;
        font-size: 12.5px;
        line-height: 1.48;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      #view-history .af-seg-tabs {
        width: 100%;
      }

      #view-history .af-seg-tab {
        flex: 1 1 auto;
        justify-content: center;
        min-height: 40px;
        height: 40px;
        padding: 0 10px;
        font-size: 12.5px;
      }

      #view-history .qf-his-radio-banner {
        padding: 12px 13px;
        gap: 10px;
      }

      #view-history .qf-his-radio-title {
        font-size: 14px;
        overflow-wrap: anywhere;
      }

      #view-history .qf-his-radio-actions {
        width: 100%;
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
      }

      #view-history .qf-his-radio-actions .af-btn {
        flex: 1 1 auto;
        min-height: 40px;
      }

      #view-history .af-pills {
        width: 100%;
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        padding-bottom: 2px;
        gap: 6px;
        max-width: 100%;
      }

      #view-history .af-pills::-webkit-scrollbar {
        display: none;
      }

      #view-history .af-pill {
        flex-shrink: 0;
        min-height: 40px;
        height: 40px;
        padding: 0 12px;
        font-size: 12.5px;
      }

      #view-history .af-pan-btn {
        width: 36px;
        height: 36px;
      }

      #view-history .af-pan-fit-btn {
        height: 36px;
        padding: 0 11px;
      }

      #view-history .af-workbench,
      #view-history .af-card,
      #view-history .pf-milestone-card,
      #view-history .ws-stage-panel,
      #view-history .ws-feedback {
        min-width: 0;
        max-width: 100%;
        overflow-wrap: anywhere;
        word-break: break-word;
      }

      #view-history .af-badge {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      #view-history .pf-his-detail-grid,
      #view-history .pf-ws-rel-grid {
        grid-template-columns: 1fr !important;
        gap: 10px !important;
      }

      #view-history .ws-selector-grid {
        display: flex !important;
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        scroll-snap-type: x proximity;
        gap: 10px;
        padding-bottom: 4px;
        max-width: 100%;
      }

      #view-history .ws-selector-grid::-webkit-scrollbar {
        display: none;
      }

      #view-history .ws-card {
        flex: 0 0 242px;
        min-width: 242px;
        padding: 12px 13px;
        gap: 8px;
        scroll-snap-align: start;
      }

      #view-history .ws-card p {
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      #view-history .pf-ws-header-actions {
        align-items: flex-start !important;
        flex-direction: row !important;
        flex-wrap: wrap;
        width: 100%;
      }

      #view-history .ws-stepper {
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        max-width: 100%;
        padding-bottom: 2px;
      }

      #view-history .ws-stepper::-webkit-scrollbar {
        display: none;
      }

      #view-history .ws-step-pill {
        flex-shrink: 0;
        min-height: 40px;
        padding: 0 12px;
      }

      #view-history .ws-choice-btn {
        min-height: 44px;
        min-width: 0;
        max-width: 100%;
        overflow-wrap: anywhere;
        word-break: break-word;
      }

      #view-history .af-btn,
      #view-history .af-chip,
      #view-history .qf-listen-btn {
        min-height: 40px;
      }
    }
  `;
  document.head.appendChild(style);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMins(sec) {
  const s = Number(sec) || 120;
  return `约 ${Math.max(1, Math.round(s / 60))} 分钟`;
}

function loadWsProgress() {
  try {
    const raw = localStorage.getItem(WS_PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveWsProgress(map) {
  try {
    localStorage.setItem(WS_PROGRESS_KEY, JSON.stringify(map));
  } catch {}
}

export function initHistoryView(ctxOrRootEl, maybeNav) {
  const isEl = typeof HTMLElement !== 'undefined' && ctxOrRootEl instanceof HTMLElement;
  const ctx = isEl ? (maybeNav || {}) : (ctxOrRootEl || {});
  const rootEl = isEl ? ctxOrRootEl : (ctx.rootEl || document.getElementById('view-history'));

  const store = ctx.store || storeMod.store;
  const radioPlayer = ctx.radioPlayer || radioMod.radioPlayer;
  const toast = typeof ctx.toast === 'function' ? ctx.toast : () => {};
  const navigate = typeof ctx.navigate === 'function'
    ? ctx.navigate
    : (view, param) => {
        const hash = param ? `#${view}/${typeof param === 'string' ? param : (param.topicId || param.noteId || '')}` : `#${view}`;
        window.location.hash = hash;
      };

  const eraMap = new Map(HISTORY_ERAS.map((e) => [e.id, e]));
  const milestoneMap = new Map(HISTORY_MILESTONES.map((m) => [m.id, m]));
  const workshopMap = new Map(WORKSHOPS.map((w) => [w.id, w]));
  const topicMap = new Map(TOPICS.map((t) => [t.id, t]));
  const noteMap = new Map(READING_NOTES.map((n) => [n.id, n]));

  const histTracks = RADIO_TRACKS.filter((t) => t.id.startsWith('hist-'));
  const wsTracks = RADIO_TRACKS.filter((t) => t.id.startsWith('ws-'));

  const ui = {
    subTab: 'history', // 'history' | 'workshops'
    eraId: 'all',
    selectedMilestoneId: HISTORY_MILESTONES[0]?.id || '',
    focusedMilestoneId: '',
    selectedWorkshopId: WORKSHOPS[0]?.id || '',
    activeStageIdx: 0,
    wsProgress: loadWsProgress(), // { [wsId]: { [stageId]: { choiceId, viewed } } }
    revealedStages: new Set(), // stage IDs with open analysis (no prior selection required)
    mounted: false,
    panCleanup: null,
    labHandle: null,
    hisScrollLeft: 0,
    hisFitMode: false,
  };

  function cleanupPan() {
    if (typeof ui.panCleanup === 'function') {
      try { ui.panCleanup(); } catch {}
    }
    ui.panCleanup = null;
  }

  function cleanupLab() {
    if (ui.labHandle && typeof ui.labHandle.cleanup === 'function') {
      try { ui.labHandle.cleanup(); } catch {}
    }
    ui.labHandle = null;
  }

  function getMilestoneAudioId(m) {
    if (!m) return '';
    if (m.audioTrackId && RADIO_BY_ID[m.audioTrackId]) return m.audioTrackId;
    if (RADIO_BY_ID[m.id]) return m.id;
    return '';
  }

  function getFilteredMilestones() {
    if (ui.eraId === 'all') return HISTORY_MILESTONES;
    return HISTORY_MILESTONES.filter((m) => m.eraId === ui.eraId);
  }

  function renderPraxisRadioBannerHtml(kind) {
    const isWs = kind === 'workshops';
    const list = isWs ? wsTracks : histTracks;
    const rState = radioPlayer?.getState?.() || {};
    const totalCount = list.length || 6;
    const totalMins = Math.max(1, Math.round(list.reduce((s, t) => s + (Number(t.durationSec) || 120), 0) / 60));
    const listenedCount = list.filter((t) => rState.completedIds?.has?.(t.id)).length;
    const isPlayingList = Boolean(rState.isPlaying) && list.some((t) => t.id === rState.activeTrackId);

    return `
      <section class="qf-his-radio-banner" style="border-left:4px solid var(--af-emerald,#2D6A4F);" aria-label="${isWs ? '方法论工坊随身听' : '思想史脉随身听'}">
        <div class="qf-his-radio-left">
          <span class="qf-his-radio-icon" style="background:rgba(45,106,79,0.13);color:var(--af-emerald,#2D6A4F);" aria-hidden="true">🎧</span>
          <div style="min-width:0;">
            <h2 class="qf-his-radio-title">
              <span>${isWs ? `方法论实战工坊随身听 · ${totalCount} 讲连播` : `思想史脉转折坐标随身听 · ${totalCount} 讲连播`}</span>
              <span class="af-badge af-badge-mono tabular-nums">已听 ${listenedCount} / ${totalCount} 讲 · 约 ${totalMins} 分钟</span>
            </h2>
            <p class="qf-his-radio-sub">
              ${
                isPlayingList && rState.activeTrack
                  ? `正在收听：${escapeHtml(rState.activeTrack.title)} · 切页操作不断播`
                  : isWs
                    ? '剖析解剖麻雀、弹钢琴协调、持久战配置、群众路线与十大关系权衡的 6 讲实战推演'
                    : '从 1917 长沙求学、1927 井冈山、1937 延安、1941 整风、1949 西柏坡到 1956 社会主义建设'
              }
            </p>
          </div>
        </div>
        <div class="qf-his-radio-actions">
          <button type="button" class="af-btn af-btn-primary af-btn-sm" data-praxis-play-group="${isWs ? 'workshops' : 'history'}">
            ${isPlayingList ? '⏸ 暂停连播' : `▶ 连播本组 ${totalCount} 讲`}
          </button>
          <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-praxis-open-radio>
            打开电台节目单
          </button>
        </div>
      </section>
    `;
  }

  function renderTimelineSvg(filtered) {
    const W = 1200;
    const H = 310;
    const padL = 56;
    const padR = 56;
    const filteredIds = new Set(filtered.map((m) => m.id));
    const count = Math.max(1, HISTORY_MILESTONES.length);

    const pts = HISTORY_MILESTONES.map((m, idx) => {
      const frac = count > 1 ? idx / (count - 1) : 0.5;
      const x = padL + frac * (W - padL - padR);
      const wave = Math.sin(idx * 0.85) * 44;
      const y = 154 - wave;
      return { m, x, y, idx };
    });

    const pathD = pts
      .map((pt, i) => {
        if (i === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
        const prev = pts[i - 1];
        const cx1 = prev.x + (pt.x - prev.x) * 0.5;
        const cx2 = prev.x + (pt.x - prev.x) * 0.5;
        return `C ${cx1.toFixed(1)} ${prev.y.toFixed(1)}, ${cx2.toFixed(1)} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      })
      .join(' ');

    const nodesSvg = pts
      .map(({ m, x, y, idx }) => {
        const era = eraMap.get(m.eraId);
        const color = era?.color || '#9B2226';
        const isSel = m.id === ui.selectedMilestoneId;
        const dimmed = !filteredIds.has(m.id) && !isSel;
        const hasAudio = Boolean(getMilestoneAudioId(m));
        const above = idx % 2 === 0;
        const ty = above ? y - 24 : y + 26;
        const yy = above ? y - 12 : y + 38;
        const shortT = String(m.title || '').length > 7 ? `${String(m.title).slice(0, 7)}…` : String(m.title || '');
        return `
          <g class="af-starmap-node ${dimmed ? 'dimmed' : ''}" data-select-milestone="${escapeHtml(m.id)}" role="button" tabindex="0" aria-label="${escapeHtml(m.year)} ${escapeHtml(m.title)}">
            ${isSel ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="17" fill="rgba(155,34,38,0.14)" stroke="var(--af-accent,#9B2226)" stroke-width="1.5" stroke-dasharray="3 3" />` : ''}
            <circle class="node-core" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isSel ? 9.5 : 7}" fill="${isSel ? 'var(--af-accent,#9B2226)' : 'var(--af-surface,#FFFDF9)'}" stroke="${isSel ? 'var(--af-accent,#9B2226)' : color}" stroke-width="${isSel ? 3 : 2.3}" />
            ${hasAudio ? `<circle cx="${(x + 7).toFixed(1)}" cy="${(y - 7).toFixed(1)}" r="3.4" fill="var(--pf-gold,#A66A22)" stroke="var(--af-surface,#FFFDF9)" stroke-width="1.3" />` : ''}
            <text x="${x.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="${isSel ? '750' : '620'}" fill="var(--af-ink,#1C1917)" stroke="var(--af-surface,#FFFDF9)" stroke-width="3.2" paint-order="stroke">${escapeHtml(shortT)}</text>
            <text x="${x.toFixed(1)}" y="${yy.toFixed(1)}" text-anchor="middle" font-size="9" font-weight="600" fill="var(--af-ink-3,#7A6F64)">${escapeHtml(m.year || '')}</text>
          </g>
        `;
      })
      .join('');

    return `
      <div class="af-his-chart-wrap">
        <div class="af-starmap-head">
          <div style="font-size:13px;font-weight:700;color:var(--af-ink);">
            毛泽东思想演进史脉长卷（1917–1963 · ${HISTORY_MILESTONES.length} 座历史里程碑）
            <span style="font-weight:500;color:var(--af-ink-3);">· 金点标注 6 讲史脉随身听坐标</span>
          </div>
          <div class="af-starmap-legend">
            ${HISTORY_ERAS.map(
              (e) => `<span class="af-legend-item"><span class="af-dot" style="background:${escapeHtml(e.color || '#9B2226')};"></span>${escapeHtml(e.label)}</span>`
            ).join('')}
          </div>
        </div>
        <div class="af-pan-shell">
          <div class="af-his-scroll">
            <svg class="af-his-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="毛泽东思想历史脉络演进图">
              <defs>
                <linearGradient id="pf-his-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="var(--pf-gold, #A66A22)" />
                  <stop offset="50%" stop-color="var(--af-accent, #9B2226)" />
                  <stop offset="100%" stop-color="var(--af-emerald, #2D6A4F)" />
                </linearGradient>
              </defs>
              <line x1="32" y1="154" x2="${W - 32}" y2="154" stroke="var(--af-border)" stroke-width="1" stroke-dasharray="4 6" />
              <path d="${pathD}" fill="none" stroke="url(#pf-his-grad)" stroke-width="2.4" stroke-linecap="round" />
              <g>${nodesSvg}</g>
            </svg>
          </div>
        </div>
      </div>
    `;
  }

  function renderMilestoneArchiveHtml(m) {
    if (!m) return `<div class="af-empty">点击上方历史节点或下方里程碑卡片，查阅历史坐标详情。</div>`;
    const era = eraMap.get(m.eraId);
    const audioId = getMilestoneAudioId(m);
    const track = audioId ? RADIO_BY_ID[audioId] : null;
    const rState = radioPlayer?.getState?.() || {};
    const isPlaying = track && rState.activeTrackId === track.id && Boolean(rState.isPlaying);

    // Match keyWorks to TOPICS if possible (either ID or title substring)
    const linkedWorks = (m.keyWorks || []).map((kw) => {
      if (topicMap.has(kw)) return { topic: topicMap.get(kw), label: topicMap.get(kw).title };
      const found = TOPICS.find((t) => kw.includes(t.title) || t.title.includes(kw.replace(/[《》]/g, '')));
      return { topic: found || null, label: kw };
    });

    const idx = HISTORY_MILESTONES.findIndex((item) => item.id === m.id);
    const prevM = idx > 0 ? HISTORY_MILESTONES[idx - 1] : null;
    const nextM = idx >= 0 && idx < HISTORY_MILESTONES.length - 1 ? HISTORY_MILESTONES[idx + 1] : null;
    const linkedColEps = typeof getAlbumEpisodesForHistory === 'function' ? getAlbumEpisodesForHistory(m.id) : [];
    const isFocusedArch = ui.focusedMilestoneId === m.id;

    return `
      <section class="af-workbench ${isFocusedArch ? 'pf-his-focus-highlight' : ''}" id="pf-history-archive" aria-label="历史里程碑精解档案">
        <div class="af-wb-header">
          <div style="min-width:0;flex:1 1 360px;">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;">
              <span class="af-badge">
                <span class="af-dot" style="background:${escapeHtml(era?.color || '#9B2226')};"></span>
                <span>${escapeHtml(era?.label || m.eraId)} · ${escapeHtml(era?.range || '')}</span>
              </span>
              <span class="af-badge af-badge-mono af-badge-accent">${escapeHtml(m.year || '')}</span>
              ${m.location ? `<span class="af-badge">📍 ${escapeHtml(m.location)}</span>` : ''}
            </div>
            <h2 class="af-wb-title">${escapeHtml(m.title)}</h2>
          </div>
          ${
            track
              ? `<button type="button" class="qf-listen-btn${isPlaying ? ' is-playing' : ''}" data-praxis-listen="${escapeHtml(track.id)}">${isPlaying ? '⏸ 正在收听史脉串讲' : `🎧 听史脉串讲（${formatMins(track.durationSec)}）`}</button>`
              : ''
          }
        </div>

        <div class="pf-his-detail-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px;">
          <div class="af-card" style="border-left:3.5px solid var(--pf-indigo,#1D3557);">
            <div style="font-size:12px;font-weight:750;color:var(--pf-indigo,#1D3557);margin-bottom:5px;">【历史现场与关键转折】</div>
            <p style="margin:0;font-size:13.5px;line-height:1.72;color:var(--af-ink-2);">${escapeHtml(m.summary || '')}</p>
          </div>
          <div class="af-card" style="border-left:3.5px solid var(--af-accent,#9B2226);">
            <div style="font-size:12px;font-weight:750;color:var(--af-accent,#9B2226);margin-bottom:5px;">【方法论深解 · 思想史意义】</div>
            <p style="margin:0;font-size:13.5px;line-height:1.72;color:var(--af-ink-2);">${escapeHtml(m.significance || '')}</p>
          </div>
        </div>

        <div class="af-card" style="display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:12px;font-weight:750;color:var(--pf-gold,#A66A22);">📖 该时期代表文献与关联《毛选》名篇</div>
          <div class="af-chip-list">
            ${
              linkedWorks.length
                ? linkedWorks
                    .map((lw) =>
                      lw.topic
                        ? `<button type="button" class="af-chip" data-open-topic="${escapeHtml(lw.topic.id)}">✦ 《${escapeHtml(lw.topic.title)}》→</button>`
                        : `<span class="af-badge">${escapeHtml(lw.label)}</span>`
                    )
                    .join('')
                : '<span style="font-size:12px;color:var(--af-ink-3);">见同期实践文献</span>'
            }
          </div>
        </div>

        ${
          linkedColEps.length
            ? `
          <div class="af-card pf-his-s4-backlink-card" aria-label="关联第四季条件的重量精研讲次">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="pf-column-seal-tag">第四季《条件的重量》精研反链</span>
              <span style="font-size:12px;color:var(--af-ink-3);">从历史现场纵深进入硬约束条件精研讲次</span>
            </div>
            <div class="af-chip-list">
              ${linkedColEps
                .map((ep) => {
                  const slug = ep.albumSlug || 'weight-of-conditions';
                  const alb = ALBUMS_BY_SLUG?.[slug];
                  const sCode = `S${ep.season || alb?.season || 4}`;
                  const epNum = String(ep.ep || '').padStart(2, '0');
                  return `<button type="button" class="pf-col-funnel-pill is-workshop" data-jump-column="#column/${escapeHtml(slug)}/${escapeHtml(ep.id)}">⚖️ ${escapeHtml(sCode)} 第${epNum}讲 · ${escapeHtml(ep.title)} →</button>`;
                })
                .join('')}
            </div>
          </div>
        `
            : ''
        }

        <div class="af-wb-cta-bar">
          <div class="af-wb-cta-group">
            <button type="button" class="af-btn af-btn-primary" data-milestone-to-ai="${escapeHtml(m.id)}">
              🧠 携本历史转折进 AI 研习台
            </button>
            <button type="button" class="af-btn af-btn-secondary" data-switch-subtab="workshops">
              🧭 进入方法论实战工坊 →
            </button>
          </div>
          <div class="af-wb-cta-group">
            ${prevM ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-milestone="${escapeHtml(prevM.id)}">← ${escapeHtml(prevM.year)}</button>` : ''}
            ${nextM ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-milestone="${escapeHtml(nextM.id)}">${escapeHtml(nextM.year)} →</button>` : ''}
          </div>
        </div>
      </section>
    `;
  }

  function renderHistoryTabHtml() {
    const filtered = getFilteredMilestones();
    if (!milestoneMap.has(ui.selectedMilestoneId)) {
      ui.selectedMilestoneId = filtered[0]?.id || HISTORY_MILESTONES[0]?.id || '';
    }
    const rState = radioPlayer?.getState?.() || {};

    return `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div id="pf-his-radio-banner">${renderPraxisRadioBannerHtml('history')}</div>
        <div class="af-pills" aria-label="按六大历史时期筛选">
          <button type="button" class="af-pill ${ui.eraId === 'all' ? 'active' : ''}" data-era-filter="all">全部时期 (${HISTORY_MILESTONES.length})</button>
          ${HISTORY_ERAS.map((e) => {
            const cnt = HISTORY_MILESTONES.filter((m) => m.eraId === e.id).length;
            return `
              <button type="button" class="af-pill ${ui.eraId === e.id ? 'active' : ''}" data-era-filter="${escapeHtml(e.id)}">
                <span class="af-dot" style="background:${escapeHtml(e.color || '#9B2226')};"></span>
                <span>${escapeHtml(e.label)} (${cnt})</span>
              </button>
            `;
          }).join('')}
        </div>

        <div id="pf-his-svg-host">${renderTimelineSvg(filtered)}</div>
        <div id="pf-his-archive-host">${renderMilestoneArchiveHtml(milestoneMap.get(ui.selectedMilestoneId))}</div>

        <div>
          <div class="af-wb-label" style="margin-bottom:10px;">历史里程碑速览（${filtered.length} 座）</div>
          <div class="pf-timeline-grid">
            ${filtered
              .map((m) => {
                const era = eraMap.get(m.eraId);
                const isSel = m.id === ui.selectedMilestoneId;
                const audioId = getMilestoneAudioId(m);
                const isPlaying = audioId && rState.activeTrackId === audioId && Boolean(rState.isPlaying);
                return `
                  <article class="pf-milestone-card ${isSel ? 'selected' : ''}" style="cursor:pointer;border-color:${isSel ? 'var(--af-accent,#9B2226)' : ''};" data-select-milestone="${escapeHtml(m.id)}" tabindex="0">
                    <div>
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
                        <span class="pf-milestone-year">${escapeHtml(m.year || '')}</span>
                        <span style="font-size:11.5px;color:var(--af-ink-3);">${escapeHtml(m.location || '')}</span>
                      </div>
                      <h3 class="pf-milestone-title">${escapeHtml(m.title)}</h3>
                      <p style="margin:0;font-size:12.5px;color:var(--af-ink-2);line-height:1.58;">${escapeHtml(String(m.summary || '').slice(0, 72))}${String(m.summary || '').length > 72 ? '…' : ''}</p>
                    </div>
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                      <span style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:var(--af-ink-3);">
                        <span class="af-dot" style="background:${escapeHtml(era?.color || '#9B2226')};"></span>
                        ${escapeHtml(era?.label || '')}
                      </span>
                      ${
                        audioId
                          ? `<button type="button" class="af-btn af-btn-xs ${isPlaying ? 'af-btn-primary' : 'af-btn-secondary'}" data-praxis-listen-mini="${escapeHtml(audioId)}">${isPlaying ? '⏸ 播放中' : '🎧 听串讲'}</button>`
                          : ''
                      }
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderWorkshopWorkbenchHtml(ws) {
    if (!ws) return `<div class="af-empty">选择上方任意历史案例工坊，自由浏览四阶段情境推演与实时画布仿真。</div>`;
    const stages = Array.isArray(ws.stages) ? ws.stages : [];
    const prog = ui.wsProgress[ws.id] || {};
    const exploredCount = stages.filter((s) => Boolean(prog[s.id]) || ui.revealedStages.has(s.id)).length;

    // V2.4: All stages unlocked by default — no lockstep gating
    const maxUnlocked = Math.max(0, stages.length - 1);
    if (ui.activeStageIdx < 0) ui.activeStageIdx = 0;
    if (ui.activeStageIdx > maxUnlocked) ui.activeStageIdx = maxUnlocked;
    const curStage = stages[ui.activeStageIdx] || stages[0];
    const curRecord = curStage ? prog[curStage.id] : null;
    const showAnalysis = Boolean(curStage && (curRecord || ui.revealedStages.has(curStage.id)));
    const recommendedChoice = curStage
      ? (curStage.choices || []).find((c) => c.id === curStage.correctId) || null
      : null;

    const track = RADIO_BY_ID[ws.id];
    const rState = radioPlayer?.getState?.() || {};
    const isPlaying = track && rState.activeTrackId === track.id && Boolean(rState.isPlaying);
    const resolvedLab = resolveLabModel(ws.labId || ws.id);

    const relatedTopics = (ws.relatedTopicIds || []).map((id) => topicMap.get(id)).filter(Boolean);
    const relatedNotes = (ws.relatedNoteIds || []).map((id) => noteMap.get(id)).filter(Boolean);
    const relatedColEps = typeof getAlbumEpisodesForWorkshop === 'function' ? getAlbumEpisodesForWorkshop(ws.id) : [];

    return `
      <section class="af-workbench pf-workshop-bench" id="pf-workshop-bench" aria-label="历史案例工坊推演台">
        <div class="af-wb-header">
          <div style="min-width:0;flex:1 1 360px;">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;">
              <span class="af-badge af-badge-mono af-badge-accent">${escapeHtml(ws.code || 'WS')}</span>
              <span class="af-badge">${escapeHtml(ws.category || '历史案例工坊')}</span>
              <span class="af-badge af-badge-mono tabular-nums">全 ${stages.length} 阶段开放 · 已阅 ${exploredCount}/${stages.length}</span>
            </div>
            <h2 class="af-wb-title">${escapeHtml(ws.title)}</h2>
            <p class="af-wb-subtitle">${escapeHtml(ws.subtitle || ws.summary || '')}</p>
          </div>
          <div class="pf-ws-header-actions" style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;flex-shrink:0;">
            ${
              track
                ? `<button type="button" class="qf-listen-btn${isPlaying ? ' is-playing' : ''}" data-praxis-listen="${escapeHtml(track.id)}">${isPlaying ? '⏸ 正在收听工坊播客' : `听本工坊播客（${formatMins(track.durationSec)}）`}</button>`
                : ''
            }
            ${
              exploredCount > 0
                ? `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-ws-reset="${escapeHtml(ws.id)}">↺ 清空浏览标记</button>`
                : ''
            }
          </div>
        </div>

        <!-- 情境导入 -->
        <div style="padding:14px 16px;border-radius:10px;background:var(--af-surface-2,#F3EDE1);border-left:4px solid var(--pf-gold,#A66A22);">
          <div style="font-size:12px;font-weight:750;color:var(--pf-gold,#A66A22);margin-bottom:5px;">【现实推演 · 案例背景导入】</div>
          <p style="margin:0;font-size:13.5px;line-height:1.72;color:var(--af-ink);">${escapeHtml(ws.scenario || ws.summary || '')}</p>
        </div>

        <!-- 实时交互 Canvas 沙盒 + 四阶段开放式案例对照双栏工作区 -->
        <div class="ws-workspace">
          <div style="display:flex;flex-direction:column;gap:8px;min-width:0;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:13.5px;color:var(--af-ink);">互动仿真推演台：${escapeHtml(resolvedLab.meta.title)}</strong>
              <span class="af-badge af-badge-mono">LIVE SANDBOX</span>
            </div>
            <div id="pf-ws-lab-mount"></div>
          </div>

          <div class="ws-stage-panel">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:14px;color:var(--af-ink);">四阶段案例对照（全部开放）</strong>
              <div class="ws-stepper">
                ${stages
                  .map((st, idx) => {
                    const viewed = Boolean(prog[st.id]) || ui.revealedStages.has(st.id);
                    const active = idx === ui.activeStageIdx;
                    const cls = `ws-step-pill${active ? ' is-active' : viewed ? ' is-done' : ''}`;
                    return `<button type="button" class="${cls}" data-ws-stage-idx="${idx}">阶段 ${idx + 1}</button>`;
                  })
                  .join('')}
              </div>
            </div>

            ${
              curStage
                ? `
              <div style="display:flex;flex-direction:column;gap:10px;">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="af-badge af-badge-accent">STAGE 0${ui.activeStageIdx + 1}</span>
                  <strong style="font-size:14.5px;color:var(--af-ink);">${escapeHtml(curStage.title || '')}</strong>
                </div>
                <p style="margin:0;font-size:13.5px;line-height:1.68;color:var(--af-ink-2);">${escapeHtml(curStage.prompt || '')}</p>

                <div class="ws-choice-list">
                  ${(curStage.choices || [])
                    .map((ch) => {
                      const picked = curRecord?.choiceId === ch.id;
                      const isRef = showAnalysis && ch.id === curStage.correctId;
                      const cls = `ws-choice-btn${picked ? ' is-selected' : isRef ? ' is-ref' : ''}`;
                      return `
                        <button type="button" class="${cls}" data-ws-choice="${escapeHtml(ch.id)}" data-ws-stage-id="${escapeHtml(curStage.id)}">
                          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;">
                            <span class="ws-choice-label">${escapeHtml(ch.label || '')}</span>
                            ${isRef ? `<span class="af-badge af-badge-mono" style="flex-shrink:0;">原著路径参考</span>` : ''}
                          </div>
                          ${ch.detail ? `<span class="ws-choice-detail">${escapeHtml(ch.detail)}</span>` : ''}
                        </button>
                      `;
                    })
                    .join('')}
                </div>

                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-ws-toggle-analysis="${escapeHtml(curStage.id)}">
                    ${showAnalysis ? '收起原著方法论解析' : '直接展开原著解析（无需先选）'}
                  </button>
                  <div style="display:flex;gap:6px;">
                    ${
                      ui.activeStageIdx > 0
                        ? `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-ws-stage-idx="${ui.activeStageIdx - 1}">← 阶段 ${ui.activeStageIdx}</button>`
                        : ''
                    }
                    ${
                      ui.activeStageIdx < stages.length - 1
                        ? `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-ws-stage-idx="${ui.activeStageIdx + 1}">阶段 ${ui.activeStageIdx + 2} →</button>`
                        : ''
                    }
                  </div>
                </div>

                ${
                  showAnalysis
                    ? `
                  <div class="ws-feedback">
                    <strong style="display:block;margin-bottom:5px;color:var(--af-ink);">
                      【案例对照与原著解析】${recommendedChoice ? ` · 契合原著路径：${escapeHtml(recommendedChoice.label)}` : ''}
                    </strong>
                    <div>${escapeHtml(curStage.feedback || '')}</div>
                  </div>
                `
                    : ''
                }
              </div>
            `
                : ''
            }
          </div>
        </div>

        ${
          ws.takeaway
            ? `
          <div class="ws-takeaway-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <strong style="font-size:14px;color:var(--af-ink);">本工坊核心脉络小结</strong>
              <span class="af-badge af-badge-mono">随时参阅</span>
            </div>
            <p style="margin:0;font-size:13.5px;line-height:1.72;color:var(--af-ink-2);">${escapeHtml(ws.takeaway || '')}</p>
          </div>
        `
            : ''
        }

        <div class="pf-ws-rel-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">
          <div class="af-card" style="display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:12px;font-weight:700;color:var(--af-ink-3);">关联《毛选》名篇</div>
            <div class="af-chip-list">
              ${relatedTopics.map((t) => `<button type="button" class="af-chip" data-open-topic="${escapeHtml(t.id)}">${escapeHtml(t.title)} →</button>`).join('') || '<span style="font-size:12px;color:var(--af-ink-3);">见毛选星图</span>'}
            </div>
          </div>
          <div class="af-card" style="display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:12px;font-weight:700;color:var(--af-ink-3);">关联毛主席读书批注</div>
            <div class="af-chip-list">
              ${relatedNotes.map((n) => `<button type="button" class="af-chip" data-open-note="${escapeHtml(n.id)}">${escapeHtml(n.bookTitle)} →</button>`).join('') || '<span style="font-size:12px;color:var(--af-ink-3);">见读书批注馆</span>'}
            </div>
          </div>
          ${
            relatedColEps.length
              ? `
            <div class="af-card pf-his-s4-backlink-card">
              <div style="font-size:12px;font-weight:700;color:var(--af-emerald,#2D6A4F);">⚖️ 关联第四季《条件的重量》精研讲次</div>
              <div class="af-chip-list">
                ${relatedColEps
                  .map((ep) => {
                    const slug = ep.albumSlug || 'weight-of-conditions';
                    const epNum = String(ep.ep || '').padStart(2, '0');
                    return `<button type="button" class="pf-col-funnel-pill is-workshop" data-jump-column="#column/${escapeHtml(slug)}/${escapeHtml(ep.id)}">S4 第${epNum}讲 · ${escapeHtml(ep.title)} →</button>`;
                  })
                  .join('')}
              </div>
            </div>
          `
              : ''
          }
        </div>

        <div class="af-wb-cta-bar">
          <button type="button" class="af-btn af-btn-primary" data-ws-to-ai="${escapeHtml(ws.id)}">
            将本案例带入 AI 共研台探讨
          </button>
          <button type="button" class="af-btn af-btn-secondary" data-switch-subtab="history">
            ← 回到思想历史脉络
          </button>
        </div>
      </section>
    `;
  }

  function renderWorkshopsTabHtml() {
    if (!workshopMap.has(ui.selectedWorkshopId)) {
      ui.selectedWorkshopId = WORKSHOPS[0]?.id || '';
    }
    const activeWs = workshopMap.get(ui.selectedWorkshopId);

    return `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div id="pf-ws-radio-banner">${renderPraxisRadioBannerHtml('workshops')}</div>

        <div class="ws-selector-grid">
          ${WORKSHOPS.map((w) => {
            const prog = ui.wsProgress[w.id] || {};
            const totalSt = (w.stages || []).length || 4;
            const doneSt = (w.stages || []).filter((s) => Boolean(prog[s.id])).length;
            const isSel = w.id === ui.selectedWorkshopId;
            return `
              <button type="button" class="ws-card ${isSel ? 'active' : ''}" data-select-workshop="${escapeHtml(w.id)}">
                <div style="display:flex;flex-direction:column;gap:8px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                    <span class="af-badge af-badge-mono">${escapeHtml(w.code || 'WS')}</span>
                    <div style="display:flex;align-items:center;gap:5px;">
                      ${RADIO_BY_ID[w.id] ? `<span class="af-badge af-badge-mono">含音频</span>` : ''}
                      <span class="af-badge af-badge-mono tabular-nums">${totalSt} 阶段开放</span>
                    </div>
                  </div>
                  <h3 style="margin:0;font-size:15px;font-weight:750;color:var(--af-ink);line-height:1.38;">${escapeHtml(w.title)}</h3>
                  <p style="margin:0;font-size:12.5px;line-height:1.58;color:var(--af-ink-2);">${escapeHtml(w.summary || w.subtitle || '')}</p>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--af-ink-3);padding-top:6px;border-top:1px dashed var(--af-border);">
                  <span>${escapeHtml(w.category || '')}</span>
                  <span style="color:var(--af-accent,#9B2226);font-weight:600;">进入推演 →</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>

        <div id="pf-ws-bench-host">${renderWorkshopWorkbenchHtml(activeWs)}</div>
      </div>
    `;
  }

  function mountActiveWorkshopLab() {
    cleanupLab();
    if (ui.subTab !== 'workshops' || !rootEl) return;
    const ws = workshopMap.get(ui.selectedWorkshopId);
    const host = rootEl.querySelector('#pf-ws-lab-mount');
    if (!ws || !host) return;
    ui.labHandle = mountLab(host, ws.labId || ws.id, {});
  }

  function attachHistoryPan() {
    cleanupPan();
    if (ui.subTab !== 'history' || !rootEl) return;
    const scrollEl = rootEl.querySelector('.af-his-scroll');
    if (scrollEl && typeof svgPanMod.attachSvgPanBar === 'function') {
      ui.panCleanup = svgPanMod.attachSvgPanBar(scrollEl, {
        initialScrollLeft: ui.hisScrollLeft,
        initialFit: ui.hisFitMode,
        sliderAriaLabel: '横向拖动浏览思想史脉长卷',
        onStateChange: ({ scrollLeft, isFit }) => {
          ui.hisScrollLeft = scrollLeft;
          ui.hisFitMode = isFit;
        },
      });
    }
  }

  function updateContent() {
    if (!rootEl) return;
    rootEl.querySelectorAll('[data-his-subtab]').forEach((b) =>
      b.classList.toggle('active', b.dataset.hisSubtab === ui.subTab)
    );
    const bodyHost = rootEl.querySelector('#pf-his-body-host');
    if (!bodyHost) return;

    cleanupLab();
    cleanupPan();

    if (ui.subTab === 'workshops') {
      bodyHost.innerHTML = renderWorkshopsTabHtml();
      mountActiveWorkshopLab();
    } else {
      bodyHost.innerHTML = renderHistoryTabHtml();
      attachHistoryPan();
    }
  }

  function ensureShell() {
    if (ui.mounted || !rootEl) return;
    ui.mounted = true;
    injectHistoryMobileStyle();

    rootEl.innerHTML = `
      <div class="af-page">
        <div class="af-page-head">
          <div>
            <h1 class="af-page-title">思想史脉与历史案例工坊</h1>
            <p class="af-page-sub">纵向回溯 1917–1963 十八座思想转折里程碑，横向自由进入 6 大历史案例工坊，开展四阶段案例对照与实时画布推演。</p>
          </div>
          <div class="af-seg-tabs" role="tablist" aria-label="史脉与工坊切换">
            <button type="button" class="af-seg-tab active" data-his-subtab="history">思想历史脉络 (${HISTORY_MILESTONES.length})</button>
            <button type="button" class="af-seg-tab" data-his-subtab="workshops">历史案例工坊 (${WORKSHOPS.length})</button>
          </div>
        </div>

        <div id="pf-his-body-host"></div>
      </div>
    `;

    rootEl.addEventListener('click', (e) => {
      const subBtn = e.target.closest('[data-his-subtab], [data-switch-subtab]');
      if (subBtn) {
        const nextTab = subBtn.dataset.hisSubtab || subBtn.dataset.switchSubtab;
        if (nextTab === 'history' || nextTab === 'workshops') {
          ui.subTab = nextTab;
          updateContent();
        }
        return;
      }

      const playGrp = e.target.closest('[data-praxis-play-group]');
      if (playGrp) {
        const grp = playGrp.dataset.praxisPlayGroup;
        const firstTrack = grp === 'workshops' ? wsTracks[0] : histTracks[0];
        if (firstTrack && typeof radioPlayer?.playTrack === 'function') {
          radioPlayer.playTrack(firstTrack.id, { channel: 'praxis' });
        } else {
          radioPlayer?.playChannel?.('praxis');
        }
        return;
      }

      if (e.target.closest('[data-praxis-open-radio]')) {
        radioPlayer?.openRadioDrawer?.('praxis');
        return;
      }

      const listenBtn = e.target.closest('[data-praxis-listen], [data-praxis-listen-mini]');
      if (listenBtn) {
        e.stopPropagation();
        const tid = listenBtn.dataset.praxisListen || listenBtn.dataset.praxisListenMini;
        if (typeof radioPlayer?.toggleTrack === 'function') {
          radioPlayer.toggleTrack(tid, { channel: 'praxis' });
        } else {
          radioPlayer?.playTrack?.(tid);
        }
        return;
      }

      const eraBtn = e.target.closest('[data-era-filter]');
      if (eraBtn) {
        ui.eraId = eraBtn.dataset.eraFilter;
        const filtered = getFilteredMilestones();
        if (filtered.length && !filtered.some((m) => m.id === ui.selectedMilestoneId)) {
          ui.selectedMilestoneId = filtered[0].id;
        }
        updateContent();
        const activeEra = rootEl.querySelector(`[data-era-filter="${ui.eraId}"]`);
        activeEra?.scrollIntoView?.({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
        return;
      }

      const msEl = e.target.closest('[data-select-milestone]');
      if (msEl) {
        const mid = msEl.dataset.selectMilestone;
        if (milestoneMap.has(mid)) {
          ui.selectedMilestoneId = mid;
          updateContent();
          const arch = rootEl.querySelector('#pf-history-archive');
          if (arch && !e.target.closest('#pf-history-archive')) {
            arch.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }
        return;
      }

      const wsCard = e.target.closest('[data-select-workshop]');
      if (wsCard) {
        const wid = wsCard.dataset.selectWorkshop;
        if (workshopMap.has(wid)) {
          ui.selectedWorkshopId = wid;
          ui.activeStageIdx = 0;
          updateContent();
          const bench = rootEl.querySelector('#pf-workshop-bench');
          if (bench) bench.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        return;
      }

      const stageIdxBtn = e.target.closest('[data-ws-stage-idx]');
      if (stageIdxBtn) {
        ui.activeStageIdx = Number(stageIdxBtn.dataset.wsStageIdx) || 0;
        const benchHost = rootEl.querySelector('#pf-ws-bench-host');
        const ws = workshopMap.get(ui.selectedWorkshopId);
        if (benchHost && ws) {
          benchHost.innerHTML = renderWorkshopWorkbenchHtml(ws);
          mountActiveWorkshopLab();
        }
        return;
      }

      const toggleAnalysisBtn = e.target.closest('[data-ws-toggle-analysis]');
      if (toggleAnalysisBtn) {
        const stageId = toggleAnalysisBtn.dataset.wsToggleAnalysis;
        const ws = workshopMap.get(ui.selectedWorkshopId);
        if (stageId && ws) {
          const hasChoice = Boolean(ui.wsProgress[ws.id]?.[stageId]);
          if (ui.revealedStages.has(stageId) || hasChoice) {
            ui.revealedStages.delete(stageId);
            if (hasChoice) {
              delete ui.wsProgress[ws.id][stageId];
              saveWsProgress(ui.wsProgress);
            }
          } else {
            ui.revealedStages.add(stageId);
          }
          const benchHost = rootEl.querySelector('#pf-ws-bench-host');
          if (benchHost) {
            benchHost.innerHTML = renderWorkshopWorkbenchHtml(ws);
            mountActiveWorkshopLab();
          }
        }
        return;
      }

      const choiceBtn = e.target.closest('[data-ws-choice]');
      if (choiceBtn) {
        const ws = workshopMap.get(ui.selectedWorkshopId);
        const stageId = choiceBtn.dataset.wsStageId;
        const choiceId = choiceBtn.dataset.wsChoice;
        const stage = (ws?.stages || []).find((s) => s.id === stageId);
        if (ws && stage) {
          if (!ui.wsProgress[ws.id]) ui.wsProgress[ws.id] = {};
          ui.wsProgress[ws.id][stage.id] = { choiceId, viewed: true };
          ui.revealedStages.add(stage.id);
          saveWsProgress(ui.wsProgress);

          const benchHost = rootEl.querySelector('#pf-ws-bench-host');
          if (benchHost) {
            benchHost.innerHTML = renderWorkshopWorkbenchHtml(ws);
            mountActiveWorkshopLab();
          }
          toast('已展开本阶段案例对照与原著解析', 'info');
        }
        return;
      }

      const resetBtn = e.target.closest('[data-ws-reset]');
      if (resetBtn) {
        const wid = resetBtn.dataset.wsReset;
        delete ui.wsProgress[wid];
        const ws = workshopMap.get(wid);
        (ws?.stages || []).forEach((s) => ui.revealedStages.delete(s.id));
        saveWsProgress(ui.wsProgress);
        ui.activeStageIdx = 0;
        updateContent();
        toast('已清空本工坊浏览标记', 'info');
        return;
      }

      const colJumpBtn = e.target.closest('[data-jump-column]');
      if (colJumpBtn) {
        navigate(colJumpBtn.dataset.jumpColumn);
        return;
      }

      const topicBtn = e.target.closest('[data-open-topic]');
      if (topicBtn) {
        navigate('curriculum', topicBtn.dataset.openTopic);
        return;
      }

      const noteBtn = e.target.closest('[data-open-note]');
      if (noteBtn) {
        navigate('notes', noteBtn.dataset.openNote);
        return;
      }

      const msAiBtn = e.target.closest('[data-milestone-to-ai]');
      if (msAiBtn) {
        const m = milestoneMap.get(msAiBtn.dataset.milestoneToAi);
        if (m) {
          navigate('research', {
            mode: 'exegesis',
            topicId: m.keyWorks?.[0] && topicMap.has(m.keyWorks[0]) ? m.keyWorks[0] : '',
            prompt: `请还原 ${m.year || ''}「${m.title}」（${m.location || ''}）的历史转折背景：当时的主要矛盾是什么？这一决策体现了怎样的方法论突破？`,
          });
        }
        return;
      }

      const wsAiBtn = e.target.closest('[data-ws-to-ai]');
      if (wsAiBtn) {
        const ws = workshopMap.get(wsAiBtn.dataset.wsToAi);
        if (ws) {
          navigate('research', {
            mode: 'apply',
            topicId: ws.relatedTopicIds?.[0] || '',
            prompt: `我想把「${ws.title}」的方法论迁移到当前复杂现实决策中。请帮我按照本工坊的核心框架（${ws.subtitle || ws.summary}），拆解落地步骤与防教条红线。`,
          });
        }
      }
    });

    if (typeof radioPlayer?.subscribe === 'function') {
      radioPlayer.subscribe((_s, reason) => {
        if (reason === 'time' || !ui.mounted || !rootEl) return;
        const hisB = rootEl.querySelector('#pf-his-radio-banner');
        if (hisB) hisB.innerHTML = renderPraxisRadioBannerHtml('history');
        const wsB = rootEl.querySelector('#pf-ws-radio-banner');
        if (wsB) wsB.innerHTML = renderPraxisRadioBannerHtml('workshops');
      });
    }
  }

  function setSubTab(tab) {
    ensureShell();
    ui.subTab = tab === 'workshops' ? 'workshops' : 'history';
    updateContent();
  }

  function openMilestone(id, { highlight = true } = {}) {
    ensureShell();
    ui.subTab = 'history';
    if (id && milestoneMap.has(id)) {
      ui.eraId = 'all';
      ui.selectedMilestoneId = id;
      ui.focusedMilestoneId = highlight ? id : '';
    }
    updateContent();
    if (rootEl) {
      requestAnimationFrame(() => {
        const arch = rootEl.querySelector('#pf-history-archive');
        if (arch) arch.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
  }

  function openWorkshop(id) {
    ensureShell();
    ui.subTab = 'workshops';
    if (id && workshopMap.has(id)) {
      ui.selectedWorkshopId = id;
      ui.activeStageIdx = 0;
    }
    updateContent();
    if (rootEl) {
      const bench = rootEl.querySelector('#pf-workshop-bench');
      if (bench) bench.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function refresh() {
    ensureShell();
    updateContent();
  }

  return {
    openMilestone,
    openWorkshop,
    setSubTab,
    refresh,
    render: refresh,
    cleanup() {
      cleanupLab();
      cleanupPan();
    },
  };
}
