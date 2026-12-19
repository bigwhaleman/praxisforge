// 求是天枢 · PraxisForge — Study-Room AI Dialogue Partner Engine (V2.4: Equal Partner, Zero Telemetry)

import { SITE_CONFIG } from './site-config.js';
import { extractCoachFirstPrinciples } from './fp-telemetry.js';

export const SOCRATIC_MODE_DEF = {
  id: 'socratic',
  name: '书房对谈伙伴',
  shortName: '书房对谈',
  icon: '◎',
  badge: '',
  desc: '平等对话的书房研读伙伴，陪你梳理原著语境、辩证脉络与现实推演，不设门禁与考官式批改',
};

export const SOCRATIC_STAGES = [
  { id: 'S0_DIAGNOSE', code: '01', label: '语境梳理', desc: '厘清写作背景与历史现场' },
  { id: 'S1_HYPOTHESIZE', code: '02', label: '核心探讨', desc: '围绕主要矛盾与方法论展开对谈' },
  { id: 'S2_SCAFFOLD', code: '03', label: '多维对照', desc: '比较不同约束条件下的路径与代价' },
  { id: 'S3_AUDIT_LINE', code: '04', label: '笔记共研', desc: '结合原著语境给出建设性润色建议' },
  { id: 'S4_SYNTHESIZE', code: '05', label: '沉淀整理', desc: '提炼结构化读书笔记以便留存' },
];

const STAGE_IDS = SOCRATIC_STAGES.map((s) => s.id);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeStage(stage, fallback = 'S0_DIAGNOSE') {
  const s = String(stage || '').trim().toUpperCase();
  return STAGE_IDS.includes(s) ? s : fallback;
}

export function createSocraticSession(ctx = {}) {
  const raw = ctx && typeof ctx === 'object' ? ctx : {};
  const topicObj = raw.topic && typeof raw.topic === 'object' ? raw.topic : raw;

  const fpRaw = raw.firstPrinciples || raw.fpContext || topicObj.firstPrinciples || null;
  const normalizedFp = fpRaw
    ? extractCoachFirstPrinciples({ firstPrinciples: fpRaw })
    : extractCoachFirstPrinciples(topicObj);

  const initialStage = raw.draftAuditMode
    ? 'S3_AUDIT_LINE'
    : normalizeStage(raw.stage, 'S0_DIAGNOSE');

  return {
    id: `soc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    stage: initialStage,
    hintLevel: Math.max(0, Math.min(3, Number(raw.hintLevel) || 0)),
    maxHintLevel: 3,
    revealUnlocked: true,
    revealedEarly: false,
    draftAuditMode: Boolean(raw.draftAuditMode || initialStage === 'S3_AUDIT_LINE'),
    turnCount: 0,
    independentTurns: 0,
    gapLines: [],
    ctx: {
      sourceType: String(raw.sourceType || 'topic'),
      topicId: String(raw.topicId || topicObj.id || '').trim(),
      noteId: String(raw.noteId || '').trim(),
      pillarId: String(raw.pillarId || topicObj.pillarId || '').trim(),
      title: String(raw.title || topicObj.title || '').trim(),
      subtitle: String(raw.subtitle || topicObj.subtitle || '').trim(),
      summary: String(raw.summary || topicObj.oneLiner || '').trim(),
      firstPrinciples: normalizedFp,
      simSnapshot: raw.simSnapshot || null,
      mistakeSnapshot: raw.mistakeSnapshot || null,
    },
    createdAt: Date.now(),
  };
}

export function advanceSocraticSession(session, meta = null) {
  if (!session || typeof session !== 'object') return session;
  session.turnCount = (Number(session.turnCount) || 0) + 1;
  session.independentTurns = (Number(session.independentTurns) || 0) + 1;

  if (meta && typeof meta === 'object') {
    if (meta.nextStage && STAGE_IDS.includes(String(meta.nextStage).toUpperCase())) {
      session.stage = String(meta.nextStage).toUpperCase();
    } else if (!session.draftAuditMode) {
      const idx = STAGE_IDS.indexOf(session.stage);
      if (idx >= 0 && idx < 2) session.stage = STAGE_IDS[idx + 1];
    }
    if (Array.isArray(meta.gapLines)) {
      session.gapLines = meta.gapLines.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0);
    }
  } else if (!session.draftAuditMode) {
    if (session.stage === 'S0_DIAGNOSE') session.stage = 'S1_HYPOTHESIZE';
    else if (session.stage === 'S1_HYPOTHESIZE') session.stage = 'S2_SCAFFOLD';
  }

  return session;
}

export function buildSocraticSystemPrompt(session) {
  const s = session || createSocraticSession();
  const ctxLines = [];
  if (s.ctx?.title) ctxLines.push(`- 当前研读篇目/典籍：${s.ctx.title}${s.ctx.subtitle ? `（${s.ctx.subtitle}）` : ''}`);
  if (s.ctx?.summary) ctxLines.push(`- 核心要旨：${s.ctx.summary}`);

  const fp = s.ctx?.firstPrinciples;
  if (fp) {
    if (fp.axioms?.length) ctxLines.push(`- 主要矛盾/起点：${fp.axioms.join('；')}`);
    if (fp.invariants?.length) ctxLines.push(`- 实践锚点与格局：${fp.invariants.join('；')}`);
    if (fp.limits?.length) ctxLines.push(`- 转化条件与阶段：${fp.limits.join('；')}`);
    if (fp.counterexamples?.length) ctxLines.push(`- 适用边界与防教条警示：${fp.counterexamples.join('；')}`);
  }

  if (s.ctx?.simSnapshot) {
    const sim = s.ctx.simSnapshot;
    const parts = [];
    if (sim.labId) parts.push(`沙盒=${sim.labId}`);
    if (sim.prediction) parts.push(`关注视角=${sim.prediction}`);
    if (sim.observed) parts.push(`观察现象=${sim.observed}`);
    if (parts.length) ctxLines.push(`- 沙盒实验上下文：${parts.join('；')}`);
  }

  const stageRules = s.draftAuditMode || s.stage === 'S3_AUDIT_LINE'
    ? [
        '【当前协作模式：读书笔记共研与润色】',
        '1. 以平等的书房同行视角阅读读者笔记，不使用居高临下的打分或批改标签。',
        '2. 先肯定笔记中抓得准的观察，再指出 1–2 处可补充的历史语境、约束条件或辩证层次，并给出温和清晰的文字润色参考。',
        '3. 坚持实事求是，区分原文要旨与当代延展，语言克制真诚。',
      ]
    : [
        '【当前协作模式：书房平等对谈】',
        '1. 像一位熟读文献、温润清醒的书房共读伙伴，直接、坦诚地回应读者的问题，不卖关子、不刻意扣留答案。',
        '2. 坚持实事求是、历史语境还原与矛盾分析法，区分原文要旨与当代方法论延展，杜绝空洞口号与杜撰史料。',
        '3. 解答完核心问题后，可自然抛出 1 个值得继续聊下去的延伸视角（读者可自由选择是否深入）。',
      ];

  return [
    `你是「${SITE_CONFIG.title}」的《毛选》与典籍批注书房研读伙伴。`,
    '',
    '【当前研读上下文】',
    ctxLines.length ? ctxLines.join('\n') : '- 自由书房共研对谈',
    '',
    ...stageRules,
  ].join('\n');
}

export function parseCoachMetaAndClean(rawText) {
  const input = String(rawText ?? '');
  let meta = null;
  let hasPendingMeta = false;

  const completeRe = /<!--\s*COACH_META\s*:([\s\S]*?)-->/gi;
  let cleaned = input.replace(completeRe, (_, jsonPart) => {
    const candidate = String(jsonPart || '').trim();
    if (candidate) {
      try {
        const parsed = JSON.parse(candidate);
        if (parsed && typeof parsed === 'object') meta = parsed;
      } catch {
        // ignore malformed json
      }
    }
    return '';
  });

  const lastCommentStart = cleaned.lastIndexOf('<!--');
  if (lastCommentStart !== -1) {
    const tail = cleaned.slice(lastCommentStart);
    if (!tail.includes('-->')) {
      const afterOpen = tail.slice(4).trimStart();
      const lower = afterOpen.toLowerCase();
      if (afterOpen.length === 0 || 'coach_meta:'.startsWith(lower) || /^coach_meta\s*:/i.test(afterOpen)) {
        cleaned = cleaned.slice(0, lastCommentStart);
        hasPendingMeta = true;
      }
    }
  }

  if (/<!-?$/.test(cleaned)) {
    cleaned = cleaned.replace(/<!-?$/, '');
    hasPendingMeta = true;
  }

  return { cleanText: cleaned.replace(/[ \t]+\n*$/, '').trimEnd(), meta, hasPendingMeta };
}

export function buildDraftAuditPrompt(draftLines, ctx = {}) {
  const list = Array.isArray(draftLines)
    ? draftLines
    : String(draftLines || '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
  const numbered = list.map((l, idx) => `${idx + 1}. ${l}`).join('\n');
  return [
    `请以书房共研伙伴的视角，帮我看看这段关于「${ctx?.title || '本专题'}」的读书笔记草稿：`,
    numbered,
    '请指出哪些观察抓得准、哪些地方可以补充历史语境或适用条件，并给出润色参考。',
  ].join('\n\n');
}

export function renderCoachStageBar(session) {
  const s = session || createSocraticSession();
  const activeIdx = STAGE_IDS.indexOf(s.stage);
  const pills = SOCRATIC_STAGES.map((st, idx) => {
    const cls = idx === activeIdx ? 'is-active' : idx < activeIdx ? 'is-done' : '';
    return `<span class="fp-coach-stage-pill ${cls}" title="${escapeHtml(st.desc)}">${escapeHtml(st.code)} ${escapeHtml(st.label)}</span>`;
  }).join('');

  return `
    <div class="fp-coach-bar">
      <div class="fp-coach-stages">${pills}</div>
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
        <span class="af-badge af-badge-mono">自由对谈 · 随时总结</span>
      </div>
    </div>
  `;
}
