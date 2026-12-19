// 求是天枢 · PraxisForge — 毛主席读书笔记与朱批深解馆视图 (24 部典籍 · 24 讲随身听 · 古籍朱墨批校双栏深读台 · V2.7 精研专栏双向导流与聚焦定位)
import { NOTE_CATEGORIES, READING_NOTES } from './data/reading-notes-data.js';
import { TOPICS } from './data/curriculum-data.js';
import { RADIO_BY_ID, RADIO_TRACKS } from './data/radio-manifest.js';
import * as albumsMod from './data/albums-data.js';
import * as radioMod from './core/radio-player.js';
import * as storeMod from './store.js';

const LOCAL_META_KEY = 'praxisforge_reading_notes_meta_v1';

const SEASON_DISPLAY_META = {
  'breaker-map': { code: 'S1', label: '第一季', title: '破局者地图', toneClass: 'is-s1' },
  'coord-in-change': { code: 'S2', label: '第二季', title: '变局里的坐标', toneClass: 'is-s2' },
  'study-readings': { code: 'S3', label: '第三季', title: '书房的读法', toneClass: 'is-s3' },
  'weight-of-conditions': { code: 'S4', label: '第四季', title: '条件的重量', toneClass: 'is-s4' },
};

function getSeasonDisplayMeta(slug, album) {
  const preset = SEASON_DISPLAY_META[slug];
  if (preset) {
    return {
      ...preset,
      title: album?.title || preset.title,
      label: album?.seasonLabel || preset.label,
    };
  }
  const num = Number(album?.season) || 1;
  return {
    code: `S${num}`,
    label: album?.seasonLabel || `第${num}季`,
    title: album?.title || '精研专栏',
    toneClass: `is-s${num}`,
  };
}

function getLinkedAlbumEpisodesForNote(note) {
  if (!note || !note.id) return [];
  const episodesById = albumsMod.ALBUM_EPISODES_BY_ID || {};
  const mapFromAlbums = albumsMod.NOTES_TO_ALBUM_EPISODES || {};
  const rawList = Array.isArray(mapFromAlbums[note.id])
    ? mapFromAlbums[note.id]
    : typeof albumsMod.getAlbumEpisodesForNote === 'function'
      ? albumsMod.getAlbumEpisodesForNote(note.id)
      : Array.isArray(note.linkedEpisodeIds)
        ? note.linkedEpisodeIds
        : [];
  const seen = new Set();
  const out = [];
  for (const item of rawList) {
    const ep = typeof item === 'string' ? episodesById[item] : item;
    if (!ep || !ep.id || seen.has(ep.id)) continue;
    seen.add(ep.id);
    out.push(ep);
  }
  return out;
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

function loadLocalNoteMeta() {
  try {
    const raw = localStorage.getItem(LOCAL_META_KEY);
    if (!raw) return { readIds: [], favIds: [] };
    const parsed = JSON.parse(raw);
    return {
      readIds: Array.isArray(parsed?.readIds) ? parsed.readIds : [],
      favIds: Array.isArray(parsed?.favIds) ? parsed.favIds : [],
    };
  } catch {
    return { readIds: [], favIds: [] };
  }
}

function saveLocalNoteMeta(meta) {
  try {
    localStorage.setItem(LOCAL_META_KEY, JSON.stringify(meta));
  } catch {}
}

export function initNotesView(ctxOrRootEl, maybeNav) {
  const isEl = typeof HTMLElement !== 'undefined' && ctxOrRootEl instanceof HTMLElement;
  const ctx = isEl ? (maybeNav || {}) : (ctxOrRootEl || {});
  const rootEl = isEl ? ctxOrRootEl : (ctx.rootEl || document.getElementById('view-notes'));

  const store = ctx.store || storeMod.store;
  const radioPlayer = ctx.radioPlayer || radioMod.radioPlayer;
  const toast = typeof ctx.toast === 'function' ? ctx.toast : () => {};
  const navigate = typeof ctx.navigate === 'function'
    ? ctx.navigate
    : (view, param) => {
        const hash = param ? `#${view}/${typeof param === 'string' ? param : (param.topicId || param.noteId || '')}` : `#${view}`;
        window.location.hash = hash;
      };

  const catMap = new Map(NOTE_CATEGORIES.map((c) => [c.id, c]));
  const noteMap = new Map(READING_NOTES.map((n) => [n.id, n]));
  const topicMap = new Map(TOPICS.map((t) => [t.id, t]));
  const notesAudioTracks = RADIO_TRACKS.filter((t) => t.channel === 'notes');

  const localMeta = loadLocalNoteMeta();
  const ui = {
    categoryId: 'all',
    onlyAudio: false,
    onlyFav: false,
    query: '',
    selectedNoteId: READING_NOTES[0]?.id || 'note-paulsen-ethics',
    focusedNoteId: '',
    readSet: new Set(localMeta.readIds),
    favSet: new Set(localMeta.favIds),
    mounted: false,
  };
  let focusClearTimer = null;

  function syncStoreNoteMeta() {
    const st = store?.getState?.();
    if (st?.readNotes && typeof st.readNotes === 'object') {
      Object.keys(st.readNotes).forEach((id) => {
        if (st.readNotes[id]) ui.readSet.add(id);
      });
    }
    if (st?.bookmarkedNotes && typeof st.bookmarkedNotes === 'object') {
      Object.keys(st.bookmarkedNotes).forEach((id) => {
        if (st.bookmarkedNotes[id]) ui.favSet.add(id);
      });
    }
    if (Array.isArray(st?.readNoteIds)) st.readNoteIds.forEach((id) => ui.readSet.add(id));
    if (Array.isArray(st?.favoriteNoteIds)) st.favoriteNoteIds.forEach((id) => ui.favSet.add(id));
  }

  function persistNoteMeta() {
    const readIds = [...ui.readSet];
    const favIds = [...ui.favSet];
    saveLocalNoteMeta({ readIds, favIds });
    try {
      store?.setReadingNoteMeta?.({ readIds, favIds });
    } catch {}
  }

  function getFilteredNotes() {
    const q = ui.query.trim().toLowerCase();
    return READING_NOTES.filter((n) => {
      if (ui.categoryId !== 'all' && n.categoryId !== ui.categoryId) return false;
      if (ui.onlyAudio && !RADIO_BY_ID[n.id] && !n.hasAudio) return false;
      if (ui.onlyFav && !ui.favSet.has(n.id)) return false;
      if (q) {
        const cat = catMap.get(n.categoryId);
        const annText = (n.maoAnnotations || []).map((a) => `${a.quote || ''} ${a.context || ''}`).join(' ');
        const hay = `${n.bookTitle} ${n.author || ''} ${n.period || ''} ${n.readingSpan || ''} ${n.summary || ''} ${cat?.label || ''} ${annText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderRadioBannerHtml() {
    const rState = radioPlayer?.getState?.() || {};
    const totalCount = notesAudioTracks.length || READING_NOTES.length || 24;
    const totalMins = Math.max(1, Math.round(notesAudioTracks.reduce((s, t) => s + (Number(t.durationSec) || 120), 0) / 60));
    const listenedCount = notesAudioTracks.filter((t) => rState.completedIds?.has?.(t.id)).length;
    const isPlayingNotes = Boolean(rState.isPlaying) && rState.activeTrack?.channel === 'notes';

    return `
      <div class="pf-notes-radio-compact" aria-label="读书批注随身听快捷条">
        <div class="pf-notes-radio-compact-info">
          <span class="pf-notes-radio-compact-ico" aria-hidden="true">🎧</span>
          <span class="pf-notes-radio-compact-text">
            ${
              isPlayingNotes && rState.activeTrack
                ? `正在听：${escapeHtml(rState.activeTrack.title)}`
                : `${totalCount} 讲批注随身听 · ${totalMins} 分`
            }
          </span>
        </div>
        <div class="pf-notes-radio-compact-actions">
          <button type="button" class="af-btn af-btn-primary af-btn-sm pf-radio-compact-btn" data-notes-radio-play-all>
            ${isPlayingNotes ? '⏸ 暂停' : '▶ 连播'}
          </button>
          <button type="button" class="af-btn af-btn-secondary af-btn-sm pf-radio-compact-btn" data-notes-radio-open>
            目录
          </button>
        </div>
      </div>
      <section class="qf-his-radio-banner" style="border-left:4px solid var(--pf-gold,#A66A22);" aria-label="读书批注随身听频道入口">
        <div class="qf-his-radio-left">
          <span class="qf-his-radio-icon" style="background:rgba(166,106,34,0.14);color:var(--pf-gold,#A66A22);" aria-hidden="true">🎧</span>
          <div style="min-width:0;">
            <h2 class="qf-his-radio-title">
              <span>毛主席读书批注随身听 · ${totalCount} 讲连播</span>
              <span class="af-badge af-badge-mono tabular-nums">已听 ${listenedCount} / ${totalCount} 讲 · 共约 ${totalMins} 分钟</span>
            </h2>
            <p class="qf-his-radio-sub">
              ${
                isPlayingNotes && rState.activeTrack
                  ? `正在收听：${escapeHtml(rState.activeTrack.title)} · 切页精读批注不断播`
                  : '从泡尔生《伦理学原理》到《资治通鉴》《红楼梦》等 24 部典籍批注 · 温润史话口语精讲'
              }
            </p>
          </div>
        </div>
        <div class="qf-his-radio-actions">
          <button type="button" class="af-btn af-btn-primary af-btn-sm" data-notes-radio-play-all>
            ${isPlayingNotes ? '⏸ 暂停批注连播' : `▶ 连播 ${totalCount} 讲批注`}
          </button>
          <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-notes-radio-open>
            打开节目单
          </button>
        </div>
      </section>
    `;
  }

  function renderNoteListenBtnHtml(noteId) {
    const track = RADIO_BY_ID[noteId];
    if (!track) return '';
    const rState = radioPlayer?.getState?.() || {};
    const isCurrent = rState.activeTrackId === track.id;
    const isPlaying = isCurrent && Boolean(rState.isPlaying);
    const isListened = Boolean(rState.completedIds?.has?.(track.id));
    const cls = `qf-listen-btn${isPlaying ? ' is-playing' : ''}${isCurrent ? ' is-current' : ''}${isListened ? ' is-listened' : ''}`;
    const text = isPlaying
      ? '⏸ 正在收听批注播客'
      : isCurrent
        ? `▶ 继续收听（${formatMins(track.durationSec)}）`
        : `🎧 ${isListened ? '重听批注播客' : '听本典籍批注播客'}（${formatMins(track.durationSec)}）`;
    return `<button type="button" class="${cls}" data-note-listen="${escapeHtml(track.id)}">${text}</button>`;
  }

  function renderColumnCrosslinkForNoteHtml(note) {
    const eps = getLinkedAlbumEpisodesForNote(note);
    if (!eps.length) return '';
    const albumsBySlug = albumsMod.ALBUMS_BY_SLUG || albumsMod.ALBUMS || {};
    return `
      <div class="pf-note-col-crossref" aria-label="精研专栏精读关联">
        <div class="pf-note-col-crossref-head">
          <span class="pf-column-seal-tag">精研专栏精读关联</span>
          <span class="pf-note-col-crossref-sub">点击直达对应季对应讲，对照过程式精读与行动动作卡</span>
        </div>
        <div class="pf-note-col-crossref-list">
          ${eps
            .map((ep) => {
              const slug = ep.albumSlug || 'study-readings';
              const album = albumsBySlug[slug] || null;
              const meta = getSeasonDisplayMeta(slug, album);
              const epNum = String(ep.ep || '').padStart(2, '0');
              return `
                <button
                  type="button"
                  class="pf-note-col-ep-btn ${meta.toneClass}"
                  data-note-col-jump="#column/${escapeHtml(slug)}/${escapeHtml(ep.id)}"
                >
                  <span class="pf-note-col-ep-season">${escapeHtml(meta.code)} · ${escapeHtml(meta.label)}《${escapeHtml(meta.title)}》</span>
                  <span class="pf-note-col-ep-title">第 ${epNum} 讲 · ${escapeHtml(ep.title)}</span>
                  <span class="pf-note-col-ep-arrow" aria-hidden="true">直达精读 →</span>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  function renderCatalogHtml(filtered) {
    if (!filtered.length) {
      return `<div class="af-empty">当前筛选条件下暂无匹配典籍，请调整门类或搜索词。</div>`;
    }
    const albumsBySlug = albumsMod.ALBUMS_BY_SLUG || albumsMod.ALBUMS || {};
    return filtered
      .map((n) => {
        const cat = catMap.get(n.categoryId);
        const isSel = n.id === ui.selectedNoteId;
        const isFocused = n.id === ui.focusedNoteId;
        const isRead = ui.readSet.has(n.id);
        const isFav = ui.favSet.has(n.id);
        const hasAudio = Boolean(RADIO_BY_ID[n.id] || n.hasAudio);
        const linkedEps = getLinkedAlbumEpisodesForNote(n);
        const linkedStripHtml = linkedEps.length
          ? `
            <div class="pf-book-col-strip" aria-label="精研专栏精读关联">
              <span class="pf-book-col-strip-label">精研关联</span>
              <div class="pf-book-col-chips">
                ${linkedEps
                  .slice(0, 3)
                  .map((ep) => {
                    const slug = ep.albumSlug || 'study-readings';
                    const meta = getSeasonDisplayMeta(slug, albumsBySlug[slug]);
                    const epNum = String(ep.ep || '').padStart(2, '0');
                    return `<button type="button" class="pf-book-col-chip ${meta.toneClass}" data-note-col-jump="#column/${escapeHtml(slug)}/${escapeHtml(ep.id)}" title="直达${escapeHtml(meta.label)}《${escapeHtml(meta.title)}》第 ${epNum} 讲：${escapeHtml(ep.title)}">🎙️ ${escapeHtml(meta.code)}·${epNum} →</button>`;
                  })
                  .join('')}
              </div>
            </div>
          `
          : '';
        return `
          <div
            class="pf-book-card ${isSel ? 'active' : ''} ${isFocused ? 'is-focused-note' : ''}"
            id="pf-note-card-${escapeHtml(n.id)}"
            data-select-note="${escapeHtml(n.id)}"
            role="button"
            tabindex="0"
            aria-pressed="${isSel ? 'true' : 'false'}"
          >
            <div class="pf-book-top">
              <span class="af-badge" style="border-color:var(--pf-gold-border,var(--pf-gold));color:var(--pf-gold);">
                ${escapeHtml(n.badge || cat?.label || '典籍批注')}
              </span>
              <div style="display:flex;align-items:center;gap:4px;">
                ${hasAudio ? `<span class="af-badge af-badge-accent" title="配有批注随身听">🎧</span>` : ''}
                ${isFav ? `<span class="af-badge af-badge-amber" title="已收藏">★</span>` : ''}
                ${isRead ? `<span class="af-badge af-badge-emerald" title="已精读">✓</span>` : ''}
              </div>
            </div>
            <h3 class="pf-book-title">${escapeHtml(n.bookTitle)}</h3>
            <div class="pf-book-meta">${escapeHtml(n.author || '')} · ${escapeHtml(n.readingSpan || n.period || '')}</div>
            <p class="pf-book-summary">${escapeHtml(n.summary || '')}</p>
            ${linkedStripHtml}
          </div>
        `;
      })
      .join('');
  }

  function renderDeepReaderHtml(note) {
    if (!note) {
      return `<div class="af-empty">选择左侧任意一部典籍卡片，展开毛主席读书朱批双栏深读台。</div>`;
    }
    const cat = catMap.get(note.categoryId);
    const isRead = ui.readSet.has(note.id);
    const isFav = ui.favSet.has(note.id);
    const linkedTopics = (note.linkedTopicIds || []).map((id) => topicMap.get(id)).filter(Boolean);
    const interp = note.deepInterpretation || {};
    const idx = READING_NOTES.findIndex((x) => x.id === note.id);
    const prevNote = idx > 0 ? READING_NOTES[idx - 1] : null;
    const nextNote = idx >= 0 && idx < READING_NOTES.length - 1 ? READING_NOTES[idx + 1] : null;

    const isFocusedDesk = note.id === ui.focusedNoteId;
    return `
      <article class="pf-note-desk ${isFocusedDesk ? 'is-focused-desk' : ''}" id="pf-note-reader" aria-label="毛主席读书批注双栏深读台">
        <div class="pf-note-desk-head">
          <div class="pf-note-desk-head-main">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;">
              <span class="af-badge" style="border-color:var(--pf-gold,#A66A22);color:var(--pf-gold,#A66A22);">
                📜 ${escapeHtml(cat?.label || note.categoryId)}
              </span>
              <span class="af-badge af-badge-mono">${escapeHtml(note.readingSpan || note.period || '')}</span>
              ${note.badge ? `<span class="af-badge af-badge-accent">${escapeHtml(note.badge)}</span>` : ''}
            </div>
            <h2 class="pf-note-desk-title">${escapeHtml(note.bookTitle)}</h2>
            <p class="af-wb-subtitle" style="margin:0;">
              原著：${escapeHtml(note.author || '经典文献')} · ${escapeHtml(note.period || '')}
            </p>
          </div>

          <div class="pf-note-desk-head-actions">
            ${renderNoteListenBtnHtml(note.id)}
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <button type="button" class="af-btn af-btn-xs ${isRead ? 'af-btn-emerald' : 'af-btn-secondary'}" data-toggle-note-read="${escapeHtml(note.id)}">
                ${isRead ? '✓ 已精读' : '○ 标记已精读'}
              </button>
              <button type="button" class="af-btn af-btn-xs ${isFav ? 'af-btn-ink' : 'af-btn-secondary'}" data-toggle-note-fav="${escapeHtml(note.id)}">
                ${isFav ? '★ 已收藏批注' : '☆ 收藏批注'}
              </button>
            </div>
          </div>
        </div>

        <!-- 古籍原书语境（青墨框）+ 毛主席朱批要点（朱砂高亮栏）双栏对照 -->
        <div class="pf-zhupi-stage">
          <div class="pf-excerpt-box">
            <div>
              <div class="af-wb-label" style="color:var(--pf-indigo);margin-bottom:8px;">【原文要旨 · 原书语境与摘引】</div>
              <p class="pf-excerpt-text">${escapeHtml(note.originalExcerpt?.text || note.summary || '')}</p>
            </div>
            ${
              note.originalExcerpt?.source
                ? `<div class="pf-excerpt-source">—— ${escapeHtml(note.originalExcerpt.source)}</div>`
                : ''
            }
          </div>

          <div class="pf-zhupi-stack">
            ${(note.maoAnnotations || [])
              .map(
                (ann, i) => `
              <div class="pf-zhupi-card">
                <div class="pf-zhupi-head">
                  <span class="pf-zhupi-seal">朱批 0${i + 1}${ann.tag ? ` · ${escapeHtml(ann.tag)}` : ''}</span>
                  <span style="font-size:11px;color:var(--af-ink-3);">【批注出处】</span>
                </div>
                <blockquote class="pf-zhupi-quote">「${escapeHtml(ann.quote || '')}」</blockquote>
                ${ann.context ? `<p class="pf-zhupi-context">${escapeHtml(ann.context)}</p>` : ''}
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- 三段式方法论深解 -->
        <div class="pf-interp-grid">
          <div class="pf-interp-card is-method">
            <div class="pf-interp-title">【方法论深解】01 · 治学方法论</div>
            <p class="pf-interp-body">${escapeHtml(interp.methodology || '')}</p>
          </div>
          <div class="pf-interp-card is-breakthrough">
            <div class="pf-interp-title">【理论突破】02 · 批判性扬弃</div>
            <p class="pf-interp-body">${escapeHtml(interp.breakthrough || '')}</p>
          </div>
          <div class="pf-interp-card is-modern">
            <div class="pf-interp-title">【现实推演】03 · 当代启示</div>
            <p class="pf-interp-body">${escapeHtml(interp.modernRelevance || '')}</p>
          </div>
        </div>

        <!-- 与《毛选》互文脉络 -->
        <div class="pf-crossref-bar">
          <div style="font-size:12px;font-weight:750;color:var(--pf-indigo);">🔗 与《毛泽东选集》互文脉络（点击直达毛选星图精读）</div>
          <div class="pf-crossref-list">
            ${
              linkedTopics.length
                ? linkedTopics
                    .map(
                      (t) =>
                        `<button type="button" class="pf-crossref-chip" data-open-topic="${escapeHtml(t.id)}">✦ 《${escapeHtml(t.title)}》(${escapeHtml(t.year || '')}) →</button>`
                    )
                    .join('')
                : '<span style="font-size:12px;color:var(--af-ink-3);">本典籍批注贯通多篇选集方法论</span>'
            }
          </div>
        </div>

        <!-- V2.7 精研专栏精读双向关联 -->
        ${renderColumnCrosslinkForNoteHtml(note)}

        ${
          note.reflectionQuestion
            ? `
          <div class="pf-reflection-box">
            <div class="pf-reflection-main">
              <div style="font-size:12px;font-weight:750;color:var(--af-emerald);margin-bottom:4px;">💭 掩卷深思 · 批注探讨题</div>
              <div style="font-size:13.5px;line-height:1.62;color:var(--af-ink);font-weight:600;">${escapeHtml(note.reflectionQuestion)}</div>
            </div>
            <button type="button" class="af-btn af-btn-primary af-btn-sm" data-note-to-ai="${escapeHtml(note.id)}">
              🧠 带入 AI 研习台探讨 →
            </button>
          </div>
        `
            : ''
        }

        <div class="af-wb-cta-bar" style="padding-top:10px;border-top:1px solid var(--af-border);">
          <div class="af-wb-cta-group">
            <button type="button" class="af-btn af-btn-primary af-btn-sm" data-note-to-ai="${escapeHtml(note.id)}">
              🧠 毛选 × 批注互文深挖
            </button>
          </div>
          <div class="af-wb-cta-group">
            ${prevNote ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-note="${escapeHtml(prevNote.id)}">← 上一部典籍</button>` : ''}
            ${nextNote ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-note="${escapeHtml(nextNote.id)}">下一部典籍 →</button>` : ''}
          </div>
        </div>
      </article>
    `;
  }

  function syncRadioUi() {
    if (!ui.mounted || !rootEl) return;
    const bannerHost = rootEl.querySelector('#pf-notes-radio-banner');
    if (bannerHost) bannerHost.innerHTML = renderRadioBannerHtml();
    const rState = radioPlayer?.getState?.() || {};
    rootEl.querySelectorAll('[data-note-listen]').forEach((btn) => {
      const id = btn.dataset.noteListen;
      const track = RADIO_BY_ID[id];
      if (!track) return;
      const isCurrent = rState.activeTrackId === track.id;
      const isPlaying = isCurrent && Boolean(rState.isPlaying);
      const isListened = Boolean(rState.completedIds?.has?.(track.id));
      btn.classList.toggle('is-playing', isPlaying);
      btn.classList.toggle('is-current', isCurrent);
      btn.classList.toggle('is-listened', isListened);
      btn.textContent = isPlaying
        ? '⏸ 正在收听批注播客'
        : isCurrent
          ? `▶ 继续收听（${formatMins(track.durationSec)}）`
          : `🎧 ${isListened ? '重听批注播客' : '听本典籍批注播客'}（${formatMins(track.durationSec)}）`;
    });
  }

  function ensureShell() {
    if (ui.mounted || !rootEl) return;
    ui.mounted = true;
    syncStoreNoteMeta();

    rootEl.innerHTML = `
      <div class="af-page">
        <div class="af-page-head">
          <div style="min-width:0;">
            <h1 class="af-page-title">毛主席读书笔记与朱批深解馆</h1>
            <p class="af-page-sub">精选 ${READING_NOTES.length} 部哲学、史学、兵法与文学经典批注，还原古籍朱墨批校阅读美感，贯通读书批注与《毛选》思想互文。</p>
          </div>
          <div id="pf-notes-stats-pill" class="pf-notes-stats-pill"></div>
        </div>

        <div id="pf-notes-radio-banner"></div>

        <div class="af-toolbar pf-notes-toolbar">
          <div class="af-pills pf-notes-cat-pills" id="pf-notes-cat-pills" aria-label="按四大典籍门类筛选"></div>
          <div class="pf-notes-filter-controls">
            <div class="pf-notes-checkboxes">
              <label class="pf-toolbar-check">
                <input type="checkbox" id="pf-notes-audio-only" />
                <span>仅看有播客 (${notesAudioTracks.length})</span>
              </label>
              <label class="pf-toolbar-check">
                <input type="checkbox" id="pf-notes-fav-only" />
                <span>仅看已收藏</span>
              </label>
            </div>
            <div class="af-search-wrap pf-toolbar-search">
              <span class="af-search-icon" aria-hidden="true">⌕</span>
              <input type="search" class="af-input" id="pf-notes-search" placeholder="搜索典籍、作者、朱批关键词…" aria-label="搜索读书批注" />
            </div>
          </div>
        </div>

        <div class="pf-notes-layout">
          <div class="pf-notes-catalog" id="pf-notes-list-host" aria-label="精选典籍批注目录"></div>
          <div id="pf-notes-reader-host" style="min-width:0;"></div>
        </div>
      </div>
    `;

    rootEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-notes-radio-play-all]')) {
        radioPlayer?.playChannel?.('notes');
        return;
      }
      if (e.target.closest('[data-notes-radio-open]')) {
        radioPlayer?.openRadioDrawer?.('notes');
        return;
      }
      const listenBtn = e.target.closest('[data-note-listen]');
      if (listenBtn) {
        const trackId = listenBtn.dataset.noteListen;
        if (typeof radioPlayer?.toggleTrack === 'function') {
          radioPlayer.toggleTrack(trackId, { channel: 'notes' });
        } else {
          radioPlayer?.playTrack?.(trackId);
        }
        return;
      }
      const catBtn = e.target.closest('[data-note-cat]');
      if (catBtn) {
        ui.categoryId = catBtn.dataset.noteCat;
        const filtered = getFilteredNotes();
        if (filtered.length && !filtered.some((n) => n.id === ui.selectedNoteId)) {
          ui.selectedNoteId = filtered[0].id;
        }
        update();
        return;
      }
      const readBtn = e.target.closest('[data-toggle-note-read]');
      if (readBtn) {
        const nid = readBtn.dataset.toggleNoteRead;
        if (ui.readSet.has(nid)) {
          ui.readSet.delete(nid);
          try { store?.setNoteRead?.(nid, false); } catch {}
          toast('已取消该典籍精读标记', 'info');
        } else {
          ui.readSet.add(nid);
          try { store?.setNoteRead?.(nid, true); } catch {}
          toast('已标记精读完成，记入个人阅读书架', 'success');
        }
        persistNoteMeta();
        update();
        return;
      }
      const favBtn = e.target.closest('[data-toggle-note-fav]');
      if (favBtn) {
        const nid = favBtn.dataset.toggleNoteFav;
        if (ui.favSet.has(nid)) {
          ui.favSet.delete(nid);
          try {
            if (store?.isNoteBookmarked?.(nid)) store.toggleNoteBookmark(nid);
          } catch {}
          toast('已从批注书签移除', 'info');
        } else {
          ui.favSet.add(nid);
          try {
            if (!store?.isNoteBookmarked?.(nid)) store?.toggleNoteBookmark?.(nid);
          } catch {}
          toast('已收藏至个人批注书签', 'success');
        }
        persistNoteMeta();
        update();
        return;
      }
      const topicBtn = e.target.closest('[data-open-topic]');
      if (topicBtn) {
        navigate('curriculum', topicBtn.dataset.openTopic);
        return;
      }
      const aiBtn = e.target.closest('[data-note-to-ai]');
      if (aiBtn) {
        const n = noteMap.get(aiBtn.dataset.noteToAi);
        if (n) {
          const prompt = n.reflectionQuestion
            ? `结合毛主席研读《${n.bookTitle}》的批注要点，深入探讨以下思考题：${n.reflectionQuestion}`
            : `请将毛主席对《${n.bookTitle}》的朱批与《毛选》关联篇目做互文对照，提炼其方法论与当代启示。`;
          navigate('research', {
            mode: 'crossref',
            noteId: n.id,
            topicId: n.linkedTopicIds?.[0] || '',
            prompt,
          });
        }
        return;
      }
      const colJumpBtn = e.target.closest('[data-note-col-jump]');
      if (colJumpBtn) {
        e.stopPropagation();
        const targetHash = colJumpBtn.dataset.noteColJump;
        if (targetHash) {
          if (typeof ctx.nav?.navigate === 'function') ctx.nav.navigate(targetHash);
          else if (typeof navigate === 'function') navigate(targetHash);
          else window.location.hash = targetHash;
        }
        return;
      }
      const card = e.target.closest('[data-select-note]');
      if (card) {
        const nid = card.dataset.selectNote;
        if (noteMap.has(nid)) {
          ui.selectedNoteId = nid;
          ui.focusedNoteId = '';
          update();
          const reader = rootEl.querySelector('#pf-note-reader');
          if (reader && window.innerWidth <= 1080) {
            reader.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      }
    });

    rootEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.target.closest('[data-note-col-jump]')) return;
      const card = e.target.closest('[data-select-note]');
      if (card && card.tagName !== 'BUTTON') {
        e.preventDefault();
        const nid = card.dataset.selectNote;
        if (noteMap.has(nid)) {
          ui.selectedNoteId = nid;
          ui.focusedNoteId = '';
          update();
        }
      }
    });

    const searchInp = rootEl.querySelector('#pf-notes-search');
    if (searchInp) {
      searchInp.addEventListener('input', (e) => {
        ui.query = e.target.value || '';
        updateListOnly();
      });
    }
    const audioCb = rootEl.querySelector('#pf-notes-audio-only');
    if (audioCb) {
      audioCb.addEventListener('change', (e) => {
        ui.onlyAudio = Boolean(e.target.checked);
        updateListOnly();
      });
    }
    const favCb = rootEl.querySelector('#pf-notes-fav-only');
    if (favCb) {
      favCb.addEventListener('change', (e) => {
        ui.onlyFav = Boolean(e.target.checked);
        updateListOnly();
      });
    }

    if (typeof radioPlayer?.subscribe === 'function') {
      radioPlayer.subscribe((_s, reason) => {
        if (reason !== 'time') syncRadioUi();
      });
    }
  }

  function updateListOnly() {
    if (!rootEl) return;
    const filtered = getFilteredNotes();
    const listHost = rootEl.querySelector('#pf-notes-list-host');
    if (listHost) listHost.innerHTML = renderCatalogHtml(filtered);
  }

  function update() {
    if (!rootEl) return;
    const statsHost = rootEl.querySelector('#pf-notes-stats-pill');
    if (statsHost) {
      statsHost.innerHTML = `
        <span class="af-badge af-badge-emerald tabular-nums">✓ 已精读 ${ui.readSet.size} / ${READING_NOTES.length}</span>
        <span class="af-badge af-badge-amber tabular-nums">★ 已收藏 ${ui.favSet.size}</span>
      `;
    }

    const bannerHost = rootEl.querySelector('#pf-notes-radio-banner');
    if (bannerHost) bannerHost.innerHTML = renderRadioBannerHtml();

    const pillsHost = rootEl.querySelector('#pf-notes-cat-pills');
    if (pillsHost) {
      pillsHost.innerHTML = [
        `<button type="button" class="af-pill ${ui.categoryId === 'all' ? 'active' : ''}" data-note-cat="all">全部典籍 (${READING_NOTES.length})</button>`,
        ...NOTE_CATEGORIES.map((c) => {
          const cnt = READING_NOTES.filter((n) => n.categoryId === c.id).length;
          return `
            <button type="button" class="af-pill ${ui.categoryId === c.id ? 'active' : ''}" data-note-cat="${escapeHtml(c.id)}">
              <span class="af-dot" style="background:${escapeHtml(c.color || '#A66A22')};"></span>
              <span>${escapeHtml(c.label)} (${cnt})</span>
            </button>
          `;
        }),
      ].join('');
    }

    updateListOnly();

    const readerHost = rootEl.querySelector('#pf-notes-reader-host');
    if (readerHost) {
      const note = noteMap.get(ui.selectedNoteId) || READING_NOTES[0];
      readerHost.innerHTML = renderDeepReaderHtml(note);
    }
  }

  function openNote(id, { highlight = true } = {}) {
    ensureShell();
    const targetId = String(id || '').trim();
    if (targetId && noteMap.has(targetId)) {
      ui.categoryId = 'all';
      ui.onlyAudio = false;
      ui.onlyFav = false;
      ui.query = '';
      ui.selectedNoteId = targetId;
      ui.focusedNoteId = highlight ? targetId : '';
      const searchInp = rootEl?.querySelector('#pf-notes-search');
      if (searchInp) searchInp.value = '';
      const audioCb = rootEl?.querySelector('#pf-notes-audio-only');
      if (audioCb) audioCb.checked = false;
      const favCb = rootEl?.querySelector('#pf-notes-fav-only');
      if (favCb) favCb.checked = false;
      if (focusClearTimer) {
        clearTimeout(focusClearTimer);
        focusClearTimer = null;
      }
      if (highlight) {
        focusClearTimer = setTimeout(() => {
          focusClearTimer = null;
          ui.focusedNoteId = '';
          rootEl?.querySelectorAll('.is-focused-note').forEach((n) => n.classList.remove('is-focused-note'));
          rootEl?.querySelectorAll('.is-focused-desk').forEach((n) => n.classList.remove('is-focused-desk'));
        }, 4800);
      }
    }
    update();
    if (targetId && rootEl) {
      requestAnimationFrame(() => {
        const card = rootEl.querySelector(`#pf-note-card-${CSS?.escape ? CSS.escape(targetId) : targetId}`);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        const reader = rootEl.querySelector('#pf-note-reader');
        if (reader && (window.innerWidth <= 1080 || !card)) {
          reader.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
  }

  function refresh() {
    ensureShell();
    update();
  }

  return {
    openNote,
    selectNote: openNote,
    refresh,
    render: refresh,
    cleanup() {},
  };
}
