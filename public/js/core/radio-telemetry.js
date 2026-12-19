// 求是天枢 · PraxisForge — 听播行为埋点
// 写入后端 /api/fp/events（domain='radio'），与道场评测事件共用 fp_events 表但互不干扰：
// 服务端雷达计算已排除 domain='radio'，因此不会污染六维能力雷达。
// 每讲一次完整收听最多产生 5 条事件：play_start / progress_25 / progress_50 / progress_75 / complete
// （45 秒试听完播记为 teaser_complete），全部按 eventId 幂等去重。

import { resolveVisitorSub } from './anon-id.js';

const ENDPOINT = '/api/fp/events';
const PLAY_START_COOLDOWN_MS = 5 * 60 * 1000;
const MILESTONES = [0.25, 0.5, 0.75];

export function createRadioTelemetry({ src = 'main', onPlatformEvent = null } = {}) {
  const sessions = new Map();

  function ensure(trackId) {
    let s = sessions.get(trackId);
    if (!s) {
      s = { lastPlayStartAt: 0, milestones: new Set(), completed: false };
      sessions.set(trackId, s);
    }
    return s;
  }

  function send(subtype, track, meta = {}) {
    const trackId = String(track?.id || '');
    if (!trackId) return;
    const eventId = `rd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    const payload = {
      eventId,
      domain: 'radio',
      subtype,
      topicId: trackId,
      meta: {
        src,
        trackId,
        channel: String(track?.channel || ''),
        season: String(track?.season || ''),
        albumSlug: String(track?.albumSlug || ''),
        isAlbum: track?.isAlbum ? 1 : 0,
        free: track?.free ? 1 : 0,
        ...meta,
      },
    };
    try {
      fetch(ENDPOINT, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Visitor-Sub': resolveSub(),
        },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // 埋点失败绝不影响播放
    }
  }

  function resolveSub() {
    try {
      return resolveVisitorSub();
    } catch {
      return 'guest';
    }
  }

  function platform(name, trackId) {
    if (typeof onPlatformEvent !== 'function') return;
    try {
      onPlatformEvent(name, 'radio', trackId);
    } catch {
      // ignore
    }
  }

  return {
    playStart(track, { resume = false, teaser = false, sec = 0 } = {}) {
      const trackId = String(track?.id || '');
      if (!trackId) return;
      const s = ensure(trackId);
      const now = Date.now();
      if (s.lastPlayStartAt && now - s.lastPlayStartAt < PLAY_START_COOLDOWN_MS) return;
      s.lastPlayStartAt = now;
      s.milestones = new Set();
      s.completed = false;
      send('play_start', track, {
        resume: resume ? 1 : 0,
        teaser: teaser ? 1 : 0,
        sec: Math.round(Number(sec) || 0),
      });
      platform('radio_play_start', trackId);
    },

    progress(track, curSec, durSec, { teaser = false } = {}) {
      const trackId = String(track?.id || '');
      const dur = Number(durSec) || 0;
      const cur = Number(curSec) || 0;
      if (!trackId || dur <= 0) return;
      const s = ensure(trackId);
      const ratio = cur / dur;
      for (const m of MILESTONES) {
        if (ratio >= m && !s.milestones.has(m)) {
          s.milestones.add(m);
          send(`progress_${Math.round(m * 100)}`, track, {
            teaser: teaser ? 1 : 0,
            sec: Math.round(cur),
            dur: Math.round(dur),
          });
        }
      }
    },

    complete(track, { teaser = false, sec = 0, dur = 0 } = {}) {
      const trackId = String(track?.id || '');
      if (!trackId) return;
      const s = ensure(trackId);
      if (s.completed) return;
      s.completed = true;
      send(teaser ? 'teaser_complete' : 'complete', track, {
        teaser: teaser ? 1 : 0,
        sec: Math.round(Number(sec) || 0),
        dur: Math.round(Number(dur) || 0),
      });
      platform(teaser ? 'radio_teaser_complete' : 'radio_complete', trackId);
    },
  };
}
