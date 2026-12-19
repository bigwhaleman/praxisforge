// 求是天枢 · PraxisForge V2.15.0 — 求是随身听电台引擎
// 四频道免费导听（88 讲）+ 六季精研专栏（72 讲：S1 破局者地图 / S2 变局里的坐标 / S3 书房的读法 / S4 条件的重量 / S5 日子的实情 / S6 落地的静气）= 160 讲 · 跨站悬浮连播
import * as manifestMod from '../data/radio-manifest.js';
import * as albumsMod from '../data/albums-data.js';
import { SITE_CONFIG } from './site-config.js';
import { createRadioTelemetry } from './radio-telemetry.js';
import { trackEvent } from '../sso-ai.js';

const ALBUMS_BY_SLUG = albumsMod.ALBUMS_BY_SLUG || albumsMod.ALBUMS || {};
const ALL_ALBUM_EPISODES = albumsMod.ALL_ALBUM_EPISODES || [];
const DEFAULT_COLUMN_SLUG =
  Number(ALBUMS_BY_SLUG['grounded-calm']?.audioReadyCount || 0) >= 12
    ? 'grounded-calm'
    : Number(ALBUMS_BY_SLUG['real-life-ledger']?.audioReadyCount || 0) >= 12
      ? 'real-life-ledger'
      : Number(ALBUMS_BY_SLUG['weight-of-conditions']?.audioReadyCount || 0) >= 12
        ? 'weight-of-conditions'
        : ALBUMS_BY_SLUG['study-readings']
          ? 'study-readings'
          : ALBUMS_BY_SLUG['coord-in-change']
            ? 'coord-in-change'
            : 'breaker-map';

const COLUMN_SEASON_TABLE = [
  {
    slug: 'breaker-map',
    channel: 'column-s1',
    season: 1,
    code: 'S1',
    shortLabel: '第一季',
    displayName: '第一季 · 破局者地图',
    pillClass: 'is-notes',
    accentLight: '#A66A22',
    accentDark: '#D99B4E',
    glow: 'rgba(166,106,34,0.18)',
    stamp: '术',
  },
  {
    slug: 'coord-in-change',
    channel: 'column-s2',
    season: 2,
    code: 'S2',
    shortLabel: '第二季',
    displayName: '第二季 · 变局里的坐标',
    pillClass: 'is-maoxuan',
    accentLight: '#9B2226',
    accentDark: '#E06D53',
    glow: 'rgba(155,34,38,0.18)',
    stamp: '势',
  },
  {
    slug: 'study-readings',
    channel: 'column-s3',
    season: 3,
    code: 'S3',
    shortLabel: '第三季',
    displayName: '第三季 · 书房的读法',
    pillClass: 'is-volumes',
    accentLight: '#1D3557',
    accentDark: '#7AA2D4',
    glow: 'rgba(29,53,87,0.18)',
    stamp: '源',
  },
  {
    slug: 'weight-of-conditions',
    channel: 'column-s4',
    season: 4,
    code: 'S4',
    shortLabel: '第四季',
    displayName: '第四季 · 条件的重量',
    pillClass: 'is-praxis',
    accentLight: '#2D6A4F',
    accentDark: '#34D399',
    glow: 'rgba(45,106,79,0.18)',
    stamp: '限',
  },
  {
    slug: 'real-life-ledger',
    channel: 'column-s5',
    season: 5,
    code: 'S5',
    shortLabel: '第五季',
    displayName: '第五季 · 日子的实情',
    pillClass: 'is-notes',
    accentLight: '#8C5A2B',
    accentDark: '#E0A365',
    glow: 'rgba(140,90,43,0.18)',
    stamp: '民',
  },
  {
    slug: 'grounded-calm',
    channel: 'column-s6',
    season: 6,
    code: 'S6',
    shortLabel: '第六季',
    displayName: '第六季 · 落地的静气',
    pillClass: 'is-praxis',
    accentLight: '#2C6E73',
    accentDark: '#5CC3CA',
    glow: 'rgba(44,110,115,0.18)',
    stamp: '心',
  },
];

const COLUMN_SEASON_BY_SLUG = Object.fromEntries(COLUMN_SEASON_TABLE.map((s) => [s.slug, s]));
const COLUMN_SEASON_BY_CHANNEL = Object.fromEntries(COLUMN_SEASON_TABLE.map((s) => [s.channel, s]));

function resolveSameOriginAudioUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  // V2.10.0 4 站合 1：遗留缓存的 /radio-free/<id>.mp3 自动改写为主站同源 /api/audio/<id>.mp3
  if (url.startsWith('/radio-free/')) {
    return `/api/audio/${url.slice('/radio-free/'.length)}`;
  }
  // V2.13.1/V2.16.0 静态包瘦身：36 讲《毛选》与 36 条试听全量迁入 SQLite，旧缓存 /audio-free/* 自动改写至 /api/audio/
  if (url.startsWith('/audio-free/mx-')) {
    return `/api/audio/${url.slice('/audio-free/'.length)}`;
  }
  if (url.startsWith('/audio-free/teasers/')) {
    return `/api/audio/${url.slice('/audio-free/teasers/'.length)}`;
  }
  return url;
}

const STORAGE_KEY = 'praxisforge_radio_v1';
const THEME_KEY = 'praxisforge_theme_v1';
const SYNC_CHANNEL_NAME = 'praxisforge_radio_sync_v2';
const VALID_CHANNELS = [
  'all',
  'deep',
  'maoxuan',
  'notes',
  'volumes',
  'praxis',
  'column',
  ...COLUMN_SEASON_TABLE.map((s) => s.channel),
];
const ORDERED_CONTENT_CHANNELS = ['deep', 'maoxuan', 'notes', 'volumes', 'praxis'];
const ORDERED_COLUMN_CHANNELS = [...COLUMN_SEASON_TABLE].reverse().map((s) => s.channel);
const SPEED_STEPS = [0.85, 1.0, 1.25, 1.5];
const SLEEP_STEPS = ['off', '15m', '30m', 'end_of_track'];
const SAVE_INTERVAL_MS = 3000;
const SYNC_BROADCAST_MS = 2200;
const COMPLETE_RATIO = 0.85;

const FALLBACK_CURATED_PLAYLISTS = [
  {
    id: 'pl-quick-start',
    title: '新手 6 讲速通《毛选》核心',
    badge: '入门首推',
    desc: '从调查研究到实践论、矛盾论与持久战，六讲建立实事求是方法论骨架。',
    trackIds: [
      'mx-oppose-bookism',
      'mx-practice',
      'mx-contradiction',
      'mx-classes-analysis',
      'mx-protracted-war',
      'mx-ten-relationships',
    ],
  },
  {
    id: 'pl-volumes-tour',
    title: '一至四卷与文集全景串听',
    badge: '卷册导听',
    desc: '按历史年代纵览早期论著、《毛选》一至四卷与建国后文集的思想跃迁。',
    trackIds: ['vol-early', 'vol-1', 'vol-2', 'vol-3', 'vol-4', 'vol-post49'],
  },
  {
    id: 'pl-dialectics-survey',
    title: '认识论与调查研究方法论专听',
    badge: '求真利器',
    desc: '聚焦一线调研、解剖麻雀与辩证认识闭环，破除教条主义与二手本本。',
    trackIds: [
      'mx-oppose-bookism',
      'mx-xunwu-survey',
      'mx-rural-prefaces',
      'mx-practice',
      'mx-contradiction',
      'mx-reform-study',
      'mx-leadership-methods',
      'mx-investigate-wind-1961',
      'mx-correct-ideas',
      'ws-sparrow-anatomy',
    ],
  },
  {
    id: 'pl-notes-poems',
    title: '睡前读史朱批与诗词心境漫游',
    badge: '夜读伴听',
    desc: '漫步《资治通鉴》《二十四史》《红楼梦》朱批与经典诗词背后的战略胸襟。',
    trackIds: [
      'note-tongjian',
      'note-24-histories',
      'note-shiji-hanshu',
      'note-sunzi',
      'note-hongloumeng',
      'note-poetry-chuci',
      'poem-changsha-jinggang',
      'poem-long-march',
      'poem-snow',
      'poem-nanjing',
      'poem-swimming-shaoshan',
      'poem-plum-jinggang',
    ],
  },
  {
    id: 'pl-strategy-org',
    title: '复杂博弈、战略破局与组织建设',
    badge: '实战进阶',
    desc: '以弱胜强的局部优势算法、持久战三阶段推演与党委会弹钢琴统筹法。',
    trackIds: [
      'mx-single-spark',
      'mx-war-strategy',
      'mx-guerrilla-strategy',
      'mx-protracted-war',
      'mx-concentrate-superior',
      'mx-gutian',
      'mx-work-methods',
      'mx-internal-contradictions',
      'ws-protracted-stages',
      'ws-piano-coordination',
    ],
  },
];

export const RADIO_TRACKS = manifestMod.RADIO_TRACKS || [];
export const RADIO_CHANNELS = manifestMod.RADIO_CHANNELS || [];
export const ALBUM_RADIO_TRACKS = (ALL_ALBUM_EPISODES || []).map((ep) => {
  const slug = ep.albumSlug || 'breaker-map';
  const seasonMeta = COLUMN_SEASON_BY_SLUG[slug] || COLUMN_SEASON_TABLE[0];
  const album = ALBUMS_BY_SLUG[slug] || { title: seasonMeta.displayName, narrator: '云希' };
  const worksText = (ep.maoWorks || [])
    .map((w) => (String(w).startsWith('《') ? w : `《${w}》`))
    .join(' / ');
  return {
    id: ep.id,
    channel: seasonMeta.channel,
    isAlbum: true,
    season: ep.season || seasonMeta.season,
    albumSlug: slug,
    albumTitle: album.title,
    ep: ep.ep,
    free: Boolean(ep.free),
    isPaid: !ep.free,
    audioReady: ep.audioReady !== false,
    audioSource: ep.audioSource || (ep.audioReady === false ? 'skeleton' : 'db'),
    staticAudioUrl: ep.staticAudioUrl || null,
    teaserReady: ep.teaserReady !== false && Boolean(ep.teaserUrl || !ep.free),
    title: `第 ${String(ep.ep).padStart(2, '0')} 讲 · ${ep.title}`,
    subtitle: `《${album.title}》${ep.unit ? ` · ${ep.unit}` : ''}${worksText ? ` · ${worksText}` : ''}`,
    speaker: album.narrator || '云希（AI 演播室政论播报音色）',
    durationSec: Number(ep.durationSec || 420),
    teaserDurationSec: 45,
    audioUrl: ep.audioUrl || `/api/albums/${slug}/episodes/${ep.id}/audio`,
    teaserUrl: ep.teaserUrl || (ep.free ? null : `/api/audio/${ep.id}-teaser.mp3`),
    routeHash: ep.routeHash || `#column/${slug}/${ep.id}`,
    summary: ep.summary || ep.painPoint || '',
    thinkQuestion: ep.quiz?.[0]?.question || '',
  };
});
export const TOTAL_SITE_AUDIO_COUNT = RADIO_TRACKS.length + ALBUM_RADIO_TRACKS.length;
export const RADIO_BY_ID = {
  ...(manifestMod.RADIO_BY_ID || Object.fromEntries(RADIO_TRACKS.map((t) => [t.id, t]))),
  ...Object.fromEntries(ALBUM_RADIO_TRACKS.map((t) => [t.id, t])),
};
export const RADIO_META = manifestMod.RADIO_META || {
  totalTracks: RADIO_TRACKS.length,
  totalDurationSec: RADIO_TRACKS.reduce((s, t) => s + (Number(t.durationSec) || 0), 0),
  version: '2.0.0',
};
export const CURATED_PLAYLISTS =
  Array.isArray(manifestMod.CURATED_PLAYLISTS) && manifestMod.CURATED_PLAYLISTS.length
    ? manifestMod.CURATED_PLAYLISTS
    : FALLBACK_CURATED_PLAYLISTS;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDuration(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatApproxMinutes(sec) {
  const s = Math.max(0, Number(sec) || 0);
  if (s <= 0) return '约 2 分钟';
  const mins = Math.max(1, Math.round(s / 60));
  return `约 ${mins} 分钟`;
}

export function formatCompactMinutes(sec) {
  const s = Math.max(0, Number(sec) || 0);
  if (s <= 0) return '约2分';
  const mins = Math.max(1, Math.round(s / 60));
  return `约${mins}分`;
}

export function hasRadioTrack(id) {
  return Boolean(id && Object.prototype.hasOwnProperty.call(RADIO_BY_ID, id));
}

export function getRadioTrack(id) {
  return id && Object.prototype.hasOwnProperty.call(RADIO_BY_ID, id) ? RADIO_BY_ID[id] : null;
}

export function getChannelTracks(channelId = 'all') {
  if (channelId === 'column') {
    return ALBUM_RADIO_TRACKS;
  }
  const colSeason = COLUMN_SEASON_BY_CHANNEL[channelId];
  if (colSeason) {
    return ALBUM_RADIO_TRACKS.filter((t) => t.albumSlug === colSeason.slug);
  }
  if (ORDERED_CONTENT_CHANNELS.includes(channelId)) {
    return RADIO_TRACKS.filter((t) => t.channel === channelId);
  }
  return RADIO_TRACKS;
}

export function getCuratedPlaylists() {
  const raw =
    Array.isArray(manifestMod.CURATED_PLAYLISTS) && manifestMod.CURATED_PLAYLISTS.length
      ? manifestMod.CURATED_PLAYLISTS
      : FALLBACK_CURATED_PLAYLISTS;
  return raw
    .map((pl) => {
      const validTrackIds = (Array.isArray(pl.trackIds) ? pl.trackIds : []).filter((id) =>
        hasRadioTrack(id)
      );
      return {
        ...pl,
        trackIds: validTrackIds,
      };
    })
    .filter((pl) => pl.trackIds.length > 0);
}

export function getCuratedPlaylist(playlistId) {
  if (!playlistId) return null;
  return getCuratedPlaylists().find((pl) => pl.id === playlistId) || null;
}

export function getChannelStats(channelId = 'all', completedSet = null) {
  const list = getChannelTracks(channelId);
  const totalSec = list.reduce((sum, t) => sum + (Number(t.durationSec) || 0), 0);
  const listenedCount = completedSet
    ? list.reduce((cnt, t) => cnt + (completedSet.has(t.id) ? 1 : 0), 0)
    : 0;
  return {
    count: list.length,
    totalDurationSec: totalSec,
    totalApproxMin: Math.max(0, Math.round(totalSec / 60)),
    listenedCount,
  };
}

export function getChannelDisplayName(channel) {
  const colSeason = COLUMN_SEASON_BY_CHANNEL[channel];
  if (colSeason) {
    const alb = ALBUMS_BY_SLUG[colSeason.slug];
    return alb?.title ? `${colSeason.shortLabel} · ${alb.title}` : colSeason.displayName;
  }
  if (channel === 'column') return '六季精研专栏';
  if (channel === 'deep') return '思想溯源长讲';
  if (channel === 'maoxuan') return '《毛选》精讲';
  if (channel === 'notes') return '读书批注深解';
  if (channel === 'volumes') return '卷册与诗词导听';
  if (channel === 'praxis') return '史脉与方法论';
  return '求是随身听';
}

function getChannelShortBadge(channel) {
  const colSeason = COLUMN_SEASON_BY_CHANNEL[channel];
  if (colSeason) return colSeason.code;
  if (channel === 'column') return '专栏';
  if (channel === 'deep') return '深讲';
  if (channel === 'maoxuan') return '毛选';
  if (channel === 'notes') return '批注';
  if (channel === 'volumes') return '卷册';
  if (channel === 'praxis') return '史脉';
  return '电台';
}

function getChannelPillClass(channel) {
  const colSeason = COLUMN_SEASON_BY_CHANNEL[channel];
  if (colSeason) return colSeason.pillClass;
  if (channel === 'deep') return 'is-deep';
  if (channel === 'column' || channel === 'notes') return 'is-notes';
  if (channel === 'volumes') return 'is-volumes';
  if (channel === 'praxis') return 'is-praxis';
  return 'is-maoxuan';
}

function getChannelPalette(channel, isDark = false) {
  const colSeason = COLUMN_SEASON_BY_CHANNEL[channel];
  if (colSeason) {
    return {
      accent: isDark ? colSeason.accentDark : colSeason.accentLight,
      glow: colSeason.glow,
      stamp: colSeason.stamp,
    };
  }
  if (channel === 'deep') {
    return {
      accent: isDark ? '#E890A4' : '#6B2737',
      glow: 'rgba(107,39,55,0.18)',
      stamp: '源',
    };
  }
  if (channel === 'column') {
    return {
      accent: isDark ? '#D99B4E' : '#A66A22',
      glow: 'rgba(166,106,34,0.18)',
      stamp: '研',
    };
  }
  if (channel === 'notes') {
    return {
      accent: isDark ? '#D99B4E' : '#A66A22',
      glow: 'rgba(166,106,34,0.15)',
      stamp: '批',
    };
  }
  if (channel === 'volumes') {
    return {
      accent: isDark ? '#7AA2D4' : '#1D3557',
      glow: 'rgba(29,53,87,0.15)',
      stamp: '卷',
    };
  }
  if (channel === 'praxis') {
    return {
      accent: isDark ? '#34D399' : '#2D6A4F',
      glow: 'rgba(45,106,79,0.15)',
      stamp: '行',
    };
  }
  return {
    accent: isDark ? '#E06D53' : '#9B2226',
    glow: 'rgba(155,34,38,0.15)',
    stamp: '求',
  };
}

// ==================== DYNAMIC 512x512 RICE-PAPER & CINNABAR SEAL ARTWORK ====================

const artworkCache = new Map();

function getMediaSessionArtworkUrl(channel) {
  const key = ORDERED_CONTENT_CHANNELS.includes(channel) ? channel : 'maoxuan';
  const count = getChannelTracks(key).length || 12;
  const cacheKey = `${key}:${count}`;
  if (artworkCache.has(cacheKey)) return artworkCache.get(cacheKey);
  if (typeof document === 'undefined') return '';

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const pal = getChannelPalette(key, false);

    // Warm Rice Paper Base
    const bg = ctx.createLinearGradient(0, 0, 512, 512);
    bg.addColorStop(0, '#FAF6EE');
    bg.addColorStop(1, '#EFE5D3');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle Ink Radial Glow
    const glow = ctx.createRadialGradient(256, 198, 20, 256, 198, 220);
    glow.addColorStop(0, pal.glow);
    glow.addColorStop(1, 'rgba(250,246,238,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 512);

    // Classical Double-Line Book Frame
    ctx.strokeStyle = 'rgba(28, 25, 23, 0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, 468, 468);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(32, 32, 448, 448);

    // Traditional Seal Square
    const sx = 176;
    const sy = 96;
    const ss = 160;
    ctx.fillStyle = pal.accent;
    ctx.fillRect(sx, sy, ss, ss);

    ctx.strokeStyle = '#FAF6EE';
    ctx.lineWidth = 4;
    ctx.strokeRect(sx + 10, sy + 10, ss - 20, ss - 20);

    ctx.fillStyle = '#FAF6EE';
    ctx.font = '700 88px "Songti SC", "STSong", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pal.stamp, 256, sy + ss / 2 + 4);

    // Editorial Typography
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = pal.accent;
    ctx.font = '700 20px ui-monospace, monospace';
    ctx.fillText('PRAXISFORGE RADIO V2', 256, 322);

    ctx.fillStyle = '#1C1917';
    ctx.font = '700 40px "Songti SC", "PingFang SC", serif';
    ctx.fillText('求是天枢 · 随身听', 256, 384);

    ctx.fillStyle = '#524941';
    ctx.font = '600 24px "PingFang SC", sans-serif';
    ctx.fillText(`${getChannelDisplayName(key)} · ${count} 讲`, 256, 434);

    const url = canvas.toDataURL('image/png');
    artworkCache.set(cacheKey, url);
    return url;
  } catch {
    return '';
  }
}

function wrapCanvasText(ctx, text, maxWidth, maxLines = 2) {
  const chars = Array.from(String(text || '').trim());
  if (!chars.length) return [];
  const lines = [];
  let cur = '';
  for (let i = 0; i < chars.length; i += 1) {
    const test = cur + chars[i];
    if (ctx.measureText(test).width > maxWidth && cur.length > 0) {
      lines.push(cur);
      cur = chars[i];
      if (lines.length >= maxLines) {
        const last = lines[maxLines - 1];
        lines[maxLines - 1] = `${last.slice(0, Math.max(1, last.length - 1))}…`;
        return lines;
      }
    } else {
      cur = test;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

// ==================== SVG ICONS ====================

const ICONS = {
  play: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>`,
  pause: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4.5" height="16" rx="1.2"></rect><rect x="13.5" y="4" width="4.5" height="16" rx="1.2"></rect></svg>`,
  back15: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path><path d="M3 3v5h5"></path><text x="12" y="15.2" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" stroke="none" font-family="ui-monospace,monospace">15</text></svg>`,
  next: `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="5 4 15 12 5 20 5 4"></polygon><rect x="17" y="4" width="2.5" height="16" rx="1"></rect></svg>`,
  prev: `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><polygon points="19 4 9 12 19 20 19 4"></polygon><rect x="4.5" y="4" width="2.5" height="16" rx="1"></rect></svg>`,
  moon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`,
  list: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><circle cx="4" cy="6" r="1"></circle><circle cx="4" cy="12" r="1"></circle><circle cx="4" cy="18" r="1"></circle></svg>`,
  pip: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2.5"></rect><rect x="12" y="11" width="7" height="6" rx="1.2" fill="currentColor" fill-opacity="0.24"></rect></svg>`,
  popup: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>`,
  orb: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 14 10 14 10 20"></polyline><polyline points="20 10 14 10 14 4"></polyline><line x1="14" y1="10" x2="21" y2="3"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>`,
  expand: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>`,
  chevDown: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>`,
  grip: `<svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" aria-hidden="true"><circle cx="2.5" cy="2.5" r="1.2"></circle><circle cx="7.5" cy="2.5" r="1.2"></circle><circle cx="2.5" cy="7" r="1.2"></circle><circle cx="7.5" cy="7" r="1.2"></circle><circle cx="2.5" cy="11.5" r="1.2"></circle><circle cx="7.5" cy="11.5" r="1.2"></circle></svg>`,
  close: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
};

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function getCurrentTheme() {
  if (typeof document !== 'undefined') {
    const dt = document.documentElement.dataset.theme;
    if (dt === 'dark' || dt === 'light') return dt;
  }
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

function splitSpeechChunks(text, maxLen = 130) {
  const cleaned = String(text || '')
    .replace(/[#*`_~<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];
  const sentences = cleaned.split(/(?<=[。！？；.!?;])/);
  const chunks = [];
  let buf = '';
  for (const s of sentences) {
    const part = s.trim();
    if (!part) continue;
    if ((buf + part).length <= maxLen) {
      buf += part;
    } else {
      if (buf) chunks.push(buf);
      if (part.length <= maxLen) {
        buf = part;
      } else {
        for (let i = 0; i < part.length; i += maxLen) {
          chunks.push(part.slice(i, i + maxLen));
        }
        buf = '';
      }
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

class RadioPlayerEngine {
  constructor() {
    this.instanceId = `main_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    this.audio = null;
    this.initialized = false;
    this.nav = null;
    this.navigateFn = null;
    this.toastFn = null;
    this.openDrawerFn = null;
    this.closeDrawersFn = null;

    this.listeners = new Set();
    this.barEl = null;
    this.orbEl = null;
    this.floatMenuOpen = false;
    this.drawerFloatMenuOpen = false;

    this.isSeeking = false;
    this.seekPreviewSec = 0;
    this.lastSaveAt = 0;
    this.lastPosStateAt = 0;
    this.lastSyncBroadcastAt = 0;
    this.pendingSeekSec = null;
    this.sleepInterval = null;

    // Cross-window BroadcastChannel & Floating Players
    this.bc = null;
    this._suppressBroadcast = false;
    this.popupWin = null;
    this._popupWatchTimer = null;

    this.docPipWindow = null;
    this.docPipScriptOpen = false;

    this._pipCanvas = null;
    this._pipVideo = null;
    this._pipFrameTimer = null;
    this._pipWaveTick = 0;

    // Orb drag coordinates
    this._orbPos = null; // { left, top }

    // Web Speech archive companion state
    this._speechSessionId = 0;

    const saved = loadPersistedState();
    const initialTrackId =
      saved.trackId && hasRadioTrack(saved.trackId)
        ? saved.trackId
        : RADIO_TRACKS[0]?.id || '';

    const savedRate = Number(saved.playbackRate);
    const validRate = SPEED_STEPS.includes(savedRate) ? savedRate : 1.0;

    const savedChannel = VALID_CHANNELS.includes(saved.activeChannel) ? saved.activeChannel : 'all';
    const savedCompleted = Array.isArray(saved.completedIds)
      ? saved.completedIds.filter((id) => hasRadioTrack(id))
      : [];

    this.positions = saved.positions && typeof saved.positions === 'object' ? { ...saved.positions } : {};
    if (initialTrackId && Number(saved.currentTime) > 0 && !this.positions[initialTrackId]) {
      this.positions[initialTrackId] = Number(saved.currentTime);
    }

    this.state = {
      activeTrackId: initialTrackId,
      isPlaying: false,
      isLoading: false,
      isBarVisible: false,
      currentTime: Number(this.positions[initialTrackId] || 0),
      duration: Number(getRadioTrack(initialTrackId)?.durationSec || 0),
      playbackRate: validRate,
      autoPlayNext: saved.autoPlayNext !== false,
      sleepMode: 'off',
      sleepRemainingSec: 0,
      drawerChannel: savedChannel,
      queueChannel: savedChannel,
      activePlaylistId: null,
      customQueueIds: null,
      searchQuery: '',
      scriptExpanded: false,
      floatingMode: null, // 'doc-pip' | 'video-pip' | 'popup' | 'orb' | null
      orbMode: false,
      remotePopupActive: false,
      remotePopupPlaying: false,
      isSpeakingWork: false,
      speakingWorkId: '',
      speakingWorkTitle: '',
      albumUnlocked: false,
      albumPromoFree: false,
      mediaBaseUrl: '',
      adminContext: { isAdmin: false, viewMode: 'visitor', bypassActive: false },
      albumAudioReadyByEpId: {},
      albumEntitlements: Object.fromEntries(
        COLUMN_SEASON_TABLE.map((s) => [s.slug, { unlocked: false, promoFree: false, unlockSource: 'none' }])
      ),
      playingTeaser: false,
      completedIds: new Set(savedCompleted),
    };
  }

  isAlbumEpisodeAudioReady(track) {
    if (!track || !track.isAlbum) return true;
    if (Object.prototype.hasOwnProperty.call(this.state.albumAudioReadyByEpId || {}, track.id)) {
      return Boolean(this.state.albumAudioReadyByEpId[track.id]);
    }
    return track.audioReady !== false;
  }

  isAdminBypassActive() {
    return Boolean(this.state.adminContext?.bypassActive);
  }

  getAlbumUnlockSource(albumSlug = 'breaker-map') {
    const rec = this.state.albumEntitlements?.[albumSlug];
    if (rec?.unlockSource) return rec.unlockSource;
    if (this.state.adminContext?.bypassActive) return 'admin';
    if (rec?.promoFree) return 'promo';
    if (rec?.unlocked) return 'entitlement';
    return 'none';
  }

  isAlbumSlugUnlocked(albumSlug = 'breaker-map') {
    const rec = this.state.albumEntitlements?.[albumSlug];
    if (rec) return Boolean(rec.unlocked || rec.promoFree || rec.unlockSource === 'admin');
    return Boolean(this.state.albumUnlocked || this.state.albumPromoFree || this.state.adminContext?.bypassActive);
  }

  isAlbumSlugPromoFree(albumSlug = 'breaker-map') {
    const rec = this.state.albumEntitlements?.[albumSlug];
    if (rec) return Boolean(rec.promoFree);
    return Boolean(this.state.albumPromoFree);
  }

  setAlbumStatusBySlug(bySlug = {}, extra = {}) {
    let changed = false;
    const nextMap = { ...(this.state.albumEntitlements || {}) };
    for (const [slug, val] of Object.entries(bySlug || {})) {
      if (!val || typeof val !== 'object') continue;
      const prev = nextMap[slug] || { unlocked: false, promoFree: false, unlockSource: 'none' };
      const nextPromo = Object.prototype.hasOwnProperty.call(val, 'promoFree')
        ? Boolean(val.promoFree)
        : prev.promoFree;
      const nextSource = Object.prototype.hasOwnProperty.call(val, 'unlockSource')
        ? String(val.unlockSource || 'none')
        : prev.unlockSource || (nextPromo ? 'promo' : val.unlocked ? 'entitlement' : 'none');
      const nextUnlocked = Boolean(val.unlocked || nextPromo || nextSource === 'admin');
      if (
        prev.unlocked !== nextUnlocked ||
        prev.promoFree !== nextPromo ||
        prev.unlockSource !== nextSource
      ) {
        nextMap[slug] = { unlocked: nextUnlocked, promoFree: nextPromo, unlockSource: nextSource };
        changed = true;
      }
    }

    if (extra?.adminContext && typeof extra.adminContext === 'object') {
      const nextAdmin = {
        isAdmin: Boolean(extra.adminContext.isAdmin),
        viewMode: extra.adminContext.viewMode === 'admin' ? 'admin' : 'visitor',
        bypassActive: Boolean(extra.adminContext.bypassActive),
      };
      const prevAdmin = this.state.adminContext || {};
      if (
        prevAdmin.isAdmin !== nextAdmin.isAdmin ||
        prevAdmin.viewMode !== nextAdmin.viewMode ||
        prevAdmin.bypassActive !== nextAdmin.bypassActive
      ) {
        this.state.adminContext = nextAdmin;
        changed = true;
      }
    }

    const anyUnlocked = Object.values(nextMap).some((s) => Boolean(s?.unlocked || s?.promoFree || s?.unlockSource === 'admin'));
    const anyPromo = Object.values(nextMap).some((s) => Boolean(s?.promoFree));
    if (
      changed ||
      this.state.albumUnlocked !== anyUnlocked ||
      this.state.albumPromoFree !== anyPromo
    ) {
      this.state.albumEntitlements = nextMap;
      this.state.albumUnlocked = anyUnlocked;
      this.state.albumPromoFree = anyPromo;

      // 若正在播放某付费讲完整版，而切换至访客视角后失去解锁权，立即暂停并清除已缓存音频源，确保下次播放走 45s 试听
      const curTrack = getRadioTrack(this.state.activeTrackId);
      if (curTrack && curTrack.isAlbum && !curTrack.free) {
        const nowUnlocked = this.isAlbumSlugUnlocked(curTrack.albumSlug);
        if (!nowUnlocked && !this.state.playingTeaser && this.audio) {
          if (!this.audio.paused) {
            try { this.audio.pause(); } catch {}
          }
          try {
            this.audio.removeAttribute('src');
            this.audio.load();
          } catch {}
          this.state.isPlaying = false;
          this.state.playingTeaser = true;
        } else if (nowUnlocked && this.state.playingTeaser && this.audio) {
          // 从访客试听切回站长全免/已解锁：重置试听标记与音频源，下次点播直出完整版
          if (!this.audio.paused) {
            try { this.audio.pause(); } catch {}
          }
          try {
            this.audio.removeAttribute('src');
            this.audio.load();
          } catch {}
          this.state.isPlaying = false;
          this.state.playingTeaser = false;
        }
      }

      this._notify('entitlement');
    }
  }

  setAlbumAudioReadyMap(readyByEpId = {}) {
    if (!readyByEpId || typeof readyByEpId !== 'object') return;
    this.state.albumAudioReadyByEpId = {
      ...(this.state.albumAudioReadyByEpId || {}),
      ...readyByEpId,
    };
  }

  setMediaBaseUrl() {
    // V2.10.0 4 站合 1：音频统一由主站同源提供，不再挂载外部媒体子站
    this.state.mediaBaseUrl = '';
  }

  setAlbumUnlocked(flag, opts = {}) {
    const slug = opts?.albumSlug || null;
    if (slug && this.state.albumEntitlements?.[slug]) {
      const update = { unlocked: Boolean(flag) };
      if (Object.prototype.hasOwnProperty.call(opts || {}, 'promoFree')) {
        update.promoFree = Boolean(opts.promoFree);
      }
      if (Object.prototype.hasOwnProperty.call(opts || {}, 'unlockSource')) {
        update.unlockSource = String(opts.unlockSource || 'none');
      }
      this.setAlbumStatusBySlug({ [slug]: update });
      return;
    }
    const next = Boolean(flag);
    const hasPromo = Object.prototype.hasOwnProperty.call(opts || {}, 'promoFree');
    const nextPromo = hasPromo ? Boolean(opts.promoFree) : this.state.albumPromoFree;
    const bulk = Object.fromEntries(
      COLUMN_SEASON_TABLE.map((s) => [s.slug, { unlocked: next, promoFree: nextPromo }])
    );
    this.setAlbumStatusBySlug(bulk);
  }

  async syncAllAlbumsStatus({ broadcast = false } = {}) {
    return this.refreshAlbumEntitlement({ broadcast });
  }

  async refreshAlbumEntitlement({ broadcast = false } = {}) {
    if (typeof fetch !== 'function') return this.state.albumUnlocked;
    try {
      const res = await fetch('/api/albums', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        const adminContext = data?.adminContext || { isAdmin: false, viewMode: 'visitor', bypassActive: false };
        if (Array.isArray(data?.albums) && data.albums.length) {
          const map = {};
          const readyPatch = {};
          for (const a of data.albums) {
            if (a?.slug) {
              const unlockSource = String(
                a.unlockSource || (adminContext?.bypassActive ? 'admin' : a.promoFree ? 'promo' : a.unlocked ? 'entitlement' : 'none')
              );
              map[a.slug] = {
                unlocked: Boolean(a.unlocked || a.promoFree || unlockSource === 'admin'),
                promoFree: Boolean(a.promoFree),
                unlockSource,
              };
              const readyIds = Array.isArray(a.readyEpIds)
                ? a.readyEpIds
                : Array.isArray(a.uploadedEpIds)
                  ? a.uploadedEpIds
                  : null;
              if (readyIds) {
                const readySet = new Set(readyIds);
                for (const t of ALBUM_RADIO_TRACKS) {
                  if (t.albumSlug === a.slug) {
                    readyPatch[t.id] = readySet.has(t.id);
                  }
                }
              }
            }
          }
          this.setAlbumAudioReadyMap(readyPatch);
          this.setAlbumStatusBySlug(map, { adminContext });
          if (broadcast) {
            this._broadcastMessage({
              type: 'album_entitlement',
              bySlug: map,
              adminContext,
              unlocked: this.state.albumUnlocked,
              promoFree: this.state.albumPromoFree,
            });
          }
          return this.state.albumUnlocked;
        }
      }
      // Fallback for older backend
      const fbRes = await fetch('/api/albums/breaker-map', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (fbRes.ok) {
        const data = await fbRes.json();
        this.setAlbumUnlocked(Boolean(data?.unlocked), {
          albumSlug: 'breaker-map',
          promoFree: Boolean(data?.promoFree),
          unlockSource: data?.unlockSource || (data?.promoFree ? 'promo' : data?.unlocked ? 'entitlement' : 'none'),
        });
      }
    } catch {
      // ignore offline
    }
    return this.state.albumUnlocked;
  }

  _resolveTrackSource(track, { forceTeaser = false } = {}) {
    if (!track) return { url: '', isTeaser: false, unavailable: true };
    if (!track.isAlbum) {
      const raw = track.audioUrl || `/api/audio/${track.id}.mp3`;
      return { url: resolveSameOriginAudioUrl(raw), isTeaser: false, unavailable: false };
    }
    const isAudioReady = this.isAlbumEpisodeAudioReady(track);
    if (track.free) {
      if (!isAudioReady) return { url: '', isTeaser: false, unavailable: true };
      return { url: resolveSameOriginAudioUrl(track.audioUrl), isTeaser: false, unavailable: false };
    }
    if (this.isAlbumSlugUnlocked(track.albumSlug) && !forceTeaser) {
      if (!isAudioReady) return { url: '', isTeaser: false, unavailable: true };
      return { url: resolveSameOriginAudioUrl(track.audioUrl), isTeaser: false, unavailable: false };
    }
    const teaserRaw = track.teaserUrl || `/api/audio/${track.id}-teaser.mp3`;
    if (track.teaserReady === false && !isAudioReady) {
      return { url: '', isTeaser: true, unavailable: true };
    }
    return {
      url: resolveSameOriginAudioUrl(teaserRaw),
      isTeaser: true,
      unavailable: false,
    };
  }

  init({ nav = null, navigate = null, toast = null, openDrawer = null, closeDrawers = null } = {}) {
    this.nav = nav;
    this.navigateFn = navigate;
    this.toastFn = toast;
    this.openDrawerFn = openDrawer;
    this.closeDrawersFn = closeDrawers;

    if (this.initialized) return;
    this.initialized = true;

    this.audio = new Audio();
    this.audio.preload = 'metadata';
    this.audio.playsInline = true;
    this.audio.playbackRate = this.state.playbackRate;

    this._telemetry = createRadioTelemetry({
      src: 'main',
      onPlatformEvent: (name, slot, target) => {
        try {
          trackEvent(name, slot, target);
        } catch {
          // 平台事件失败不影响播放
        }
      },
    });

    this._bindAudioEvents();
    this._bindMediaSession();
    this._initBroadcastChannel();
    this.refreshAlbumEntitlement();
    this._mountMiniBar();
    this._bindDrawerDelegation();

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        this.stopSpeakingWork({ silent: true });
        this._persistState();
      });
      window.addEventListener('resize', () => this._clampOrbToViewport());
      window.addEventListener('praxisforge:themechange', (ev) => {
        const theme = ev?.detail?.theme || getCurrentTheme();
        if (this.docPipWindow && !this.docPipWindow.closed) {
          this.docPipWindow.document.documentElement.dataset.theme = theme;
        }
        if (this._pipFrameTimer) this._drawVideoPiPFrame();
        this._broadcastMessage({ type: 'theme_sync', theme });
      });
      window.addEventListener('storage', (ev) => {
        if (ev.key === STORAGE_KEY && ev.newValue) {
          this._mergeExternalStorage(ev.newValue);
        }
      });
      document.addEventListener('click', (e) => {
        if (this.floatMenuOpen && !e.target.closest('[data-bar-float-wrap]')) {
          this.floatMenuOpen = false;
          this._syncFloatPopovers();
        }
        if (this.drawerFloatMenuOpen && !e.target.closest('[data-drawer-float-wrap]')) {
          this.drawerFloatMenuOpen = false;
          this._syncFloatPopovers();
        }
      });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') this._persistState();
      });
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.getVoices();
        } catch {
          // warm up voice list
        }
      }
    }

    this._notify('init');
  }

  _toast(msg, type = 'info') {
    if (typeof this.toastFn === 'function') this.toastFn(msg, type);
    else if (typeof this.nav?.toast === 'function') this.nav.toast(msg, type);
  }

  getFloatingCapabilities() {
    const hasWin = typeof window !== 'undefined';
    const docPip = Boolean(hasWin && 'documentPictureInPicture' in window);
    const videoPip = Boolean(
      hasWin &&
        typeof document !== 'undefined' &&
        document.pictureInPictureEnabled &&
        typeof HTMLCanvasElement !== 'undefined' &&
        typeof HTMLCanvasElement.prototype.captureStream === 'function'
    );
    return {
      docPip,
      videoPip,
      popup: true,
      orb: true,
      activeMode: this.state.floatingMode,
    };
  }

  getState() {
    const activeTrack = getRadioTrack(this.state.activeTrackId);
    return {
      ...this.state,
      activeTrack,
      hasTracks: RADIO_TRACKS.length > 0,
      completedIds: new Set(this.state.completedIds),
      floatingCapabilities: this.getFloatingCapabilities(),
    };
  }

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _notify(reason = 'state') {
    const snap = this.getState();
    this._syncMiniBar(reason);
    this._syncOrb(reason);
    this._syncDocPiP(reason);
    if (this._pipFrameTimer && reason !== 'time') {
      this._drawVideoPiPFrame();
    }
    if (reason === 'time') {
      this._syncDrawerTimeOnly();
    } else if (reason === 'search') {
      this._syncDrawerPlaylistOnly();
    } else if (this._isDrawerOpen()) {
      this.renderDrawer();
    }
    for (const fn of this.listeners) {
      try {
        fn(snap, reason);
      } catch {
        // isolate subscriber errors
      }
    }
  }

  _persistState() {
    try {
      const tid = this.state.activeTrackId;
      if (tid) {
        const t = Math.floor(this.state.currentTime || 0);
        if (t > 2) this.positions[tid] = t;
        else delete this.positions[tid];
      }
      const compactPositions = Object.fromEntries(Object.entries(this.positions).slice(-96));
      this.positions = compactPositions;

      const payload = {
        trackId: this.state.activeTrackId,
        currentTime: Math.floor(this.state.currentTime || 0),
        positions: compactPositions,
        playbackRate: this.state.playbackRate,
        autoPlayNext: this.state.autoPlayNext,
        activeChannel: this.state.drawerChannel,
        activePlaylistId: this.state.activePlaylistId || null,
        completedIds: [...this.state.completedIds],
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      this.lastSaveAt = Date.now();
    } catch {
      // ignore storage errors
    }
  }

  _mergeExternalStorage(rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (!parsed || typeof parsed !== 'object') return;
      if (Array.isArray(parsed.completedIds)) {
        for (const id of parsed.completedIds) {
          if (hasRadioTrack(id)) this.state.completedIds.add(id);
        }
      }
      if (parsed.positions && typeof parsed.positions === 'object') {
        this.positions = { ...this.positions, ...parsed.positions };
      }
      if (!this.state.isPlaying && parsed.trackId && hasRadioTrack(parsed.trackId)) {
        this.state.activeTrackId = parsed.trackId;
        this.state.currentTime = Number(parsed.currentTime || 0);
        this.state.duration = Number(getRadioTrack(parsed.trackId)?.durationSec || 0);
      }
      this._notify('external-storage');
    } catch {
      // ignore
    }
  }

  // ==================== BROADCAST CHANNEL CROSS-WINDOW COORDINATOR ====================

  _initBroadcastChannel() {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      this.bc = new BroadcastChannel(SYNC_CHANNEL_NAME);
      this.bc.addEventListener('message', (ev) => {
        const msg = ev?.data;
        if (!msg || typeof msg !== 'object' || msg.senderId === this.instanceId) return;
        this._handleBroadcastMessage(msg);
      });
    } catch {
      this.bc = null;
    }
  }

  _broadcastMessage(payload) {
    if (!this.bc || this._suppressBroadcast) return;
    try {
      this.bc.postMessage({
        ...payload,
        senderId: this.instanceId,
        role: 'main',
        ts: Date.now(),
      });
    } catch {
      // ignore
    }
  }

  _handleBroadcastMessage(msg) {
    if (msg.type === 'admin_session_change') {
      this.syncAllAlbumsStatus({ broadcast: false });
      return;
    }

    if (msg.type === 'album_entitlement') {
      if (msg.bySlug && typeof msg.bySlug === 'object') {
        this.setAlbumStatusBySlug(msg.bySlug, { adminContext: msg.adminContext || null });
      } else {
        this.setAlbumUnlocked(Boolean(msg.unlocked), {
          albumSlug: msg.albumSlug || null,
          promoFree: Boolean(msg.promoFree),
        });
      }
      return;
    }

    if (msg.type === 'claim_playback' && msg.role === 'popup') {
      // Independent cross-site popup claimed audio playback -> pause local audio immediately to prevent double audio!
      this._suppressBroadcast = true;
      if (this.audio && !this.audio.paused) {
        this.audio.pause();
      }
      this.stopSpeakingWork({ silent: true });
      this._suppressBroadcast = false;

      this.state.isPlaying = false;
      this.state.remotePopupActive = true;
      this.state.remotePopupPlaying = Boolean(msg.isPlaying);
      this.state.floatingMode = 'popup';

      if (msg.trackId && hasRadioTrack(msg.trackId)) {
        this.state.activeTrackId = msg.trackId;
        this.state.duration =
          Number(msg.duration) || Number(getRadioTrack(msg.trackId)?.durationSec || 0);
      }
      if (typeof msg.currentTime === 'number' && msg.currentTime >= 0) {
        this.state.currentTime = msg.currentTime;
        if (this.state.activeTrackId && msg.currentTime > 2) {
          this.positions[this.state.activeTrackId] = Math.floor(msg.currentTime);
        }
      }
      if (SPEED_STEPS.includes(Number(msg.playbackRate))) {
        this.state.playbackRate = Number(msg.playbackRate);
        if (this.audio) this.audio.playbackRate = this.state.playbackRate;
      }
      if (msg.queueChannel && VALID_CHANNELS.includes(msg.queueChannel)) {
        this.state.queueChannel = msg.queueChannel;
      }
      this._setBarVisible(true);
      this._startPopupWatcher();
      this._notify('remote');
      return;
    }

    if (msg.type === 'state_sync' && msg.role === 'popup') {
      this.state.remotePopupActive = true;
      this.state.remotePopupPlaying = Boolean(msg.isPlaying);
      if (!this.state.isPlaying) {
        this.state.floatingMode = 'popup';
        if (msg.trackId && hasRadioTrack(msg.trackId)) {
          this.state.activeTrackId = msg.trackId;
          this.state.duration =
            Number(msg.duration) || Number(getRadioTrack(msg.trackId)?.durationSec || 0);
        }
        if (typeof msg.currentTime === 'number' && msg.currentTime >= 0) {
          this.state.currentTime = msg.currentTime;
          if (this.state.activeTrackId && msg.currentTime > 2) {
            this.positions[this.state.activeTrackId] = Math.floor(msg.currentTime);
          }
        }
        if (SPEED_STEPS.includes(Number(msg.playbackRate))) {
          this.state.playbackRate = Number(msg.playbackRate);
        }
      }
      if (Array.isArray(msg.completedIds)) {
        for (const id of msg.completedIds) {
          if (hasRadioTrack(id)) this.state.completedIds.add(id);
        }
      }
      this._notify(msg.reason === 'time' ? 'time' : 'remote');
      return;
    }

    if (msg.type === 'popup_closed') {
      if (msg.trackId && hasRadioTrack(msg.trackId)) {
        this.state.activeTrackId = msg.trackId;
        this.state.duration =
          Number(msg.duration) || Number(getRadioTrack(msg.trackId)?.durationSec || 0);
      }
      if (typeof msg.currentTime === 'number' && msg.currentTime >= 0) {
        this.state.currentTime = msg.currentTime;
        if (this.state.activeTrackId && msg.currentTime > 2) {
          this.positions[this.state.activeTrackId] = Math.floor(msg.currentTime);
        }
      }
      this.state.remotePopupActive = false;
      this.state.remotePopupPlaying = false;
      if (this.state.floatingMode === 'popup') {
        this.state.floatingMode = this.state.orbMode ? 'orb' : null;
      }
      this._stopPopupWatcher();
      this._persistState();
      this._notify('remote');
      return;
    }

    if (msg.type === 'navigate_main' && msg.routeHash) {
      if (typeof window !== 'undefined') {
        try {
          window.focus();
        } catch {}
      }
      if (typeof this.navigateFn === 'function') {
        this.navigateFn(msg.routeHash);
      } else if (typeof location !== 'undefined') {
        location.hash = msg.routeHash;
      }
    }
  }

  _startPopupWatcher() {
    if (this._popupWatchTimer) return;
    this._popupWatchTimer = setInterval(() => {
      if (this.popupWin && this.popupWin.closed) {
        this.popupWin = null;
        this.state.remotePopupActive = false;
        this.state.remotePopupPlaying = false;
        if (this.state.floatingMode === 'popup') {
          this.state.floatingMode = this.state.orbMode ? 'orb' : null;
        }
        this._stopPopupWatcher();
        this._notify('remote');
      }
    }, 1800);
  }

  _stopPopupWatcher() {
    if (this._popupWatchTimer) {
      clearInterval(this._popupWatchTimer);
      this._popupWatchTimer = null;
    }
  }

  async reclaimFromPopup({ autoPlay = true } = {}) {
    const tid = this.state.activeTrackId || RADIO_TRACKS[0]?.id;
    const curSec = Number(this.state.currentTime || 0);
    if (tid && curSec > 2) {
      this.positions[tid] = Math.floor(curSec);
    }
    this.state.remotePopupActive = false;
    this.state.remotePopupPlaying = false;
    if (this.state.floatingMode === 'popup') {
      this.state.floatingMode = this.state.orbMode ? 'orb' : null;
    }
    this._broadcastMessage({
      type: 'claim_playback',
      trackId: tid,
      currentTime: curSec,
      playbackRate: this.state.playbackRate,
      isPlaying: Boolean(autoPlay),
    });
    if (autoPlay && tid) {
      await this.playTrack(tid, { resumeFromSec: curSec, forceReload: true });
      this._toast('已将随身听播放接回当前主站页面。', 'success');
    } else {
      this._notify('remote');
    }
  }

  focusPopupWindow() {
    if (this.popupWin && !this.popupWin.closed) {
      try {
        this.popupWin.focus();
        return;
      } catch {
        // fallback to re-open/focus by window name
      }
    }
    this._broadcastMessage({ type: 'remote_command', command: 'focus' });
    this.openPopupPlayer();
  }

  // ==================== AUDIO ELEMENT & MEDIA SESSION ====================

  _bindAudioEvents() {
    const audio = this.audio;
    if (!audio) return;

    audio.addEventListener('loadstart', () => {
      this.state.isLoading = true;
      this._notify('loading');
    });

    audio.addEventListener('loadedmetadata', () => {
      const dur = Number(audio.duration);
      if (Number.isFinite(dur) && dur > 0) this.state.duration = dur;
      audio.playbackRate = this.state.playbackRate;
      if (this.pendingSeekSec !== null) {
        const target = Math.min(
          Math.max(0, this.pendingSeekSec),
          Math.max(0, (this.state.duration || 0) - 1.5)
        );
        this.pendingSeekSec = null;
        if (target > 0.5) {
          try {
            audio.currentTime = target;
            this.state.currentTime = target;
          } catch {
            // ignore
          }
        }
      }
      this._updateMediaSessionPosition();
      this._notify('metadata');
    });

    audio.addEventListener('canplay', () => {
      this.state.isLoading = false;
      this._notify('canplay');
    });

    audio.addEventListener('play', () => {
      this.stopSpeakingWork({ silent: true });
      this.state.isPlaying = true;
      this.state.isLoading = false;
      if (this.state.remotePopupActive) {
        this.state.remotePopupActive = false;
        this.state.remotePopupPlaying = false;
        if (this.state.floatingMode === 'popup') {
          this.state.floatingMode = this.state.orbMode ? 'orb' : null;
        }
      }
      this._broadcastMessage({
        type: 'claim_playback',
        trackId: this.state.activeTrackId,
        currentTime: this.state.currentTime,
        playbackRate: this.state.playbackRate,
        queueChannel: this.state.queueChannel,
        isPlaying: true,
      });
      this._setBarVisible(true);
      this._updateMediaSessionPlaybackState();
      this._updateMediaSessionMetadata();
      this._updateMediaSessionPosition();

      const startedTrack = getRadioTrack(this.state.activeTrackId);
      if (startedTrack) {
        this._telemetry?.playStart(startedTrack, {
          resume: Number(this.state.currentTime) > 2,
          teaser: Boolean(this.state.playingTeaser),
          sec: Number(this.state.currentTime) || 0,
        });
      }

      this._notify('play');
    });

    audio.addEventListener('pause', () => {
      this.state.isPlaying = false;
      this._updateMediaSessionPlaybackState();
      this._updateMediaSessionPosition();
      this._persistState();
      this._broadcastMessage({
        type: 'state_sync',
        reason: 'pause',
        trackId: this.state.activeTrackId,
        currentTime: this.state.currentTime,
        duration: this.state.duration,
        playbackRate: this.state.playbackRate,
        isPlaying: false,
        completedIds: [...this.state.completedIds],
      });
      this._notify('pause');
    });

    audio.addEventListener('timeupdate', () => {
      if (this.isSeeking) return;
      const cur = Number(audio.currentTime) || 0;
      const dur = Number(audio.duration);
      this.state.currentTime = cur;
      if (Number.isFinite(dur) && dur > 0) this.state.duration = dur;

      const effDur =
        this.state.duration || getRadioTrack(this.state.activeTrackId)?.durationSec || 0;
      let justCompleted = false;
      if (
        this.state.activeTrackId &&
        effDur > 0 &&
        cur / effDur >= COMPLETE_RATIO &&
        !this.state.completedIds.has(this.state.activeTrackId)
      ) {
        this.state.completedIds.add(this.state.activeTrackId);
        justCompleted = true;
        this._persistState();
      }

      const progressTrack = getRadioTrack(this.state.activeTrackId);
      if (progressTrack) {
        this._telemetry?.progress(progressTrack, cur, effDur, {
          teaser: Boolean(this.state.playingTeaser),
        });
        if (justCompleted) {
          this._telemetry?.complete(progressTrack, {
            teaser: Boolean(this.state.playingTeaser),
            sec: cur,
            dur: effDur,
          });
        }
      }

      const now = Date.now();
      if (now - this.lastSaveAt >= SAVE_INTERVAL_MS) this._persistState();
      if (now - this.lastPosStateAt >= 4000) this._updateMediaSessionPosition();
      if (now - this.lastSyncBroadcastAt >= SYNC_BROADCAST_MS) {
        this.lastSyncBroadcastAt = now;
        this._broadcastMessage({
          type: 'state_sync',
          reason: justCompleted ? 'completed' : 'time',
          trackId: this.state.activeTrackId,
          currentTime: cur,
          duration: effDur,
          playbackRate: this.state.playbackRate,
          isPlaying: this.state.isPlaying,
          completedIds: [...this.state.completedIds],
        });
      }

      this._notify(justCompleted ? 'completed' : 'time');
    });

    audio.addEventListener('seeked', () => {
      this.state.currentTime = Number(audio.currentTime) || 0;
      this._updateMediaSessionPosition();
      this._persistState();
      this._notify('seek');
    });

    audio.addEventListener('ended', () => {
      const finishedId = this.state.activeTrackId;
      const finishedTrack = getRadioTrack(finishedId);
      if (finishedTrack) {
        this._telemetry?.complete(finishedTrack, {
          teaser: Boolean(this.state.playingTeaser),
          sec: Number(this.audio?.currentTime) || Number(this.state.duration) || 0,
          dur: Number(this.state.duration) || 0,
        });
      }
      this.state.isPlaying = false;
      if (finishedId) {
        this.state.completedIds.add(finishedId);
        delete this.positions[finishedId];
      }
      this._persistState();

      if (this.state.sleepMode === 'end_of_track') {
        this.setSleepTimer('off', { silent: true });
        this._toast('本讲已播完，定时停播已暂停求是随身听。', 'info');
        this._notify('ended');
        return;
      }

      if (this.state.autoPlayNext) {
        const next = this._getAdjacentTrack(1);
        if (next) {
          this.playTrack(next.id, {
            channel: this.state.activePlaylistId ? null : this.state.queueChannel,
            keepPlaylist: Boolean(this.state.activePlaylistId),
            restart: true,
          });
          return;
        }
        const queueLen = this._getQueue().length;
        const pl = this.state.activePlaylistId ? getCuratedPlaylist(this.state.activePlaylistId) : null;
        this._toast(
          pl
            ? `精选听单「${pl.title}」全部 ${queueLen} 讲已收听完毕！`
            : `当前频道全部 ${queueLen} 讲已收听完毕！`,
          'success'
        );
      }
      this._updateMediaSessionPlaybackState();
      this._notify('ended');
    });

    audio.addEventListener('error', () => {
      this.state.isPlaying = false;
      this.state.isLoading = false;
      this._updateMediaSessionPlaybackState();
      const active = getRadioTrack(this.state.activeTrackId);
      if (active?.isAlbum && active.isPaid) {
        if (this.state.playingTeaser) {
          this._toast('该讲 45 秒导语试听音频正在制作同步中，您可先收听免费奇数讲或前往专栏。', 'warn');
        } else {
          this.setAlbumUnlocked(false, { albumSlug: active.albumSlug, promoFree: false });
          this._toast(`该讲为《${active.albumTitle || '精研专栏'}》专享内容，请前往「精研专栏」查看详情。`, 'warn');
        }
      } else {
        this._toast('当前音频暂不可用或加载中断，请先查看下方伴读讲义或稍后重试。', 'warn');
      }
      this._notify('error');
    });
  }

  _bindMediaSession() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    const handlers = [
      ['play', () => this.resumeOrPlay()],
      ['pause', () => this.pause()],
      ['previoustrack', () => this.prevTrack()],
      ['nexttrack', () => this.nextTrack()],
      ['seekbackward', (details) => this.seekBy(-(Number(details?.seekOffset) || 15))],
      ['seekforward', (details) => this.seekBy(Number(details?.seekOffset) || 15)],
      [
        'seekto',
        (details) => {
          if (details && typeof details.seekTime === 'number') this.seekTo(details.seekTime);
        },
      ],
    ];
    for (const [action, handler] of handlers) {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // unsupported
      }
    }
  }

  _updateMediaSessionMetadata() {
    if (
      typeof navigator === 'undefined' ||
      !('mediaSession' in navigator) ||
      typeof MediaMetadata === 'undefined'
    ) {
      return;
    }
    const track = getRadioTrack(this.state.activeTrackId);
    if (!track) return;
    try {
      const cover = getMediaSessionArtworkUrl(track.channel);
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: `${getChannelDisplayName(track.channel)}${track.speaker ? ` · ${track.speaker}` : ''}`,
        album: '求是天枢 · 求是随身听 V2.0',
        artwork: cover ? [{ src: cover, sizes: '512x512', type: 'image/png' }] : [],
      });
    } catch {
      // ignore
    }
  }

  _updateMediaSessionPlaybackState() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = this.state.isPlaying
        ? 'playing'
        : this.state.activeTrackId
          ? 'paused'
          : 'none';
    } catch {
      // ignore
    }
  }

  _updateMediaSessionPosition() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (typeof navigator.mediaSession.setPositionState !== 'function') return;
    const dur = Number(this.audio?.duration);
    const pos = Number(this.audio?.currentTime);
    if (!Number.isFinite(dur) || dur <= 0 || !Number.isFinite(pos) || pos < 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: dur,
        playbackRate: this.state.playbackRate || 1,
        position: Math.min(pos, dur),
      });
      this.lastPosStateAt = Date.now();
    } catch {
      // ignore
    }
  }

  _setBarVisible(visible) {
    const next = Boolean(visible) && RADIO_TRACKS.length > 0;
    this.state.isBarVisible = next;
    const showFullBar = next && !this.state.orbMode;
    const showOrb = next && this.state.orbMode;

    if (typeof document !== 'undefined') {
      document.body.classList.toggle('has-radio-bar', showFullBar);
      document.body.classList.toggle('pf-radio-active', showFullBar);
      document.body.classList.toggle('has-radio-orb', showOrb);
    }
    if (this.barEl) {
      this.barEl.classList.toggle('is-visible', showFullBar);
      this.barEl.setAttribute('aria-hidden', String(!showFullBar));
    }
    if (this.orbEl) {
      this.orbEl.hidden = !showOrb;
      this.orbEl.classList.toggle('is-visible', showOrb);
      if (showOrb) {
        requestAnimationFrame(() => this._clampOrbToViewport());
      }
    }
  }

  _getQueue() {
    if (this.state.activePlaylistId && Array.isArray(this.state.customQueueIds)) {
      const plTracks = this.state.customQueueIds.map((id) => getRadioTrack(id)).filter(Boolean);
      if (plTracks.length) return plTracks;
    }
    return getChannelTracks(this.state.queueChannel);
  }

  _getAdjacentTrack(offset) {
    let queue = this._getQueue();
    if (!queue.length) queue = RADIO_TRACKS;
    if (!queue.length) return null;
    const idx = queue.findIndex((t) => t.id === this.state.activeTrackId);
    if (idx < 0) return queue[0];
    const nextIdx = idx + offset;
    if (nextIdx < 0 || nextIdx >= queue.length) return null;
    return queue[nextIdx];
  }

  // ==================== PUBLIC PLAYBACK & PLAYLIST ACTIONS ====================

  async playTrack(
    trackId,
    {
      channel = null,
      restart = false,
      openBar = true,
      keepPlaylist = false,
      resumeFromSec = null,
      forceReload = false,
      forceTeaser = false,
    } = {}
  ) {
    if (!RADIO_TRACKS.length) {
      this._toast('随身听节目单加载中，请稍候。', 'info');
      return;
    }
    const track = getRadioTrack(trackId) || RADIO_TRACKS[0];
    if (!track || !this.audio) return;

    this.stopSpeakingWork({ silent: true });

    if (!keepPlaylist) {
      if (
        this.state.activePlaylistId &&
        Array.isArray(this.state.customQueueIds) &&
        !channel &&
        this.state.customQueueIds.includes(track.id)
      ) {
        // Keep active playlist context if track is inside it and no explicit channel switch
      } else {
        this.state.activePlaylistId = null;
        this.state.customQueueIds = null;
      }
    }

    if (channel && VALID_CHANNELS.includes(channel)) {
      this.state.queueChannel = channel;
      this.state.drawerChannel = channel;
    } else if (
      !this.state.activePlaylistId &&
      this.state.queueChannel !== 'all' &&
      this.state.queueChannel !== track.channel
    ) {
      this.state.queueChannel = track.channel;
    }

    // If independent popup was active, reclaim playback cleanly to main page
    if (this.state.remotePopupActive) {
      this.state.remotePopupActive = false;
      this.state.remotePopupPlaying = false;
      if (this.state.floatingMode === 'popup') {
        this.state.floatingMode = this.state.orbMode ? 'orb' : null;
      }
      this._broadcastMessage({
        type: 'claim_playback',
        trackId: track.id,
        currentTime: resumeFromSec ?? 0,
        playbackRate: this.state.playbackRate,
        isPlaying: true,
      });
    }

    const resolved = this._resolveTrackSource(track, { forceTeaser });
    if (resolved.unavailable || !resolved.url) {
      this._toast(`「${track.title}」正在精制制作中 · 敬请期待，您可先收听已就绪讲次。`, 'info');
      return;
    }
    const srcChanged =
      Boolean(resolved.url) &&
      (!this.audio.src || !this.audio.src.endsWith(resolved.url));
    const isSameTrack =
      !forceReload && !srcChanged && this.state.activeTrackId === track.id && Boolean(this.audio.src);
    this.state.activeTrackId = track.id;
    this.state.playingTeaser = Boolean(resolved.isTeaser);
    this.state.scriptExpanded = false;

    if (openBar) this._setBarVisible(true);

    if (!isSameTrack) {
      const savedPos =
        resolved.isTeaser
          ? 0
          : resumeFromSec !== null
            ? Number(resumeFromSec)
            : restart
              ? 0
              : Number(this.positions[track.id] || 0);
      const trackDur = resolved.isTeaser ? Number(track.teaserDurationSec || 45) : Number(track.durationSec) || 0;
      const resumePos =
        savedPos > 2 && (trackDur === 0 || savedPos < trackDur - 4) ? savedPos : 0;

      this.state.currentTime = resumePos;
      this.state.duration = trackDur;
      this.pendingSeekSec = resumePos > 0 ? resumePos : null;
      this.state.isLoading = true;
      this.audio.src = resolved.url;
      this.audio.load();
    } else if (restart) {
      try {
        this.audio.currentTime = 0;
        this.state.currentTime = 0;
      } catch {
        // ignore
      }
    } else if (resumeFromSec !== null && Number(resumeFromSec) >= 0) {
      this.seekTo(Number(resumeFromSec));
    }

    this.audio.playbackRate = this.state.playbackRate;
    this._updateMediaSessionMetadata();
    this._persistState();
    this._notify('track');

    try {
      await this.audio.play();
      if (resolved.isTeaser) {
        this._toast('正在播放 45 秒导语试听，早鸟 ¥9.9 即可解锁全辑 12 讲完整版。', 'info');
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      this.state.isPlaying = false;
      this.state.isLoading = false;
      this._notify('pause');
      if (err && err.name === 'NotAllowedError') {
        this._toast('浏览器拦截了自动播放，请再次点击播放按钮。', 'warn');
      }
    }
  }

  playAlbumEpisode(epId, { forceTeaser = false, unlocked = null, albumSlug = null } = {}) {
    const track = getRadioTrack(epId);
    if (!track) return;
    const slug = albumSlug || track.albumSlug || 'breaker-map';
    const seasonMeta = COLUMN_SEASON_BY_SLUG[slug] || COLUMN_SEASON_TABLE[0];
    if (typeof unlocked === 'boolean') {
      this.setAlbumUnlocked(unlocked, { albumSlug: slug });
    }
    const isUnlocked = this.isAlbumSlugUnlocked(slug);
    if (this.state.activeTrackId === track.id && this.state.isPlaying && this.state.playingTeaser === Boolean(forceTeaser && !isUnlocked && track.isPaid)) {
      this.pause();
      return;
    }
    this.playTrack(track.id, {
      channel: seasonMeta.channel,
      forceTeaser,
      openBar: true,
    });
  }

  toggleTrack(trackId, opts = {}) {
    if (this.state.remotePopupActive && this.state.activeTrackId === trackId) {
      this.reclaimFromPopup({ autoPlay: true });
      return;
    }
    if (this.state.activeTrackId === trackId && this.state.isPlaying) {
      this.pause();
      return;
    }
    if (this.state.activeTrackId === trackId && this.audio?.src && !this.state.isPlaying) {
      this.resumeOrPlay();
      return;
    }
    this.playTrack(trackId, opts);
  }

  playChannel(channelId = 'all') {
    const ch = VALID_CHANNELS.includes(channelId) ? channelId : 'all';
    const list = getChannelTracks(ch);
    if (!list.length) {
      this._toast('当前频道暂无可播放节目。', 'info');
      return;
    }
    this.state.activePlaylistId = null;
    this.state.customQueueIds = null;
    this.state.drawerChannel = ch;
    this.state.queueChannel = ch;

    if (this.state.remotePopupActive) {
      const target = list.find((t) => t.id === this.state.activeTrackId) || list[0];
      this.playTrack(target.id, { channel: ch });
      return;
    }

    const active = getRadioTrack(this.state.activeTrackId);
    const activeMatchesCh = Boolean(
      active && (ch === 'all' || active.channel === ch || (ch === 'column' && active.isAlbum))
    );
    if (activeMatchesCh && this.state.isPlaying) {
      this.pause();
      return;
    }
    if (activeMatchesCh && this.audio?.src) {
      this.resumeOrPlay();
      return;
    }

    const nextUnplayed = list.find((t) => !this.state.completedIds.has(t.id)) || list[0];
    this.playTrack(nextUnplayed.id, { channel: ch });
  }

  playPlaylist(playlistId) {
    const pl = getCuratedPlaylist(playlistId) || getCuratedPlaylists()[0];
    if (!pl || !pl.trackIds.length) {
      this._toast('当前主题听单暂无可播节目。', 'info');
      return;
    }

    if (
      !this.state.remotePopupActive &&
      this.state.activePlaylistId === pl.id &&
      pl.trackIds.includes(this.state.activeTrackId)
    ) {
      if (this.state.isPlaying) {
        this.pause();
        return;
      }
      if (this.audio?.src) {
        this.resumeOrPlay();
        return;
      }
    }

    this.state.activePlaylistId = pl.id;
    this.state.customQueueIds = [...pl.trackIds];
    const firstUnplayedId =
      pl.trackIds.find((id) => !this.state.completedIds.has(id)) || pl.trackIds[0];
    this._toast(`已开启精选听单「${pl.title}」连播（共 ${pl.trackIds.length} 讲）`, 'success');
    this.playTrack(firstUnplayedId, { keepPlaylist: true });
  }

  async resumeOrPlay() {
    if (!RADIO_TRACKS.length) return;
    this.stopSpeakingWork({ silent: true });

    if (this.state.remotePopupActive) {
      await this.reclaimFromPopup({ autoPlay: true });
      return;
    }

    if (!this.state.activeTrackId || !this.audio?.src) {
      await this.playTrack(this.state.activeTrackId || RADIO_TRACKS[0].id, {
        channel: this.state.queueChannel,
        keepPlaylist: Boolean(this.state.activePlaylistId),
      });
      return;
    }
    this._setBarVisible(true);
    try {
      this.audio.playbackRate = this.state.playbackRate;
      await this.audio.play();
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      this.state.isPlaying = false;
      this._notify('pause');
    }
  }

  pause() {
    if (this.state.isSpeakingWork) {
      this.stopSpeakingWork({ silent: true });
    }
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
    } else {
      this.state.isPlaying = false;
      this._notify('pause');
    }
  }

  togglePlayPause() {
    if (this.state.isSpeakingWork) {
      this.stopSpeakingWork();
      return;
    }
    if (this.state.remotePopupActive) {
      this.reclaimFromPopup({ autoPlay: true });
      return;
    }
    if (this.state.isPlaying) this.pause();
    else this.resumeOrPlay();
  }

  stopAndHide() {
    this.stopSpeakingWork({ silent: true });
    if (this.audio && !this.audio.paused) this.audio.pause();
    this.state.isPlaying = false;
    this.state.orbMode = false;
    this.state.remotePopupActive = false;
    this.state.remotePopupPlaying = false;
    this._clearSleepInterval();
    this.state.sleepMode = 'off';
    this.state.sleepRemainingSec = 0;
    this.closeFloatingPlayer({ keepPopup: true });
    this._setBarVisible(false);
    this._persistState();
    this._updateMediaSessionPlaybackState();
    this._notify('stop');
  }

  nextTrack() {
    const next = this._getAdjacentTrack(1);
    if (next) {
      this.playTrack(next.id, {
        channel: this.state.activePlaylistId ? null : this.state.queueChannel,
        keepPlaylist: Boolean(this.state.activePlaylistId),
        restart: true,
      });
    } else {
      this._toast('已经是当前队列最后一讲。', 'info');
    }
  }

  prevTrack() {
    if ((this.state.currentTime || 0) > 6 && this.audio?.src && !this.state.remotePopupActive) {
      this.seekTo(0);
      return;
    }
    const prev = this._getAdjacentTrack(-1);
    if (prev) {
      this.playTrack(prev.id, {
        channel: this.state.activePlaylistId ? null : this.state.queueChannel,
        keepPlaylist: Boolean(this.state.activePlaylistId),
        restart: true,
      });
    } else {
      this.seekTo(0);
    }
  }

  seekBy(deltaSec) {
    if (!this.audio) return;
    const dur = this._effectiveDuration();
    const base = Number(this.audio.currentTime) || this.state.currentTime || 0;
    const target = Math.max(0, dur > 0 ? Math.min(dur, base + deltaSec) : base + deltaSec);
    this.seekTo(target);
  }

  seekTo(sec) {
    const dur = this._effectiveDuration();
    const clamped = Math.max(
      0,
      dur > 0 ? Math.min(dur, Number(sec) || 0) : Math.max(0, Number(sec) || 0)
    );
    this.state.currentTime = clamped;
    if (this.audio && this.audio.src && this.audio.readyState >= 1) {
      try {
        this.audio.currentTime = clamped;
      } catch {
        this.pendingSeekSec = clamped;
      }
    } else {
      this.pendingSeekSec = clamped;
    }
    this._updateMediaSessionPosition();
    this._persistState();
    this._notify('seek');
  }

  cycleSpeed() {
    const idx = SPEED_STEPS.indexOf(this.state.playbackRate);
    this.setSpeed(SPEED_STEPS[(idx + 1) % SPEED_STEPS.length]);
  }

  setSpeed(rate) {
    const r = SPEED_STEPS.includes(Number(rate)) ? Number(rate) : 1.0;
    this.state.playbackRate = r;
    if (this.audio) this.audio.playbackRate = r;
    this._updateMediaSessionPosition();
    this._persistState();
    this._toast(`播放倍速已切换为 ${this._formatRateLabel(r)}`, 'info');
    this._notify('speed');
  }

  _clearSleepInterval() {
    if (this.sleepInterval) {
      clearInterval(this.sleepInterval);
      this.sleepInterval = null;
    }
  }

  cycleSleepTimer() {
    const idx = SLEEP_STEPS.indexOf(this.state.sleepMode);
    this.setSleepTimer(SLEEP_STEPS[(idx + 1) % SLEEP_STEPS.length]);
  }

  setSleepTimer(mode, { silent = false } = {}) {
    this._clearSleepInterval();
    const valid = SLEEP_STEPS.includes(mode) ? mode : 'off';
    this.state.sleepMode = valid;

    if (valid === '15m' || valid === '30m') {
      this.state.sleepRemainingSec = valid === '15m' ? 900 : 1800;
      this.sleepInterval = setInterval(() => {
        if (this.state.sleepRemainingSec <= 1) {
          this._clearSleepInterval();
          this.state.sleepMode = 'off';
          this.state.sleepRemainingSec = 0;
          this.pause();
          this._toast('定时停播已到，求是随身听已暂停。', 'info');
          this._notify('sleep');
          return;
        }
        this.state.sleepRemainingSec -= 1;
        this._notify('sleep');
      }, 1000);
      if (!silent) {
        this._toast(
          `已开启定时停播：${valid === '15m' ? '15 分钟后' : '30 分钟后'}自动暂停`,
          'info'
        );
      }
    } else if (valid === 'end_of_track') {
      this.state.sleepRemainingSec = 0;
      if (!silent) this._toast('已开启定时停播：播完本讲后自动暂停', 'info');
    } else {
      this.state.sleepRemainingSec = 0;
      if (!silent) this._toast('已关闭定时停播', 'info');
    }
    this._notify('sleep');
  }

  toggleAutoPlayNext() {
    this.state.autoPlayNext = !this.state.autoPlayNext;
    this._persistState();
    this._toast(this.state.autoPlayNext ? '已开启自动连播' : '已关闭自动连播', 'info');
    this._notify('autonext');
  }

  setDrawerChannel(channelId) {
    this.state.drawerChannel = VALID_CHANNELS.includes(channelId) ? channelId : 'all';
    this._persistState();
    this._notify('channel');
  }

  setSearchQuery(query) {
    this.state.searchQuery = String(query ?? '');
    this._notify('search');
  }

  toggleScriptExpanded() {
    this.state.scriptExpanded = !this.state.scriptExpanded;
    this._notify('script');
  }

  openRadioDrawer(channel = null) {
    if (channel && VALID_CHANNELS.includes(channel)) this.state.drawerChannel = channel;
    if (typeof this.openDrawerFn === 'function') this.openDrawerFn('radio');
    else if (typeof this.nav?.openDrawer === 'function') this.nav.openDrawer('radio');
    this.renderDrawer();
  }

  closeRadioDrawer() {
    if (typeof this.closeDrawersFn === 'function') this.closeDrawersFn();
    else if (typeof this.nav?.closeDrawers === 'function') this.nav.closeDrawers();
  }

  jumpToTrackSource(trackId) {
    const track = getRadioTrack(trackId || this.state.activeTrackId);
    if (!track) return;
    this.closeRadioDrawer();
    const route =
      track.routeHash ||
      (track.channel === 'maoxuan'
        ? `#curriculum/${track.id}`
        : track.channel === 'notes'
          ? `#notes/${track.id}`
          : track.channel === 'volumes'
            ? '#curriculum/archive'
            : track.id.startsWith('ws-')
              ? `#history/workshop/${track.id}`
              : '#history');
    if (typeof this.navigateFn === 'function') {
      this.navigateFn(route);
    } else if (typeof location !== 'undefined') {
      location.hash = route;
    }
  }

  // ==================== 210 ARCHIVE WORKS WEB SPEECH COMPANION ====================

  stopSpeakingWork({ silent = false } = {}) {
    this._speechSessionId += 1;
    const wasSpeaking = this.state.isSpeakingWork;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    if (wasSpeaking || this.state.speakingWorkId) {
      this.state.isSpeakingWork = false;
      this.state.speakingWorkId = '';
      this.state.speakingWorkTitle = '';
      if (!silent && wasSpeaking) {
        this._toast('已停止著作导读语音伴读。', 'info');
      }
      this._notify('speech');
    }
  }

  _pickChineseSpeechVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    try {
      const voices = window.speechSynthesis.getVoices() || [];
      if (!voices.length) return null;
      const zhVoices = voices.filter((v) =>
        /^(zh|cmn)/i.test(String(v.lang || '')) || /chinese|中文|普通话/i.test(String(v.name || ''))
      );
      if (!zhVoices.length) return null;

      const scoreVoice = (v) => {
        const name = String(v.name || '');
        const lang = String(v.lang || '');
        let score = 0;
        if (/zh[-_]CN/i.test(lang)) score += 40;
        else if (/cmn[-_]Hans/i.test(lang)) score += 35;
        else if (/zh/i.test(lang)) score += 15;
        if (/Xiaoxiao|Yunxi|Yunyang|Yunjian|Neural|Natural/i.test(name)) score += 50;
        else if (/Google|Tingting|Ting-Ting|Meijia|Sin-ji/i.test(name)) score += 25;
        if (v.localService) score += 5;
        return score;
      };

      return [...zhVoices].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] || zhVoices[0];
    } catch {
      return null;
    }
  }

  speakArchiveWork(work) {
    if (!work || typeof work !== 'object') return false;
    const workId = String(work.id || work.title || 'work');

    // Toggle off if already speaking this exact work
    if (this.state.isSpeakingWork && this.state.speakingWorkId === workId) {
      this.stopSpeakingWork({ silent: false });
      return false;
    }

    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      if (work.audioTrackId && hasRadioTrack(work.audioTrackId)) {
        this._toast('当前环境暂不支持实时语音合成，已为您切换对应随身听播客节目。', 'info');
        this.playTrack(work.audioTrackId);
        return true;
      }
      this._toast('当前浏览器暂不支持 Web Speech 语音伴读。', 'warn');
      return false;
    }

    // Strict mutual exclusion: pause MP3 & remote popup before starting Web Speech
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
    }
    if (this.state.remotePopupActive && this.state.remotePopupPlaying) {
      this._broadcastMessage({ type: 'remote_command', command: 'pause' });
      this.state.remotePopupPlaying = false;
    }

    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }

    const rawTitle = String(work.title || '毛泽东著作选读').replace(/^《|》$/g, '');
    const segments = [
      `《${rawTitle}》。${work.date || work.year ? `创作时间：${work.date || work.year}。` : ''}`,
      work.oneLiner ? `核心要旨：${work.oneLiner}` : '',
      work.keyQuote ? `经典名句：${work.keyQuote}` : '',
      work.background ? `历史背景：${work.background}` : '',
      work.deepInsight ? `当代方法论深解：${work.deepInsight}` : '',
    ].filter(Boolean);

    const chunks = splitSpeechChunks(segments.join(' '), 130);
    if (!chunks.length) return false;

    const sessionId = ++this._speechSessionId;
    const voice = this._pickChineseSpeechVoice();
    const rate = Math.min(1.35, Math.max(0.85, Number(this.state.playbackRate) || 1.0));

    this.state.isSpeakingWork = true;
    this.state.speakingWorkId = workId;
    this.state.speakingWorkTitle = `《${rawTitle}》`;
    this._setBarVisible(true);
    this._toast(`🎙️ 正在语音伴读：《${rawTitle}》（再次点击可停止）`, 'info');
    this._notify('speech');

    let idx = 0;
    const speakNext = () => {
      if (this._speechSessionId !== sessionId) return;
      if (idx >= chunks.length) {
        this.state.isSpeakingWork = false;
        this.state.speakingWorkId = '';
        this.state.speakingWorkTitle = '';
        this._notify('speech');
        return;
      }
      const utter = new SpeechSynthesisUtterance(chunks[idx]);
      idx += 1;
      utter.lang = voice?.lang || 'zh-CN';
      if (voice) utter.voice = voice;
      utter.rate = rate;
      utter.pitch = 1.0;
      utter.onend = () => speakNext();
      utter.onerror = (ev) => {
        if (ev?.error === 'interrupted' || ev?.error === 'canceled') return;
        if (this._speechSessionId === sessionId) {
          this.state.isSpeakingWork = false;
          this.state.speakingWorkId = '';
          this.state.speakingWorkTitle = '';
          this._notify('speech');
        }
      };
      try {
        window.speechSynthesis.speak(utter);
      } catch {
        this.state.isSpeakingWork = false;
        this.state.speakingWorkId = '';
        this.state.speakingWorkTitle = '';
        this._notify('speech');
      }
    };

    speakNext();
    return true;
  }

  // ==================== FOUR-TIER CROSS-SITE FLOATING PLAYER ====================

  async openFloatingPlayer(preferredMode = 'auto') {
    const mode = preferredMode || 'auto';
    this.floatMenuOpen = false;
    this.drawerFloatMenuOpen = false;
    this._syncFloatPopovers();

    if (mode === 'orb') {
      return this.toggleOrbMode(true);
    }
    if (mode === 'popup') {
      return this.openPopupPlayer();
    }
    if (mode === 'doc-pip') {
      return this.openDocPiP();
    }
    if (mode === 'video-pip') {
      return this.openVideoPiP();
    }

    // Smart auto priority: Document PiP -> Canvas Video PiP -> Independent Cross-Site Popup
    const caps = this.getFloatingCapabilities();
    if (caps.docPip) {
      const ok = await this.openDocPiP();
      if (ok) return true;
    }
    if (caps.videoPip) {
      const ok = await this.openVideoPiP();
      if (ok) return true;
    }
    return this.openPopupPlayer();
  }

  closeFloatingPlayer({ keepPopup = false } = {}) {
    if (this.docPipWindow && !this.docPipWindow.closed) {
      try {
        this.docPipWindow.close();
      } catch {
        // ignore
      }
      this.docPipWindow = null;
    }
    if (this._pipFrameTimer) {
      clearInterval(this._pipFrameTimer);
      this._pipFrameTimer = null;
    }
    if (
      typeof document !== 'undefined' &&
      document.pictureInPictureElement &&
      this._pipVideo &&
      document.pictureInPictureElement === this._pipVideo
    ) {
      try {
        document.exitPictureInPicture();
      } catch {
        // ignore
      }
    }
    if (!keepPopup && this.popupWin && !this.popupWin.closed) {
      try {
        this.popupWin.close();
      } catch {
        // ignore
      }
      this.popupWin = null;
      this.state.remotePopupActive = false;
      this.state.remotePopupPlaying = false;
    }
    this.state.floatingMode = this.state.orbMode ? 'orb' : null;
    this._notify('float');
  }

  // ---- Tier 1: Document Picture-in-Picture API (Chrome/Edge 116+, 0ms interruption) ----
  async openDocPiP() {
    if (typeof window === 'undefined' || !('documentPictureInPicture' in window)) {
      return this.openVideoPiP();
    }

    if (this.docPipWindow && !this.docPipWindow.closed) {
      try {
        this.docPipWindow.focus();
        return true;
      } catch {
        // continue to request fresh window
      }
    }

    // Ensure a track is ready; if cold-launched with no audio loaded yet, start playback smoothly
    if (!this.state.activeTrackId && RADIO_TRACKS[0]) {
      this.state.activeTrackId = RADIO_TRACKS[0].id;
    }
    if (this.state.remotePopupActive) {
      await this.reclaimFromPopup({ autoPlay: this.state.remotePopupPlaying });
    } else if (!this.audio?.src && this.state.activeTrackId) {
      this.playTrack(this.state.activeTrackId, { openBar: true });
    } else {
      this._setBarVisible(true);
    }

    try {
      const pipWin = await window.documentPictureInPicture.requestWindow({
        width: 396,
        height: 320,
      });
      this.docPipWindow = pipWin;
      this.docPipScriptOpen = false;
      this.state.floatingMode = 'doc-pip';

      this._renderDocPiPShell(pipWin);
      this._syncDocPiP('init');

      pipWin.addEventListener('pagehide', () => {
        if (this.docPipWindow === pipWin) {
          this.docPipWindow = null;
          if (this.state.floatingMode === 'doc-pip') {
            this.state.floatingMode = this.state.orbMode ? 'orb' : null;
          }
          this._notify('float');
        }
      });

      this._toast('📌 已开启置顶悬浮随身听：切换任意软件或网页标签均置顶显示，0ms 不断音！', 'success');
      this._notify('float');
      return true;
    } catch {
      return false;
    }
  }

  _renderDocPiPShell(pipWin) {
    const doc = pipWin.document;
    doc.documentElement.lang = 'zh-CN';
    doc.documentElement.dataset.theme = getCurrentTheme();
    doc.title = '求是随身听 · 置顶悬浮窗';

    doc.head.innerHTML = `
      <meta charset="UTF-8" />
      <style>
        :root, html[data-theme="light"] {
          color-scheme: light;
          --bg: #FAF6EE;
          --surface: #FFFDF9;
          --surface-2: #F3EDE1;
          --formula: #F8F2E4;
          --border: #E5DAC4;
          --border-strong: #D1C2A3;
          --ink: #1C1917;
          --ink-2: #524941;
          --ink-3: #7A6F64;
          --accent: #9B2226;
          --accent-hover: #781A1D;
          --accent-soft: rgba(155, 34, 38, 0.10);
          --accent-border: rgba(155, 34, 38, 0.28);
          --gold: #A66A22;
          --gold-soft: rgba(166, 106, 34, 0.12);
          --indigo: #1D3557;
          --indigo-soft: rgba(29, 53, 87, 0.10);
          --emerald: #2D6A4F;
          --emerald-soft: rgba(45, 106, 79, 0.11);
        }
        html[data-theme="dark"] {
          color-scheme: dark;
          --bg: #12100E;
          --surface: #1B1815;
          --surface-2: #24201B;
          --formula: #201C18;
          --border: rgba(235, 224, 202, 0.12);
          --border-strong: rgba(235, 224, 202, 0.22);
          --ink: #F5EFE4;
          --ink-2: #BEB4A5;
          --ink-3: #8A8073;
          --accent: #E06D53;
          --accent-hover: #C84B31;
          --accent-soft: rgba(224, 109, 83, 0.16);
          --accent-border: rgba(224, 109, 83, 0.36);
          --gold: #D99B4E;
          --gold-soft: rgba(217, 155, 78, 0.16);
          --indigo: #7AA2D4;
          --indigo-soft: rgba(122, 162, 212, 0.16);
          --emerald: #34D399;
          --emerald-soft: rgba(52, 211, 153, 0.15);
        }
        * { box-sizing: border-box; }
        body {
          margin: 0;
          padding: 11px 13px;
          background: var(--bg);
          color: var(--ink);
          font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
          font-size: 13px;
          line-height: 1.48;
          display: flex;
          flex-direction: column;
          gap: 9px;
          min-height: 100vh;
          overflow-x: hidden;
        }
        .pip-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }
        .pip-top-left {
          display: flex;
          align-items: center;
          gap: 6px;
          min-width: 0;
        }
        .pip-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          height: 22px;
          padding: 0 8px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
          background: var(--accent-soft);
          color: var(--accent);
          border: 1px solid var(--accent-border);
        }
        .pip-pill.is-notes { background: var(--gold-soft); color: var(--gold); border-color: rgba(166,106,34,0.3); }
        .pip-pill.is-volumes { background: var(--indigo-soft); color: var(--indigo); border-color: rgba(29,53,87,0.3); }
        .pip-pill.is-praxis { background: var(--emerald-soft); color: var(--emerald); border-color: rgba(45,106,79,0.3); }
        .pip-eq {
          display: inline-flex;
          align-items: flex-end;
          gap: 2px;
          height: 12px;
          color: var(--accent);
        }
        .pip-eq[hidden] { display: none; }
        .pip-eq i {
          display: block;
          width: 2.5px;
          border-radius: 99px;
          background: currentColor;
          height: 4px;
          animation: pipEq 0.85s ease-in-out infinite;
        }
        .pip-eq i:nth-child(2) { animation-delay: 0.2s; }
        .pip-eq i:nth-child(3) { animation-delay: 0.4s; }
        @keyframes pipEq { 0%, 100% { height: 3px; } 50% { height: 12px; } }
        .pip-top-actions {
          display: flex;
          align-items: center;
          gap: 4px;
          flex-shrink: 0;
        }
        .pip-mini-btn {
          height: 24px;
          padding: 0 7px;
          border-radius: 6px;
          border: 1px solid var(--border-strong);
          background: var(--surface);
          color: var(--ink-2);
          font-size: 11px;
          font-weight: 640;
          cursor: pointer;
          white-space: nowrap;
        }
        .pip-mini-btn:hover, .pip-mini-btn.is-active {
          border-color: var(--accent-border);
          background: var(--accent-soft);
          color: var(--accent);
        }
        .pip-titles {
          padding: 9px 11px;
          border-radius: 11px;
          background: var(--formula);
          border: 1px solid var(--border);
          border-left: 3px solid var(--accent);
        }
        .pip-title {
          margin: 0;
          font-family: "Songti SC", "STSong", "Noto Serif SC", Georgia, serif;
          font-size: 15px;
          font-weight: 760;
          color: var(--ink);
          line-height: 1.3;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .pip-sub {
          margin: 3px 0 0;
          font-size: 11.5px;
          color: var(--ink-2);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .pip-player {
          padding: 9px 11px;
          border-radius: 11px;
          background: var(--surface);
          border: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .pip-slider-row {
          display: flex;
          align-items: center;
          gap: 7px;
        }
        .pip-time {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 11px;
          font-weight: 600;
          color: var(--ink-3);
          font-variant-numeric: tabular-nums;
          min-width: 34px;
        }
        .pip-range {
          flex: 1 1 auto;
          height: 4px;
          accent-color: var(--accent);
          cursor: pointer;
        }
        .pip-controls {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }
        .pip-transport {
          display: flex;
          align-items: center;
          gap: 7px;
        }
        .pip-round-btn {
          width: 34px;
          height: 34px;
          border-radius: 999px;
          border: 1px solid var(--border-strong);
          background: var(--surface-2);
          color: var(--ink);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
        }
        .pip-round-btn:hover { border-color: var(--accent); color: var(--accent); }
        .pip-play-btn {
          width: 40px;
          height: 40px;
          border: none;
          background: var(--accent);
          color: #FFFDF9;
          box-shadow: 0 4px 12px -3px rgba(155, 34, 38, 0.5);
        }
        .pip-play-btn:hover { background: var(--accent-hover); color: #FFFDF9; }
        .pip-util-btn {
          height: 28px;
          padding: 0 8px;
          border-radius: 7px;
          border: 1px solid var(--border);
          background: var(--surface-2);
          color: var(--ink-2);
          font-size: 11.5px;
          font-weight: 650;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 3px;
          font-variant-numeric: tabular-nums;
        }
        .pip-util-btn.is-active {
          background: var(--accent-soft);
          border-color: var(--accent-border);
          color: var(--accent);
        }
        .pip-digest {
          font-size: 11.5px;
          color: var(--ink-2);
          padding: 7px 9px;
          border-radius: 8px;
          background: var(--surface);
          border: 1px solid var(--border);
          line-height: 1.55;
        }
        .pip-script {
          padding: 9px 11px;
          border-radius: 9px;
          background: var(--surface);
          border: 1px solid var(--border-strong);
          font-size: 12px;
          line-height: 1.72;
          color: var(--ink);
          max-height: 175px;
          overflow-y: auto;
        }
        .pip-script[hidden] { display: none; }
        .pip-script p { margin: 0 0 8px; }
        .pip-script p:last-child { margin-bottom: 0; }
      </style>
    `;

    doc.body.innerHTML = `
      <div class="pip-top">
        <div class="pip-top-left">
          <span class="pip-pill" data-pip-channel>毛选精讲</span>
          <span class="pip-eq" data-pip-eq hidden><i></i><i></i><i></i></span>
        </div>
        <div class="pip-top-actions">
          <button type="button" class="pip-mini-btn" data-pip-action="toggle-script" title="展开或收起实时伴读讲义">📖 讲义</button>
          <button type="button" class="pip-mini-btn" data-pip-action="to-popup" title="切换为独立跨站小窗（关闭主站仍可继续播放）">🪟 独立窗</button>
          <button type="button" class="pip-mini-btn" data-pip-action="back-main" title="返回求是天枢主站">↗ 主站</button>
        </div>
      </div>

      <div class="pip-titles">
        <h1 class="pip-title" data-pip-title>求是天枢 · 随身听</h1>
        <p class="pip-sub" data-pip-sub>实事求是 · 闭眼伴听</p>
      </div>

      <div class="pip-player">
        <div class="pip-slider-row">
          <span class="pip-time" data-pip-cur>00:00</span>
          <input type="range" class="pip-range" data-pip-slider min="0" max="120" value="0" aria-label="播放进度" />
          <span class="pip-time" style="text-align:right;" data-pip-dur>00:00</span>
        </div>
        <div class="pip-controls">
          <button type="button" class="pip-util-btn" data-pip-action="speed" title="切换播放倍速">1.0x</button>
          <div class="pip-transport">
            <button type="button" class="pip-round-btn" data-pip-action="prev" title="上一讲">${ICONS.prev}</button>
            <button type="button" class="pip-round-btn" data-pip-action="back15" title="后退 15 秒">${ICONS.back15}</button>
            <button type="button" class="pip-round-btn pip-play-btn" data-pip-action="toggle" title="播放 / 暂停">${ICONS.play}</button>
            <button type="button" class="pip-round-btn" data-pip-action="next" title="下一讲">${ICONS.next}</button>
          </div>
          <button type="button" class="pip-util-btn" data-pip-action="sleep" title="定时停播">${ICONS.moon}<span data-pip-sleep>定时</span></button>
        </div>
      </div>

      <div class="pip-digest" data-pip-digest></div>
      <div class="pip-script" data-pip-script hidden></div>
    `;

    let pipSeeking = false;
    doc.body.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pip-action]');
      if (!btn) return;
      const act = btn.dataset.pipAction;
      if (act === 'toggle') this.togglePlayPause();
      else if (act === 'prev') this.prevTrack();
      else if (act === 'back15') this.seekBy(-15);
      else if (act === 'next') this.nextTrack();
      else if (act === 'speed') this.cycleSpeed();
      else if (act === 'sleep') this.cycleSleepTimer();
      else if (act === 'toggle-script') {
        this.docPipScriptOpen = !this.docPipScriptOpen;
        try {
          pipWin.resizeTo(396, this.docPipScriptOpen ? 480 : 320);
        } catch {
          // ignore if resize restricted
        }
        this._syncDocPiP('script');
      } else if (act === 'to-popup') {
        try {
          pipWin.close();
        } catch {}
        this.docPipWindow = null;
        this.openPopupPlayer();
      } else if (act === 'back-main') {
        try {
          window.focus();
        } catch {}
        this.openRadioDrawer();
      }
    });

    const slider = doc.querySelector('[data-pip-slider]');
    if (slider) {
      slider.addEventListener('input', () => {
        pipSeeking = true;
        const curEl = doc.querySelector('[data-pip-cur]');
        if (curEl) curEl.textContent = formatDuration(Number(slider.value) || 0);
      });
      slider.addEventListener('change', () => {
        pipSeeking = false;
        this.seekTo(Number(slider.value) || 0);
      });
    }
    pipWin.__isPipSeeking = () => pipSeeking;

    doc.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        this.togglePlayPause();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.seekBy(-10);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.seekBy(10);
      }
    });
  }

  _syncDocPiP(reason) {
    const pipWin = this.docPipWindow;
    if (!pipWin || pipWin.closed) return;
    const doc = pipWin.document;
    if (!doc) return;

    const dur = this._effectiveDuration();
    const cur = this.state.currentTime || 0;
    const slider = doc.querySelector('[data-pip-slider]');
    const curEl = doc.querySelector('[data-pip-cur]');
    const durEl = doc.querySelector('[data-pip-dur]');
    const isPipSeeking = typeof pipWin.__isPipSeeking === 'function' && pipWin.__isPipSeeking();

    if (!isPipSeeking) {
      if (slider) {
        slider.max = String(Math.max(1, Math.floor(dur)));
        slider.value = String(Math.floor(cur));
      }
      if (curEl) curEl.textContent = formatDuration(cur);
    }
    if (durEl) durEl.textContent = formatDuration(dur);

    if (reason === 'time') return;

    const track = getRadioTrack(this.state.activeTrackId) || RADIO_TRACKS[0];
    if (!track) return;

    const chEl = doc.querySelector('[data-pip-channel]');
    const eqEl = doc.querySelector('[data-pip-eq]');
    const titleEl = doc.querySelector('[data-pip-title]');
    const subEl = doc.querySelector('[data-pip-sub]');
    const playBtn = doc.querySelector('[data-pip-action="toggle"]');
    const speedBtn = doc.querySelector('[data-pip-action="speed"]');
    const sleepBtn = doc.querySelector('[data-pip-action="sleep"]');
    const sleepSpan = doc.querySelector('[data-pip-sleep]');
    const scriptBtn = doc.querySelector('[data-pip-action="toggle-script"]');
    const digestEl = doc.querySelector('[data-pip-digest]');
    const scriptEl = doc.querySelector('[data-pip-script]');

    if (chEl) {
      chEl.textContent = getChannelDisplayName(track.channel);
      chEl.className = `pip-pill ${getChannelPillClass(track.channel)}`;
    }
    if (eqEl) eqEl.hidden = !this.state.isPlaying;
    if (titleEl) titleEl.textContent = track.title;
    if (subEl) subEl.textContent = track.subtitle || getChannelDisplayName(track.channel);
    if (playBtn) playBtn.innerHTML = this.state.isPlaying ? ICONS.pause : ICONS.play;
    if (speedBtn) speedBtn.textContent = this._formatRateLabel(this.state.playbackRate);

    const sleepTag = this._getSleepShortTag();
    if (sleepBtn) sleepBtn.classList.toggle('is-active', Boolean(sleepTag));
    if (sleepSpan) sleepSpan.textContent = sleepTag || '定时';

    if (digestEl) {
      digestEl.textContent = track.summary ? `提要：${track.summary}` : '求是天枢 · 跨站置顶伴读模式';
      digestEl.hidden = this.docPipScriptOpen;
    }
    if (scriptBtn) {
      scriptBtn.classList.toggle('is-active', this.docPipScriptOpen);
      scriptBtn.textContent = this.docPipScriptOpen ? '▲ 收起讲义' : '📖 伴读讲义';
    }
    if (scriptEl) {
      scriptEl.hidden = !this.docPipScriptOpen;
      if (this.docPipScriptOpen) {
        scriptEl.innerHTML = this._formatTranscriptHtml(track);
      }
    }
  }

  // ---- Tier 2: Canvas-to-Video PiP Fallback (Safari / Firefox / Non-DocPiP Browsers) ----
  async openVideoPiP() {
    if (typeof document === 'undefined' || !document.pictureInPictureEnabled) {
      return this.openPopupPlayer();
    }

    if (!this.state.activeTrackId && RADIO_TRACKS[0]) {
      this.state.activeTrackId = RADIO_TRACKS[0].id;
    }
    if (this.state.remotePopupActive) {
      await this.reclaimFromPopup({ autoPlay: true });
    } else if (!this.audio?.src && this.state.activeTrackId) {
      await this.playTrack(this.state.activeTrackId, { openBar: true });
    } else {
      this._setBarVisible(true);
    }

    try {
      if (!this._pipCanvas) {
        this._pipCanvas = document.createElement('canvas');
        this._pipCanvas.width = 640;
        this._pipCanvas.height = 360;
      }
      this._drawVideoPiPFrame();

      if (!this._pipVideo) {
        const v = document.createElement('video');
        v.muted = true;
        v.playsInline = true;
        v.setAttribute('aria-hidden', 'true');
        v.style.cssText =
          'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0.001;pointer-events:none;';
        document.body.appendChild(v);
        v.addEventListener('leavepictureinpicture', () => {
          if (this._pipFrameTimer) {
            clearInterval(this._pipFrameTimer);
            this._pipFrameTimer = null;
          }
          if (this.state.floatingMode === 'video-pip') {
            this.state.floatingMode = this.state.orbMode ? 'orb' : null;
          }
          this._notify('float');
        });
        this._pipVideo = v;
      }

      if (!this._pipVideo.srcObject) {
        this._pipVideo.srcObject = this._pipCanvas.captureStream(8);
      }
      await this._pipVideo.play();
      await this._pipVideo.requestPictureInPicture();

      this.state.floatingMode = 'video-pip';
      if (this._pipFrameTimer) clearInterval(this._pipFrameTimer);
      // 1s setInterval keeps background PiP frame fresh without RAF throttling
      this._pipFrameTimer = setInterval(() => this._drawVideoPiPFrame(), 1000);

      this._updateMediaSessionMetadata();
      this._updateMediaSessionPlaybackState();
      this._toast('📌 已开启画中画置顶悬浮卡，可直接用悬浮窗按钮播控！', 'success');
      this._notify('float');
      return true;
    } catch {
      return this.openPopupPlayer();
    }
  }

  _drawVideoPiPFrame() {
    const canvas = this._pipCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDark = getCurrentTheme() === 'dark';
    const track = getRadioTrack(this.state.activeTrackId) || RADIO_TRACKS[0];
    const pal = getChannelPalette(track?.channel || 'maoxuan', isDark);

    this._pipWaveTick += 1;

    // Surface background
    ctx.fillStyle = isDark ? '#141210' : '#FAF6EE';
    ctx.fillRect(0, 0, 640, 360);

    // Outer classical double frame
    ctx.strokeStyle = isDark ? 'rgba(235, 224, 202, 0.18)' : 'rgba(28, 25, 23, 0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 612, 332);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(20, 20, 600, 320);

    // Channel seal square (top-left)
    ctx.fillStyle = pal.accent;
    ctx.fillRect(38, 38, 56, 56);
    ctx.strokeStyle = '#FAF6EE';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(43, 43, 46, 46);
    ctx.fillStyle = '#FAF6EE';
    ctx.font = '700 30px "Songti SC", "STSong", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pal.stamp, 66, 67);

    // Header labels
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = pal.accent;
    ctx.font = '700 16px "PingFang SC", sans-serif';
    ctx.fillText(
      `${getChannelDisplayName(track?.channel)} · ${this._formatRateLabel(this.state.playbackRate)}`,
      110,
      58
    );

    ctx.fillStyle = isDark ? '#BEB4A5' : '#524941';
    ctx.font = '600 14px "PingFang SC", sans-serif';
    ctx.fillText(
      this.state.isPlaying ? '● 正在置顶伴听 · 求是随身听 V2.0' : '⏸ 已暂停 · 点击画中画播放键继续',
      110,
      84
    );

    // Animated waveform bars (top-right)
    const bars = [14, 26, 18, 32, 22, 28, 16];
    for (let i = 0; i < bars.length; i += 1) {
      const h = this.state.isPlaying
        ? Math.max(6, Math.round(bars[(i + this._pipWaveTick) % bars.length]))
        : 6;
      const bx = 538 + i * 9;
      const by = 74 - h;
      ctx.fillStyle = pal.accent;
      ctx.fillRect(bx, by, 5, h);
    }

    // Track title & subtitle
    ctx.fillStyle = isDark ? '#F5EFE4' : '#1C1917';
    ctx.font = '700 26px "Songti SC", "PingFang SC", serif';
    const titleLines = wrapCanvasText(ctx, track?.title || '求是天枢 · 随身听', 560, 2);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, 38, 136 + idx * 34);
    });

    const subY = 136 + titleLines.length * 34 + 4;
    ctx.fillStyle = isDark ? '#BEB4A5' : '#524941';
    ctx.font = '600 16px "PingFang SC", sans-serif';
    const subLines = wrapCanvasText(ctx, track?.subtitle || '', 560, 1);
    if (subLines[0]) ctx.fillText(subLines[0], 38, subY);

    // Digest box
    if (track?.summary) {
      const boxY = 216;
      ctx.fillStyle = isDark ? '#201C18' : '#F3EDE1';
      ctx.fillRect(38, boxY, 564, 62);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(38, boxY, 4, 62);

      ctx.fillStyle = isDark ? '#CFC5B6' : '#524941';
      ctx.font = '500 14.5px "PingFang SC", sans-serif';
      const sumLines = wrapCanvasText(ctx, `提要：${track.summary}`, 538, 2);
      sumLines.forEach((line, idx) => {
        ctx.fillText(line, 52, boxY + 24 + idx * 22);
      });
    }

    // Progress bar & timestamps
    const dur = this._effectiveDuration();
    const cur = this.state.currentTime || 0;
    const ratio = dur > 0 ? Math.max(0, Math.min(1, cur / dur)) : 0;

    const barX = 38;
    const barY = 304;
    const barW = 564;
    ctx.fillStyle = isDark ? 'rgba(235,224,202,0.16)' : '#DFD3BC';
    ctx.fillRect(barX, barY, barW, 6);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(barX, barY, Math.round(barW * ratio), 6);

    ctx.fillStyle = isDark ? '#BEB4A5' : '#524941';
    ctx.font = '600 14px ui-monospace, Menlo, monospace';
    ctx.fillText(`${formatDuration(cur)} / ${formatDuration(dur)}`, 38, 330);

    ctx.textAlign = 'right';
    ctx.fillStyle = isDark ? '#8A8073' : '#7A6F64';
    ctx.font = '600 13px "PingFang SC", sans-serif';
    ctx.fillText('PRAXISFORGE · 切后台持续伴听', 602, 330);
  }

  // ---- Tier 3: Independent Cross-Site Popup Window (float-player.html) ----
  openPopupPlayer() {
    if (typeof window === 'undefined') return false;

    const track = getRadioTrack(this.state.activeTrackId) || RADIO_TRACKS[0];
    const trackId = track?.id || '';
    const curSec = Math.floor(Number(this.state.currentTime) || 0);
    const rate = this.state.playbackRate || 1.0;
    const queueCh = this.state.queueChannel || 'all';
    const theme = getCurrentTheme();
    // Play immediately if currently playing OR cold-launched before audio loaded
    const shouldPlay = this.state.isPlaying || !this.audio?.src || this.state.remotePopupPlaying;

    this._persistState();

    // Pause local audio & TTS before handing over to popup so zero double-audio occurs
    this.stopSpeakingWork({ silent: true });
    if (this.audio && !this.audio.paused) {
      this._suppressBroadcast = true;
      this.audio.pause();
      this._suppressBroadcast = false;
    }

    const params = new URLSearchParams({
      track: trackId,
      t: String(curSec),
      rate: String(rate),
      ch: queueCh,
      playing: shouldPlay ? '1' : '0',
      autoplay: shouldPlay ? '1' : '0',
      theme,
    });
    if (this.state.activePlaylistId) {
      params.set('pl', this.state.activePlaylistId);
    }

    const url = `./float-player.html?${params.toString()}`;
    const features = 'popup=yes,width=420,height=640,resizable=yes,scrollbars=yes';
    const win = window.open(url, 'praxisforge_float_radio', features);

    if (!win) {
      this._toast('浏览器拦截了弹出小窗，请允许本站弹窗或使用「置顶画中画悬浮窗」。', 'warn');
      return false;
    }

    try {
      win.focus();
    } catch {
      // ignore
    }

    this.popupWin = win;
    this.state.remotePopupActive = true;
    this.state.remotePopupPlaying = Boolean(shouldPlay);
    this.state.floatingMode = 'popup';
    this._setBarVisible(true);
    this._startPopupWatcher();
    this._toast(
      '🪟 已开启独立跨站悬浮小窗：即使将本标签页切去其他网站或关闭，随身听仍继续播放！',
      'success'
    );
    this._notify('float');
    return true;
  }

  // ---- Tier 4: In-Site Draggable Floating Capsule (toggleOrbMode) ----
  toggleOrbMode(force = null) {
    const next = typeof force === 'boolean' ? force : !this.state.orbMode;
    this.state.orbMode = next;
    if (next) {
      if (!this.state.activeTrackId && RADIO_TRACKS[0]) {
        this.state.activeTrackId = RADIO_TRACKS[0].id;
      }
      if (!this.state.floatingMode) this.state.floatingMode = 'orb';
      this._setBarVisible(true);
      this._toast('已收起为可拖拽悬浮胶囊，拖动胶囊可停靠任意角落。', 'info');
    } else {
      if (this.state.floatingMode === 'orb') this.state.floatingMode = null;
      this._setBarVisible(this.state.isBarVisible || Boolean(this.audio?.src));
    }
    this._notify('orb');
    return next;
  }

  // ==================== MINI PLAYER BAR & DRAGGABLE ORB DOM ====================

  _buildFloatMenuHtml(context = 'bar') {
    const caps = this.getFloatingCapabilities();
    const pipLabel = caps.docPip ? '置顶悬浮微控台 (0ms 不断音)' : '画中画置顶悬浮卡';
    const pipSub = caps.docPip
      ? '切换任意软件/网页置顶悬浮，支持进度拖拽与伴读讲义'
      : '系统级画中画悬浮卡片，联动系统播控键';
    const actAttr = context === 'drawer' ? 'data-focus-float-pick' : 'data-bar-float-pick';
    return `
      <div class="qf-float-popover" data-float-popover="${context}" role="menu" aria-label="选择跨站悬浮播放模式" hidden>
        <div class="qf-float-popover-head">跨网站 / 跨应用悬浮伴听模式</div>
        <button type="button" class="qf-float-menu-item ${this.state.floatingMode === 'doc-pip' || this.state.floatingMode === 'video-pip' ? 'is-current' : ''}" ${actAttr}="auto" role="menuitem">
          <span class="qf-float-menu-icon">📌</span>
          <span class="qf-float-menu-text">
            <strong>${pipLabel}</strong>
            <small>${pipSub}</small>
          </span>
        </button>
        <button type="button" class="qf-float-menu-item ${this.state.remotePopupActive ? 'is-current' : ''}" ${actAttr}="popup" role="menuitem">
          <span class="qf-float-menu-icon">🪟</span>
          <span class="qf-float-menu-text">
            <strong>独立跨站悬浮小窗（关主站仍播）</strong>
            <small>本标签页切去其他网站或关闭时，独立小窗依然不断播</small>
          </span>
        </button>
        <button type="button" class="qf-float-menu-item ${this.state.orbMode ? 'is-current' : ''}" ${actAttr}="orb" role="menuitem">
          <span class="qf-float-menu-icon">💊</span>
          <span class="qf-float-menu-text">
            <strong>${this.state.orbMode ? '展开底部完整播放条' : '收起为站内可拖拽胶囊'}</strong>
            <small>折叠底部宽栏为轻巧朱砂胶囊，自由拖拽不挡阅读区</small>
          </span>
        </button>
      </div>
    `;
  }

  _syncFloatPopovers() {
    if (this.barEl) {
      const pop = this.barEl.querySelector('[data-float-popover="bar"]');
      if (pop) pop.hidden = !this.floatMenuOpen;
    }
    const drawerBody = typeof document !== 'undefined' ? document.getElementById('radio-drawer-body') : null;
    if (drawerBody) {
      const dPop = drawerBody.querySelector('[data-float-popover="drawer"]');
      if (dPop) dPop.hidden = !this.drawerFloatMenuOpen;
    }
  }

  _mountMiniBar() {
    if (typeof document === 'undefined') return;
    let host =
      document.getElementById('pf-radio-bar-host') || document.getElementById('qf-radio-bar-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'pf-radio-bar-host';
      document.body.appendChild(host);
    }

    host.innerHTML = `
      <div id="qf-radio-bar" class="qf-radio-bar" role="region" aria-label="求是随身听迷你播放器" aria-hidden="true">
        <div class="qf-popup-takeover-banner" data-bar-takeover hidden>
          <div class="qf-takeover-info">
            <span class="qf-takeover-dot" aria-hidden="true"></span>
            <span>🪟 正在独立悬浮小窗播放 · 切去其他网站也不断播</span>
          </div>
          <div class="qf-takeover-actions">
            <button type="button" class="qf-takeover-btn" data-bar-action="focus-popup">聚焦小窗</button>
            <button type="button" class="qf-takeover-btn is-primary" data-bar-action="reclaim-popup">接回本页播放</button>
          </div>
        </div>

        <div class="qf-bar-seek-wrap" data-bar-seek role="slider" aria-label="播放进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
          <div class="qf-bar-seek-track">
            <div class="qf-bar-seek-fill" data-bar-fill></div>
            <div class="qf-bar-seek-thumb" data-bar-thumb></div>
          </div>
        </div>

        <div class="qf-bar-inner">
          <button type="button" class="qf-bar-meta" data-bar-action="open-drawer" title="展开求是电台随身听抽屉">
            <span class="qf-channel-pill is-maoxuan" data-bar-channel>毛选</span>
            <span class="qf-bar-titles">
              <span class="qf-bar-title" data-bar-title>求是天枢 · 随身听</span>
              <span class="qf-bar-sub">
                <span data-bar-sub>点击展开全站 ${TOTAL_SITE_AUDIO_COUNT || 108} 讲节目单</span>
                <span class="qf-bar-sub-mobile-time" data-bar-time-mobile></span>
              </span>
            </span>
          </button>

          <div class="qf-bar-controls">
            <button type="button" class="qf-util-btn qf-bar-mobile-side" data-bar-action="speed" title="切换播放倍速" aria-label="切换播放倍速">
              <span data-bar-speed-mobile>1.0x</span>
            </button>

            <button type="button" class="qf-ctrl-btn" data-bar-action="back15" title="后退 15 秒" aria-label="后退 15 秒">
              ${ICONS.back15}
            </button>

            <button type="button" class="qf-ctrl-btn qf-ctrl-btn-play" data-bar-action="toggle" title="播放 / 暂停" aria-label="播放或暂停">
              <span data-bar-play-icon style="display:inline-flex;">${ICONS.play}</span>
            </button>

            <button type="button" class="qf-ctrl-btn" data-bar-action="next" title="下一讲" aria-label="下一讲">
              ${ICONS.next}
            </button>

            <button type="button" class="qf-util-btn qf-bar-mobile-side" data-bar-action="sleep" title="定时停播" aria-label="定时停播">
              ${ICONS.moon}
              <span data-bar-sleep-mobile>定时</span>
            </button>
          </div>

          <div class="qf-bar-utils">
            <span class="qf-bar-time" data-bar-time>00:00 / 00:00</span>

            <button type="button" class="qf-util-btn qf-btn-speed-desktop tabular-nums" data-bar-action="speed" title="循环切换倍速 (0.85x / 1.0x / 1.25x / 1.5x)">
              <span data-bar-speed>1.0x</span>
            </button>

            <button type="button" class="qf-util-btn qf-btn-sleep-desktop" data-bar-action="sleep" title="定时停播 (关闭 / 15分 / 30分 / 播完本讲)">
              ${ICONS.moon}
              <span class="qf-util-label-desktop" data-bar-sleep-label>定时</span>
              <span class="qf-sleep-badge" data-bar-sleep-badge hidden></span>
            </button>

            <div class="qf-float-group" data-bar-float-wrap>
              <button type="button" class="qf-util-btn qf-float-btn" data-bar-action="float-auto" title="一键开启置顶悬浮随身听（切换其他标签页或软件依然悬浮播控）">
                <span aria-hidden="true">📌</span>
                <span class="qf-float-btn-label">悬浮窗</span>
              </button>
              <button type="button" class="qf-util-btn qf-float-caret" data-bar-action="float-menu" title="选择悬浮播放模式（置顶窗 / 独立跨站小窗 / 站内悬浮胶囊）" aria-label="悬浮播放模式菜单">
                ${ICONS.chevDown}
              </button>
              ${this._buildFloatMenuHtml('bar')}
            </div>

            <button type="button" class="qf-util-btn qf-util-btn-icon qf-btn-orb-desktop" data-bar-action="orb" title="收起为可拖拽悬浮胶囊（不遮挡底部正文）" aria-label="收起为悬浮胶囊">
              ${ICONS.orb}
            </button>

            <button type="button" class="qf-util-btn" data-bar-action="open-drawer" title="展开电台节目单与伴读口语讲义" aria-label="展开电台抽屉">
              ${ICONS.list}
              <span class="qf-util-label-desktop">节目单</span>
            </button>

            <button type="button" class="qf-util-btn qf-util-btn-icon" data-bar-action="close" title="停止播放并收起随身听" aria-label="停止播放并关闭随身听">
              ${ICONS.close}
            </button>
          </div>
        </div>
      </div>

      <div id="pf-radio-orb" class="pf-radio-orb" role="region" aria-label="求是随身听可拖拽悬浮胶囊" hidden>
        <div class="pf-orb-drag" data-orb-drag title="按住可自由拖拽位置，点击展开电台节目单">
          <span class="pf-orb-grip" aria-hidden="true">${ICONS.grip}</span>
          <span class="qf-channel-pill is-maoxuan pf-orb-pill" data-orb-channel>毛选</span>
          <span class="pf-orb-meta">
            <span class="pf-orb-title" data-orb-title>求是随身听</span>
            <span class="pf-orb-time tabular-nums" data-orb-time>00:00</span>
          </span>
        </div>
        <div class="pf-orb-actions">
          <button type="button" class="pf-orb-btn pf-orb-play" data-orb-action="toggle" title="播放 / 暂停" aria-label="播放或暂停">
            <span data-orb-play-icon style="display:inline-flex;">${ICONS.play}</span>
          </button>
          <button type="button" class="pf-orb-btn" data-orb-action="next" title="下一讲" aria-label="下一讲">${ICONS.next}</button>
          <button type="button" class="pf-orb-btn" data-orb-action="float" title="弹出跨站置顶悬浮窗" aria-label="弹出置顶悬浮窗">📌</button>
          <button type="button" class="pf-orb-btn" data-orb-action="expand" title="展开底部完整播放条" aria-label="展开底部完整播放条">${ICONS.expand}</button>
        </div>
      </div>
    `;

    this.barEl = host.querySelector('#qf-radio-bar');
    this.orbEl = host.querySelector('#pf-radio-orb');
    if (!this.barEl) return;

    this.barEl.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-bar-float-pick]');
      if (pick) {
        const mode = pick.dataset.barFloatPick;
        if (mode === 'orb') this.toggleOrbMode();
        else this.openFloatingPlayer(mode);
        return;
      }

      const btn = e.target.closest('[data-bar-action]');
      if (!btn) return;
      const act = btn.dataset.barAction;
      if (act === 'toggle') this.togglePlayPause();
      else if (act === 'back15') this.seekBy(-15);
      else if (act === 'next') this.nextTrack();
      else if (act === 'speed') this.cycleSpeed();
      else if (act === 'sleep') this.cycleSleepTimer();
      else if (act === 'float-auto') this.openFloatingPlayer('auto');
      else if (act === 'float-menu') {
        this.floatMenuOpen = !this.floatMenuOpen;
        this._syncFloatPopovers();
      } else if (act === 'orb') this.toggleOrbMode(true);
      else if (act === 'focus-popup') this.focusPopupWindow();
      else if (act === 'reclaim-popup') this.reclaimFromPopup({ autoPlay: true });
      else if (act === 'open-drawer') this.openRadioDrawer();
      else if (act === 'close') this.stopAndHide();
    });

    const seekEl = this.barEl.querySelector('[data-bar-seek]');
    if (seekEl) {
      const computeRatio = (clientX) => {
        const rect = seekEl.getBoundingClientRect();
        if (!rect.width) return 0;
        return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      };
      const applyPreview = (ratio) => {
        const dur = this._effectiveDuration();
        this.seekPreviewSec = ratio * dur;
        this._paintSeekBar(this.seekPreviewSec, dur);
      };

      seekEl.addEventListener('pointerdown', (e) => {
        this.isSeeking = true;
        seekEl.classList.add('is-dragging');
        try {
          seekEl.setPointerCapture(e.pointerId);
        } catch {}
        applyPreview(computeRatio(e.clientX));
      });
      seekEl.addEventListener('pointermove', (e) => {
        if (!this.isSeeking) return;
        applyPreview(computeRatio(e.clientX));
      });
      const endSeek = (e) => {
        if (!this.isSeeking) return;
        this.isSeeking = false;
        seekEl.classList.remove('is-dragging');
        try {
          seekEl.releasePointerCapture(e.pointerId);
        } catch {}
        this.seekTo(computeRatio(e.clientX) * this._effectiveDuration());
      };
      seekEl.addEventListener('pointerup', endSeek);
      seekEl.addEventListener('pointercancel', endSeek);
      seekEl.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.seekBy(-10);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.seekBy(10);
        }
      });
    }

    this._bindOrbInteractions();
  }

  _bindOrbInteractions() {
    const orb = this.orbEl;
    if (!orb) return;

    orb.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-orb-action]');
      if (!btn) return;
      const act = btn.dataset.orbAction;
      if (act === 'toggle') this.togglePlayPause();
      else if (act === 'next') this.nextTrack();
      else if (act === 'float') this.openFloatingPlayer('auto');
      else if (act === 'expand') this.toggleOrbMode(false);
    });

    const dragZone = orb.querySelector('[data-orb-drag]');
    if (!dragZone) return;

    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    dragZone.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const rect = orb.getBoundingClientRect();
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      orb.classList.add('is-dragging');
      try {
        dragZone.setPointerCapture(e.pointerId);
      } catch {}
    });

    dragZone.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 5) moved = true;
      if (!moved) return;

      const rect = orb.getBoundingClientRect();
      const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
      const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
      const nextLeft = Math.min(maxLeft, Math.max(8, origLeft + dx));
      const nextTop = Math.min(maxTop, Math.max(8, origTop + dy));

      this._orbPos = { left: nextLeft, top: nextTop };
      orb.style.left = `${nextLeft}px`;
      orb.style.top = `${nextTop}px`;
      orb.style.right = 'auto';
      orb.style.bottom = 'auto';
    });

    const finishDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      orb.classList.remove('is-dragging');
      try {
        dragZone.releasePointerCapture(e.pointerId);
      } catch {}
      if (!moved) {
        this.openRadioDrawer();
      }
    };

    dragZone.addEventListener('pointerup', finishDrag);
    dragZone.addEventListener('pointercancel', finishDrag);
  }

  _clampOrbToViewport() {
    if (!this.orbEl || !this._orbPos || typeof window === 'undefined') return;
    const rect = this.orbEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
    const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
    this._orbPos.left = Math.min(maxLeft, Math.max(8, this._orbPos.left));
    this._orbPos.top = Math.min(maxTop, Math.max(8, this._orbPos.top));
    this.orbEl.style.left = `${this._orbPos.left}px`;
    this.orbEl.style.top = `${this._orbPos.top}px`;
  }

  _effectiveDuration() {
    const track = getRadioTrack(this.state.activeTrackId);
    return Number(this.state.duration) || Number(track?.durationSec) || 0;
  }

  _paintSeekBar(curSec, durSec) {
    if (!this.barEl) return;
    const pct = durSec > 0 ? Math.max(0, Math.min(100, (curSec / durSec) * 100)) : 0;
    const fill = this.barEl.querySelector('[data-bar-fill]');
    const thumb = this.barEl.querySelector('[data-bar-thumb]');
    const seekEl = this.barEl.querySelector('[data-bar-seek]');
    const timeStr = `${formatDuration(curSec)} / ${formatDuration(durSec)}`;

    if (fill) fill.style.width = `${pct.toFixed(2)}%`;
    if (thumb) thumb.style.left = `${pct.toFixed(2)}%`;
    if (seekEl) seekEl.setAttribute('aria-valuenow', String(Math.round(pct)));

    const timeEl = this.barEl.querySelector('[data-bar-time]');
    if (timeEl) timeEl.textContent = timeStr;
    const timeMob = this.barEl.querySelector('[data-bar-time-mobile]');
    if (timeMob) timeMob.textContent = ` · ${timeStr}`;
  }

  _getSleepShortTag() {
    if (this.state.sleepMode === '15m' || this.state.sleepMode === '30m') {
      return formatDuration(this.state.sleepRemainingSec);
    }
    if (this.state.sleepMode === 'end_of_track') return '本讲';
    return '';
  }

  _formatRateLabel(rate) {
    const r = Number(rate) || 1;
    return r === 1 ? '1.0x' : `${r}x`;
  }

  _syncMiniBar(reason) {
    if (!this.barEl) return;
    const dur = this._effectiveDuration();
    const cur = this.isSeeking ? this.seekPreviewSec : this.state.currentTime || 0;
    this._paintSeekBar(cur, dur);
    if (reason === 'time') return;

    const takeoverEl = this.barEl.querySelector('[data-bar-takeover]');
    if (takeoverEl) takeoverEl.hidden = !this.state.remotePopupActive;

    const track = getRadioTrack(this.state.activeTrackId);
    const chEl = this.barEl.querySelector('[data-bar-channel]');
    const titleEl = this.barEl.querySelector('[data-bar-title]');
    const subEl = this.barEl.querySelector('[data-bar-sub]');
    const playIcon = this.barEl.querySelector('[data-bar-play-icon]');
    const speedEl = this.barEl.querySelector('[data-bar-speed]');
    const speedMob = this.barEl.querySelector('[data-bar-speed-mobile]');
    const sleepBadge = this.barEl.querySelector('[data-bar-sleep-badge]');
    const sleepLabel = this.barEl.querySelector('[data-bar-sleep-label]');
    const sleepMob = this.barEl.querySelector('[data-bar-sleep-mobile]');
    const sleepBtns = this.barEl.querySelectorAll('[data-bar-action="sleep"]');
    const floatBtn = this.barEl.querySelector('[data-bar-action="float-auto"]');

    if (this.state.isSpeakingWork) {
      if (chEl) {
        chEl.textContent = '伴读';
        chEl.className = 'qf-channel-pill is-volumes';
      }
      if (titleEl) titleEl.textContent = `🎙️ 正在语音伴读：${this.state.speakingWorkTitle}`;
      if (subEl) subEl.textContent = '210 篇全目著作精要导读 · 点击播放键停止伴读';
    } else if (track) {
      if (chEl) {
        chEl.textContent = getChannelShortBadge(track.channel);
        chEl.className = `qf-channel-pill ${getChannelPillClass(track.channel)}`;
      }
      if (titleEl) titleEl.textContent = track.title;
      if (subEl) {
        subEl.textContent = this.state.remotePopupActive
          ? '独立悬浮小窗正在接管播放 · 点击右侧可接回本页'
          : track.subtitle || getChannelDisplayName(track.channel);
      }
    }

    const activePlaying = this.state.isPlaying || this.state.isSpeakingWork;
    if (playIcon) playIcon.innerHTML = activePlaying ? ICONS.pause : ICONS.play;
    const rateText = this._formatRateLabel(this.state.playbackRate);
    if (speedEl) speedEl.textContent = rateText;
    if (speedMob) speedMob.textContent = rateText;

    const sleepTag = this._getSleepShortTag();
    const sleepOn = Boolean(sleepTag);
    sleepBtns.forEach((b) => b.classList.toggle('is-active', sleepOn));
    if (sleepBadge) {
      sleepBadge.textContent = sleepTag;
      sleepBadge.hidden = !sleepOn;
    }
    if (sleepLabel) sleepLabel.hidden = sleepOn;
    if (sleepMob) sleepMob.textContent = sleepTag || '定时';

    if (floatBtn) {
      const floatActive =
        this.state.floatingMode === 'doc-pip' ||
        this.state.floatingMode === 'video-pip' ||
        this.state.remotePopupActive;
      floatBtn.classList.toggle('is-active', floatActive);
    }
  }

  _syncOrb(reason) {
    if (!this.orbEl) return;
    const dur = this._effectiveDuration();
    const cur = this.state.currentTime || 0;
    const timeEl = this.orbEl.querySelector('[data-orb-time]');
    if (timeEl) timeEl.textContent = `${formatDuration(cur)} / ${formatDuration(dur)}`;
    if (reason === 'time') return;

    const track = getRadioTrack(this.state.activeTrackId);
    const chEl = this.orbEl.querySelector('[data-orb-channel]');
    const titleEl = this.orbEl.querySelector('[data-orb-title]');
    const playIcon = this.orbEl.querySelector('[data-orb-play-icon]');

    if (this.state.isSpeakingWork) {
      if (chEl) {
        chEl.textContent = '伴读';
        chEl.className = 'qf-channel-pill is-volumes pf-orb-pill';
      }
      if (titleEl) titleEl.textContent = this.state.speakingWorkTitle || '著作伴读';
    } else if (track) {
      if (chEl) {
        chEl.textContent = getChannelShortBadge(track.channel);
        chEl.className = `qf-channel-pill ${getChannelPillClass(track.channel)} pf-orb-pill`;
      }
      if (titleEl) titleEl.textContent = track.title;
    }

    const activePlaying = this.state.isPlaying || this.state.isSpeakingWork;
    if (playIcon) playIcon.innerHTML = activePlaying ? ICONS.pause : ICONS.play;
    this.orbEl.classList.toggle('is-playing', activePlaying);
  }

  // ==================== RADIO DRAWER DOM (4 CHANNELS + SEARCH + CURATED PLAYLISTS) ====================

  _isDrawerOpen() {
    if (typeof document === 'undefined') return false;
    const el = document.getElementById('drawer-radio');
    return Boolean(el && el.classList.contains('open'));
  }

  _syncDrawerTimeOnly() {
    if (!this._isDrawerOpen()) return;
    const body = document.getElementById('radio-drawer-body');
    if (!body) return;
    const dur = this._effectiveDuration();
    const cur = this.state.currentTime || 0;
    const slider = body.querySelector('[data-drawer-slider]');
    const curEl = body.querySelector('[data-drawer-cur-time]');
    const durEl = body.querySelector('[data-drawer-dur-time]');
    if (slider && !this.isSeeking) {
      slider.max = String(Math.max(1, Math.floor(dur)));
      slider.value = String(Math.floor(cur));
    }
    if (curEl) curEl.textContent = formatDuration(cur);
    if (durEl) durEl.textContent = formatDuration(dur);
  }

  _bindDrawerDelegation() {
    if (typeof document === 'undefined') return;
    const body = document.getElementById('radio-drawer-body');
    if (!body) return;

    body.addEventListener('click', (e) => {
      const floatPick = e.target.closest('[data-focus-float-pick]');
      if (floatPick) {
        const mode = floatPick.dataset.focusFloatPick;
        this.drawerFloatMenuOpen = false;
        if (mode === 'orb') {
          this.closeRadioDrawer();
          this.toggleOrbMode(true);
        } else {
          this.openFloatingPlayer(mode);
        }
        return;
      }

      const tab = e.target.closest('[data-radio-tab]');
      if (tab) {
        this.setDrawerChannel(tab.dataset.radioTab);
        return;
      }

      const gotoColBtn = e.target.closest('[data-radio-goto-column]');
      if (gotoColBtn) {
        this.closeRadioDrawer();
        const fallbackHash = `#column/${DEFAULT_COLUMN_SLUG}`;
        if (typeof this.navigateFn === 'function') {
          this.navigateFn(gotoColBtn.dataset.radioGotoColumn || fallbackHash);
        } else if (typeof location !== 'undefined') {
          location.hash = gotoColBtn.dataset.radioGotoColumn || fallbackHash;
        }
        return;
      }

      const playChBtn = e.target.closest('[data-radio-play-channel]');
      if (playChBtn) {
        this.playChannel(playChBtn.dataset.radioPlayChannel);
        return;
      }

      const playlistBtn = e.target.closest('[data-radio-playlist]');
      if (playlistBtn) {
        this.playPlaylist(playlistBtn.dataset.radioPlaylist);
        return;
      }

      const clearSearchBtn = e.target.closest('[data-radio-clear-search]');
      if (clearSearchBtn) {
        this.state.searchQuery = '';
        const inp = body.querySelector('[data-radio-search]');
        if (inp) {
          inp.value = '';
          inp.focus();
        }
        this._syncDrawerPlaylistOnly();
        return;
      }

      const autoBtn = e.target.closest('[data-radio-autonext]');
      if (autoBtn) {
        this.toggleAutoPlayNext();
        return;
      }

      const trackRow = e.target.closest('[data-radio-track]');
      if (trackRow) {
        this.toggleTrack(trackRow.dataset.radioTrack, { channel: this.state.drawerChannel });
        return;
      }

      const chapterSeekBtn = e.target.closest('[data-focus-seek-sec]');
      if (chapterSeekBtn) {
        const targetTrackId = chapterSeekBtn.dataset.focusTrackId || this.state.activeTrackId;
        const sec = Math.max(0, Number(chapterSeekBtn.dataset.focusSeekSec) || 0);
        if (targetTrackId) {
          this.playTrack(targetTrackId, { resumeFromSec: sec, openBar: true });
        }
        return;
      }

      const focusAct = e.target.closest('[data-focus-action]');
      if (focusAct) {
        const act = focusAct.dataset.focusAction;
        if (act === 'toggle') this.togglePlayPause();
        else if (act === 'back15') this.seekBy(-15);
        else if (act === 'next') this.nextTrack();
        else if (act === 'prev') this.prevTrack();
        else if (act === 'speed') this.cycleSpeed();
        else if (act === 'sleep') this.cycleSleepTimer();
        else if (act === 'float-auto') this.openFloatingPlayer('auto');
        else if (act === 'float-popup') this.openPopupPlayer();
        else if (act === 'float-menu') {
          this.drawerFloatMenuOpen = !this.drawerFloatMenuOpen;
          this._syncFloatPopovers();
        } else if (act === 'reclaim-popup') this.reclaimFromPopup({ autoPlay: true });
        else if (act === 'focus-popup') this.focusPopupWindow();
        else if (act === 'toggle-script') this.toggleScriptExpanded();
        else if (act === 'jump') this.jumpToTrackSource(focusAct.dataset.trackId);
      }
    });

    body.addEventListener('input', (e) => {
      const searchInput = e.target.closest('[data-radio-search]');
      if (searchInput) {
        this.state.searchQuery = searchInput.value || '';
        const clearBtn = body.querySelector('[data-radio-clear-search]');
        if (clearBtn) clearBtn.hidden = !this.state.searchQuery.trim();
        this._syncDrawerPlaylistOnly();
        return;
      }

      const slider = e.target.closest('[data-drawer-slider]');
      if (!slider) return;
      this.isSeeking = true;
      const curEl = body.querySelector('[data-drawer-cur-time]');
      if (curEl) curEl.textContent = formatDuration(Number(slider.value) || 0);
    });

    body.addEventListener('change', (e) => {
      const slider = e.target.closest('[data-drawer-slider]');
      if (!slider) return;
      this.isSeeking = false;
      this.seekTo(Number(slider.value) || 0);
    });
  }

  _formatTranscriptHtml(track) {
    if (!track) return '<p>暂无伴读口语讲义。</p>';
    if (Array.isArray(track.transcript) && track.transcript.length > 0) {
      return track.transcript.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
    }
    const raw = String(track.script || '').trim();
    if (!raw) return '<p>暂无伴读口语讲义。</p>';
    return raw
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join('');
  }

  _getJumpButtonLabel(track) {
    if (!track) return '查看对应正文 →';
    if (track.channel === 'deep') {
      const sname = track.workRef?.shortName || track.shortTitle || '原著';
      return `跳转${sname}原著精读 →`;
    }
    if (track.channel === 'maoxuan') return '跳转《毛选》名篇精读 →';
    if (track.channel === 'notes') return '跳转读书批注深解页 →';
    if (track.channel === 'volumes') return '跳转 210 篇著作全目大库 →';
    return track.id?.startsWith('ws-') ? '跳转方法论实战工坊 →' : '跳转思想史脉时间轴 →';
  }

  _filterTracksByQuery(tracks, rawQuery) {
    const q = String(rawQuery || '')
      .trim()
      .toLowerCase();
    if (!q) return tracks;
    return tracks.filter((t) => {
      const hay = `${t.id || ''} ${t.title || ''} ${t.subtitle || ''} ${t.summary || ''} ${t.thinkQuestion || ''} ${getChannelDisplayName(t.channel)}`.toLowerCase();
      return hay.includes(q);
    });
  }

  _buildPlaylistGroupsHtml(ch, rawQuery) {
    const q = String(rawQuery || '').trim();
    const groupedChannels = q
      ? [...ORDERED_CONTENT_CHANNELS, ...ORDERED_COLUMN_CHANNELS]
      : ch === 'all'
        ? ORDERED_CONTENT_CHANNELS
        : ch === 'column'
          ? ORDERED_COLUMN_CHANNELS
          : [ch];
    const baseTracks = q ? [...RADIO_TRACKS, ...ALBUM_RADIO_TRACKS] : getChannelTracks(ch);
    const filtered = this._filterTracksByQuery(baseTracks, q);

    if (!filtered.length) {
      return `<div class="af-empty" style="padding:18px 12px;text-align:center;">未找到与「${escapeHtml(q)}」匹配的播客节目，请尝试其他篇名或关键词。</div>`;
    }
    const searchBanner = q
      ? `<div class="qf-search-hit-bar"><span>全库检索到 <strong>${filtered.length}</strong> 讲匹配节目</span><button type="button" class="qf-link-btn" data-radio-clear-search>清除搜索</button></div>`
      : '';

    const groupsHtml = groupedChannels
      .map((channelKey) => {
        const list = filtered.filter((t) => t.channel === channelKey);
        if (!list.length) return '';
        const grpDur = list.reduce((s, t) => s + (Number(t.durationSec) || 0), 0);
        const rowsHtml = list
          .map((t, idx) => {
            const isActive = t.id === this.state.activeTrackId;
            const isPlay =
              isActive && (this.state.isPlaying || this.state.remotePopupPlaying);
            const isDone = this.state.completedIds.has(t.id);
            const idxBadge = isPlay
              ? `<span class="qf-eq" aria-hidden="true"><i></i><i></i><i></i></span>`
              : isDone && !isActive
                ? '✓'
                : String(idx + 1).padStart(2, '0');
            const slugPromo = t.isAlbum ? this.isAlbumSlugPromoFree(t.albumSlug) : false;
            const slugUnlocked = t.isAlbum ? this.isAlbumSlugUnlocked(t.albumSlug) : false;
            const slugSource = t.isAlbum ? this.getAlbumUnlockSource(t.albumSlug) : 'none';
            const epReady = t.isAlbum ? this.isAlbumEpisodeAudioReady(t) : true;
            const albumBadge = t.isAlbum
              ? !epReady && (t.free || slugUnlocked || t.teaserReady === false)
                ? ' · 精制制作中'
                : t.free
                  ? ' · 永久免费'
                  : slugSource === 'admin'
                    ? ' · 站长全免'
                    : slugPromo
                      ? ' · 限时全免'
                      : slugUnlocked
                        ? ' · 已解锁'
                        : ' · 45s试听'
              : '';
            return `
              <button type="button" class="qf-track-row ${getChannelPillClass(channelKey)} ${isActive ? 'is-active' : ''} ${isDone ? 'is-listened' : ''} ${t.isAlbum && !epReady && (t.free || slugUnlocked || t.teaserReady === false) ? 'is-coming-soon' : ''}" data-radio-track="${escapeHtml(t.id)}">
                <span class="qf-track-index">${idxBadge}</span>
                <span class="qf-track-info">
                  <span class="qf-track-name">${escapeHtml(t.title)}</span>
                  <span class="qf-track-sub">${escapeHtml((t.subtitle || t.summary || '') + albumBadge)}</span>
                </span>
                <span class="qf-track-dur">${t.isAlbum && !epReady && (t.free || slugUnlocked || t.teaserReady === false) ? '待上线' : t.isAlbum && t.isPaid && !slugUnlocked ? '00:45' : formatDuration(t.durationSec)}</span>
              </button>
            `;
          })
          .join('');

        return `
          <section class="qf-group-section">
            <div class="qf-group-head">
              <span class="qf-group-title">
                <span class="qf-channel-pill ${getChannelPillClass(channelKey)}" style="height:18px;font-size:10px;padding:0 6px;">${getChannelShortBadge(channelKey)}</span>
                <span>${escapeHtml(getChannelDisplayName(channelKey))}</span>
              </span>
              <span class="qf-group-meta">${list.length} 讲 · ${formatApproxMinutes(grpDur)}</span>
            </div>
            <div class="qf-track-list">${rowsHtml}</div>
          </section>
        `;
      })
      .join('');

    return `${searchBanner}${groupsHtml}`;
  }

  _syncDrawerPlaylistOnly() {
    if (!this._isDrawerOpen()) return;
    const body = document.getElementById('radio-drawer-body');
    const host = body?.querySelector('[data-radio-playlist-container]');
    if (!host) return;
    host.innerHTML = this._buildPlaylistGroupsHtml(this.state.drawerChannel, this.state.searchQuery);
  }

  renderDrawer() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('radio-drawer-body');
    if (!host) return;

    const scrollParent = host.closest('.af-drawer-body');
    const prevScrollTop = scrollParent ? scrollParent.scrollTop : 0;
    const wasSearchFocused =
      document.activeElement && document.activeElement.matches?.('[data-radio-search]');

    if (!RADIO_TRACKS.length) {
      host.innerHTML = `<div class="af-empty">求是随身听 84 讲音频节目单加载中…</div>`;
      return;
    }

    const ch = this.state.drawerChannel;
    const allStats = getChannelStats('all', this.state.completedIds);
    const deepStats = getChannelStats('deep', this.state.completedIds);
    const mxStats = getChannelStats('maoxuan', this.state.completedIds);
    const notesStats = getChannelStats('notes', this.state.completedIds);
    const volStats = getChannelStats('volumes', this.state.completedIds);
    const praxisStats = getChannelStats('praxis', this.state.completedIds);
    const colStats = getChannelStats('column', this.state.completedIds);
    const colSeasonStats = Object.fromEntries(
      COLUMN_SEASON_TABLE.map((s) => [s.channel, getChannelStats(s.channel, this.state.completedIds)])
    );
    const curStats =
      ch === 'deep'
        ? deepStats
        : ch === 'maoxuan'
          ? mxStats
          : ch === 'notes'
            ? notesStats
            : ch === 'volumes'
              ? volStats
              : ch === 'praxis'
                ? praxisStats
                : colSeasonStats[ch]
                  ? colSeasonStats[ch]
                  : ch === 'column'
                    ? colStats
                    : allStats;
    const availableSeasons = COLUMN_SEASON_TABLE.filter(
      (s) => Boolean(ALBUMS_BY_SLUG[s.slug]) || (colSeasonStats[s.channel]?.count || 0) > 0
    );
    const seasonsForBar = availableSeasons.length ? availableSeasons : COLUMN_SEASON_TABLE;
    const seasonCountLabel = seasonsForBar.length >= 6 ? '六季' : seasonsForBar.length >= 5 ? '五季' : seasonsForBar.length >= 4 ? '四季' : seasonsForBar.length >= 3 ? '三季' : seasonsForBar.length === 2 ? '双季' : '精研';
    const seasonTitlesStr = seasonsForBar
      .map((s) => `《${ALBUMS_BY_SLUG[s.slug]?.title || s.displayName.split(' · ')[1] || s.shortLabel}》`)
      .join('·');
    const totalSiteTracks = allStats.count + colStats.count;
    const totalSiteListened = allStats.listenedCount + colStats.listenedCount;
    const pct = totalSiteTracks > 0 ? Math.round((totalSiteListened / totalSiteTracks) * 100) : 0;

    const visibleTracks = getChannelTracks(ch);
    const activeTrack =
      getRadioTrack(this.state.activeTrackId) || visibleTracks[0] || RADIO_TRACKS[0];
    const isPlayingThis =
      Boolean(activeTrack) &&
      this.state.activeTrackId === activeTrack.id &&
      (this.state.isPlaying || this.state.remotePopupPlaying);
    const isChannelPlaying =
      !this.state.activePlaylistId &&
      this.state.isPlaying &&
      activeTrack &&
      (ch === 'all' || activeTrack.channel === ch || (ch === 'column' && activeTrack.isAlbum));

    const dur =
      activeTrack && this.state.activeTrackId === activeTrack.id
        ? this._effectiveDuration()
        : Number(activeTrack?.durationSec || 0);
    const cur =
      activeTrack && this.state.activeTrackId === activeTrack.id
        ? this.state.currentTime || 0
        : Number(this.positions[activeTrack?.id] || 0);
    const sleepTag = this._getSleepShortTag();
    const rateText = this._formatRateLabel(this.state.playbackRate);

    const curatedList = getCuratedPlaylists();
    const curatedHtml = curatedList.length
      ? `
        <section class="qf-curated-section" aria-label="精选主题听单">
          <div class="qf-curated-head">
            <span class="qf-curated-heading">✦ 精选主题听单 · 一键按序连播</span>
            <span class="qf-curated-hint">左右滑动或点击即播</span>
          </div>
          <div class="qf-curated-strip">
            ${curatedList
              .map((pl) => {
                const isPlActive = this.state.activePlaylistId === pl.id;
                const isPlPlaying = isPlActive && this.state.isPlaying;
                const doneCnt = pl.trackIds.reduce(
                  (c, id) => c + (this.state.completedIds.has(id) ? 1 : 0),
                  0
                );
                return `
                  <button type="button" class="qf-curated-card ${isPlActive ? 'is-active' : ''}" data-radio-playlist="${escapeHtml(pl.id)}">
                    <div class="qf-curated-card-top">
                      <span class="qf-curated-badge">${escapeHtml(pl.badge || '主题听单')}</span>
                      <span class="qf-curated-count tabular-nums">${doneCnt}/${pl.trackIds.length} 讲</span>
                    </div>
                    <div class="qf-curated-title">${escapeHtml(pl.title)}</div>
                    <div class="qf-curated-desc">${escapeHtml(pl.desc || '')}</div>
                    <div class="qf-curated-cta">${isPlPlaying ? '⏸ 正在连播听单' : '▶ 一键连播此听单'}</div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </section>
      `
      : '';

    const remoteBannerHtml = this.state.remotePopupActive
      ? `
        <div class="qf-popup-takeover-banner is-in-drawer">
          <div class="qf-takeover-info">
            <span class="qf-takeover-dot" aria-hidden="true"></span>
            <span>🪟 正在独立悬浮小窗播放（关闭主站也不断播）</span>
          </div>
          <div class="qf-takeover-actions">
            <button type="button" class="qf-takeover-btn" data-focus-action="focus-popup">聚焦小窗</button>
            <button type="button" class="qf-takeover-btn is-primary" data-focus-action="reclaim-popup">接回本页</button>
          </div>
        </div>
      `
      : '';

    const focusHtml = activeTrack
      ? `
        <section class="qf-focus-card" aria-label="正在播放焦点卡">
          <div class="qf-focus-head">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span class="qf-channel-pill ${getChannelPillClass(activeTrack.channel)}">${escapeHtml(getChannelDisplayName(activeTrack.channel))}</span>
              <span class="af-badge ${isPlayingThis ? 'af-badge-accent' : ''}">
                ${this.state.remotePopupActive ? '🪟 小窗播放中' : isPlayingThis ? '● 正在播放' : this.state.completedIds.has(activeTrack.id) ? '✓ 已听完' : '待收听'}
              </span>
            </div>

            <div class="qf-float-group" data-drawer-float-wrap>
              <button type="button" class="qf-util-btn qf-float-btn" data-focus-action="float-auto" title="开启置顶悬浮随身听（切换其他网页或应用时持续悬浮播控）">
                <span aria-hidden="true">📌</span><span>悬浮窗</span>
              </button>
              <button type="button" class="qf-util-btn qf-float-caret" data-focus-action="float-menu" title="选择跨站悬浮播放模式" aria-label="悬浮播放模式菜单">
                ${ICONS.chevDown}
              </button>
              ${this._buildFloatMenuHtml('drawer')}
            </div>
          </div>

          <div>
            <h3 class="qf-focus-title">${escapeHtml(activeTrack.title)}</h3>
            ${activeTrack.subtitle ? `<p class="qf-focus-sub">${escapeHtml(activeTrack.subtitle)}</p>` : ''}
          </div>

          <div class="qf-focus-player">
            <div class="qf-focus-slider-row">
              <span class="qf-focus-time" data-drawer-cur-time>${formatDuration(cur)}</span>
              <input type="range" class="qf-focus-range" data-drawer-slider min="0" max="${Math.max(1, Math.floor(dur))}" value="${Math.floor(cur)}" aria-label="当前音频进度" />
              <span class="qf-focus-time" style="text-align:right;" data-drawer-dur-time>${formatDuration(dur)}</span>
            </div>
            <div class="qf-focus-controls">
              <button type="button" class="qf-util-btn tabular-nums" data-focus-action="speed" title="切换倍速">${rateText}</button>
              <div class="qf-focus-main-btns">
                <button type="button" class="qf-ctrl-btn" data-focus-action="prev" title="上一讲" aria-label="上一讲">${ICONS.prev}</button>
                <button type="button" class="qf-ctrl-btn" data-focus-action="back15" title="后退 15 秒" aria-label="后退 15 秒">${ICONS.back15}</button>
                <button type="button" class="qf-ctrl-btn qf-ctrl-btn-play" data-focus-action="toggle" title="播放 / 暂停" aria-label="播放或暂停">${this.state.isPlaying ? ICONS.pause : ICONS.play}</button>
                <button type="button" class="qf-ctrl-btn" data-focus-action="next" title="下一讲" aria-label="下一讲">${ICONS.next}</button>
              </div>
              <button type="button" class="qf-util-btn ${sleepTag ? 'is-active' : ''}" data-focus-action="sleep" title="定时停播">
                ${ICONS.moon}<span>${sleepTag || '定时'}</span>
              </button>
            </div>
          </div>

          ${
            Array.isArray(activeTrack.chapters) && activeTrack.chapters.length > 0
              ? `<div class="qf-focus-chapters" aria-label="长时深讲章节直跳">
                  <div class="qf-focus-chapters-head">✦ 章节时间轴 · 点击直跳</div>
                  <div class="qf-focus-chapters-grid">
                    ${activeTrack.chapters
                      .map((c, idx) => {
                        const nextStart = activeTrack.chapters[idx + 1]?.startSec ?? Infinity;
                        const isCurCh = this.state.activeTrackId === activeTrack.id && cur >= c.startSec && cur < nextStart;
                        return `<button type="button" class="qf-focus-ch-btn ${isCurCh ? 'is-current' : ''}" data-focus-seek-sec="${c.startSec}" data-focus-track-id="${escapeHtml(activeTrack.id)}"><span class="qf-focus-ch-time tabular-nums">${escapeHtml(c.startLabel)}</span><span class="qf-focus-ch-title">${escapeHtml(c.title)}</span></button>`;
                      })
                      .join('')}
                  </div>
                </div>`
              : ''
          }

          <div class="qf-insight-stack">
            ${
              activeTrack.summary
                ? `<div class="qf-insight-box is-summary"><span class="qf-insight-label">本讲提要</span><div>${escapeHtml(activeTrack.summary)}</div></div>`
                : ''
            }
            ${
              activeTrack.thinkQuestion
                ? `<div class="qf-insight-box is-question"><span class="qf-insight-label">散步思辨题</span><div>${escapeHtml(activeTrack.thinkQuestion)}</div></div>`
                : ''
            }
          </div>

          <div class="qf-focus-footer">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-focus-action="toggle-script">
                ${this.state.scriptExpanded ? '▲ 收起伴读口语讲义' : '📖 展开伴读口语讲义'}
              </button>
              <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-focus-action="float-popup" title="打开独立跨站小窗，关闭当前主站标签页仍可持续播放">
                🪟 独立跨站小窗
              </button>
            </div>
            <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-focus-action="jump" data-track-id="${escapeHtml(activeTrack.id)}">
              ${escapeHtml(this._getJumpButtonLabel(activeTrack))}
            </button>
          </div>

          ${
            this.state.scriptExpanded
              ? `<div class="qf-script-panel" aria-label="伴读口语讲义">${this._formatTranscriptHtml(activeTrack)}</div>`
              : ''
          }
        </section>
      `
      : '';

    const playlistHtml = this._buildPlaylistGroupsHtml(ch, this.state.searchQuery);

    host.innerHTML = `
      <div class="qf-drawer-top-controls">
        ${remoteBannerHtml}

        <div class="qf-channel-tabs is-six-cols" role="tablist" aria-label="随身听频道筛选">
          <button type="button" class="qf-channel-tab ${ch === 'all' ? 'active' : ''}" data-radio-tab="all" role="tab" aria-selected="${ch === 'all'}">
            <span>全部</span><span class="qf-channel-tab-count">${allStats.count}</span>
          </button>
          <button type="button" class="qf-channel-tab is-deep-tab ${ch === 'deep' ? 'active' : ''}" data-radio-tab="deep" role="tab" aria-selected="${ch === 'deep'}">
            <span>长深讲</span><span class="qf-channel-tab-count">${deepStats.count}</span>
          </button>
          <button type="button" class="qf-channel-tab ${ch === 'maoxuan' ? 'active' : ''}" data-radio-tab="maoxuan" role="tab" aria-selected="${ch === 'maoxuan'}">
            <span>毛选</span><span class="qf-channel-tab-count">${mxStats.count}</span>
          </button>
          <button type="button" class="qf-channel-tab ${ch === 'notes' ? 'active' : ''}" data-radio-tab="notes" role="tab" aria-selected="${ch === 'notes'}">
            <span>批注</span><span class="qf-channel-tab-count">${notesStats.count}</span>
          </button>
          <button type="button" class="qf-channel-tab ${ch === 'volumes' ? 'active' : ''}" data-radio-tab="volumes" role="tab" aria-selected="${ch === 'volumes'}">
            <span>卷册</span><span class="qf-channel-tab-count">${volStats.count}</span>
          </button>
          <button type="button" class="qf-channel-tab ${ch === 'praxis' ? 'active' : ''}" data-radio-tab="praxis" role="tab" aria-selected="${ch === 'praxis'}">
            <span>史脉</span><span class="qf-channel-tab-count">${praxisStats.count}</span>
          </button>
        </div>

        <div class="qf-drawer-action-row">
          <button type="button" class="af-btn af-btn-primary af-btn-sm" data-radio-play-channel="${escapeHtml(ch)}">
            ${isChannelPlaying ? '⏸ 暂停当前连播' : `▶ 一键连播本频道 (${curStats.count} 讲)`}
          </button>

          <button type="button" class="qf-autonext-toggle ${this.state.autoPlayNext ? 'is-on' : ''}" data-radio-autonext aria-pressed="${this.state.autoPlayNext}">
            <span class="qf-switch-pill" aria-hidden="true"></span>
            <span>自动连播</span>
          </button>
        </div>

        <div class="qf-progress-strip">
          <div class="qf-progress-meta">
            <span>全站已听 <strong style="color:var(--af-ink);">${totalSiteListened} / ${totalSiteTracks}</strong> 讲（${allStats.count} 讲导听 + ${colStats.count} 讲专栏）</span>
            <span>${pct}%</span>
          </div>
          <div class="qf-progress-track">
            <div class="qf-progress-fill" style="width:${pct}%;"></div>
          </div>
        </div>

        <div class="qf-column-guide-strip" aria-label="${seasonCountLabel}精研专栏切换">
          <div class="qf-column-guide-text">
            <div class="qf-column-guide-title">
              <span class="pf-column-seal-tag">${seasonCountLabel}精研 · ${colStats.count}讲</span>
              <span>${escapeHtml(seasonTitlesStr)}</span>
            </div>
            <div class="qf-column-guide-sub">
              ${(() => {
                if (this.isAdminBypassActive()) {
                  return `🏛️ 站长全免视角 · ${seasonCountLabel} ${colStats.count} 讲全轨畅听，支持跨站悬浮连播`;
                }
                const freeSeasons = seasonsForBar.filter((s) => this.isAlbumSlugPromoFree(s.slug));
                const paidSeasons = seasonsForBar.filter((s) => !this.isAlbumSlugPromoFree(s.slug));
                if (freeSeasons.length === seasonsForBar.length && freeSeasons.length > 0) {
                  return `🎁 创刊限时全免 · ${seasonCountLabel} ${colStats.count} 讲免费畅听，支持跨站悬浮连播`;
                }
                if (freeSeasons.length > 0 && paidSeasons.length > 0) {
                  const freeLbl = freeSeasons.length >= 2
                    ? `${freeSeasons[0].code}–${freeSeasons[freeSeasons.length - 1].code}`
                    : freeSeasons.map((s) => s.code).join('/');
                  const paidLbl = paidSeasons.map((s) => s.code).join('/');
                  return `🎁 ${escapeHtml(freeLbl)} 限时全免 · ${escapeHtml(paidLbl)} 奇数讲永免 / 偶数讲 45s 试听`;
                }
                if (seasonsForBar.length > 0 && seasonsForBar.every((s) => this.isAlbumSlugUnlocked(s.slug))) {
                  return '✓ 已解锁精研专栏完整版 · 支持随身听与跨站悬浮窗连播';
                }
                return '各季奇数讲均永久免费 · 偶数讲支持 45s 完整句尾试听';
              })()}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;flex-shrink:0;">
            ${seasonsForBar
              .map((s) => {
                const cnt = colSeasonStats[s.channel]?.count || 0;
                return `<button type="button" class="af-btn ${ch === s.channel ? 'af-btn-primary' : 'af-btn-secondary'} af-btn-xs" data-radio-tab="${escapeHtml(s.channel)}">${escapeHtml(s.shortLabel)} (${cnt})</button>`;
              })
              .join('')}
            <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-radio-goto-column="#column/${escapeHtml(DEFAULT_COLUMN_SLUG)}">专栏页 →</button>
          </div>
        </div>
      </div>

      ${focusHtml}

      ${curatedHtml}

      <div class="qf-search-box">
        <span class="qf-search-icon" aria-hidden="true">⌕</span>
        <input
          type="search"
          class="qf-search-input"
          data-radio-search
          value="${escapeHtml(this.state.searchQuery)}"
          placeholder="搜索全站 ${totalSiteTracks} 讲篇名、典籍、诗词或${seasonCountLabel}专栏…"
          aria-label="搜索随身听节目"
          autocomplete="off"
        />
        <button type="button" class="qf-search-clear" data-radio-clear-search aria-label="清除搜索" ${this.state.searchQuery.trim() ? '' : 'hidden'}>×</button>
      </div>

      <div class="qf-playlist" data-radio-playlist-container aria-label="随身听节目单">${playlistHtml}</div>
    `;

    if (scrollParent && prevScrollTop > 0) scrollParent.scrollTop = prevScrollTop;
    if (wasSearchFocused) {
      const inp = host.querySelector('[data-radio-search]');
      if (inp) {
        inp.focus();
        const len = inp.value.length;
        try {
          inp.setSelectionRange(len, len);
        } catch {}
      }
    }
  }
}

export const radioPlayer = new RadioPlayerEngine();
