// 求是天枢 · PraxisForge — 《毛选》知识星图、210 篇著作全目大库与专题精读工作台视图 (V2.4: 去门禁、零评测写入)
import { PILLARS, TOPICS } from './data/curriculum-data.js';
import { WORK_COLLECTIONS, WORKS_ARCHIVE } from './data/works-archive-data.js';
import { FP_CURRICULUM_PRAXIS } from './data/fp-curriculum-praxis.js';
import { READING_NOTES } from './data/reading-notes-data.js';
import { LAB_PROTOCOLS } from './data/lab-protocols.js';
import { RADIO_BY_ID } from './data/radio-manifest.js';
import {
  ALBUMS_BY_SLUG,
  getAlbumEpisodesForWork,
  getAlbumEpisodesForTopic,
} from './data/albums-data.js';
import { mountLab, resolveLabModel } from './labs/praxis-labs.js';
import * as svgPanMod from './core/svg-pan-bar.js';
import * as radioMod from './core/radio-player.js';
import * as storeMod from './store.js';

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
  const m = Math.max(1, Math.round(s / 60));
  return `约 ${m} 分钟`;
}

const SEASON_BADGE_META = {
  'breaker-map': {
    code: 'S1',
    seasonTag: '第一季',
    cutLabel: '现实痛点拆解',
    badgeClass: 'is-s1',
    fallbackTitle: '破局者地图',
  },
  'coord-in-change': {
    code: 'S2',
    seasonTag: '第二季',
    cutLabel: '当代坐标拆解',
    badgeClass: 'is-s2',
    fallbackTitle: '变局里的坐标',
  },
  'study-readings': {
    code: 'S3',
    seasonTag: '第三季',
    cutLabel: '过程式精读切口',
    badgeClass: 'is-s3',
    fallbackTitle: '书房的读法',
  },
  'weight-of-conditions': {
    code: 'S4',
    seasonTag: '第四季',
    cutLabel: '历史约束切口',
    badgeClass: 'is-s4',
    fallbackTitle: '条件的重量',
  },
};

function getSeasonBadgeMeta(slug, album) {
  const preset = SEASON_BADGE_META[slug];
  if (preset) {
    return {
      ...preset,
      seasonTag: album?.seasonLabel || preset.seasonTag,
      title: album?.title || preset.fallbackTitle,
    };
  }
  const num = Number(album?.season) || 1;
  return {
    code: `S${num}`,
    seasonTag: album?.seasonLabel || `第${num}季`,
    cutLabel: '精研拆解',
    badgeClass: `is-s${num}`,
    title: album?.title || '精研专栏',
  };
}

function renderColumnCrosslinkHtml(episodes) {
  if (!Array.isArray(episodes) || !episodes.length) return '';
  const rp = radioMod.getRadioPlayer?.() || radioMod.radioPlayer;
  const rState = rp?.getState?.() || {};
  return episodes
    .map((ep) => {
      const slug = ep.albumSlug || 'breaker-map';
      const album = ALBUMS_BY_SLUG[slug] || { title: '破局者地图', priceDisplay: '¥9.9', originalPriceDisplay: '¥29.9', season: 1 };
      const meta = getSeasonBadgeMeta(slug, album);
      const ent = rState.albumEntitlements?.[slug];
      const promoFree = Boolean(ent ? ent.promoFree : rState.albumPromoFree);
      const albumUnlocked = Boolean(promoFree || (ent ? ent.unlocked : rState.albumUnlocked));
      const epNumStr = String(ep.ep).padStart(2, '0');
      const audioReady = ep.audioReady !== false;
      const tag = !audioReady
        ? '精制制作中 · 敬请期待'
        : ep.free
          ? '永久免费完整听'
          : promoFree
            ? `原价${album.originalPriceDisplay || '¥29.9'} · 创刊限时全免`
            : albumUnlocked
              ? '已解锁 · 完整听'
              : `45秒完整句尾试听 · ${album.priceDisplay || '¥9.9'}解锁`;
      const unitSeg = ep.unit ? ` · ${escapeHtml(ep.unit)}` : '';
      return `
        <div class="pf-column-crosslink-bar ${meta.badgeClass}" aria-label="延伸精研专栏推荐">
          <div class="pf-column-crosslink-info">
            <div class="pf-column-crosslink-eyebrow">延伸精研 · ${escapeHtml(meta.seasonTag)}《${escapeHtml(meta.title)}》第 ${epNumStr} 讲${unitSeg}（${tag}）</div>
            <div class="pf-column-crosslink-title">${escapeHtml(ep.title)}</div>
            <div class="pf-column-crosslink-sub">${escapeHtml(meta.cutLabel)}：${escapeHtml(ep.painPoint || ep.summary || '')}</div>
          </div>
          <button type="button" class="af-btn af-btn-primary af-btn-sm" data-jump-hash="#column/${escapeHtml(slug)}/${escapeHtml(ep.id)}">
            🎙️ 直达${escapeHtml(meta.seasonTag)}第 ${epNumStr} 讲 →
          </button>
        </div>
      `;
    })
    .join('');
}

function shortTitle(title) {
  const clean = String(title || '').replace(/[《》]/g, '').trim();
  return clean.length > 8 ? `${clean.slice(0, 8)}…` : clean;
}

function getCollectionShortName(col, fallback = '') {
  return col?.shortName || col?.name || col?.shortTitle || col?.title || fallback;
}

function getCollectionFullName(col, fallback = '') {
  return col?.name || col?.shortName || col?.title || col?.shortTitle || fallback;
}

function getTopicStatus(store, topicId) {
  const st = store?.getState?.() || {};
  const map = st.masteredTopics || st.topicProgress || {};
  const entry = map[topicId];
  if (!entry) return 'none';
  if (typeof entry === 'string') return entry;
  return entry.level || entry.status || 'none';
}

function setTopicStatusSafe(store, topicId, level) {
  if (!store) return;
  if (typeof store.setTopicMastery === 'function') return store.setTopicMastery(topicId, level);
  if (typeof store.setTopicStatus === 'function') return store.setTopicStatus(topicId, level);
  if (typeof store.updateTopicStatus === 'function') return store.updateTopicStatus(topicId, level);
  if (typeof store.markTopic === 'function') return store.markTopic(topicId, level);
}

function getNodePos(topic, idx) {
  if (topic?.graphPos && Number.isFinite(Number(topic.graphPos.x)) && Number.isFinite(Number(topic.graphPos.y))) {
    return { x: Number(topic.graphPos.x), y: Number(topic.graphPos.y) };
  }
  if (topic?.mapPos && Number.isFinite(Number(topic.mapPos.x)) && Number.isFinite(Number(topic.mapPos.y))) {
    return { x: Number(topic.mapPos.x), y: Number(topic.mapPos.y) };
  }
  // Deterministic 6-pillar x 6-topic fallback layout on 1280x660 canvas
  const pIdx = Math.max(0, PILLARS.findIndex((p) => p.id === topic.pillarId));
  const inPillar = TOPICS.filter((t) => t.pillarId === topic.pillarId);
  const tIdx = Math.max(0, inPillar.findIndex((t) => t.id === topic.id));
  const colX = 115 + pIdx * 210;
  const ySlots = [112, 204, 296, 388, 480, 572];
  const rowY = ySlots[tIdx] ?? (112 + tIdx * 92);
  return { x: colX, y: rowY || 112 + (idx % 6) * 92 };
}

export function initCurriculumView(ctxOrRootEl, maybeNav) {
  const isEl = typeof HTMLElement !== 'undefined' && ctxOrRootEl instanceof HTMLElement;
  const ctx = isEl ? (maybeNav || {}) : (ctxOrRootEl || {});
  const rootEl = isEl
    ? ctxOrRootEl
    : (ctx.rootEl || document.getElementById('view-curriculum'));

  const store = ctx.store || storeMod.store;
  const radioPlayer = ctx.radioPlayer || radioMod.radioPlayer;
  const toast = typeof ctx.toast === 'function' ? ctx.toast : () => {};
  const navigate = typeof ctx.navigate === 'function'
    ? ctx.navigate
    : (view, param) => {
        const hash = param ? `#${view}/${typeof param === 'string' ? param : (param.topicId || param.noteId || '')}` : `#${view}`;
        window.location.hash = hash;
      };

  const pillarMap = new Map(PILLARS.map((p) => [p.id, p]));
  const topicMap = new Map(TOPICS.map((t) => [t.id, t]));
  const noteMap = new Map(READING_NOTES.map((n) => [n.id, n]));
  const collectionMap = new Map((WORK_COLLECTIONS || []).map((c) => [c.id, c]));
  const workMap = new Map((WORKS_ARCHIVE || []).map((w) => [w.id, w]));

  const ui = {
    viewMode: 'starmap', // 'starmap' | 'archive' | 'grid'
    pillarId: 'all',
    onlyDeep: false,
    query: '',
    selectedTopicId: TOPICS[0]?.id || 'mx-practice',
    archiveCollectionId: 'all',
    archivePillarId: 'all',
    archiveOnlySoloAudio: false,
    archiveQuery: '',
    selectedWorkId: WORKS_ARCHIVE?.[0]?.id || '',
    speakingWorkId: '',
    mounted: false,
    labHandle: null,
    panCleanup: null,
    mapScrollLeft: 0,
    mapFitMode: false,
    poePicked: {}, // { [topicId]: { optionId, submitted, hit } }
    selfCheckRevealed: new Set(),
  };

  function cleanupLab() {
    if (ui.labHandle && typeof ui.labHandle.cleanup === 'function') {
      try { ui.labHandle.cleanup(); } catch {}
    }
    ui.labHandle = null;
  }

  function cleanupPan() {
    if (typeof ui.panCleanup === 'function') {
      try { ui.panCleanup(); } catch {}
    }
    ui.panCleanup = null;
  }

  function getFilteredTopics() {
    const q = ui.query.trim().toLowerCase();
    return TOPICS.filter((t) => {
      if (ui.pillarId !== 'all' && t.pillarId !== ui.pillarId) return false;
      if (ui.onlyDeep && t.tier !== 'deep') return false;
      if (q) {
        const p = pillarMap.get(t.pillarId);
        const hay = `${t.id} ${t.title} ${t.subtitle || ''} ${t.oneLiner || ''} ${t.year || ''} ${p?.name || ''} ${t.quote?.text || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderKpiStrip() {
    let mastered = 0;
    let learning = 0;
    const touchedPillars = new Set();
    for (const t of TOPICS) {
      const st = getTopicStatus(store, t.id);
      if (st === 'mastered') {
        mastered += 1;
        touchedPillars.add(t.pillarId);
      } else if (st === 'learning') {
        learning += 1;
        touchedPillars.add(t.pillarId);
      }
    }
    const total = TOPICS.length || 36;
    const pct = Math.round((mastered / total) * 100);
    const deepCount = TOPICS.filter((t) => t.tier === 'deep').length;
    const audioCount = TOPICS.filter((t) => Boolean(RADIO_BY_ID[t.id])).length;

    return `
      <div class="pf-curr-kpi-compact" aria-label="毛选体系研习摘要">
        <span class="pf-kpi-chip"><strong>${total}</strong> 篇核心</span>
        <span class="pf-kpi-sep" aria-hidden="true">·</span>
        <span class="pf-kpi-chip"><strong>${WORKS_ARCHIVE.length}</strong> 全目</span>
        <span class="pf-kpi-sep" aria-hidden="true">·</span>
        <span class="pf-kpi-chip is-emerald">已研读 <strong>${mastered}/${total}</strong></span>
        ${learning > 0 ? `<span class="pf-kpi-sep" aria-hidden="true">·</span><span class="pf-kpi-chip is-amber">研读中 <strong>${learning}</strong></span>` : ''}
      </div>
      <section class="af-kpi-strip" style="margin-bottom:0;" aria-label="毛选体系研习进度">
        <div class="af-kpi-item">
          <div class="af-kpi-label"><span>《毛选》核心名篇</span><span class="af-badge af-badge-mono">${PILLARS.length} 支柱 · ${WORKS_ARCHIVE.length} 全目</span></div>
          <div class="af-kpi-value">${total}<span class="af-kpi-denom"> 篇</span></div>
          <div class="af-kpi-sub">含 ${deepCount} 篇深度精讲（${audioCount}/${total} 均配随身听）</div>
        </div>
        <div class="af-kpi-item af-kpi-emerald">
          <div class="af-kpi-label"><span>已精读掌握</span><span class="af-badge af-badge-emerald">${pct}%</span></div>
          <div class="af-kpi-value">${mastered}<span class="af-kpi-denom"> / ${total}</span></div>
          <div class="af-kpi-sub">掌握篇目在星图中以松柏青点亮</div>
        </div>
        <div class="af-kpi-item af-kpi-amber">
          <div class="af-kpi-label"><span>正在研读</span><span class="af-badge af-badge-amber">进行中</span></div>
          <div class="af-kpi-value">${learning}<span class="af-kpi-denom"> 篇</span></div>
          <div class="af-kpi-sub">建议搭配五维自检与方法论沙盒</div>
        </div>
        <div class="af-kpi-item af-kpi-accent">
          <div class="af-kpi-label"><span>思想支柱覆盖</span><span class="af-badge af-badge-accent">体系贯通</span></div>
          <div class="af-kpi-value">${touchedPillars.size}<span class="af-kpi-denom"> / ${PILLARS.length}</span></div>
          <div class="af-kpi-sub">贯通哲学、调研、战略、党建、统战与治国</div>
        </div>
      </section>
    `;
  }

  function renderStarMapHtml(filteredTopics) {
    const filteredIds = new Set(filteredTopics.map((t) => t.id));
    const selected = topicMap.get(ui.selectedTopicId) || filteredTopics[0] || TOPICS[0];
    const selId = selected?.id || '';
    const prereqSet = new Set(selected?.prereqIds || selected?.prerequisites || []);
    const nextSet = new Set();
    for (const t of TOPICS) {
      const pres = t.prereqIds || t.prerequisites || [];
      if (pres.includes(selId)) nextSet.add(t.id);
    }

    const posMap = new Map(TOPICS.map((t, i) => [t.id, getNodePos(t, i)]));

    // Pillar vertical columns (6 pillars arranged at x = 115 + idx * 210)
    const bandSvg = PILLARS.map((p, idx) => {
      const colCenter = 115 + idx * 210;
      const colLeft = colCenter - 96;
      const colWidth = 192;
      const fillOpacity = idx % 2 === 0 ? '0.048' : '0.024';
      const color = escapeHtml(p.color || '#9B2226');
      return `
        <g>
          <rect x="${colLeft}" y="18" width="${colWidth}" height="620" rx="12" fill="${color}" fill-opacity="${fillOpacity}" stroke="${color}" stroke-opacity="0.16" stroke-width="1" />
          <rect x="${colLeft + 14}" y="30" width="${colWidth - 28}" height="28" rx="14" fill="${color}" fill-opacity="0.12" />
          <text x="${colCenter}" y="48" text-anchor="middle" font-size="12" font-weight="700" fill="${color}">${escapeHtml(p.shortName || p.name)}</text>
        </g>
      `;
    }).join('');

    // Directed dependency edges
    const edges = [];
    for (const target of TOPICS) {
      const tp = posMap.get(target.id);
      const pres = target.prereqIds || target.prerequisites || [];
      for (const preId of pres) {
        const sp = posMap.get(preId);
        if (!sp || !tp) continue;
        const dx = tp.x - sp.x;
        const dy = tp.y - sp.y;
        const dist = Math.hypot(dx, dy) || 1;
        const rStart = 17;
        const rEnd = 21;
        const x1 = sp.x + (dx / dist) * rStart;
        const y1 = sp.y + (dy / dist) * rStart;
        const x2 = tp.x - (dx / dist) * rEnd;
        const y2 = tp.y - (dy / dist) * rEnd;
        const mx = (x1 + x2) / 2 - (dy / dist) * Math.min(18, dist * 0.08);
        const my = (y1 + y2) / 2 + (dx / dist) * Math.min(18, dist * 0.08);

        let kind = 'normal';
        if (target.id === selId && prereqSet.has(preId)) kind = 'prereq';
        else if (preId === selId && nextSet.has(target.id)) kind = 'next';

        const inFilter = filteredIds.has(preId) && filteredIds.has(target.id);
        edges.push({ x1, y1, mx, my, x2, y2, kind, inFilter });
      }
    }

    const edgeSvg = edges
      .map((e) => {
        let stroke = 'var(--af-border-strong, #D1C2A3)';
        let width = 1.3;
        let opacity = e.inFilter ? 0.72 : 0.16;
        let marker = 'url(#pf-arrow-edge)';
        if (e.kind === 'prereq') {
          stroke = 'var(--pf-gold, #A66A22)';
          width = 2.4;
          opacity = 0.96;
          marker = 'url(#pf-arrow-gold)';
        } else if (e.kind === 'next') {
          stroke = 'var(--af-accent, #9B2226)';
          width = 2.4;
          opacity = 0.96;
          marker = 'url(#pf-arrow-accent)';
        }
        return `<path class="af-starmap-edge" d="M ${e.x1.toFixed(1)} ${e.y1.toFixed(1)} Q ${e.mx.toFixed(1)} ${e.my.toFixed(1)} ${e.x2.toFixed(1)} ${e.y2.toFixed(1)}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}" marker-end="${marker}" />`;
      })
      .join('');

    const nodeSvg = TOPICS.map((t) => {
      const { x, y } = posMap.get(t.id);
      const pillar = pillarMap.get(t.pillarId);
      const color = pillar?.color || '#9B2226';
      const st = getTopicStatus(store, t.id);
      const isSelected = t.id === selId;
      const isPrereq = prereqSet.has(t.id);
      const isNext = nextSet.has(t.id);
      const inFilter = filteredIds.has(t.id);
      const dimmed = !inFilter && !isSelected && !isPrereq && !isNext;
      const hasAudio = Boolean(RADIO_BY_ID[t.id]);

      const fill = st === 'mastered' ? 'var(--af-emerald, #2D6A4F)' : 'var(--af-surface, #FFFDF9)';
      const stroke = isSelected
        ? 'var(--af-accent, #9B2226)'
        : st === 'mastered'
          ? 'var(--af-emerald, #2D6A4F)'
          : st === 'learning'
            ? 'var(--pf-gold, #A66A22)'
            : color;
      const strokeW = isSelected ? 3.2 : st === 'learning' ? 2.5 : 2;
      const r = isSelected ? 17 : t.tier === 'deep' ? 15 : 13;
      const textFill = st === 'mastered' ? '#FFFDF9' : 'var(--af-ink, #1C1917)';

      const halo = isSelected
        ? `<circle cx="${x}" cy="${y}" r="24" fill="var(--af-accent-soft, rgba(155,34,38,0.12))" stroke="var(--af-accent, #9B2226)" stroke-width="1.4" stroke-dasharray="3 3" />`
        : isPrereq
          ? `<circle cx="${x}" cy="${y}" r="20" fill="rgba(166,106,34,0.14)" stroke="var(--pf-gold, #A66A22)" stroke-width="1.2" />`
          : isNext
            ? `<circle cx="${x}" cy="${y}" r="20" fill="var(--af-accent-soft, rgba(155,34,38,0.12))" stroke="var(--af-accent, #9B2226)" stroke-width="1.2" />`
            : '';

      const yearShort = escapeHtml(String(t.year || '').slice(0, 4) || '选集');
      const label = escapeHtml(shortTitle(t.title));
      const audioDot = hasAudio
        ? `<circle cx="${(x + r * 0.72).toFixed(1)}" cy="${(y - r * 0.72).toFixed(1)}" r="3.8" fill="var(--pf-gold, #A66A22)" stroke="var(--af-surface, #FFFDF9)" stroke-width="1.5" />`
        : '';

      return `
        <g class="af-starmap-node ${dimmed ? 'dimmed' : ''}" data-select-topic="${escapeHtml(t.id)}" role="button" tabindex="0" aria-label="${escapeHtml(t.title)}">
          ${halo}
          <circle class="node-core" cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />
          ${audioDot}
          <text x="${x}" y="${y + 3.5}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${textFill}">${st === 'mastered' ? '✓' : yearShort}</text>
          <text x="${x}" y="${y + r + 13}" text-anchor="middle" font-size="10.5" font-weight="${isSelected ? '750' : '620'}" fill="var(--af-ink, #1C1917)" stroke="var(--af-surface, #FFFDF9)" stroke-width="3.5" paint-order="stroke">${label}</text>
        </g>
      `;
    }).join('');

    return `
      <div class="af-starmap-wrap">
        <div class="af-starmap-head">
          <div class="af-starmap-title-row">
            《毛选》${TOPICS.length} 篇核心思想星图 <span class="pf-m-hide" style="font-weight:500;color:var(--af-ink-3);">· 点击任意节点高亮思想渊源与延展脉络，下方展开朱墨精读台与仿真沙盒</span>
            <span class="pf-starmap-swipe-hint">⇄ 左右拖览 · 点击节点精读</span>
          </div>
          <div class="af-starmap-legend">
            <span class="af-legend-item"><span class="af-dot" style="background:var(--af-emerald,#2D6A4F);"></span>已掌握</span>
            <span class="af-legend-item"><span class="af-dot" style="background:var(--pf-gold,#A66A22);"></span>前置渊源 / 配随身听</span>
            <span class="af-legend-item"><span class="af-dot" style="background:var(--af-accent,#9B2226);"></span>当前选中 / 后继延展</span>
          </div>
        </div>
        <div class="af-pan-shell">
          <div class="af-starmap-scroll">
            <svg class="af-starmap-svg" viewBox="0 0 1280 660" role="img" aria-label="求是天枢 ${TOPICS.length} 篇毛选思想星图">
              <defs>
                <marker id="pf-arrow-edge" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--af-border-strong, #D1C2A3)" />
                </marker>
                <marker id="pf-arrow-gold" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--pf-gold, #A66A22)" />
                </marker>
                <marker id="pf-arrow-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--af-accent, #9B2226)" />
                </marker>
              </defs>
              ${bandSvg}
              <g class="af-starmap-edges">${edgeSvg}</g>
              <g class="af-starmap-nodes">${nodeSvg}</g>
            </svg>
          </div>
        </div>
      </div>
    `;
  }

  function renderGridHtml(filteredTopics) {
    if (!filteredTopics.length) {
      return `<div class="af-empty">当前筛选条件下暂无匹配篇目，请调整支柱或搜索关键词。</div>`;
    }
    return `
      <div class="af-topic-grid">
        ${filteredTopics
          .map((t) => {
            const p = pillarMap.get(t.pillarId);
            const st = getTopicStatus(store, t.id);
            const isSel = t.id === ui.selectedTopicId;
            const hasAudio = Boolean(RADIO_BY_ID[t.id]);
            const statusBadge =
              st === 'mastered'
                ? `<span class="af-badge af-badge-emerald">✓ 已掌握</span>`
                : st === 'learning'
                  ? `<span class="af-badge af-badge-amber">研读中</span>`
                  : `<span class="af-badge af-badge-mono">${escapeHtml(t.year || '')}</span>`;
            return `
              <article class="af-topic-card ${isSel ? 'selected' : ''} ${st === 'mastered' ? 'is-mastered' : ''}" data-select-topic="${escapeHtml(t.id)}" tabindex="0">
                <div style="display:flex;flex-direction:column;gap:8px;">
                  <div class="af-topic-card-top">
                    <span class="af-badge">
                      <span class="af-dot" style="background:${escapeHtml(p?.color || '#9B2226')};"></span>
                      <span>${escapeHtml(p?.shortName || t.pillarId)}</span>
                    </span>
                    <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:flex-end;">
                      ${hasAudio ? `<span class="af-badge af-badge-accent">🎧 语音精讲</span>` : ''}
                      ${t.tier === 'deep' ? `<span class="af-badge af-badge-amber">✦ 精讲</span>` : ''}
                      ${statusBadge}
                    </div>
                  </div>
                  <h3 class="af-topic-title">${escapeHtml(t.title)}</h3>
                  <p class="af-topic-tagline">${escapeHtml(t.oneLiner || t.subtitle || '')}</p>
                </div>
                ${
                  t.quote?.text
                    ? `<blockquote style="margin:6px 0 0;padding:7px 10px;border-left:2.5px solid var(--af-accent,#9B2226);background:var(--af-surface-2,#F3EDE1);border-radius:0 6px 6px 0;font-size:12px;color:var(--af-ink-2);line-height:1.5;">「${escapeHtml(t.quote.text)}」</blockquote>`
                    : ''
                }
                <div style="display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--af-ink-3);margin-top:8px;">
                  <span>${escapeHtml(t.volume || '《毛泽东选集》')}</span>
                  <span>精读与仿真 →</span>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function isWorkSoloAudio(work) {
    if (!work) return false;
    return Boolean(work.topicId) || (Boolean(work.audioTrackId) && !String(work.audioTrackId).startsWith('vol-'));
  }

  function getFilteredArchiveWorks() {
    const q = ui.archiveQuery.trim().toLowerCase();
    return (WORKS_ARCHIVE || []).filter((w) => {
      if (ui.archiveCollectionId !== 'all' && w.collectionId !== ui.archiveCollectionId) return false;
      if (ui.archivePillarId !== 'all' && w.pillarId !== ui.archivePillarId) return false;
      if (ui.archiveOnlySoloAudio && !isWorkSoloAudio(w)) return false;
      if (q) {
        const col = collectionMap.get(w.collectionId);
        const pillar = pillarMap.get(w.pillarId);
        const tagsStr = Array.isArray(w.tags) ? w.tags.join(' ') : '';
        const hay = `${w.id} ${w.title} ${w.date || ''} ${w.year || ''} ${w.oneLiner || ''} ${w.keyQuote || ''} ${w.background || ''} ${w.deepInsight || ''} ${tagsStr} ${getCollectionFullName(col)} ${getCollectionShortName(col)} ${pillar?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderArchiveListenBtnHtml(work) {
    const trackId = work?.audioTrackId || '';
    const track = trackId ? RADIO_BY_ID[trackId] : null;
    if (!track) {
      const colEps = work ? getAlbumEpisodesForWork(work.id) : [];
      if (colEps.length > 0) {
        const ep = colEps[0];
        const slug = ep.albumSlug || 'study-readings';
        const meta = getSeasonBadgeMeta(slug, ALBUMS_BY_SLUG[slug]);
        const epNum = String(ep.ep || '').padStart(2, '0');
        return `<button type="button" class="af-btn af-btn-secondary af-btn-sm" data-jump-hash="#column/${escapeHtml(slug)}/${escapeHtml(ep.id)}">🎙️ 收录于 ${escapeHtml(meta.code)} 第 ${epNum} 讲 · 直达精读 →</button>`;
      }
      if (work && work.audioTrackId === null) {
        return `<span class="af-badge af-badge-mono" title="本篇暂未设独立导听">📖 纯文精读篇目</span>`;
      }
      return `<button type="button" class="af-btn af-btn-secondary af-btn-sm" data-open-radio-channel="volumes">🎧 打开卷册导听频道</button>`;
    }
    const rState = radioPlayer?.getState?.() || {};
    const isCurrent = rState.activeTrackId === track.id;
    const isPlaying = isCurrent && Boolean(rState.isPlaying);
    const isListened = Boolean(rState.completedIds?.has?.(track.id));
    const isSolo = isWorkSoloAudio(work);
    const isPoem = String(track.id).startsWith('poem-');
    const kindLabel = isPoem ? '诗词导听' : isSolo ? '单篇精讲' : '卷册全景导听';
    const cls = `qf-listen-btn${isPlaying ? ' is-playing' : ''}${isCurrent ? ' is-current' : ''}${isListened ? ' is-listened' : ''}`;
    const label = isPlaying
      ? `⏸ 正在收听${kindLabel}（${escapeHtml(track.title)}）`
      : isCurrent
        ? `▶ 继续收听${kindLabel}（${formatMins(track.durationSec)}）`
        : `🎧 收听${kindLabel}（${formatMins(track.durationSec)}）`;
    return `<button type="button" class="${cls}" data-archive-listen="${escapeHtml(track.id)}">${label}</button>`;
  }

  function renderArchiveCatalogHtml(filtered) {
    if (!filtered.length) {
      return `<div class="af-empty">当前筛选条件下暂无匹配篇目，请切换卷册、支柱或清除搜索词。</div>`;
    }
    return filtered
      .map((w) => {
        const col = collectionMap.get(w.collectionId);
        const pillar = pillarMap.get(w.pillarId);
        const isSel = w.id === ui.selectedWorkId;
        const isCore = Boolean(w.topicId);
        const isSolo = isWorkSoloAudio(w);
        const colEps = getAlbumEpisodesForWork(w.id);
        const colBadgesHtml = colEps
          .map((ep) => {
            const slug = ep.albumSlug || 'breaker-map';
            const meta = getSeasonBadgeMeta(slug, ALBUMS_BY_SLUG[slug]);
            const epNum = String(ep.ep).padStart(2, '0');
            return `<span class="pf-archive-col-badge ${meta.badgeClass}" data-archive-col-jump="#column/${escapeHtml(slug)}/${escapeHtml(ep.id)}" title="直达${escapeHtml(meta.seasonTag)}《${escapeHtml(meta.title)}》第 ${epNum} 讲精研专栏：${escapeHtml(ep.title)}">🎙️ ${escapeHtml(meta.code)}·${epNum} →</span>`;
          })
          .join('');
        return `
          <button
            type="button"
            class="pf-archive-item ${isSel ? 'active' : ''} ${isCore ? 'is-core' : ''}"
            data-select-work="${escapeHtml(w.id)}"
            aria-pressed="${isSel ? 'true' : 'false'}"
          >
            <div class="pf-archive-item-top">
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                <span class="af-badge af-badge-mono">${escapeHtml(w.volOrder || w.year || '')}</span>
                <span class="af-badge">${escapeHtml(getCollectionShortName(col, w.collectionId))}</span>
                ${pillar ? `<span class="af-dot" style="background:${escapeHtml(pillar.color || '#9B2226')};" title="${escapeHtml(pillar.name)}"></span>` : ''}
              </div>
              <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;justify-content:flex-end;">
                ${colBadgesHtml}
                ${isCore ? `<span class="af-badge af-badge-accent">✦ 星图</span>` : ''}
                ${isSolo ? `<span class="af-badge af-badge-amber" title="配有独立单篇/诗词精讲音频">🎧</span>` : ''}
              </div>
            </div>
            <h3 class="pf-archive-item-title">${escapeHtml(w.title)}</h3>
            <p class="pf-archive-item-sub">${escapeHtml(w.oneLiner || w.keyQuote || '')}</p>
          </button>
        `;
      })
      .join('');
  }

  function renderArchiveReaderHtml(work, filteredList) {
    if (!work) {
      return `<div class="af-empty">请从左侧卷目中选择任意一篇著作，查看历史背景、名句朱砂框与方法论深解。</div>`;
    }
    const col = collectionMap.get(work.collectionId);
    const pillar = pillarMap.get(work.pillarId);
    const isPoem = work.collectionId === 'poems';
    const isSpeaking = ui.speakingWorkId === work.id;
    const list = Array.isArray(filteredList) && filteredList.length ? filteredList : (WORKS_ARCHIVE || []);
    const idx = list.findIndex((x) => x.id === work.id);
    const prevWork = idx > 0 ? list[idx - 1] : null;
    const nextWork = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
    const tags = Array.isArray(work.tags) ? work.tags : [];

    return `
      <article class="pf-archive-reader" id="pf-archive-reader" aria-label="著作全目精读卡">
        <div class="pf-archive-reader-head">
          <div class="pf-archive-reader-head-main">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;">
              <span class="af-badge af-badge-accent">${escapeHtml(getCollectionFullName(col, work.collectionId))}</span>
              <span class="af-badge af-badge-mono">${escapeHtml(work.date || work.year || '')}</span>
              ${
                pillar
                  ? `<span class="af-badge"><span class="af-dot" style="background:${escapeHtml(pillar.color || '#9B2226')};"></span><span>${escapeHtml(pillar.shortName || pillar.name)}</span></span>`
                  : ''
              }
              ${work.topicId ? `<span class="af-badge af-badge-emerald">✦ 36 篇核心星图经典</span>` : ''}
            </div>
            <h2 class="pf-archive-reader-title">${escapeHtml(work.title)}</h2>
            <p class="af-wb-subtitle" style="margin:0;">${escapeHtml(work.oneLiner || '')}</p>
          </div>
        </div>

        ${
          work.keyQuote
            ? `
          <blockquote class="pf-archive-quote-box ${isPoem ? 'is-poem' : ''}">
            <div style="font-size:11px;font-weight:750;letter-spacing:0.06em;color:var(--af-accent,#9B2226);margin-bottom:5px;">
              ${isPoem ? '【经典诗词 · 韵律名句】' : '【核心名句朱砂框】'}
            </div>
            <p class="pf-archive-quote-text">${isPoem ? escapeHtml(work.keyQuote) : `「${escapeHtml(work.keyQuote)}」`}</p>
          </blockquote>
        `
            : ''
        }

        <div class="pf-archive-detail-grid">
          <div class="pf-archive-detail-card is-bg">
            <div class="af-wb-label" style="color:var(--pf-indigo,#1D3557);">01 · 【历史背景】</div>
            <p style="margin:0;font-size:13.5px;line-height:1.7;color:var(--af-ink-2);">${escapeHtml(work.background || '收录于毛主席著作全目大库，记录特定历史阶段的实践问题与思想脉络。')}</p>
          </div>
          <div class="pf-archive-detail-card is-insight">
            <div class="af-wb-label" style="color:var(--af-emerald,#2D6A4F);">02 · 【方法论深解】</div>
            <p style="margin:0;font-size:13.5px;line-height:1.7;color:var(--af-ink-2);">${escapeHtml(work.deepInsight || work.oneLiner || '')}</p>
          </div>
        </div>

        ${
          tags.length
            ? `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span style="font-size:12px;color:var(--af-ink-3);">关键词：</span>
                ${tags.map((tg) => `<span class="af-badge af-badge-mono">#${escapeHtml(tg)}</span>`).join('')}
              </div>`
            : ''
        }

        <div class="pf-archive-actions-row" style="padding-top:4px;">
          ${renderArchiveListenBtnHtml(work)}
          <button type="button" class="af-btn af-btn-secondary af-btn-sm pf-archive-speak-btn ${isSpeaking ? 'is-speaking' : ''}" data-archive-speak="${escapeHtml(work.id)}">
            ${isSpeaking ? '⏹ 正在语音伴读本篇' : '🎙️ 语音伴读本篇导读'}
          </button>
          ${
            work.topicId
              ? `<button type="button" class="af-btn af-btn-primary af-btn-sm" data-select-topic="${escapeHtml(work.topicId)}">✦ 进入星图深度精读与仿真 →</button>`
              : ''
          }
          <button type="button" class="af-btn af-btn-ghost af-btn-sm" data-archive-to-ai="${escapeHtml(work.id)}">
            🧠 带入 AI 研习台深挖 →
          </button>
        </div>

        ${renderColumnCrosslinkHtml(getAlbumEpisodesForWork(work.id))}

        <div class="af-wb-cta-bar" style="padding-top:10px;border-top:1px solid var(--af-border);">
          <div style="font-size:12px;color:var(--af-ink-3);">
            卷目位置：第 ${idx >= 0 ? idx + 1 : 1} / ${list.length} 篇
          </div>
          <div class="af-wb-cta-group">
            ${prevWork ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-work="${escapeHtml(prevWork.id)}">← ${escapeHtml(shortTitle(prevWork.title))}</button>` : ''}
            ${nextWork ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-work="${escapeHtml(nextWork.id)}">${escapeHtml(shortTitle(nextWork.title))} →</button>` : ''}
          </div>
        </div>
      </article>
    `;
  }

  function renderArchiveExplorerHtml() {
    const filtered = getFilteredArchiveWorks();
    if (filtered.length && !filtered.some((w) => w.id === ui.selectedWorkId)) {
      ui.selectedWorkId = filtered[0].id;
    }
    const selectedWork = workMap.get(ui.selectedWorkId) || filtered[0] || WORKS_ARCHIVE?.[0];

    const colPillsHtml = [
      `<button type="button" class="af-pill ${ui.archiveCollectionId === 'all' ? 'active' : ''}" data-archive-col="all"><span>全部<span class="pf-m-hide">全目</span> (${WORKS_ARCHIVE.length})</span></button>`,
      ...(WORK_COLLECTIONS || []).map((c) => {
        const cnt = (WORKS_ARCHIVE || []).filter((w) => w.collectionId === c.id).length;
        const label = getCollectionShortName(c, c.id);
        return `<button type="button" class="af-pill ${ui.archiveCollectionId === c.id ? 'active' : ''}" data-archive-col="${escapeHtml(c.id)}">${c.color ? `<span class="af-dot" style="background:${escapeHtml(c.color)};"></span>` : ''}<span>${escapeHtml(label)} (${cnt})</span></button>`;
      }),
    ].join('');

    const pillarPillsHtml = [
      `<button type="button" class="af-pill ${ui.archivePillarId === 'all' ? 'active' : ''}" data-archive-pillar="all">全部支柱</button>`,
      ...PILLARS.map(
        (p) => `<button type="button" class="af-pill ${ui.archivePillarId === p.id ? 'active' : ''}" data-archive-pillar="${escapeHtml(p.id)}"><span class="af-dot" style="background:${escapeHtml(p.color || '#9B2226')};"></span><span>${escapeHtml(p.shortName || p.name)}</span></button>`
      ),
    ].join('');

    return `
      <section class="pf-archive-explorer" aria-label="210 篇毛主席著作全目大库">
        <div class="pf-archive-toolbar">
          <div class="pf-archive-col-pills" role="group" aria-label="按七大卷册合集筛选">
            ${colPillsHtml}
          </div>
          <div class="pf-archive-subfilters">
            <div class="af-pills pf-archive-pillar-pills" role="group" aria-label="按六大思想支柱筛选">
              ${pillarPillsHtml}
            </div>
            <div class="pf-toolbar-controls">
              <label class="pf-toolbar-check">
                <input type="checkbox" id="pf-archive-solo-audio" ${ui.archiveOnlySoloAudio ? 'checked' : ''} />
                <span>仅看有独立精讲音频</span>
              </label>
              <div class="af-search-wrap pf-toolbar-search">
                <span class="af-search-icon" aria-hidden="true">⌕</span>
                <input type="search" class="af-input" id="pf-archive-search" value="${escapeHtml(ui.archiveQuery)}" placeholder="检索篇名、年份、名句、要旨或标签…" aria-label="检索全目著作" />
              </div>
            </div>
          </div>
        </div>

        <div class="pf-archive-layout">
          <div class="pf-archive-catalog" id="pf-archive-list-host" aria-label="著作卷目列表">
            ${renderArchiveCatalogHtml(filtered)}
          </div>
          <div id="pf-archive-reader-host" style="min-width:0;">
            ${renderArchiveReaderHtml(selectedWork, filtered)}
          </div>
        </div>
      </section>
    `;
  }

  function renderListenBtnHtml(topicId) {
    const track = RADIO_BY_ID[topicId];
    if (!track) {
      return `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-open-radio-channel="maoxuan">🎧 打开《毛选》随身听</button>`;
    }
    const rState = radioPlayer?.getState?.() || {};
    const isCurrent = rState.activeTrackId === track.id;
    const isPlaying = isCurrent && Boolean(rState.isPlaying);
    const isListened = Boolean(rState.completedIds?.has?.(track.id));
    const cls = `qf-listen-btn${isPlaying ? ' is-playing' : ''}${isCurrent ? ' is-current' : ''}${isListened ? ' is-listened' : ''}`;
    const label = isPlaying
      ? `⏸ 正在收听精讲`
      : isCurrent
        ? `▶ 继续收听精讲（${formatMins(track.durationSec)}）`
        : `🎧 ${isListened ? '重听本篇精讲' : '听本篇随身听精讲'}（${formatMins(track.durationSec)}）`;
    return `<button type="button" class="${cls}" data-topic-listen="${escapeHtml(track.id)}">${label}</button>`;
  }

  function renderFiveDimFpHtml(topic) {
    const fp = FP_CURRICULUM_PRAXIS?.[topic.id];
    if (!fp) return '';
    const isRevealed = ui.selfCheckRevealed.has(topic.id);

    const dims = [
      { no: '①', title: '主要矛盾锁定', val: fp.mainContradiction, tone: 'var(--af-accent,#9B2226)' },
      { no: '②', title: '实践锚点与事实来源', val: fp.practiceAnchor, tone: 'var(--af-emerald,#2D6A4F)' },
      { no: '③', title: '力量结构与敌我友光谱', val: fp.forceStructure, tone: 'var(--pf-indigo,#1D3557)' },
      { no: '④', title: '矛盾转化与质变条件', val: fp.transformationCondition, tone: 'var(--pf-gold,#A66A22)' },
      { no: '⑤', title: '适用边界与防教条警示', val: fp.applicabilityBoundary, tone: 'var(--af-accent,#9B2226)' },
    ];

    return `
      <section class="fp-card" aria-label="五维第一性原理方法论骨架" style="margin-top:6px;">
        <div class="fp-card-head">
          <div>
            <div class="af-wb-label" style="margin-bottom:2px;">FIVE-DIMENSIONAL PRAXIS SKELETON · 五维方法论骨架</div>
            <h3 class="fp-card-title" style="font-size:15px;">主要矛盾 · 实践锚点 · 力量结构 · 转化条件 · 适用边界</h3>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="fp-tier-badge">${fp.tier === 'deep' ? '深度五维解剖' : '标准五维骨架'}</span>
          </div>
        </div>

        <div class="pf-fp-dim-grid">
          ${dims
            .filter((d) => d.val)
            .map(
              (d) => `
            <div class="fp-drop-card">
              <div style="font-size:12px;font-weight:750;color:${d.tone};margin-bottom:4px;">${d.no} ${d.title}</div>
              <div style="font-size:13px;line-height:1.6;color:var(--af-ink-2);">${escapeHtml(d.val)}</div>
            </div>
          `
            )
            .join('')}
        </div>

        ${
          fp.selfCheckPrompt
            ? `
          <div class="fp-reveal-box" style="margin-top:8px;background:var(--af-surface-2,#F3EDE1);border:1px solid var(--af-border-strong,#D1C2A3);border-radius:10px;padding:12px 14px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:12.5px;color:var(--af-accent,#9B2226);">掩卷思考与原著深解（可选展开）</strong>
              <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-reveal-selfcheck="${escapeHtml(topic.id)}">
                ${isRevealed ? '收起参考要旨' : '展开参考要旨'}
              </button>
            </div>
            <p style="margin:7px 0 0;font-size:13.5px;line-height:1.6;color:var(--af-ink);font-weight:600;">${escapeHtml(fp.selfCheckPrompt)}</p>
            ${
              isRevealed && fp.selfCheckAnswer
                ? `<div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--af-border-strong);font-size:13px;line-height:1.65;color:var(--af-ink-2);"><strong style="color:var(--af-ink);">【方法论深解】</strong>${escapeHtml(fp.selfCheckAnswer)}</div>`
                : ''
            }
          </div>
        `
            : ''
        }
      </section>
    `;
  }

  function renderPoeGateHtml(topic) {
    const resolved = resolveLabModel(topic.labId || topic.id);
    const proto = LAB_PROTOCOLS?.[topic.labId] || LAB_PROTOCOLS?.[resolved.model] || null;
    if (!proto?.poe) return '';
    const poe = proto.poe;
    const saved = ui.poePicked[topic.id] || {};
    const options = Array.isArray(poe.options) ? poe.options : [];
    const refOpt = options.find((o) => o.id === poe.correctId);

    return `
      <div class="pf-poe-box" style="margin-bottom:10px;padding:12px 14px;border-radius:10px;background:var(--af-surface-2,#F3EDE1);border:1px solid var(--af-border-strong,#D1C2A3);">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <strong style="font-size:12.5px;color:var(--af-ink);">开放式思维实验引导（可选 · 下方画布已直接开放）</strong>
          <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-poe-reveal="${escapeHtml(topic.id)}">
            ${saved.showExplain ? '收起原著机制解析' : '直接查看原著机制解析'}
          </button>
        </div>
        <p style="margin:0 0 8px;font-size:13px;line-height:1.55;color:var(--af-ink-2);">${escapeHtml(poe.prompt)}</p>
        <div style="display:flex;flex-wrap:wrap;gap:7px;">
          ${options
            .map((opt) => {
              const picked = saved.optionId === opt.id;
              const styleExtra = picked
                ? 'border-color:var(--af-accent-border);background:var(--af-accent-soft);color:var(--af-accent);'
                : '';
              return `
                <button type="button" class="af-btn af-btn-secondary af-btn-xs" style="${styleExtra}" data-poe-option="${escapeHtml(opt.id)}" data-poe-topic="${escapeHtml(topic.id)}">
                  ${escapeHtml(opt.label)}
                </button>
              `;
            })
            .join('')}
        </div>
        ${
          saved.showExplain
            ? `
          <div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:var(--af-surface,#FFFDF9);border-left:3px solid var(--pf-gold,#A66A22);font-size:12.5px;line-height:1.6;color:var(--af-ink-2);">
            <strong style="color:var(--af-ink);">原著机制对照${refOpt ? `（${escapeHtml(refOpt.label)}）` : ''}：</strong>
            ${escapeHtml(poe.explanation || '')}
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  function renderWorkbenchHtml(topic) {
    if (!topic) {
      return `<div class="af-empty">点击上方星图节点或篇目卡片，展开精读工作台与互动方法论沙盒。</div>`;
    }
    const pillar = pillarMap.get(topic.pillarId);
    const st = getTopicStatus(store, topic.id);

    const prereqChips = (topic.prereqIds || topic.prerequisites || [])
      .map((id) => topicMap.get(id))
      .filter(Boolean)
      .map((pt) => `<button type="button" class="af-chip" data-select-topic="${escapeHtml(pt.id)}">← ${escapeHtml(pt.title)}</button>`)
      .join('');

    const nextChips = TOPICS.filter((cand) => (cand.prereqIds || cand.prerequisites || []).includes(topic.id))
      .map((nt) => `<button type="button" class="af-chip" data-select-topic="${escapeHtml(nt.id)}">${escapeHtml(nt.title)} →</button>`)
      .join('');

    const relatedNotes = (topic.relatedNoteIds || [])
      .map((id) => noteMap.get(id))
      .filter(Boolean);

    const idx = TOPICS.findIndex((t) => t.id === topic.id);
    const prevTopic = idx > 0 ? TOPICS[idx - 1] : null;
    const nextTopic = idx >= 0 && idx < TOPICS.length - 1 ? TOPICS[idx + 1] : null;
    const resolvedLab = resolveLabModel(topic.labId || topic.id);

    return `
      <section class="af-workbench" id="pf-topic-workbench" aria-label="毛选名篇精读工作台">
        <div class="af-wb-header">
          <div class="pf-wb-head-main">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;">
              <span class="af-badge">
                <span class="af-dot" style="background:${escapeHtml(pillar?.color || '#9B2226')};"></span>
                <span>${escapeHtml(pillar?.name || topic.pillarId)}</span>
              </span>
              <span class="af-badge af-badge-mono">${escapeHtml(topic.year || '')}</span>
              <span class="af-badge af-badge-accent">${escapeHtml(topic.volume || '《毛泽东选集》')}</span>
              ${topic.tier === 'deep' ? `<span class="af-badge af-badge-amber">✦ 深度精讲</span>` : ''}
            </div>
            <h2 class="af-wb-title">${escapeHtml(topic.title)}</h2>
            <p class="af-wb-subtitle">${escapeHtml(topic.subtitle || topic.oneLiner || '')}</p>
          </div>

          <div class="pf-wb-head-actions">
            ${renderListenBtnHtml(topic.id)}
            <div class="af-wb-status-bar" role="group" aria-label="篇目掌握状态">
              <button type="button" class="af-btn af-btn-xs ${st === 'none' ? 'af-btn-ink' : 'af-btn-secondary'}" data-set-status="none">未开启</button>
              <button type="button" class="af-btn af-btn-xs ${st === 'learning' ? 'af-btn-ink' : 'af-btn-secondary'}" data-set-status="learning">研读中</button>
              <button type="button" class="af-btn af-btn-xs ${st === 'mastered' ? 'af-btn-emerald' : 'af-btn-secondary'}" data-set-status="mastered">✓ 已掌握</button>
            </div>
          </div>
        </div>

        ${
          topic.quote?.text
            ? `
          <blockquote class="pf-quote-block" style="margin:0;padding:14px 18px;border-left:4px solid var(--af-accent,#9B2226);background:var(--af-surface-2,#F3EDE1);border-radius:0 10px 10px 0;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.05em;color:var(--af-accent,#9B2226);margin-bottom:4px;">【原文要旨 · 经典朱砂摘引】</div>
            <p style="margin:0;font-size:15.5px;line-height:1.7;color:var(--af-ink);font-weight:600;">「${escapeHtml(topic.quote.text)}」</p>
            ${topic.quote.source ? `<footer style="margin-top:6px;font-size:12px;color:var(--af-ink-3);text-align:right;">—— ${escapeHtml(topic.quote.source)}</footer>` : ''}
          </blockquote>
        `
            : ''
        }

        <div class="af-wb-grid">
          <div class="af-wb-section">
            <div class="af-wb-label">01 · 历史背景与问题意识</div>
            <div class="af-intuition-box">${escapeHtml(topic.background || topic.oneLiner || '')}</div>

            <div class="af-wb-label" style="margin-top:10px;">02 · 核心论断分层精解</div>
            <div class="af-theorem-list">
              ${(topic.coreArguments || [])
                .map(
                  (arg, idx2) => `
                <div class="af-theorem-card">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                    <div class="af-theorem-name">${idx2 + 1}. ${escapeHtml(arg.heading || arg.title || '')}</div>
                    ${arg.tag ? `<span class="af-badge af-badge-mono">${escapeHtml(arg.tag)}</span>` : ''}
                  </div>
                  <div class="af-theorem-stmt" style="margin-top:4px;line-height:1.65;">${escapeHtml(arg.detail || arg.content || '')}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="af-wb-section">
            <div class="af-wb-label">03 · 【现实推演】当代深化解读</div>
            <div class="af-card" style="line-height:1.7;font-size:13.5px;color:var(--af-ink-2);border-left:3px solid var(--af-emerald,#2D6A4F);">
              ${escapeHtml(topic.modernInsight || '')}
            </div>

            ${
              (topic.keyConcepts || []).length
                ? `
              <div class="af-wb-label" style="margin-top:10px;">04 · 关键范畴词条</div>
              <div style="display:flex;flex-direction:column;gap:7px;">
                ${topic.keyConcepts
                  .map(
                    (kc) => `
                  <div class="af-card" style="padding:10px 12px;">
                    <strong style="font-size:13px;color:var(--pf-indigo,#1D3557);">${escapeHtml(kc.term)}</strong>
                    <div style="font-size:12.5px;color:var(--af-ink-2);line-height:1.55;margin-top:2px;">${escapeHtml(kc.def)}</div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            `
                : ''
            }

            <div class="af-wb-label" style="margin-top:10px;">05 · 思想脉络与典籍互文</div>
            <div class="af-card" style="display:flex;flex-direction:column;gap:10px;">
              <div>
                <div style="font-size:12px;font-weight:650;color:var(--af-ink-3);margin-bottom:5px;">前置思想渊源</div>
                <div class="af-chip-list">${prereqChips || '<span style="font-size:12px;color:var(--af-ink-3);">本篇为该支柱奠基起点</span>'}</div>
              </div>
              <div>
                <div style="font-size:12px;font-weight:650;color:var(--af-ink-3);margin-bottom:5px;">后继深化篇章</div>
                <div class="af-chip-list">${nextChips || '<span style="font-size:12px;color:var(--af-ink-3);">本篇为该支柱综合高峰</span>'}</div>
              </div>
              ${
                relatedNotes.length
                  ? `
                <div>
                  <div style="font-size:12px;font-weight:650;color:var(--pf-gold,#A66A22);margin-bottom:6px;">📜 关联毛主席读书批注互文（点击直达批注深读台）</div>
                  <div style="display:flex;flex-direction:column;gap:6px;">
                    ${relatedNotes
                      .map(
                        (rn) => `
                      <button type="button" class="af-chip" style="justify-content:space-between;width:100%;text-align:left;padding:7px 10px;" data-open-note="${escapeHtml(rn.id)}">
                        <span><strong>${escapeHtml(rn.bookTitle)}</strong> · <span style="color:var(--af-ink-3);">${escapeHtml(rn.readingSpan || rn.period || '')}</span></span>
                        <span style="color:var(--pf-gold,#A66A22);">朱批互文 →</span>
                      </button>
                    `
                      )
                      .join('')}
                  </div>
                </div>
              `
                  : ''
              }
            </div>
          </div>
        </div>

        ${renderFiveDimFpHtml(topic)}

        <div class="af-topic-lab-wrap" style="margin-top:6px;">
          <div class="af-topic-lab-head" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <div class="af-topic-lab-title" style="font-weight:700;font-size:14px;color:var(--af-ink);">
              互动方法论沙盒：${escapeHtml(resolvedLab.meta.title)}
            </div>
            <span class="af-badge af-badge-mono">INTERACTIVE SANDBOX</span>
          </div>
          ${renderPoeGateHtml(topic)}
          <div id="pf-topic-lab-mount"></div>
        </div>

        ${
          (topic.references || []).length
            ? `
          <div style="font-size:12px;color:var(--af-ink-3);padding-top:4px;">
            <strong>【批注出处与文献版本】</strong>
            ${topic.references.map((r) => `${escapeHtml(r.title)}（${escapeHtml(r.source || '')}）`).join('；')}
          </div>
        `
            : ''
        }

        ${renderColumnCrosslinkHtml(getAlbumEpisodesForTopic(topic.id))}

        <div class="af-wb-cta-bar">
          <div class="af-wb-cta-group">
            <button type="button" class="af-btn af-btn-primary" data-goto-research="${escapeHtml(topic.id)}">
              带入 AI 共研台深挖 →
            </button>
            <button type="button" class="af-btn af-btn-ghost af-btn-sm" data-goto-dojo="${escapeHtml(topic.id)}" style="color:var(--af-ink-2);text-decoration:underline;text-underline-offset:3px;">
              自选原文核对练习（可选）
            </button>
          </div>
          <div class="af-wb-cta-group">
            ${prevTopic ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-topic="${escapeHtml(prevTopic.id)}">← ${escapeHtml(shortTitle(prevTopic.title))}</button>` : ''}
            ${nextTopic ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-topic="${escapeHtml(nextTopic.id)}">${escapeHtml(shortTitle(nextTopic.title))} →</button>` : ''}
          </div>
        </div>
      </section>
    `;
  }

  function mountTopicLab(topic) {
    cleanupLab();
    if (!topic || !rootEl) return;
    const host = rootEl.querySelector('#pf-topic-lab-mount');
    if (!host) return;
    ui.labHandle = mountLab(host, topic.labId || topic.id, {});
  }

  function syncRadioButtons() {
    if (!ui.mounted || !rootEl) return;
    const rState = radioPlayer?.getState?.() || {};
    rootEl.querySelectorAll('[data-topic-listen]').forEach((btn) => {
      const id = btn.dataset.topicListen;
      const track = RADIO_BY_ID[id];
      if (!track) return;
      const isCurrent = rState.activeTrackId === track.id;
      const isPlaying = isCurrent && Boolean(rState.isPlaying);
      const isListened = Boolean(rState.completedIds?.has?.(track.id));
      btn.classList.toggle('is-playing', isPlaying);
      btn.classList.toggle('is-current', isCurrent);
      btn.classList.toggle('is-listened', isListened);
      btn.textContent = isPlaying
        ? '⏸ 正在收听精讲'
        : isCurrent
          ? `▶ 继续收听精讲（${formatMins(track.durationSec)}）`
          : `🎧 ${isListened ? '重听本篇精讲' : '听本篇随身听精讲'}（${formatMins(track.durationSec)}）`;
    });

    rootEl.querySelectorAll('[data-archive-listen]').forEach((btn) => {
      const id = btn.dataset.archiveListen;
      const track = RADIO_BY_ID[id];
      if (!track) return;
      const work = workMap.get(ui.selectedWorkId);
      const isCurrent = rState.activeTrackId === track.id;
      const isPlaying = isCurrent && Boolean(rState.isPlaying);
      const isListened = Boolean(rState.completedIds?.has?.(track.id));
      const isSolo = isWorkSoloAudio(work);
      const isPoem = String(track.id).startsWith('poem-');
      const kindLabel = isPoem ? '诗词导听' : isSolo ? '单篇精讲' : '卷册全景导听';
      btn.classList.toggle('is-playing', isPlaying);
      btn.classList.toggle('is-current', isCurrent);
      btn.classList.toggle('is-listened', isListened);
      btn.textContent = isPlaying
        ? `⏸ 正在收听${kindLabel}（${track.title}）`
        : isCurrent
          ? `▶ 继续收听${kindLabel}（${formatMins(track.durationSec)}）`
          : `🎧 收听${kindLabel}（${formatMins(track.durationSec)}）`;
    });
  }

  function syncModeChrome() {
    if (!rootEl) return;
    const isArchive = ui.viewMode === 'archive';
    rootEl.querySelectorAll('[data-curr-mode]').forEach((b) => {
      const active = b.dataset.currMode === ui.viewMode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    const starmapToolbar = rootEl.querySelector('#pf-curr-starmap-toolbar');
    if (starmapToolbar) starmapToolbar.hidden = isArchive;
    const wbHost = rootEl.querySelector('#pf-curr-workbench-host');
    if (wbHost) wbHost.hidden = isArchive;
  }

  function ensureShell() {
    if (ui.mounted || !rootEl) return;
    ui.mounted = true;

    const deepCount = TOPICS.filter((t) => t.tier === 'deep').length;

    rootEl.innerHTML = `
      <div class="af-page">
        <div class="af-page-head">
          <div style="min-width:0;">
            <h1 class="af-page-title">《毛泽东选集》星图与著作全目大库</h1>
            <p class="af-page-sub">六大思想支柱 ${TOPICS.length} 篇核心星图（五维骨架与交互仿真）+ ${WORKS_ARCHIVE.length} 篇毛主席著作全目大库，直连读书批注与随身听。</p>
          </div>
          <div class="af-seg-tabs pf-curr-mode-tabs" role="tablist" aria-label="著作全库视图切换">
            <button type="button" class="af-seg-tab active" data-curr-mode="starmap" role="tab" aria-selected="true"><span aria-hidden="true">✦</span><span><span class="pf-m-hide">${TOPICS.length}篇</span>核心星图</span></button>
            <button type="button" class="af-seg-tab" data-curr-mode="archive" role="tab" aria-selected="false"><span aria-hidden="true">📚</span><span>${WORKS_ARCHIVE.length}<span class="pf-m-hide">篇著作</span>全目<span class="pf-m-hide">库</span></span></button>
            <button type="button" class="af-seg-tab" data-curr-mode="grid" role="tab" aria-selected="false"><span aria-hidden="true">▤</span><span>精读网格</span></button>
          </div>
        </div>

        <div id="pf-curr-kpi-host"></div>

        <div id="pf-curr-starmap-toolbar" class="af-toolbar pf-curr-starmap-toolbar">
          <div class="af-pills" id="pf-curr-pillar-pills" aria-label="按六大支柱筛选"></div>
          <div class="pf-toolbar-controls">
            <label class="pf-toolbar-check">
              <input type="checkbox" id="pf-curr-deep-only" />
              <span>仅看 ${deepCount} 篇精讲</span>
            </label>
            <div class="af-search-wrap pf-toolbar-search">
              <span class="af-search-icon" aria-hidden="true">⌕</span>
              <input type="search" class="af-input" id="pf-curr-search" placeholder="搜索篇名、名句、年份…" aria-label="搜索毛选篇目" />
            </div>
          </div>
        </div>

        <div id="pf-curr-main-host"></div>
        <div id="pf-curr-workbench-host"></div>
      </div>
    `;

    rootEl.addEventListener('click', (e) => {
      const modeBtn = e.target.closest('[data-curr-mode]');
      if (modeBtn) {
        ui.viewMode = modeBtn.dataset.currMode;
        syncModeChrome();
        updateMainOnly();
        if (ui.viewMode !== 'archive') updateWorkbenchOnly();
        return;
      }

      const colBtn = e.target.closest('[data-archive-col]');
      if (colBtn) {
        ui.archiveCollectionId = colBtn.dataset.archiveCol;
        const filtered = getFilteredArchiveWorks();
        if (filtered.length && !filtered.some((w) => w.id === ui.selectedWorkId)) {
          ui.selectedWorkId = filtered[0].id;
        }
        updateMainOnly();
        return;
      }

      const archPillarBtn = e.target.closest('[data-archive-pillar]');
      if (archPillarBtn) {
        ui.archivePillarId = archPillarBtn.dataset.archivePillar;
        const filtered = getFilteredArchiveWorks();
        if (filtered.length && !filtered.some((w) => w.id === ui.selectedWorkId)) {
          ui.selectedWorkId = filtered[0].id;
        }
        updateMainOnly();
        return;
      }

      const archColJump = e.target.closest('[data-archive-col-jump]');
      if (archColJump) {
        e.stopPropagation();
        const targetHash = archColJump.dataset.archiveColJump;
        if (targetHash) {
          if (typeof ctx.nav?.navigate === 'function') ctx.nav.navigate(targetHash);
          else if (typeof ctx.navigate === 'function') ctx.navigate(targetHash);
          else location.hash = targetHash;
        }
        return;
      }

      const selectWorkBtn = e.target.closest('[data-select-work]');
      if (selectWorkBtn) {
        const wid = selectWorkBtn.dataset.selectWork;
        if (workMap.has(wid)) {
          ui.selectedWorkId = wid;
          updateArchiveReaderOnly();
          const reader = rootEl.querySelector('#pf-archive-reader');
          if (reader && window.innerWidth <= 1080) {
            reader.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
        return;
      }

      const archListenBtn = e.target.closest('[data-archive-listen]');
      if (archListenBtn) {
        const trackId = archListenBtn.dataset.archiveListen;
        if (typeof radioPlayer?.toggleTrack === 'function') {
          radioPlayer.toggleTrack(trackId);
        } else if (typeof radioPlayer?.playTrack === 'function') {
          radioPlayer.playTrack(trackId);
        }
        return;
      }

      const archSpeakBtn = e.target.closest('[data-archive-speak]');
      if (archSpeakBtn) {
        const wid = archSpeakBtn.dataset.archiveSpeak;
        const work = workMap.get(wid);
        if (work) {
          if (typeof radioPlayer?.speakArchiveWork === 'function') {
            ui.speakingWorkId = ui.speakingWorkId === wid ? '' : wid;
            radioPlayer.speakArchiveWork(work);
            updateArchiveReaderOnly();
          } else {
            toast('当前随身听模块正在加载语音伴读能力，请稍候重试。', 'info');
          }
        }
        return;
      }

      const archAiBtn = e.target.closest('[data-archive-to-ai]');
      if (archAiBtn) {
        const work = workMap.get(archAiBtn.dataset.archiveToAi);
        if (work) {
          navigate('research', {
            mode: 'exegesis',
            topicId: work.topicId || '',
            prompt: `请结合毛主席著作《${work.title}》（${work.date || work.year || ''}）的历史背景与核心名句「${work.keyQuote || work.oneLiner || ''}」，从主要矛盾与实践方法论角度做深入剖析。`,
          });
        }
        return;
      }

      const pillarBtn = e.target.closest('[data-pillar-filter]');
      if (pillarBtn) {
        ui.pillarId = pillarBtn.dataset.pillarFilter;
        const list = getFilteredTopics();
        if (list.length && !list.some((t) => t.id === ui.selectedTopicId)) {
          ui.selectedTopicId = list[0].id;
        }
        update();
        return;
      }

      const listenBtn = e.target.closest('[data-topic-listen]');
      if (listenBtn) {
        const trackId = listenBtn.dataset.topicListen;
        if (typeof radioPlayer?.toggleTrack === 'function') {
          radioPlayer.toggleTrack(trackId, { channel: 'maoxuan' });
        } else if (typeof radioPlayer?.playTrack === 'function') {
          radioPlayer.playTrack(trackId);
        }
        return;
      }

      const openRadioBtn = e.target.closest('[data-open-radio-channel]');
      if (openRadioBtn) {
        radioPlayer?.openRadioDrawer?.(openRadioBtn.dataset.openRadioChannel || 'maoxuan');
        return;
      }

      const statusBtn = e.target.closest('[data-set-status]');
      if (statusBtn) {
        const nextStatus = statusBtn.dataset.setStatus;
        setTopicStatusSafe(store, ui.selectedTopicId, nextStatus);
        toast(
          nextStatus === 'mastered'
            ? '已点亮本篇「已掌握」状态'
            : nextStatus === 'learning'
              ? '已标记为「正在研读」'
              : '已重置本篇学习状态',
          'success'
        );
        update();
        return;
      }

      const revealBtn = e.target.closest('[data-reveal-selfcheck]');
      if (revealBtn) {
        const tid = revealBtn.dataset.revealSelfcheck;
        if (ui.selfCheckRevealed.has(tid)) ui.selfCheckRevealed.delete(tid);
        else ui.selfCheckRevealed.add(tid);
        updateWorkbenchOnly();
        return;
      }

      const poeRevealBtn = e.target.closest('[data-poe-reveal]');
      if (poeRevealBtn) {
        const tid = poeRevealBtn.dataset.poeReveal;
        const prev = ui.poePicked[tid] || {};
        ui.poePicked[tid] = { ...prev, showExplain: !prev.showExplain };
        updateWorkbenchOnly();
        return;
      }

      const poeBtn = e.target.closest('[data-poe-option]');
      if (poeBtn) {
        const tid = poeBtn.dataset.poeTopic;
        const optId = poeBtn.dataset.poeOption;
        ui.poePicked[tid] = { optionId: optId, showExplain: true };
        updateWorkbenchOnly();
        return;
      }

      const noteBtn = e.target.closest('[data-open-note]');
      if (noteBtn) {
        const nid = noteBtn.dataset.openNote;
        navigate('notes', nid);
        return;
      }

      const dojoBtn = e.target.closest('[data-goto-dojo]');
      if (dojoBtn) {
        const tid = dojoBtn.dataset.gotoDojo;
        navigate('dojo', tid);
        return;
      }

      const resBtn = e.target.closest('[data-goto-research]');
      if (resBtn) {
        const topic = topicMap.get(resBtn.dataset.gotoResearch);
        if (topic) {
          navigate('research', {
            mode: 'exegesis',
            topicId: topic.id,
            prompt: `请结合《${topic.title}》（${topic.year || ''}）的历史现场与核心论断，从主要矛盾、实践锚点与当代迁移三个层次为我逐段精讲。`,
          });
        }
        return;
      }

      const selectEl = e.target.closest('[data-select-topic]');
      if (selectEl) {
        const tid = selectEl.dataset.selectTopic;
        if (topicMap.has(tid)) {
          if (ui.viewMode === 'archive') {
            ui.viewMode = 'starmap';
            ui.pillarId = 'all';
            ui.onlyDeep = false;
            syncModeChrome();
          }
          ui.selectedTopicId = tid;
          update();
          const wb = rootEl.querySelector('#pf-topic-workbench');
          if (wb && !e.target.closest('#pf-topic-workbench')) {
            wb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }
      }
    });

    rootEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const selectEl = e.target.closest('[data-select-topic]');
      if (selectEl && selectEl.tagName !== 'BUTTON') {
        e.preventDefault();
        const tid = selectEl.dataset.selectTopic;
        if (topicMap.has(tid)) {
          ui.selectedTopicId = tid;
          update();
        }
      }
    });

    rootEl.addEventListener('input', (e) => {
      if (e.target.id === 'pf-curr-search') {
        ui.query = e.target.value || '';
        updateMainOnly();
      } else if (e.target.id === 'pf-archive-search') {
        ui.archiveQuery = e.target.value || '';
        updateArchiveListOnly();
      }
    });

    rootEl.addEventListener('change', (e) => {
      if (e.target.id === 'pf-curr-deep-only') {
        ui.onlyDeep = Boolean(e.target.checked);
        updateMainOnly();
      } else if (e.target.id === 'pf-archive-solo-audio') {
        ui.archiveOnlySoloAudio = Boolean(e.target.checked);
        updateArchiveListOnly();
      }
    });

    if (typeof radioPlayer?.subscribe === 'function') {
      radioPlayer.subscribe((_s, reason) => {
        if (reason !== 'time') syncRadioButtons();
      });
    }
  }

  function updateArchiveListOnly() {
    if (!rootEl) return;
    const filtered = getFilteredArchiveWorks();
    if (filtered.length && !filtered.some((w) => w.id === ui.selectedWorkId)) {
      ui.selectedWorkId = filtered[0].id;
    }
    const listHost = rootEl.querySelector('#pf-archive-list-host');
    if (listHost) listHost.innerHTML = renderArchiveCatalogHtml(filtered);
    updateArchiveReaderOnly(filtered);
  }

  function updateArchiveReaderOnly(maybeFiltered) {
    if (!rootEl) return;
    const filtered = Array.isArray(maybeFiltered) ? maybeFiltered : getFilteredArchiveWorks();
    rootEl.querySelectorAll('[data-select-work]').forEach((btn) => {
      const isSel = btn.dataset.selectWork === ui.selectedWorkId;
      btn.classList.toggle('active', isSel);
      btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
    });
    const readerHost = rootEl.querySelector('#pf-archive-reader-host');
    if (readerHost) {
      const work = workMap.get(ui.selectedWorkId) || filtered[0] || WORKS_ARCHIVE?.[0];
      readerHost.innerHTML = renderArchiveReaderHtml(work, filtered);
    }
  }

  function updateMainOnly() {
    if (!rootEl) return;
    const mainHost = rootEl.querySelector('#pf-curr-main-host');
    if (!mainHost) return;

    const prevScroll = mainHost.querySelector('.af-starmap-scroll');
    if (prevScroll && !ui.mapFitMode) {
      ui.mapScrollLeft = prevScroll.scrollLeft;
    }
    cleanupPan();

    if (ui.viewMode === 'archive') {
      mainHost.innerHTML = renderArchiveExplorerHtml();
      return;
    }

    const filtered = getFilteredTopics();
    if (ui.viewMode === 'starmap') {
      mainHost.innerHTML = renderStarMapHtml(filtered);
      const scrollEl = mainHost.querySelector('.af-starmap-scroll');
      if (scrollEl && typeof svgPanMod.attachSvgPanBar === 'function') {
        ui.panCleanup = svgPanMod.attachSvgPanBar(scrollEl, {
          initialScrollLeft: ui.mapScrollLeft,
          initialFit: ui.mapFitMode,
          sliderAriaLabel: '横向拖动浏览毛选知识星图',
          onStateChange: ({ scrollLeft, isFit }) => {
            ui.mapScrollLeft = scrollLeft;
            ui.mapFitMode = isFit;
          },
        });
      }
    } else {
      mainHost.innerHTML = renderGridHtml(filtered);
    }
  }

  function updateWorkbenchOnly() {
    if (!rootEl) return;
    const topic = topicMap.get(ui.selectedTopicId) || TOPICS[0];
    const wbHost = rootEl.querySelector('#pf-curr-workbench-host');
    if (wbHost) {
      wbHost.innerHTML = renderWorkbenchHtml(topic);
      mountTopicLab(topic);
    }
  }

  function update() {
    if (!rootEl) return;
    syncModeChrome();
    const kpiHost = rootEl.querySelector('#pf-curr-kpi-host');
    if (kpiHost) kpiHost.innerHTML = renderKpiStrip();

    const pillsHost = rootEl.querySelector('#pf-curr-pillar-pills');
    if (pillsHost) {
      pillsHost.innerHTML = [
        `<button type="button" class="af-pill ${ui.pillarId === 'all' ? 'active' : ''}" data-pillar-filter="all">全部支柱 (${TOPICS.length})</button>`,
        ...PILLARS.map((p) => {
          const cnt = TOPICS.filter((t) => t.pillarId === p.id).length;
          return `
            <button type="button" class="af-pill ${ui.pillarId === p.id ? 'active' : ''}" data-pillar-filter="${escapeHtml(p.id)}">
              <span class="af-dot" style="background:${escapeHtml(p.color || '#9B2226')};"></span>
              <span>${escapeHtml(p.shortName || p.name)} (${cnt})</span>
            </button>
          `;
        }),
      ].join('');
    }

    updateMainOnly();
    if (ui.viewMode !== 'archive') {
      updateWorkbenchOnly();
    }
  }

  function openArchive(workId = '') {
    ensureShell();
    ui.viewMode = 'archive';
    if (workId && workMap.has(workId)) {
      ui.archiveCollectionId = 'all';
      ui.archivePillarId = 'all';
      ui.archiveOnlySoloAudio = false;
      ui.archiveQuery = '';
      ui.selectedWorkId = workId;
    }
    update();
    if (workId && rootEl) {
      const reader = rootEl.querySelector('#pf-archive-reader');
      if (reader) reader.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function openTopic(id) {
    if (id === 'archive') {
      openArchive('');
      return;
    }
    if (typeof id === 'string' && id.startsWith('archive/')) {
      openArchive(id.slice('archive/'.length));
      return;
    }
    ensureShell();
    if (ui.viewMode === 'archive') {
      ui.viewMode = 'starmap';
    }
    if (id && topicMap.has(id)) {
      ui.pillarId = 'all';
      ui.onlyDeep = false;
      ui.selectedTopicId = id;
    }
    update();
    if (id && rootEl) {
      const wb = rootEl.querySelector('#pf-topic-workbench');
      if (wb) wb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function refresh() {
    ensureShell();
    update();
  }

  return {
    openTopic,
    selectTopic: openTopic,
    openArchive,
    refresh,
    render: refresh,
    cleanup() {
      cleanupLab();
      cleanupPan();
    },
  };
}
