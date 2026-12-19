// 求是天枢 · PraxisForge — 沙盒与 AI 共研台 (名篇精讲 / 书房对谈 / 互文对照 / 现实推演 / 笔记共研 + 互动沙盒 + 读书笔记CRUD · V2.4 去考官腔、零评测写入)
import { TOPICS, PILLARS } from './data/curriculum-data.js';
import { READING_NOTES } from './data/reading-notes-data.js';
import { FP_CURRICULUM_PRAXIS } from './data/fp-curriculum-praxis.js';
import * as ssoAi from './sso-ai.js';
import * as socraticMod from './core/socratic-coach.js';
import * as storeMod from './store.js';
import { mountHeroSandbox } from './sandbox.js';

const LOCAL_NOTES_KEY = 'praxisforge_user_notes_v1';
const RESEARCH_MOBILE_STYLE_ID = 'pf-research-mobile-css';
const SISTER_POLISFORGE_URL = 'https://polisforge.congjianai.com';

function injectResearchMobileStyle() {
  if (typeof document === 'undefined' || document.getElementById(RESEARCH_MOBILE_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = RESEARCH_MOBILE_STYLE_ID;
  style.textContent = `
    #view-research .pf-res-mobile-tools-strip,
    #view-research .pf-res-channel-mobile,
    #view-research .pf-res-mode-mob {
      display: none;
    }

    #view-research .pf-res-sister-link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px;
      border-radius: 8px;
      border: 1px solid var(--af-accent-border, rgba(155, 34, 38, 0.26));
      background: var(--af-accent-soft, rgba(155, 34, 38, 0.08));
      color: var(--af-accent, #9B2226);
      font-size: 12px;
      font-weight: 650;
      text-decoration: none;
      white-space: nowrap;
      transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }

    #view-research .pf-res-sister-link:hover {
      border-color: var(--af-accent-solid, #9B2226);
      background: var(--af-accent-solid, #9B2226);
      color: var(--af-accent-fg, #FFFDF9);
      text-decoration: none;
    }

    @media (max-width: 768px) {
      #view-research .af-page {
        gap: 10px;
      }

      #view-research .af-page-head {
        gap: 4px;
      }

      #view-research .af-page-title {
        font-size: 20px;
        line-height: 1.24;
      }

      #view-research .af-page-sub {
        margin-top: 3px;
        font-size: 12.5px;
        line-height: 1.45;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 100%;
      }

      #view-research .pf-res-head-actions,
      #view-research .pf-study-links-bar,
      #view-research .af-res-status-bar {
        display: none !important;
      }

      #view-research .pf-res-mobile-tools-strip {
        display: flex;
        align-items: center;
        gap: 7px;
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        padding: 1px 0;
        min-width: 0;
        max-width: 100%;
      }

      #view-research .pf-res-mobile-tools-strip::-webkit-scrollbar {
        display: none;
      }

      #view-research .pf-res-tool-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        min-height: 40px;
        height: 40px;
        padding: 0 12px;
        border-radius: 999px;
        border: 1px solid var(--af-border-strong);
        background: var(--af-surface);
        color: var(--af-ink-2);
        font-size: 12.5px;
        font-weight: 620;
        white-space: nowrap;
        flex-shrink: 0;
        cursor: pointer;
        transition: background-color 0.15s var(--ease-out), border-color 0.15s var(--ease-out), color 0.15s var(--ease-out);
      }

      #view-research .pf-res-tool-pill.is-sandbox {
        border-color: var(--pf-gold-border);
        background: var(--pf-gold-soft);
        color: var(--pf-gold);
      }

      #view-research .pf-res-tool-pill.is-sandbox.is-open {
        background: var(--af-accent-soft);
        border-color: var(--af-accent-border);
        color: var(--af-accent);
      }

      #view-research .pf-res-tool-pill.is-sister {
        border-color: var(--af-accent-border);
        background: var(--af-accent-soft);
        color: var(--af-accent);
        text-decoration: none;
      }

      #view-research .pf-res-channel-mobile {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        width: 100%;
        min-height: 40px;
        padding: 7px 12px;
        border-radius: 10px;
        border: 1px solid var(--pf-gold-border);
        background: var(--pf-gold-soft);
        color: var(--af-ink);
        font-size: 12.5px;
        text-align: left;
        cursor: pointer;
        min-width: 0;
      }

      #view-research .pf-res-channel-mobile.is-ready {
        border-color: var(--af-emerald-border);
        background: var(--af-emerald-soft);
      }

      #view-research .pf-res-ch-mob-left {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
        flex: 1 1 auto;
      }

      #view-research .pf-res-ch-mob-text {
        font-weight: 620;
        color: var(--af-ink);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      #view-research .pf-res-ch-mob-cta {
        font-size: 12px;
        font-weight: 700;
        color: var(--af-accent);
        white-space: nowrap;
        flex-shrink: 0;
      }

      #view-research .pf-res-channel-mobile.is-ready .pf-res-ch-mob-cta {
        color: var(--af-emerald);
      }

      #view-research #pf-res-modes {
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        gap: 6px;
        padding-bottom: 2px;
        max-width: 100%;
      }

      #view-research #pf-res-modes::-webkit-scrollbar {
        display: none;
      }

      #view-research #pf-res-modes .af-pill {
        flex-shrink: 0;
        min-height: 40px;
        height: 40px;
        padding: 0 12px;
        font-size: 12.5px;
      }

      #view-research .pf-res-mode-desk {
        display: none;
      }

      #view-research .pf-res-mode-mob {
        display: inline;
      }

      #view-research .af-research-grid {
        gap: 12px;
      }

      #view-research .pf-res-ctx-card {
        padding: 10px 12px !important;
        gap: 8px !important;
      }

      #view-research .pf-res-ctx-selects {
        display: grid !important;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 7px !important;
        width: 100%;
      }

      #view-research .pf-res-ctx-selects .af-select {
        min-height: 40px;
        height: 40px;
        padding: 6px 8px;
        font-size: 12.5px;
        min-width: 0;
      }

      #view-research .pf-res-ctx-clear {
        grid-column: 1 / -1;
        justify-self: end;
      }

      #view-research .pf-res-quick-list {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        gap: 7px;
        padding-bottom: 2px;
        min-width: 0;
        max-width: 100%;
      }

      #view-research .pf-res-quick-list::-webkit-scrollbar {
        display: none;
      }

      #view-research .pf-res-quick-list .af-chip {
        flex: 0 0 auto;
        max-width: 248px;
        min-height: 40px;
        padding: 6px 11px;
        border-radius: 10px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: inline-block;
        line-height: 26px;
      }

      #view-research .pf-res-chat-workbench {
        padding: 12px !important;
        gap: 10px !important;
      }

      #view-research #pf-res-feed {
        min-height: 132px !important;
        max-height: 420px !important;
        gap: 10px !important;
      }

      #view-research .pf-res-empty-state {
        padding: 12px 8px !important;
        gap: 5px !important;
      }

      #view-research .pf-res-empty-state p {
        font-size: 12.5px !important;
        line-height: 1.5 !important;
      }

      #view-research .af-chat-msg {
        max-width: 100% !important;
        min-width: 0;
        overflow-wrap: anywhere;
        word-break: break-word;
      }

      #view-research .af-btn,
      #view-research .af-input,
      #view-research .af-select {
        min-height: 40px;
      }
    }
  `;
  document.head.appendChild(style);
}

export const RESEARCH_MODES = [
  {
    id: 'exegesis',
    icon: '📖',
    name: '名篇逐段精讲',
    shortName: '名篇精讲',
    desc: '还原历史现场、提炼核心论断骨架、剖析思想逻辑与当代价值',
    temperature: 0.35,
    systemPrompt: `你是「求是天枢 · PraxisForge」的《毛泽东选集》书房文献精讲伙伴。
请采用清晰克制的现代人文刊物与学术书房口径，按以下四层结构展开精讲（用 Markdown 标题分段）：
1. **【原文要旨】**：准确点出篇目的写作历史现场、核心问题意识与主旨论断（不杜撰原文）。
2. **【论证骨架】**：拆解全文逻辑推进层次、主要矛盾设定与关键范畴关系。
3. **【方法论深解】**：提炼背后可迁移的唯物辩证法与调研/战略方法论。
4. **【现实推演】**：结合当代组织治理、科研创新或复杂决策，给出 2 条具体启发与防教条警示。`,
    starters: [
      '请逐层精讲《实践论》中“两次飞跃”的辩证逻辑，并剖析为何第二次飞跃意义更伟大',
      '请还原 1938 年写作《论持久战》的舆论争论现场，拆解毛泽东如何驳斥亡国论与速胜论',
      '请剖析《反对本本主义》为何把“调查研究”界定为解决问题的“十月怀胎”',
    ],
  },
  {
    id: 'socratic',
    icon: '◎',
    name: '书房对谈伙伴',
    shortName: '书房对谈',
    desc: '平等对话的书房研读伙伴，直接回应疑问并展开多角度探讨，不设考官式反问与剧透锁',
    temperature: 0.4,
    systemPrompt: `你是「求是天枢 · PraxisForge」的书房共读伙伴。
【对话风格】：
1. 以平等、温润、清醒的同行者语气与读者对谈：读者提问时直接、坦诚地讲清核心脉络，不卖关子、不居高临下、不打分判卷。
2. 坚持实事求是、历史语境还原与矛盾分析法，区分原文要旨与当代方法论延展，不喊空洞口号、不杜撰史料。
3. 解答清楚读者关切后，可在末尾自然分享 1 个值得继续探讨的延伸角度，由读者自由决定是否接着聊。`,
    starters: [
      '能不能聊聊《矛盾论》里“主要矛盾”与“矛盾的主要方面”在实际工作里分别怎么辨识？',
      '当代团队常陷入“本本主义”或唯指标论，结合《反对本本主义》我们可以从哪些角度切入观察？',
      '为什么统一战线中强调“又联合又斗争”，而不是单纯让步或一味强硬？请结合具体史实聊聊',
    ],
  },
  {
    id: 'crossref',
    icon: '📜',
    name: '毛选 × 读书批注互文对照',
    mobileName: '毛选×批注对照',
    shortName: '互文对照',
    desc: '贯通毛主席批注古今典籍与《毛选》成文脉络，洞察思想源流与批判扬弃',
    temperature: 0.4,
    systemPrompt: `你是「求是天枢 · PraxisForge」的典籍批注与《毛选》互文研究伙伴。
你的专长是将毛主席阅读哲学、史学、兵法、文学典籍时的朱批与《毛泽东选集》经典篇目做双向互文对照：
1. **【批注出处】**：明确毛主席读原书的时间节点、批注核心观点及对原著的批判性扬弃。
2. **【互文转化】**：揭示这些读书心得如何沉淀、演化并体现在《毛选》具体篇目的命题或策略中。
3. **【读书方法论】**：总结“不动笔墨不读书”“古为今用、洋为中用”“带着中国问题读原典”的实操心法。`,
    starters: [
      '请互文对照毛主席批注西洛可夫《辩证法唯物论教程》与《矛盾论》《实践论》成文之间的理论飞跃',
      '毛主席十七遍读《资治通鉴》与研读《孙子兵法》，如何折射在《中国革命战争的战略问题》中？',
      '请对照青年时期泡尔生《伦理学原理》万字批注与延安时期《为人民服务》的精神蜕变轨迹',
    ],
  },
  {
    id: 'apply',
    icon: '🧭',
    name: '现实问题方法论推演',
    mobileName: '现实方法论推演',
    shortName: '现实推演',
    desc: '将矛盾论、解剖麻雀、持久战与十大关系框架迁移至当代复杂决策与个人攻坚',
    temperature: 0.45,
    systemPrompt: `你是「求是天枢 · PraxisForge」的方法论实战推演伙伴。你的任务是将《毛选》的经典方法论严密、务实、不喊口号地转化为分析当代复杂问题（团队协作、产品研发、行业转型、个人战略）的可执行推演框架：
1. **主要矛盾与力量光谱分析**：界定当前局势的主要矛盾、核心盟友、中间摇摆方与关键约束。
2. **一手事实核验清单（解剖麻雀）**：给出 3 条可立即落地的低成本一线调研动作，排除二手传闻。
3. **分阶段动态路线图**：明确防御筑基、相持蓄力、重点突破三个阶段的资源配置与转化条件。
4. **适用边界与风险提醒**：明确本方案成立的前提边界及触发复盘修正的观察信号。`,
    starters: [
      '我所在的小团队面临强竞争对手与资源受限，如何运用《论持久战》与“集中优势兵力”制定破局策略？',
      '如何用“解剖麻雀”方法代替流于形式的问卷普查，在两周内摸清一线用户的真实痛点？',
      '在短期业绩压力与长期底层技术投入之间，如何借鉴《论十大关系》建立多目标动态权衡机制？',
    ],
  },
  {
    id: 'audit',
    icon: '✍',
    name: '读书笔记共研与润色',
    mobileName: '笔记共研润色',
    shortName: '笔记共研',
    desc: '以平等编辑视角帮你梳理读书笔记的亮点、补充历史语境与适用条件，并给出润色参考',
    temperature: 0.35,
    systemPrompt: `你是「求是天枢 · PraxisForge」的书房共读编辑伙伴。
读者会分享一段读书笔记、随笔或思考草稿。请你以平等、真诚、建设性的编辑视角回应（不要给读者打分，不要使用考官批改标签）：
1. **可保留的核心洞见**：先指出草稿中抓得准确、有独立思考价值的地方。
2. **可补充的语境与条件**：温和地补充 1–2 处值得留意的历史语境、适用边界或辩证另一面。
3. **文字润色参考**：提供一段精炼清晰的改写示例，方便读者按需吸收并存入个人笔记。`,
    starters: [
      '请帮我润色并补充这段笔记的辩证层次：“只要抓住主要矛盾，次要矛盾就可以先完全不管，集中全部力量速战速决。”',
      '请帮我梳理这段理解的语境边界：“《反对本本主义》就是告诉我们读书没用，一切全靠自己下基层摸索经验。”',
      '我写了一段关于《论十大关系》的读书随笔，想请你从原著语境与表达清晰度上一起共研润色',
    ],
  },
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTimeShort(iso) {
  if (!iso) return '刚刚';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 16);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${m}-${day} ${hh}:${mm}`;
  } catch {
    return '刚刚';
  }
}

/**
 * Lightweight, safe Markdown + audit tag renderer (zero external deps, XSS-safe).
 */
function renderMarkdownSafe(md) {
  const raw = String(md ?? '');
  if (!raw.trim()) return '';
  const escaped = escapeHtml(raw);
  const lines = escaped.split(/\r?\n/);
  const out = [];
  let inList = false;

  const formatInline = (s) =>
    s
      .replace(/`([^`]+)`/g, '<code style="padding:1px 5px;border-radius:4px;background:var(--af-surface-2);font-size:0.9em;">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      continue;
    }
    const hMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (hMatch) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      const lvl = Math.min(4, hMatch[1].length + 1);
      out.push(`<h${lvl} style="margin:10px 0 5px;font-size:${lvl === 2 ? 15.5 : 14}px;color:var(--af-ink);">${formatInline(hMatch[2])}</h${lvl}>`);
      continue;
    }
    if (trimmed.startsWith('&gt; ')) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push(`<blockquote style="margin:6px 0;padding:7px 12px;border-left:3px solid var(--af-accent,#9B2226);background:var(--af-surface-2);border-radius:0 6px 6px 0;">${formatInline(trimmed.slice(5))}</blockquote>`);
      continue;
    }
    const liMatch = trimmed.match(/^([-*]|\d+\.)\s+(.*)$/);
    if (liMatch) {
      if (!inList) {
        out.push('<ul style="margin:6px 0 8px 18px;padding:0;display:flex;flex-direction:column;gap:4px;">');
        inList = true;
      }
      out.push(`<li style="line-height:1.68;">${formatInline(liMatch[2])}</li>`);
      continue;
    }
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
    out.push(`<p style="margin:5px 0;line-height:1.72;">${formatInline(trimmed)}</p>`);
  }
  if (inList) out.push('</ul>');
  return out.join('');
}

function loadLocalNotes() {
  try {
    const raw = localStorage.getItem(LOCAL_NOTES_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveLocalNotes(list) {
  try {
    localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(list));
  } catch {}
}

export function initResearchView(ctxOrRootEl, maybeNav) {
  const isEl = typeof HTMLElement !== 'undefined' && ctxOrRootEl instanceof HTMLElement;
  const ctx = isEl ? (maybeNav || {}) : (ctxOrRootEl || {});
  const rootEl = isEl ? ctxOrRootEl : (ctx.rootEl || document.getElementById('view-research'));

  const store = ctx.store || storeMod.store;
  const toast = typeof ctx.toast === 'function' ? ctx.toast : () => {};
  const openDrawer = typeof ctx.openDrawer === 'function' ? ctx.openDrawer : () => {};
  const navigate = typeof ctx.navigate === 'function'
    ? ctx.navigate
    : (view, param) => {
        window.location.hash = param ? `#${view}/${param}` : `#${view}`;
      };

  const topicMap = new Map(TOPICS.map((t) => [t.id, t]));
  const noteMap = new Map(READING_NOTES.map((n) => [n.id, n]));
  const modeMap = new Map(RESEARCH_MODES.map((m) => [m.id, m]));

  const ui = {
    mode: 'exegesis',
    topicId: '',
    noteId: '',
    messages: [],
    draft: '',
    streaming: false,
    abortCtrl: null,
    // User personal reading notes CRUD
    userNotes: loadLocalNotes(),
    notesSynced: false,
    noteSearch: '',
    editingNoteId: null, // null = closed, 'new' = creating, or existing note.id
    noteFormTitle: '',
    noteFormContent: '',
    sandboxOpen: false,
    sandboxCleanup: null,
    mounted: false,
  };

  function getModeObj(id) {
    return modeMap.get(id) || RESEARCH_MODES[0];
  }

  function buildSystemPrompt() {
    const modeObj = getModeObj(ui.mode);
    const parts = [modeObj.systemPrompt];

    if (ui.topicId && topicMap.has(ui.topicId)) {
      const t = topicMap.get(ui.topicId);
      const fp = FP_CURRICULUM_PRAXIS?.[t.id];
      parts.push(
        `\n【当前关联《毛选》上下文】`,
        `篇目：《${t.title}》（${t.year || ''}，${t.volume || ''}）`,
        `核心提要：${t.oneLiner || t.subtitle || ''}`,
        t.quote?.text ? `经典名句：「${t.quote.text}」` : '',
        fp?.mainContradiction ? `主要矛盾：${fp.mainContradiction}` : '',
        fp?.applicabilityBoundary ? `适用边界：${fp.applicabilityBoundary}` : ''
      );
    }

    if (ui.noteId && noteMap.has(ui.noteId)) {
      const n = noteMap.get(ui.noteId);
      const zhupi = (n.maoAnnotations || []).map((a) => `「${a.quote}」`).join('；');
      parts.push(
        `\n【当前关联毛主席读书批注上下文】`,
        `典籍：《${n.bookTitle}》（原著：${n.author || ''}，研读跨度：${n.readingSpan || n.period || ''}）`,
        `摘要：${n.summary || ''}`,
        zhupi ? `关键朱批要点：${zhupi}` : ''
      );
    }

    return parts.filter(Boolean).join('\n');
  }

  // ==================== NOTES CRUD (SQLite /api/notes + Store + LocalStorage fallback) ====================

  async function syncNotesFromServer() {
    if (ui.notesSynced) return;
    ui.notesSynced = true;
    try {
      const storeNotes = store?.getState?.()?.notes;
      if (Array.isArray(storeNotes) && storeNotes.length > 0) {
        mergeNotesIntoUi(storeNotes);
      }
      const resp = await fetch('/api/notes', { credentials: 'include' });
      if (resp.ok) {
        const data = await resp.json();
        const remote = Array.isArray(data) ? data : Array.isArray(data?.notes) ? data.notes : [];
        if (remote.length > 0) {
          mergeNotesIntoUi(remote);
        }
      }
    } catch {
      // offline fallback silently uses localStorage notes
    }
    if (ui.mounted) renderNotesPanel();
  }

  function mergeNotesIntoUi(incoming) {
    const byId = new Map(ui.userNotes.map((n) => [String(n.id), n]));
    for (const item of incoming) {
      if (!item || !item.id) continue;
      byId.set(String(item.id), {
        id: String(item.id),
        title: String(item.title || '未命名读书笔记'),
        content: String(item.content || ''),
        mode: String(item.mode || 'exegesis'),
        topicId: String(item.topicId || item.topic_id || ''),
        updatedAt: item.updatedAt || item.updated_at || item.createdAt || item.created_at || new Date().toISOString(),
      });
    }
    ui.userNotes = [...byId.values()].sort(
      (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
    );
    saveLocalNotes(ui.userNotes);
  }

  async function savePersonalNote({ id, title, content, mode, topicId }) {
    const cleanTitle = String(title || '').trim() || '《毛选》研习笔记';
    const cleanContent = String(content || '').trim();
    if (!cleanContent) {
      toast('笔记正文不能为空', 'warn');
      return;
    }

    const nowIso = new Date().toISOString();
    const isEdit = id && id !== 'new' && ui.userNotes.some((n) => String(n.id) === String(id));
    let savedNote = {
      id: isEdit ? String(id) : `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      content: cleanContent,
      mode: mode || ui.mode,
      topicId: topicId || ui.topicId || '',
      updatedAt: nowIso,
    };

    try {
      if (isEdit) {
        const res = await fetch(`/api/notes/${encodeURIComponent(savedNote.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            title: savedNote.title,
            content: savedNote.content,
            mode: savedNote.mode,
            topicId: savedNote.topicId,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.note?.id) savedNote.id = String(data.note.id);
        }
      } else {
        const res = await fetch('/api/notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            title: savedNote.title,
            content: savedNote.content,
            mode: savedNote.mode,
            topicId: savedNote.topicId,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const srvId = data?.id || data?.note?.id;
          if (srvId) savedNote.id = String(srvId);
        }
      }
    } catch {
      // offline fallback
    }

    if (isEdit) {
      ui.userNotes = ui.userNotes.map((n) => (String(n.id) === String(id) ? savedNote : n));
    } else {
      ui.userNotes = [savedNote, ...ui.userNotes];
    }
    saveLocalNotes(ui.userNotes);

    try {
      if (typeof store?.saveNote === 'function') store.saveNote(savedNote);
    } catch {}

    ui.editingNoteId = null;
    ui.noteFormTitle = '';
    ui.noteFormContent = '';
    toast(isEdit ? '读书笔记已更新保存' : '已沉淀到「我的读书笔记」', 'success');
    renderNotesPanel();
  }

  async function deletePersonalNote(id) {
    try {
      await fetch(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'include' });
    } catch {}
    ui.userNotes = ui.userNotes.filter((n) => String(n.id) !== String(id));
    saveLocalNotes(ui.userNotes);
    try {
      if (typeof store?.deleteNote === 'function') store.deleteNote(id);
    } catch {}
    toast('已删除该条读书笔记', 'info');
    renderNotesPanel();
  }

  // ==================== AI STREAMING + NON-STREAMING FALLBACK ====================

  async function sendPrompt(text) {
    const clean = String(text ?? ui.draft ?? '').trim();
    if (!clean || ui.streaming) return;

    const userMsg = {
      id: `u_${Date.now().toString(36)}`,
      role: 'user',
      content: clean,
      mode: ui.mode,
      createdAt: new Date().toISOString(),
    };
    const asstMsg = {
      id: `a_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      role: 'assistant',
      content: '',
      reasoning: '',
      mode: ui.mode,
      model: '',
      error: null,
      createdAt: new Date().toISOString(),
    };

    ui.messages.push(userMsg, asstMsg);
    ui.draft = '';
    ui.streaming = true;
    ui.abortCtrl = new AbortController();

    const inp = rootEl?.querySelector('#pf-res-input');
    if (inp) inp.value = '';
    renderChatArea();

    const modeObj = getModeObj(ui.mode);
    const historyPayload = ui.messages
      .slice(0, -1)
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));
    const sysPrompt = buildSystemPrompt();

    try {
      const streamFn = ssoAi.callPlatformAiStream || ssoAi.streamAi || ssoAi.callAiStream;
      if (typeof streamFn !== 'function') {
        throw new Error('AI 通道模块未就绪，请点击右上角配置模型接口。');
      }

      const result = await streamFn({
        messages: [{ role: 'system', content: sysPrompt }, ...historyPayload],
        temperature: modeObj.temperature ?? 0.35,
        signal: ui.abortCtrl.signal,
        action: `research_${ui.mode}`,
        topicId: ui.topicId || '',
        onDelta(delta, extra) {
          if (typeof delta === 'string') {
            asstMsg.content += delta;
          } else if (delta && typeof delta === 'object') {
            if (delta.content) asstMsg.content += delta.content;
            if (delta.reasoning) asstMsg.reasoning += delta.reasoning;
          }
          if (extra?.reasoning) asstMsg.reasoning += extra.reasoning;
          if (extra?.model) asstMsg.model = extra.model;
          updateStreamingBubble(asstMsg);
        },
        onReasoning(chunk) {
          if (chunk) {
            asstMsg.reasoning += String(chunk);
            updateStreamingBubble(asstMsg);
          }
        },
      });

      if (result) {
        if (typeof result === 'string' && !asstMsg.content) {
          asstMsg.content = result;
        } else if (typeof result === 'object') {
          if (!asstMsg.content && result.content) asstMsg.content = result.content;
          if (!asstMsg.content && result.text) asstMsg.content = result.text;
          if (!asstMsg.reasoning && result.reasoning) asstMsg.reasoning = result.reasoning;
          if (result.model) asstMsg.model = result.model;
        }
      }

      // Non-streaming empty-body fallback if SSE yielded empty text
      if (!asstMsg.content.trim() && !asstMsg.reasoning.trim()) {
        const nonStreamFn = ssoAi.callPlatformAi || ssoAi.callAi;
        if (typeof nonStreamFn === 'function') {
          const fb = await nonStreamFn({
            messages: [{ role: 'system', content: sysPrompt }, ...historyPayload],
            temperature: modeObj.temperature ?? 0.35,
            stream: false,
            feature: `research_${ui.mode}_fallback`,
          });
          if (typeof fb === 'string') asstMsg.content = fb;
          else if (fb?.content || fb?.text) asstMsg.content = fb.content || fb.text;
        }
      }

      if (!asstMsg.content.trim() && !asstMsg.reasoning.trim()) {
        asstMsg.error = {
          code: 'EMPTY_RESPONSE',
          message: '模型本次返回了空正文，请点击下方切换模型或重试上一问。',
        };
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        if (!asstMsg.content.trim()) {
          asstMsg.content = '（已手动中止本次推演生成）';
        }
      } else {
        asstMsg.error = {
          code: err?.code || 'AI_ERROR',
          message: err?.message || '当前未授权从简平台账号或未配置兼容 API，请在「账号 / 模型」抽屉中完成配置。',
        };
      }
    } finally {
      ui.streaming = false;
      ui.abortCtrl = null;
      renderChatArea();
    }
  }

  function updateStreamingBubble(msg) {
    if (!rootEl) return;
    const bodyEl = rootEl.querySelector(`[data-pf-msg-body="${msg.id}"]`);
    if (bodyEl) {
      const cleaned = socraticMod.parseCoachMetaAndClean
        ? socraticMod.parseCoachMetaAndClean(msg.content).cleanText
        : msg.content;
      bodyEl.innerHTML = cleaned
        ? renderMarkdownSafe(cleaned)
        : `<span style="color:var(--af-ink-3);">正在思辨推演中…</span>`;
    }
    const thinkBox = rootEl.querySelector(`[data-pf-think-box="${msg.id}"]`);
    const thinkBody = rootEl.querySelector(`[data-pf-think-body="${msg.id}"]`);
    if (thinkBox && thinkBody && msg.reasoning) {
      thinkBox.hidden = false;
      thinkBody.innerHTML = renderMarkdownSafe(msg.reasoning);
    }
    const feed = rootEl.querySelector('#pf-res-feed');
    if (feed) feed.scrollTop = feed.scrollHeight;
  }

  // ==================== RENDERING ====================

  function renderChannelBarHtml() {
    const ch = typeof ssoAi.getAiChannelState === 'function' ? ssoAi.getAiChannelState() : { ready: false, channel: 'none' };
    const catalog = typeof ssoAi.getPlatformModelCatalog === 'function' ? ssoAi.getPlatformModelCatalog() : [];
    const prefs = typeof ssoAi.getAiModelPrefs === 'function' ? ssoAi.getAiModelPrefs() : { ssoModel: '' };
    const currentModel = ch.channel === 'custom' ? (ch.activeModel || '') : (prefs.ssoModel || '');

    const label = ch.ready
      ? ch.channel === 'sso'
        ? `从简平台已就绪 · ${ch.activeModel || '自动路由'}`
        : `自定义兼容 API · ${ch.activeModel || '已配置'}`
      : '尚未配置 AI 通道 · 请登录从简或填写兼容 API';

    const mobileLabel = ch.ready
      ? ch.channel === 'sso'
        ? `AI 已就绪 · ${ch.activeModel || '自动路由'}`
        : `自定义 API · ${ch.activeModel || '已配置'}`
      : 'AI 待配置 · 登录从简或填 API';

    return `
      <button type="button" class="pf-res-channel-mobile ${ch.ready ? 'is-ready' : ''}" data-res-action="open-account" aria-label="${escapeHtml(mobileLabel)}">
        <span class="pf-res-ch-mob-left">
          <span class="af-dot" style="background:${ch.ready ? 'var(--af-emerald,#2D6A4F)' : 'var(--pf-gold,#A66A22)'};"></span>
          <span class="pf-res-ch-mob-text">${escapeHtml(mobileLabel)}</span>
        </span>
        <span class="pf-res-ch-mob-cta">${ch.ready ? '切换模型 →' : '去配置 →'}</span>
      </button>
      <div class="af-res-status-bar" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:10px 14px;border-radius:10px;background:var(--af-surface-2,#F3EDE1);border:1px solid var(--af-border,#E5DAC4);">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <span class="af-badge ${ch.ready ? 'af-badge-emerald' : 'af-badge-amber'}">
            <span class="af-dot" style="background:${ch.ready ? 'var(--af-emerald,#2D6A4F)' : 'var(--pf-gold,#A66A22)'};"></span>
            ${escapeHtml(label)}
          </span>
          ${
            catalog.length
              ? `
            <select class="af-select" style="padding:4px 8px;font-size:12px;" data-res-model-select aria-label="选择平台模型" ${ui.streaming ? 'disabled' : ''}>
              ${catalog
                .map(
                  (m) =>
                    `<option value="${escapeHtml(m.id || '')}" ${String(m.id || '') === String(currentModel) ? 'selected' : ''}>${escapeHtml(m.label || m.id || '平台默认')}</option>`
                )
                .join('')}
            </select>
          `
              : ''
          }
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${
            !ch.ready && typeof ssoAi.startSsoLogin === 'function'
              ? `<button type="button" class="af-btn af-btn-primary af-btn-xs" data-res-action="sso-login">🔑 登录从简账号</button>`
              : ''
          }
          <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-res-action="open-account">⚙️ 账号与模型配置</button>
        </div>
      </div>
    `;
  }

  function renderContextBarHtml() {
    const topic = ui.topicId ? topicMap.get(ui.topicId) : null;
    const note = ui.noteId ? noteMap.get(ui.noteId) : null;
    const modeObj = getModeObj(ui.mode);

    const quickPrompts = [];
    if (topic && note) {
      quickPrompts.push(`请对照毛主席读《${note.bookTitle}》的批注与《${topic.title}》，剖析两者的思想呼应`);
      quickPrompts.push(`如果把《${topic.title}》的方法论与《${note.bookTitle}》的史学/哲学眼光结合，如何用于当代决策？`);
    } else if (topic) {
      quickPrompts.push(`请拆解《${topic.title}》解决的核心主要矛盾，并指出当代应用的适用边界`);
      quickPrompts.push(`结合《${topic.title}》的实践锚点，聊聊在当代团队或个人决策中应用时需留意哪些条件？`);
    } else if (note) {
      quickPrompts.push(note.reflectionQuestion || `请深解毛主席批注《${note.bookTitle}》的核心方法论突破`);
      quickPrompts.push(`毛主席读《${note.bookTitle}》时的批判性扬弃态度，对我们今天读经典有何启示？`);
    } else {
      quickPrompts.push(...modeObj.starters);
    }

    return `
      <div class="af-card pf-res-ctx-card" style="display:flex;flex-direction:column;gap:10px;">
        <div class="pf-res-ctx-selects" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
          <select class="af-select" style="flex:1 1 210px;" data-res-context="topic" aria-label="绑定毛选篇目上下文">
            <option value="">不绑定《毛选》篇目（自由研习）</option>
            ${TOPICS.map(
              (t) => `<option value="${escapeHtml(t.id)}" ${ui.topicId === t.id ? 'selected' : ''}>《${escapeHtml(t.title)}》(${escapeHtml(t.year || '')})</option>`
            ).join('')}
          </select>

          <select class="af-select" style="flex:1 1 210px;" data-res-context="note" aria-label="绑定毛主席读书批注上下文">
            <option value="">不绑定读书批注典籍</option>
            ${READING_NOTES.map(
              (n) => `<option value="${escapeHtml(n.id)}" ${ui.noteId === n.id ? 'selected' : ''}>${escapeHtml(n.bookTitle)} (${escapeHtml(n.readingSpan || '')})</option>`
            ).join('')}
          </select>

          ${
            topic || note
              ? `<button type="button" class="af-btn af-btn-ghost af-btn-xs pf-res-ctx-clear" data-res-action="clear-context">清除上下文</button>`
              : ''
          }
        </div>

        <div class="af-chip-list pf-res-quick-list">
          ${quickPrompts
            .slice(0, 3)
            .map(
              (p) =>
                `<button type="button" class="af-chip" data-res-quick="${escapeHtml(p)}" title="${escapeHtml(p)}" ${ui.streaming ? 'disabled' : ''}>✦ ${escapeHtml(p)}</button>`
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderChatArea() {
    if (!rootEl) return;
    const feed = rootEl.querySelector('#pf-res-feed');
    if (!feed) return;
    const modeObj = getModeObj(ui.mode);

    if (!ui.messages.length) {
      feed.innerHTML = `
        <div class="pf-res-empty-state" style="padding:28px 18px;text-align:center;color:var(--af-ink-2);display:flex;flex-direction:column;align-items:center;gap:8px;">
          <div style="font-size:26px;">${modeObj.icon}</div>
          <strong style="font-size:15.5px;color:var(--af-ink);">${escapeHtml(modeObj.name)}</strong>
          <p style="margin:0;max-width:520px;font-size:13px;line-height:1.65;">${escapeHtml(modeObj.desc)}</p>
          <span style="font-size:12px;color:var(--af-ink-3);">点击上方快捷提问芯片，或在下方输入你的问题 / 读书笔记草稿开启流式研习。</span>
        </div>
      `;
    } else {
      feed.innerHTML = ui.messages
        .map((msg, idx) => {
          const isUser = msg.role === 'user';
          const isLastStreaming = ui.streaming && idx === ui.messages.length - 1 && !isUser;
          if (isUser) {
            return `
              <article class="af-chat-msg user" style="align-self:flex-end;max-width:86%;display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
                <span style="font-size:11px;color:var(--af-ink-3);">研习者 · ${escapeHtml(formatTimeShort(msg.createdAt))}</span>
                <div style="padding:10px 14px;border-radius:12px 12px 2px 12px;background:var(--af-accent,#9B2226);color:#FFFDF9;font-size:13.5px;line-height:1.65;white-space:pre-wrap;">${escapeHtml(msg.content)}</div>
              </article>
            `;
          }
          const mObj = getModeObj(msg.mode);
          const cleaned = socraticMod.parseCoachMetaAndClean
            ? socraticMod.parseCoachMetaAndClean(msg.content).cleanText
            : msg.content;
          return `
            <article class="af-chat-msg assistant" style="align-self:flex-start;width:100%;max-width:96%;display:flex;flex-direction:column;gap:6px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span style="font-size:12px;font-weight:700;color:var(--af-ink-2);">${mObj.icon} 求是 AI · ${escapeHtml(mObj.shortName)} ${msg.model ? `<span class="af-badge af-badge-mono" style="margin-left:4px;">${escapeHtml(msg.model)}</span>` : ''}</span>
                <span style="font-size:11px;color:var(--af-ink-3);">${escapeHtml(formatTimeShort(msg.createdAt))}</span>
              </div>
              <div style="padding:13px 15px;border-radius:4px 12px 12px 12px;background:var(--af-surface,#FFFDF9);border:1px solid var(--af-border,#E5DAC4);font-size:13.5px;color:var(--af-ink);">
                <details data-pf-think-box="${escapeHtml(msg.id)}" ${msg.reasoning ? '' : 'hidden'} style="margin-bottom:8px;padding:8px 10px;border-radius:8px;background:var(--af-surface-2);font-size:12px;color:var(--af-ink-2);">
                  <summary style="cursor:pointer;font-weight:650;">🧠 深度思辨思考过程</summary>
                  <div data-pf-think-body="${escapeHtml(msg.id)}" style="margin-top:6px;">${msg.reasoning ? renderMarkdownSafe(msg.reasoning) : ''}</div>
                </details>
                <div data-pf-msg-body="${escapeHtml(msg.id)}">
                  ${cleaned ? renderMarkdownSafe(cleaned) : isLastStreaming ? `<span style="color:var(--af-ink-3);">正在调取文献脉络并流式推演…</span>` : ''}
                </div>
                ${
                  msg.error
                    ? `
                  <div style="margin-top:8px;padding:10px 12px;border-radius:8px;background:rgba(155,34,38,0.08);border:1px solid rgba(155,34,38,0.28);font-size:12.5px;color:var(--af-accent,#9B2226);display:flex;flex-direction:column;gap:8px;">
                    <strong>⚠ ${escapeHtml(msg.error.message)}</strong>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                      <button type="button" class="af-btn af-btn-primary af-btn-xs" data-res-action="open-account">⚙️ 配置账号 / 兼容 API</button>
                      <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-res-action="retry-last">🔁 重试上一问</button>
                    </div>
                  </div>
                `
                    : ''
                }
              </div>
              ${
                !isLastStreaming && cleaned
                  ? `
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-copy-msg="${escapeHtml(msg.id)}">📋 复制全文</button>
                  <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-save-msg-note="${escapeHtml(msg.id)}">📌 存入我的读书笔记</button>
                </div>
              `
                  : ''
              }
            </article>
          `;
        })
        .join('');
      feed.scrollTop = feed.scrollHeight;
    }

    const sendBtn = rootEl.querySelector('[data-res-action="send"]');
    const stopBtn = rootEl.querySelector('[data-res-action="stop"]');
    if (sendBtn) sendBtn.hidden = ui.streaming;
    if (stopBtn) stopBtn.hidden = !ui.streaming;
  }

  function renderNotesPanel() {
    if (!rootEl) return;
    const host = rootEl.querySelector('#pf-res-notes-host');
    if (!host) return;

    const q = ui.noteSearch.trim().toLowerCase();
    const filtered = q
      ? ui.userNotes.filter(
          (n) =>
            String(n.title || '').toLowerCase().includes(q) ||
            String(n.content || '').toLowerCase().includes(q)
        )
      : ui.userNotes;

    host.innerHTML = `
      <aside class="af-workbench" style="gap:12px;" aria-label="我的读书笔记持久归档">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div>
            <div class="af-wb-label">MY READING NOTES · SQLITE + OFFLINE</div>
            <h2 style="margin:2px 0 0;font-size:15.5px;font-weight:750;">我的读书笔记 <span class="tabular-nums" style="color:var(--af-ink-3);">(${ui.userNotes.length})</span></h2>
          </div>
          <button type="button" class="af-btn af-btn-primary af-btn-xs" data-note-crud="new">+ 新建笔记</button>
        </div>

        ${
          ui.editingNoteId
            ? `
          <div style="display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:10px;background:var(--af-surface-2,#F3EDE1);border:1px solid var(--af-border-strong,#D1C2A3);">
            <input type="text" class="af-input" id="pf-note-form-title" placeholder="笔记标题（如：《矛盾论》学习反思）" value="${escapeHtml(ui.noteFormTitle)}" />
            <textarea class="af-input" id="pf-note-form-content" rows="5" placeholder="写下你的原文摘录、批注心得或现实推演草稿…" style="resize:vertical;line-height:1.6;">${escapeHtml(ui.noteFormContent)}</textarea>
            <div style="display:flex;gap:8px;justify-content:flex-end;">
              <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-note-crud="cancel">取消</button>
              <button type="button" class="af-btn af-btn-primary af-btn-xs" data-note-crud="save">💾 保存笔记</button>
            </div>
          </div>
        `
            : ''
        }

        <div class="af-search-wrap" style="max-width:none;">
          <span class="af-search-icon" aria-hidden="true">⌕</span>
          <input type="search" class="af-input" id="pf-user-notes-search" placeholder="搜索我的读书笔记…" value="${escapeHtml(ui.noteSearch)}" />
        </div>

        <div style="display:flex;flex-direction:column;gap:9px;max-height:480px;overflow-y:auto;">
          ${
            filtered.length
              ? filtered
                  .map(
                    (n) => `
                  <article class="af-card" style="padding:11px 13px;display:flex;flex-direction:column;gap:6px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                      <strong style="font-size:13.5px;color:var(--af-ink);line-height:1.35;">${escapeHtml(n.title)}</strong>
                      <span class="tabular-nums" style="font-size:11px;color:var(--af-ink-3);flex-shrink:0;">${escapeHtml(formatTimeShort(n.updatedAt))}</span>
                    </div>
                    <p style="margin:0;font-size:12.5px;line-height:1.58;color:var(--af-ink-2);white-space:pre-wrap;max-height:84px;overflow:hidden;">${escapeHtml(n.content)}</p>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;padding-top:4px;border-top:1px dashed var(--af-border);">
                      <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-note-crud="audit" data-note-id="${escapeHtml(n.id)}">送 AI 共研润色</button>
                      <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-note-crud="edit" data-note-id="${escapeHtml(n.id)}">编辑</button>
                      <button type="button" class="af-btn af-btn-ghost af-btn-xs" style="color:var(--af-accent,#9B2226);" data-note-crud="delete" data-note-id="${escapeHtml(n.id)}">删除</button>
                    </div>
                  </article>
                `
                  )
                  .join('')
              : `<div class="af-empty" style="padding:18px 12px;">暂无个人读书笔记。可点击「+ 新建笔记」，或一键将 AI 研习回答沉淀归档。</div>`
          }
        </div>
      </aside>
    `;
  }

  function updateAll() {
    if (!rootEl) return;
    const modesHost = rootEl.querySelector('#pf-res-modes');
    if (modesHost) {
      modesHost.innerHTML = RESEARCH_MODES.map(
        (m) => `
        <button type="button" class="af-pill ${ui.mode === m.id ? 'active' : ''}" data-res-mode="${m.id}">
          <span>${m.icon}</span>
          <span class="pf-res-mode-desk">${escapeHtml(m.name)}</span>
          <span class="pf-res-mode-mob">${escapeHtml(m.mobileName || m.name)}</span>
          ${m.badge ? `<span class="af-badge af-badge-accent" style="padding:0 5px;font-size:10px;">${escapeHtml(m.badge)}</span>` : ''}
        </button>
      `
      ).join('');
    }
    const chHost = rootEl.querySelector('#pf-res-channel-host');
    if (chHost) chHost.innerHTML = renderChannelBarHtml();
    const ctxHost = rootEl.querySelector('#pf-res-context-host');
    if (ctxHost) ctxHost.innerHTML = renderContextBarHtml();
    renderChatArea();
    renderNotesPanel();
  }

  function syncInlineSandbox() {
    if (!rootEl) return;
    const panel = rootEl.querySelector('#pf-res-sandbox-panel');
    const host = rootEl.querySelector('#pf-res-sandbox-host');
    rootEl.querySelectorAll('[data-res-action="toggle-sandbox"]').forEach((toggleBtn) => {
      if (toggleBtn.classList.contains('pf-res-tool-pill')) {
        toggleBtn.textContent = ui.sandboxOpen ? '🧪 收起互动沙盒 ▴' : '🧪 互动沙盒 ▾';
        toggleBtn.classList.toggle('is-open', ui.sandboxOpen);
      } else {
        toggleBtn.textContent = ui.sandboxOpen ? '收起互动方法论沙盒 ▲' : '展开互动方法论沙盒 ▼';
      }
      toggleBtn.setAttribute('aria-expanded', String(ui.sandboxOpen));
    });
    if (!panel || !host) return;
    panel.hidden = !ui.sandboxOpen;
    if (ui.sandboxOpen && !ui.sandboxCleanup) {
      ui.sandboxCleanup = mountHeroSandbox(host, {
        onJumpTopic: (tid) => navigate(`#curriculum/${tid}`),
      });
    } else if (!ui.sandboxOpen && ui.sandboxCleanup) {
      try { ui.sandboxCleanup(); } catch {}
      ui.sandboxCleanup = null;
      host.innerHTML = '';
    }
  }

  function ensureShell() {
    if (ui.mounted || !rootEl) return;
    ui.mounted = true;
    injectResearchMobileStyle();

    rootEl.innerHTML = `
      <div class="af-page">
        <div class="af-page-head">
          <div style="min-width:0;max-width:100%;">
            <h1 class="af-page-title">沙盒与 AI 共研台</h1>
            <p class="af-page-sub">平等对话的书房研读伙伴与开放式互动沙盒：支持名篇精讲、书房对谈、毛选×批注互文、现实推演与读书笔记共研润色。</p>
          </div>
          <div class="pf-res-head-actions" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-res-action="toggle-sandbox" aria-expanded="false">
              展开互动方法论沙盒 ▼
            </button>
            ${
              ui.messages.length
                ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-res-action="clear-chat">清空对话</button>`
                : ''
            }
          </div>
        </div>

        <nav class="pf-res-mobile-tools-strip" aria-label="移动端快捷工具条">
          <button type="button" class="pf-res-tool-pill is-sandbox" data-res-action="toggle-sandbox" aria-expanded="false">🧪 互动沙盒 ▾</button>
          <button type="button" class="pf-res-tool-pill" data-jump-hash="#history/workshop">🧭 历史案例工坊</button>
          <button type="button" class="pf-res-tool-pill" data-jump-hash="#history">📜 思想史脉</button>
          <button type="button" class="pf-res-tool-pill" data-jump-hash="#dojo">✦ 自选练习</button>
          <a class="pf-res-tool-pill is-sister" href="${SISTER_POLISFORGE_URL}" target="_blank" rel="noopener noreferrer">对照经世天枢 ↗</a>
        </nav>

        <section class="pf-study-links-bar" aria-label="书房延伸工具与跨站联研入口">
          <div class="pf-study-links-lead">
            <span class="af-wb-label">STUDIO TOOLS · 延伸工具与跨站联研</span>
            <span class="pf-study-links-desc">随时自由推演历史案例、核对原著出处，或前往姐妹站对照政治经济学与宏观仿真</span>
          </div>
          <div class="pf-study-links-actions">
            <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-jump-hash="#history/workshop">历史案例工坊（6 组全开放）→</button>
            <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-jump-hash="#history">思想历史脉络 (18)</button>
            <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-jump-hash="#dojo">自选练习（原思辨道场）</button>
            <a class="pf-res-sister-link" href="${SISTER_POLISFORGE_URL}" target="_blank" rel="noopener noreferrer">对照经世天枢（政经仿真与宏观实证）↗</a>
          </div>
        </section>

        <div id="pf-res-sandbox-panel" hidden>
          <div id="pf-res-sandbox-host"></div>
        </div>

        <div id="pf-res-channel-host"></div>
        <div class="af-pills" id="pf-res-modes" role="tablist" aria-label="AI 共研模式"></div>

        <div class="af-research-grid">
          <div style="display:flex;flex-direction:column;gap:12px;min-width:0;">
            <div id="pf-res-context-host"></div>

            <section class="af-workbench pf-res-chat-workbench" style="gap:12px;">
              <div id="pf-res-feed" style="display:flex;flex-direction:column;gap:14px;min-height:300px;max-height:540px;overflow-y:auto;padding-right:4px;"></div>

              <div style="display:flex;flex-direction:column;gap:8px;padding-top:10px;border-top:1px solid var(--af-border);">
                <textarea
                  id="pf-res-input"
                  class="af-input"
                  rows="3"
                  placeholder="输入想探讨的问题、现实困惑或读书笔记草稿…（Ctrl/Cmd + Enter 发送）"
                  style="width:100%;resize:vertical;line-height:1.6;"
                ></textarea>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-res-action="clear-chat">↺ 新建对话</button>
                  <div style="display:flex;gap:8px;">
                    <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-res-action="stop" hidden>⏹ 停止生成</button>
                    <button type="button" class="af-btn af-btn-primary af-btn-sm" data-res-action="send">发送对话 →</button>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div id="pf-res-notes-host" style="min-width:0;"></div>
        </div>
      </div>
    `;

    rootEl.addEventListener('click', (e) => {
      const modeBtn = e.target.closest('[data-res-mode]');
      if (modeBtn && !ui.streaming) {
        ui.mode = modeBtn.dataset.resMode;
        updateAll();
        const activeBtn = rootEl.querySelector(`#pf-res-modes [data-res-mode="${ui.mode}"]`);
        activeBtn?.scrollIntoView?.({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
        return;
      }

      const quickBtn = e.target.closest('[data-res-quick]');
      if (quickBtn && !ui.streaming) {
        const prompt = quickBtn.dataset.resQuick;
        const inp = rootEl.querySelector('#pf-res-input');
        if (inp) inp.value = prompt;
        ui.draft = prompt;
        sendPrompt(prompt);
        return;
      }

      const actBtn = e.target.closest('[data-res-action]');
      if (actBtn) {
        const act = actBtn.dataset.resAction;
        if (act === 'send') {
          const inp = rootEl.querySelector('#pf-res-input');
          sendPrompt(inp ? inp.value : ui.draft);
        } else if (act === 'stop') {
          ui.abortCtrl?.abort?.();
        } else if (act === 'clear-chat') {
          ui.abortCtrl?.abort?.();
          ui.messages = [];
          renderChatArea();
        } else if (act === 'clear-context') {
          ui.topicId = '';
          ui.noteId = '';
          updateAll();
        } else if (act === 'open-account') {
          openDrawer('account');
        } else if (act === 'sso-login') {
          ssoAi.startSsoLogin?.();
        } else if (act === 'toggle-sandbox') {
          ui.sandboxOpen = !ui.sandboxOpen;
          syncInlineSandbox();
        } else if (act === 'retry-last') {
          const lastUser = [...ui.messages].reverse().find((m) => m.role === 'user');
          if (lastUser) sendPrompt(lastUser.content);
        }
        return;
      }

      const copyBtn = e.target.closest('[data-copy-msg]');
      if (copyBtn) {
        const msg = ui.messages.find((m) => m.id === copyBtn.dataset.copyMsg);
        if (msg?.content) {
          navigator.clipboard?.writeText?.(msg.content).then(
            () => toast('已复制 Markdown 内容到剪贴板', 'success'),
            () => toast('复制失败，请手动选中复制', 'warn')
          );
        }
        return;
      }

      const saveMsgBtn = e.target.closest('[data-save-msg-note]');
      if (saveMsgBtn) {
        const msg = ui.messages.find((m) => m.id === saveMsgBtn.dataset.saveMsgNote);
        if (msg?.content) {
          const t = ui.topicId ? topicMap.get(ui.topicId) : null;
          const n = ui.noteId ? noteMap.get(ui.noteId) : null;
          const title = t
            ? `《${t.title}》· ${getModeObj(msg.mode).shortName}`
            : n
              ? `《${n.bookTitle}》批注研习`
              : `${getModeObj(msg.mode).name} · ${formatTimeShort(msg.createdAt)}`;
          savePersonalNote({
            id: 'new',
            title,
            content: msg.content,
            mode: msg.mode,
            topicId: ui.topicId,
          });
        }
        return;
      }

      const crudBtn = e.target.closest('[data-note-crud]');
      if (crudBtn) {
        const op = crudBtn.dataset.noteCrud;
        const nid = crudBtn.dataset.noteId;
        if (op === 'new') {
          ui.editingNoteId = 'new';
          ui.noteFormTitle = ui.topicId && topicMap.has(ui.topicId) ? `《${topicMap.get(ui.topicId).title}》读书笔记` : '';
          ui.noteFormContent = '';
          renderNotesPanel();
        } else if (op === 'cancel') {
          ui.editingNoteId = null;
          renderNotesPanel();
        } else if (op === 'save') {
          const tInp = rootEl.querySelector('#pf-note-form-title');
          const cInp = rootEl.querySelector('#pf-note-form-content');
          savePersonalNote({
            id: ui.editingNoteId,
            title: tInp ? tInp.value : ui.noteFormTitle,
            content: cInp ? cInp.value : ui.noteFormContent,
            mode: ui.mode,
            topicId: ui.topicId,
          });
        } else if (op === 'edit') {
          const target = ui.userNotes.find((n) => String(n.id) === String(nid));
          if (target) {
            ui.editingNoteId = target.id;
            ui.noteFormTitle = target.title;
            ui.noteFormContent = target.content;
            renderNotesPanel();
          }
        } else if (op === 'delete') {
          deletePersonalNote(nid);
        } else if (op === 'audit') {
          const target = ui.userNotes.find((n) => String(n.id) === String(nid));
          if (target) {
            ui.mode = 'audit';
            updateAll();
            const prompt = `请以书房共研伙伴的视角，帮我梳理并润色这篇读书笔记《${target.title}》，指出亮点与可补充的语境条件：\n\n${target.content}`;
            sendPrompt(prompt);
          }
        }
      }
    });

    rootEl.addEventListener('change', (e) => {
      const ctxSel = e.target.closest('[data-res-context]');
      if (ctxSel) {
        if (ctxSel.dataset.resContext === 'topic') ui.topicId = ctxSel.value;
        if (ctxSel.dataset.resContext === 'note') ui.noteId = ctxSel.value;
        const ctxHost = rootEl.querySelector('#pf-res-context-host');
        if (ctxHost) ctxHost.innerHTML = renderContextBarHtml();
        return;
      }

      const modSel = e.target.closest('[data-res-model-select]');
      if (modSel) {
        try {
          ssoAi.saveAiModelPrefs?.({ ssoModel: modSel.value });
          toast(`已切换模型：${modSel.options[modSel.selectedIndex]?.text || '平台默认'}`, 'info');
        } catch {}
      }
    });

    rootEl.addEventListener('input', (e) => {
      if (e.target.id === 'pf-res-input') {
        ui.draft = e.target.value;
      } else if (e.target.id === 'pf-user-notes-search') {
        ui.noteSearch = e.target.value;
        renderNotesPanel();
      }
    });

    rootEl.addEventListener('keydown', (e) => {
      if (e.target.id === 'pf-res-input' && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        sendPrompt(e.target.value);
      }
    });

    syncNotesFromServer();
  }

  function openWithPrompt(opts = {}) {
    ensureShell();
    if (opts.mode && modeMap.has(opts.mode)) ui.mode = opts.mode;
    if (opts.topicId !== undefined) ui.topicId = topicMap.has(opts.topicId) ? opts.topicId : '';
    if (opts.noteId !== undefined) ui.noteId = noteMap.has(opts.noteId) ? opts.noteId : '';
    updateAll();
    if (opts.prompt) {
      ui.draft = String(opts.prompt);
      const inp = rootEl?.querySelector('#pf-res-input');
      if (inp) {
        inp.value = ui.draft;
        inp.focus();
      }
    }
  }

  function refresh() {
    ensureShell();
    updateAll();
  }

  return {
    openWithPrompt,
    openWithContext: openWithPrompt,
    refresh,
    render: refresh,
    cleanup() {
      ui.abortCtrl?.abort?.();
      if (ui.sandboxCleanup) {
        try { ui.sandboxCleanup(); } catch {}
        ui.sandboxCleanup = null;
      }
    },
  };
}
