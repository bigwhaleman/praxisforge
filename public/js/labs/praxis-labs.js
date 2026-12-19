// 求是天枢 · PraxisForge — 6 组宣纸朱墨风格交互式方法论 2D Canvas 动态仿真引擎
// 支持浅色（温润宣纸朱墨）与深色（深松烟明朱砂）实时主题重绘，支持反事实开关与任意 labId 优雅预设映射

const STYLE_ID = 'praxisforge-labs-styles';

export const HERO_SANDBOX_MODES = [
  {
    id: 'contradiction_phase',
    label: '矛盾主次转化',
    desc: '调节内因张力、外部条件与主导力投入，直观看见主次矛盾位势演化与质变临界点',
  },
  {
    id: 'practice_spiral',
    label: '实践认识螺旋',
    desc: '调节调研深度、反馈频次与反思率，观察实践—认识螺旋如何逼近客观规律靶心',
  },
  {
    id: 'protracted_war',
    label: '持久战三阶段',
    desc: '动态推演战略防御、战略相持与战略反攻中的敌我消长与主动权易位',
  },
];

const MODEL_META = {
  contradiction_phase: {
    id: 'contradiction_phase',
    title: '矛盾主次转化与条件相图',
    badge: '《矛盾论》· PHASE TRANSITION',
    counterfactualLabel: '反事实：教条主义静态观',
    counterfactualDesc: '锁定初始主观判定，无视外部条件变化导致错把次要矛盾当主抓手',
    hint: '拖动「外部条件变化」越过质变临界线，观察客观主矛盾位势翻转；开启反事实开关可对比教条主义静态误判。',
  },
  practice_spiral: {
    id: 'practice_spiral',
    title: '实践—认识—再实践螺旋收敛模型',
    badge: '《实践论》· EPISTEMIC SPIRAL',
    counterfactualLabel: '反事实：本本主义零调研',
    counterfactualDesc: '切断实地调研与实践反馈，认识轨迹锁死在主观偏见闭环上永不收敛',
    hint: '提高调研深度与反馈频次，观察每一轮实践—认识循环如何缩小认知误差并逼近客观规律靶心。',
  },
  protracted_war: {
    id: 'protracted_war',
    title: '持久战三阶段力量消长推演',
    badge: '《论持久战》· STRATEGIC DYNAMICS',
    counterfactualLabel: '反事实：速胜论/亡国论线性外推',
    counterfactualDesc: '按初期静态力量做机械直线外推，无视动员深度与游击牵制的非线性演化',
    hint: '调节敌我消耗比、动员深度与游击牵制系数，观察战略相持转折点与反攻临界期如何前移。',
  },
  united_front: {
    id: 'united_front',
    title: '统一战线与力量格局平衡推演',
    badge: '统一战线 · COALITION EQUILIBRIUM',
    counterfactualLabel: '反事实：关门主义 / 一切斗争',
    counterfactualDesc: '放弃“又联合又斗争”与利益兼顾，导致中间势力大规模流失与自我孤立',
    hint: '把握“又联合又斗争”的张力区间（约 55–72），同时保持原则定力与利益兼顾，最大化统一战线合力。',
  },
  investigation_sparrow: {
    id: 'investigation_sparrow',
    title: '调查研究“解剖麻雀”信息熵收敛模型',
    badge: '《反对本本主义》· SPARROW ENTROPY',
    counterfactualLabel: '反事实：先入为主带答案下乡',
    counterfactualDesc: '带着预设立场筛选样本，放大型确认偏误并制造虚假的高置信度',
    hint: '对比“走马观花广撒网”与“典型解剖深访”，观察真实隐情揭示率与决策置信区间的收敛差异。',
  },
  ten_relations_pareto: {
    id: 'ten_relations_pareto',
    title: '《论十大关系》多目标动态权衡模型',
    badge: '《论十大关系》· PARETO BALANCE',
    counterfactualLabel: '反事实：单极冒进失衡',
    counterfactualDesc: '极端向重工业与高度集权单极倾斜，触发轻农萎缩、资源瓶颈与整体活力衰减',
    hint: '在重工业与轻农业、沿海与内地、中央与地方之间动态调优，使系统运行点贴近帕累托最优前沿。',
  },
};

// Map arbitrary labIds (e.g. from 24 curriculum topics or 6 workshops) to one of the 6 core engines with tailored presets
const LAB_PRESET_MAP = {
  contradiction_phase: { model: 'contradiction_phase', params: { tension: 62, condition: 56, leverage: 60 } },
  practice_spiral: { model: 'practice_spiral', params: { surveyDepth: 72, feedbackFreq: 6, reflectionRate: 68 } },
  protracted_war: { model: 'protracted_war', params: { attritionRatio: 1.7, mobilization: 75, guerrillaFactor: 68 } },
  united_front: { model: 'united_front', params: { uniteStruggle: 62, interestBalance: 74, principleFirmness: 78 } },
  investigation_sparrow: { model: 'investigation_sparrow', params: { sparrowDepth: 78, sampleBreadth: 52, grassrootsTrust: 75 } },
  ten_relations_pareto: { model: 'ten_relations_pareto', params: { heavyLightRatio: 48, coastInlandSync: 74, centralLocalFlex: 68 } },
  // Topic & workshop friendly aliases
  'mx-practice': { model: 'practice_spiral', params: { surveyDepth: 76, feedbackFreq: 7, reflectionRate: 72 } },
  'mx-contradiction': { model: 'contradiction_phase', params: { tension: 68, condition: 60, leverage: 64 } },
  'mx-oppose-bookism': { model: 'investigation_sparrow', params: { sparrowDepth: 84, sampleBreadth: 44, grassrootsTrust: 80 } },
  'mx-correct-ideas': { model: 'practice_spiral', params: { surveyDepth: 68, feedbackFreq: 8, reflectionRate: 78 } },
  'mx-classes-analysis': { model: 'united_front', params: { uniteStruggle: 64, interestBalance: 76, principleFirmness: 82 } },
  'mx-hunan-peasant': { model: 'investigation_sparrow', params: { sparrowDepth: 82, sampleBreadth: 62, grassrootsTrust: 86 } },
  'mx-xunwu-survey': { model: 'investigation_sparrow', params: { sparrowDepth: 90, sampleBreadth: 48, grassrootsTrust: 82 } },
  'mx-rural-prefaces': { model: 'investigation_sparrow', params: { sparrowDepth: 76, sampleBreadth: 58, grassrootsTrust: 78 } },
  'mx-single-spark': { model: 'contradiction_phase', params: { tension: 74, condition: 58, leverage: 70 } },
  'mx-war-strategy': { model: 'protracted_war', params: { attritionRatio: 1.6, mobilization: 70, guerrillaFactor: 74 } },
  'mx-protracted-war': { model: 'protracted_war', params: { attritionRatio: 1.8, mobilization: 80, guerrillaFactor: 72 } },
  'mx-ten-principles': { model: 'protracted_war', params: { attritionRatio: 2.2, mobilization: 84, guerrillaFactor: 66 } },
  'mx-gutian': { model: 'contradiction_phase', params: { tension: 58, condition: 64, leverage: 76 } },
  'mx-reform-study': { model: 'practice_spiral', params: { surveyDepth: 80, feedbackFreq: 6, reflectionRate: 82 } },
  'mx-rectify-style': { model: 'practice_spiral', params: { surveyDepth: 74, feedbackFreq: 7, reflectionRate: 80 } },
  'mx-serve-people': { model: 'united_front', params: { uniteStruggle: 58, interestBalance: 86, principleFirmness: 84 } },
  'mx-new-democracy': { model: 'united_front', params: { uniteStruggle: 60, interestBalance: 78, principleFirmness: 80 } },
  'mx-coalition-gov': { model: 'united_front', params: { uniteStruggle: 56, interestBalance: 80, principleFirmness: 76 } },
  'mx-foolish-old-man': { model: 'contradiction_phase', params: { tension: 70, condition: 66, leverage: 84 } },
  'mx-peoples-dictatorship': { model: 'united_front', params: { uniteStruggle: 66, interestBalance: 72, principleFirmness: 88 } },
  'mx-ten-relationships': { model: 'ten_relations_pareto', params: { heavyLightRatio: 48, coastInlandSync: 78, centralLocalFlex: 72 } },
  'mx-internal-contradictions': { model: 'contradiction_phase', params: { tension: 56, condition: 62, leverage: 72 } },
  'mx-work-methods': { model: 'ten_relations_pareto', params: { heavyLightRatio: 52, coastInlandSync: 70, centralLocalFlex: 78 } },
  'mx-yanan-talks': { model: 'practice_spiral', params: { surveyDepth: 78, feedbackFreq: 6, reflectionRate: 74 } },
  'ws-survey-sparrow': { model: 'investigation_sparrow', params: { sparrowDepth: 82, sampleBreadth: 50, grassrootsTrust: 78 } },
  'ws-main-contradiction': { model: 'contradiction_phase', params: { tension: 66, condition: 58, leverage: 66 } },
  'ws-protracted-stages': { model: 'protracted_war', params: { attritionRatio: 1.75, mobilization: 78, guerrillaFactor: 70 } },
  'ws-anti-dogmatism': { model: 'practice_spiral', params: { surveyDepth: 74, feedbackFreq: 7, reflectionRate: 76 } },
  'ws-mass-line': { model: 'united_front', params: { uniteStruggle: 60, interestBalance: 82, principleFirmness: 78 } },
  'ws-ten-relations-balance': { model: 'ten_relations_pareto', params: { heavyLightRatio: 46, coastInlandSync: 76, centralLocalFlex: 74 } },
};

export function resolveLabModel(labId) {
  const key = String(labId || '').trim();
  if (LAB_PRESET_MAP[key]) {
    const entry = LAB_PRESET_MAP[key];
    return {
      model: entry.model,
      meta: MODEL_META[entry.model],
      preset: { ...entry.params },
    };
  }
  const lower = key.toLowerCase();
  if (lower.includes('contradict') || lower.includes('phase') || lower.includes('spark') || lower.includes('piano')) {
    return { model: 'contradiction_phase', meta: MODEL_META.contradiction_phase, preset: { ...LAB_PRESET_MAP.contradiction_phase.params } };
  }
  if (lower.includes('practice') || lower.includes('spiral') || lower.includes('dogma') || lower.includes('study') || lower.includes('rectify')) {
    return { model: 'practice_spiral', meta: MODEL_META.practice_spiral, preset: { ...LAB_PRESET_MAP.practice_spiral.params } };
  }
  if (lower.includes('protract') || lower.includes('war') || lower.includes('strat') || lower.includes('military')) {
    return { model: 'protracted_war', meta: MODEL_META.protracted_war, preset: { ...LAB_PRESET_MAP.protracted_war.params } };
  }
  if (lower.includes('united') || lower.includes('front') || lower.includes('mass') || lower.includes('class') || lower.includes('coalition')) {
    return { model: 'united_front', meta: MODEL_META.united_front, preset: { ...LAB_PRESET_MAP.united_front.params } };
  }
  if (lower.includes('survey') || lower.includes('sparrow') || lower.includes('invest') || lower.includes('book') || lower.includes('rural')) {
    return { model: 'investigation_sparrow', meta: MODEL_META.investigation_sparrow, preset: { ...LAB_PRESET_MAP.investigation_sparrow.params } };
  }
  if (lower.includes('ten') || lower.includes('pareto') || lower.includes('relation') || lower.includes('balance') || lower.includes('work')) {
    return { model: 'ten_relations_pareto', meta: MODEL_META.ten_relations_pareto, preset: { ...LAB_PRESET_MAP.ten_relations_pareto.params } };
  }
  return {
    model: 'contradiction_phase',
    meta: MODEL_META.contradiction_phase,
    preset: { ...LAB_PRESET_MAP.contradiction_phase.params },
  };
}

function ensureLabStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .pf-lab-card {
      background: var(--af-surface, #FFFDF9);
      border: 1px solid var(--af-border-strong, #D1C2A3);
      border-radius: 14px;
      box-shadow: 0 2px 12px rgba(28, 25, 23, 0.06);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      color: var(--af-ink, #1C1917);
      min-width: 0;
    }
    .pf-lab-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px 12px;
      padding: 10px 14px;
      background: var(--af-surface-2, #F3EDE1);
      border-bottom: 1px solid var(--af-border, #E5DAC4);
      flex-wrap: wrap;
    }
    .pf-lab-title {
      font-size: 13px;
      font-weight: 700;
      color: var(--af-ink, #1C1917);
      line-height: 1.35;
    }
    .pf-lab-badge {
      font-size: 11px;
      font-weight: 600;
      color: var(--af-ink-3, #7A6F64);
      letter-spacing: 0.03em;
      white-space: nowrap;
    }
    .pf-lab-stage {
      position: relative;
      width: 100%;
      height: 300px;
      background: var(--af-surface, #FFFDF9);
      overflow: hidden;
    }
    .pf-lab-stage.is-compact {
      height: 256px;
    }
    .pf-lab-canvas {
      display: block;
      width: 100%;
      height: 100%;
      touch-action: pan-y;
    }
    .pf-lab-cf-pill {
      position: absolute;
      top: 10px;
      right: 10px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: rgba(155, 34, 38, 0.92);
      color: #FFFDF9;
      letter-spacing: 0.02em;
      pointer-events: none;
      box-shadow: 0 2px 8px rgba(155, 34, 38, 0.25);
    }
    .pf-lab-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px 14px;
      padding: 10px 14px;
      background: var(--af-surface, #FFFDF9);
      border-top: 1px solid var(--af-border, #E5DAC4);
    }
    .pf-lab-ctrl {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1 1 170px;
      min-width: 150px;
      font-size: 12px;
      color: var(--af-ink-2, #524941);
    }
    .pf-lab-ctrl label {
      white-space: nowrap;
      font-weight: 600;
    }
    .pf-lab-ctrl input[type="range"] {
      flex: 1;
      min-width: 66px;
      accent-color: var(--af-accent, #9B2226);
      cursor: pointer;
    }
    .pf-lab-val {
      font-variant-numeric: tabular-nums;
      font-weight: 700;
      color: var(--af-ink, #1C1917);
      min-width: 38px;
      text-align: right;
      font-size: 12px;
    }
    .pf-lab-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 10px;
      padding: 8px 14px;
      background: var(--af-surface-2, #F3EDE1);
      border-top: 1px solid var(--af-border, #E5DAC4);
    }
    .pf-lab-cf-btn {
      appearance: none;
      border: 1px solid var(--af-border-strong, #D1C2A3);
      background: var(--af-surface, #FFFDF9);
      color: var(--af-ink, #1C1917);
      font-size: 12px;
      font-weight: 650;
      padding: 5px 11px;
      border-radius: 8px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background-color 160ms cubic-bezier(0.23, 1, 0.32, 1), border-color 160ms cubic-bezier(0.23, 1, 0.32, 1), color 160ms cubic-bezier(0.23, 1, 0.32, 1);
    }
    .pf-lab-cf-btn:hover {
      border-color: var(--af-accent, #9B2226);
      color: var(--af-accent, #9B2226);
    }
    .pf-lab-cf-btn.is-active {
      background: var(--af-accent, #9B2226);
      border-color: var(--af-accent, #9B2226);
      color: var(--af-accent-fg, #FFFDF9);
    }
    .pf-lab-reset-btn {
      appearance: none;
      border: 1px solid var(--af-border-strong, #D1C2A3);
      background: transparent;
      color: var(--af-ink-2, #524941);
      font-size: 12px;
      font-weight: 600;
      padding: 5px 10px;
      border-radius: 8px;
      cursor: pointer;
      transition: background-color 160ms cubic-bezier(0.23, 1, 0.32, 1), color 160ms cubic-bezier(0.23, 1, 0.32, 1);
    }
    .pf-lab-reset-btn:hover {
      background: var(--af-surface-hover, #EBE3D3);
      color: var(--af-ink, #1C1917);
    }
    .pf-lab-footer {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 10px 14px 12px;
      background: var(--af-surface-2, #F3EDE1);
      border-top: 1px solid var(--af-border, #E5DAC4);
    }
    .pf-lab-metrics {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 14px;
      font-size: 12px;
      color: var(--af-ink-2, #524941);
    }
    .pf-lab-metric strong {
      font-variant-numeric: tabular-nums;
      margin-left: 4px;
      color: var(--af-ink, #1C1917);
    }
    .pf-lab-metric--accent strong { color: var(--af-accent, #9B2226); }
    .pf-lab-metric--emerald strong { color: var(--af-emerald, #2D6A4F); }
    .pf-lab-metric--gold strong { color: var(--pf-gold, #A66A22); }
    .pf-lab-metric--indigo strong { color: var(--pf-indigo, #1D3557); }
    .pf-lab-hint {
      font-size: 11.5px;
      line-height: 1.5;
      color: var(--af-ink-3, #7A6F64);
    }
    @media (max-width: 768px) {
      .pf-lab-ctrl {
        min-height: 38px;
      }
      .pf-lab-ctrl input[type="range"] {
        min-height: 36px;
        padding: 8px 0;
      }
      .pf-lab-cf-btn,
      .pf-lab-reset-btn {
        min-height: 40px;
        padding: 8px 12px;
      }
    }
    @media (max-width: 640px) {
      .pf-lab-stage { height: 268px; }
      .pf-lab-stage.is-compact { height: 244px; }
      .pf-lab-head, .pf-lab-controls, .pf-lab-actions, .pf-lab-footer { padding-left: 11px; padding-right: 11px; }
    }
  `;
  document.head.appendChild(style);
}

function readPalette() {
  const root = typeof document !== 'undefined' ? document.documentElement : null;
  const isDark = root?.dataset?.theme === 'dark' || root?.classList?.contains('dark');
  const cs = typeof getComputedStyle === 'function' && root ? getComputedStyle(root) : null;
  const pick = (name, lightFb, darkFb) => {
    if (cs) {
      const v = cs.getPropertyValue(name).trim();
      if (v) return v;
    }
    return isDark ? darkFb : lightFb;
  };
  return {
    isDark,
    paper: pick('--af-surface', '#FFFDF9', '#1B1815'),
    paperAlt: pick('--af-surface-2', '#F3EDE1', '#24201B'),
    bg: pick('--af-bg', '#FAF6EE', '#12100E'),
    ink: pick('--af-ink', '#1C1917', '#F5EFE4'),
    ink2: pick('--af-ink-2', '#524941', '#BEB4A5'),
    ink3: pick('--af-ink-3', '#7A6F64', '#8A8073'),
    cinnabar: pick('--af-accent', '#9B2226', '#E06D53'),
    cinnabarSoft: isDark ? 'rgba(224, 109, 83, 0.18)' : 'rgba(155, 34, 38, 0.12)',
    gold: pick('--pf-gold', '#A66A22', '#D99B4E'),
    goldSoft: isDark ? 'rgba(217, 155, 78, 0.18)' : 'rgba(166, 106, 34, 0.14)',
    indigo: pick('--pf-indigo', '#1D3557', '#6CA0DC'),
    indigoSoft: isDark ? 'rgba(108, 160, 220, 0.18)' : 'rgba(29, 53, 87, 0.12)',
    emerald: pick('--af-emerald', '#2D6A4F', '#34D399'),
    emeraldSoft: isDark ? 'rgba(52, 211, 153, 0.18)' : 'rgba(45, 106, 79, 0.13)',
    grid: isDark ? 'rgba(245, 239, 228, 0.08)' : 'rgba(28, 25, 23, 0.075)',
    axis: isDark ? 'rgba(245, 239, 228, 0.28)' : 'rgba(28, 25, 23, 0.28)',
    border: pick('--af-border', '#E5DAC4', '#332D26'),
  };
}

function setupCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(260, Math.round(rect.width || 560));
  const h = Math.max(190, Math.round(rect.height || 300));
  const dpr = Math.min(2.5, (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1);
  const tw = Math.round(w * dpr);
  const th = Math.round(h * dpr);
  if (canvas.width !== tw || canvas.height !== th) {
    canvas.width = tw;
    canvas.height = th;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function drawRicePaperBg(ctx, w, h, pal) {
  ctx.fillStyle = pal.paper;
  ctx.fillRect(0, 0, w, h);

  // Subtle scholar seal grid texture
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  const step = 32;
  ctx.beginPath();
  for (let x = step; x < w; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = step; y < h; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // Subtle top corner scholar watermark stamp
  ctx.save();
  ctx.strokeStyle = pal.isDark ? 'rgba(224,109,83,0.16)' : 'rgba(155,34,38,0.13)';
  ctx.lineWidth = 1;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.restore();
}

function measureLabelPill(ctx, text, fontSize = 11) {
  ctx.save();
  ctx.font = `600 ${fontSize}px system-ui, -apple-system, "PingFang SC", "Noto Sans SC", sans-serif`;
  const tw = ctx.measureText(text).width;
  ctx.restore();
  const padX = fontSize <= 10 ? 6 : 7;
  return tw + padX * 2;
}

function drawLabelPill(ctx, text, x, y, bg, fg, align = 'left', fontSize = 11) {
  ctx.save();
  ctx.font = `600 ${fontSize}px system-ui, -apple-system, "PingFang SC", "Noto Sans SC", sans-serif`;
  const tw = ctx.measureText(text).width;
  const padX = fontSize <= 10 ? 6 : 7;
  const bh = fontSize <= 10 ? 18 : 20;
  const bw = tw + padX * 2;
  const bx = align === 'center' ? x - bw / 2 : align === 'right' ? x - bw : x;
  const by = y - bh / 2;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 5) : ctx.rect(bx, by, bw, bh);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + padX, y + 0.5);
  ctx.restore();
  return bw;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function getSliderSpecs(modelId) {
  switch (modelId) {
    case 'contradiction_phase':
      return [
        { key: 'tension', label: '内因张力', min: 10, max: 100, step: 1, fmt: (v) => `${v}` },
        { key: 'condition', label: '外部条件变化', min: 0, max: 100, step: 1, fmt: (v) => `${v}%` },
        { key: 'leverage', label: '主导力投入', min: 10, max: 100, step: 1, fmt: (v) => `${v}` },
      ];
    case 'practice_spiral':
      return [
        { key: 'surveyDepth', label: '调研深度', min: 10, max: 100, step: 1, fmt: (v) => `${v}%` },
        { key: 'feedbackFreq', label: '反馈频次', min: 1, max: 10, step: 1, fmt: (v) => `${v}次/期` },
        { key: 'reflectionRate', label: '经验反思率', min: 10, max: 100, step: 1, fmt: (v) => `${v}%` },
      ];
    case 'protracted_war':
      return [
        { key: 'attritionRatio', label: '敌我消耗比', min: 0.8, max: 3.0, step: 0.1, fmt: (v) => `${Number(v).toFixed(1)}x` },
        { key: 'mobilization', label: '动员深度', min: 20, max: 100, step: 1, fmt: (v) => `${v}%` },
        { key: 'guerrillaFactor', label: '游击牵制系数', min: 10, max: 100, step: 1, fmt: (v) => `${v}%` },
      ];
    case 'united_front':
      return [
        { key: 'uniteStruggle', label: '联合-斗争张力', min: 0, max: 100, step: 1, fmt: (v) => `${v}` },
        { key: 'interestBalance', label: '利益兼顾度', min: 10, max: 100, step: 1, fmt: (v) => `${v}%` },
        { key: 'principleFirmness', label: '原则底线定力', min: 10, max: 100, step: 1, fmt: (v) => `${v}%` },
      ];
    case 'investigation_sparrow':
      return [
        { key: 'sparrowDepth', label: '典型解剖深度', min: 10, max: 100, step: 1, fmt: (v) => `${v}%` },
        { key: 'sampleBreadth', label: '样本覆盖广度', min: 10, max: 100, step: 1, fmt: (v) => `${v}%` },
        { key: 'grassrootsTrust', label: '群众实话信任度', min: 10, max: 100, step: 1, fmt: (v) => `${v}%` },
      ];
    case 'ten_relations_pareto':
    default:
      return [
        { key: 'heavyLightRatio', label: '重工/轻农倾斜', min: 10, max: 90, step: 1, fmt: (v) => `${v}:${100 - v}` },
        { key: 'coastInlandSync', label: '沿海-内地协同', min: 10, max: 100, step: 1, fmt: (v) => `${v}%` },
        { key: 'centralLocalFlex', label: '中央-地方活力', min: 10, max: 100, step: 1, fmt: (v) => `${v}%` },
      ];
  }
}

/* ==================== 1. 矛盾主次转化与条件相图 ==================== */
function drawContradictionPhase(ctx, w, h, params, cf, t, pal) {
  const { tension, condition, leverage } = params;
  const critThreshold = clamp(44 + 0.28 * (100 - tension) - 0.14 * (leverage - 50), 22, 82);
  const delta = condition - critThreshold;
  const flipProb = 1 / (1 + Math.exp(-delta * 0.14)); // 0 => 矛盾A为主, 1 => 矛盾B上升为主

  const isNarrow = w < 480;
  const padL = isNarrow ? 36 : 48;
  const padR = isNarrow ? 14 : 24;
  const padT = isNarrow ? 40 : 38;
  const padB = 38;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const pillFont = isNarrow ? 10 : 11;

  // Phase regions shading
  const critX = padL + (critThreshold / 100) * pw;
  ctx.fillStyle = pal.indigoSoft;
  ctx.fillRect(padL, padT, Math.max(0, critX - padL), ph);
  ctx.fillStyle = pal.cinnabarSoft;
  ctx.fillRect(critX, padT, Math.max(0, padL + pw - critX), ph);

  // Critical threshold vertical dashed line
  ctx.save();
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(critX, padT);
  ctx.lineTo(critX, padT + ph);
  ctx.stroke();
  ctx.restore();

  // Axes
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + ph);
  ctx.lineTo(padL + pw, padT + ph);
  ctx.stroke();

  ctx.font = `600 ${isNarrow ? 10 : 11}px system-ui, "PingFang SC", sans-serif`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'right';
  ctx.fillText('外部条件演化 →', padL + pw, padT + ph + 24);
  ctx.save();
  ctx.translate(isNarrow ? 14 : 18, padT + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillText('矛盾主导位势', 0, 0);
  ctx.restore();

  // Plot potential curves across condition c in [0..100]
  const potA = (c) => {
    const s = 1 / (1 + Math.exp(-(c - critThreshold) * 0.11));
    return clamp(84 - s * (52 + tension * 0.14) + Math.sin(t * 1.4 + c * 0.08) * 1.6, 12, 95);
  };
  const potB = (c) => {
    const s = 1 / (1 + Math.exp(-(c - critThreshold) * 0.11));
    return clamp(22 + s * (56 + leverage * 0.18) + Math.cos(t * 1.3 + c * 0.07) * 1.6, 12, 95);
  };

  // Draw Contradiction A (原主要矛盾)
  ctx.strokeStyle = pal.indigo;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const c = (i / 60) * 100;
    const x = padL + (c / 100) * pw;
    const y = padT + ph - (potA(c) / 100) * ph;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Draw Contradiction B (新升位矛盾)
  ctx.strokeStyle = pal.cinnabar;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const c = (i / 100) * 100;
    const x = padL + (c / 100) * pw;
    const y = padT + ph - (potB(c) / 100) * ph;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Current condition vertical indicator
  const curX = padL + (condition / 100) * pw;
  const curYA = padT + ph - (potA(condition) / 100) * ph;
  const curYB = padT + ph - (potB(condition) / 100) * ph;
  const trueDominantY = flipProb >= 0.5 ? curYB : curYA;

  ctx.save();
  ctx.strokeStyle = pal.ink3;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(curX, padT);
  ctx.lineTo(curX, padT + ph);
  ctx.stroke();
  ctx.restore();

  // Animated pulse on current objective dominant point
  const pulse = 7 + Math.sin(t * 4) * 2.5;
  ctx.beginPath();
  ctx.arc(curX, trueDominantY, pulse + 4, 0, Math.PI * 2);
  ctx.fillStyle = flipProb >= 0.5 ? pal.cinnabarSoft : pal.indigoSoft;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(curX, curYA, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = pal.indigo;
  ctx.fill();
  ctx.strokeStyle = pal.paper;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(curX, curYB, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = pal.cinnabar;
  ctx.fill();
  ctx.strokeStyle = pal.paper;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Counterfactual dogma overlay
  let dogmaError = 0;
  if (cf) {
    const dogmaX = padL + 0.18 * pw;
    const dogmaY = padT + ph - (potA(18) / 100) * ph;
    dogmaError = Math.round(Math.max(0, flipProb * 92 + Math.abs(condition - 18) * 0.25));

    ctx.save();
    ctx.strokeStyle = pal.cinnabar;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(dogmaX, dogmaY);
    ctx.lineTo(curX, trueDominantY);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(dogmaX, dogmaY, 8, 0, Math.PI * 2);
    ctx.fillStyle = pal.paper;
    ctx.fill();
    ctx.strokeStyle = pal.cinnabar;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    const dogmaText = isNarrow ? '教条静态锚点' : '教条静态锚点(失真)';
    const dogmaW = measureLabelPill(ctx, dogmaText, pillFont);
    const dogmaPillX = clamp(dogmaX + 10, padL + 4, padL + pw - dogmaW - 4);
    const dogmaPillY = clamp(dogmaY - 14, padT + 14, padT + ph - 38);
    drawLabelPill(ctx, dogmaText, dogmaPillX, dogmaPillY, pal.cinnabar, '#FFFDF9', 'left', pillFont);
  }

  // Dedicated top legend row above plot (never collides with critical threshold badge)
  const legendY = 20;
  const wA = drawLabelPill(ctx, '原主要矛盾 A', padL, legendY, pal.indigoSoft, pal.indigo, 'left', pillFont);
  drawLabelPill(ctx, '新主导矛盾 B', padL + wA + 6, legendY, pal.cinnabarSoft, pal.cinnabar, 'left', pillFont);

  // Critical threshold badge on staggered safe height (bottom on narrow, inside-top on wide) with boundary clamping
  const critText = `质变临界 C*=${critThreshold.toFixed(0)}%`;
  const critHalf = measureLabelPill(ctx, critText, pillFont) / 2;
  const critPillX = clamp(critX, padL + critHalf + 4, padL + pw - critHalf - 4);
  const critPillY = isNarrow ? padT + ph - 16 : padT + 16;
  drawLabelPill(ctx, critText, critPillX, critPillY, pal.gold, '#FFFDF9', 'center', pillFont);

  const dominantName = flipProb >= 0.5 ? '矛盾 B 跃升为主导' : '矛盾 A 保持主导';
  const judgeText = cf ? (flipProb >= 0.5 ? '严重误判（错抓旧矛盾）' : '侥幸吻合（无抗变力）') : '动态辨证精准锁定';
  const metrics = [
    { label: '客观主矛盾', value: dominantName, tone: flipProb >= 0.5 ? 'accent' : 'indigo' },
    { label: '质变临界', value: `${critThreshold.toFixed(0)}%`, tone: 'gold' },
    { label: '主次位势差', value: `${Math.abs(potB(condition) - potA(condition)).toFixed(1)}`, tone: 'emerald' },
    { label: cf ? '教条误判偏差' : '路线研判', value: cf ? `${dogmaError}% · ${judgeText}` : judgeText, tone: cf ? 'accent' : 'emerald' },
  ];
  return { metrics, summary: `${dominantName} · 临界 ${critThreshold.toFixed(0)}%` };
}

/* ==================== 2. 实践—认识—再实践螺旋收敛模型 ==================== */
function drawPracticeSpiral(ctx, w, h, params, cf, t, pal) {
  const { surveyDepth, feedbackFreq, reflectionRate } = params;
  const isNarrow = w < 460;
  const splitX = Math.round(w * (isNarrow ? 0.54 : 0.58));
  const cx = splitX * 0.5;
  const cy = h * 0.53;
  const maxR = Math.min(splitX * (isNarrow ? 0.39 : 0.41), h * (isNarrow ? 0.37 : 0.41));

  // Contraction factor per cycle
  const effSurvey = cf ? 0 : surveyDepth;
  const contraction = cf
    ? 0.992
    : clamp(0.94 - (effSurvey / 100) * 0.16 - (feedbackFreq / 10) * 0.10 - (reflectionRate / 100) * 0.12, 0.54, 0.92);

  // Draw concentric truth rings
  const ringRadii = [1.0, 0.72, 0.45, 0.2];
  ringRadii.forEach((ratio, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * ratio, 0, Math.PI * 2);
    ctx.strokeStyle = idx === 3 ? pal.emerald : pal.border;
    ctx.lineWidth = idx === 3 ? 1.6 : 1;
    if (idx < 3) ctx.setLineDash([4, 4]);
    else ctx.setLineDash([]);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Bullseye
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fillStyle = pal.emerald;
  ctx.fill();
  ctx.font = '600 10.5px system-ui, "PingFang SC", sans-serif';
  ctx.fillStyle = pal.emerald;
  ctx.textAlign = 'center';
  ctx.fillText('客观规律靶心', cx, cy + 19);

  // Spiral trajectory
  const cycles = 6;
  const steps = 160;
  const animFrac = (t * 0.22) % 1;
  const activeStep = Math.floor(animFrac * steps);

  ctx.beginPath();
  let curPx = cx;
  let curPy = cy;
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const cyclePos = frac * cycles;
    const theta = cyclePos * Math.PI * 2 - Math.PI / 2;
    const r = cf
      ? maxR * (0.78 + 0.05 * Math.sin(theta * 2))
      : maxR * Math.pow(contraction, cyclePos);
    const px = cx + Math.cos(theta) * r;
    const py = cy + Math.sin(theta) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
    if (i === activeStep) {
      curPx = px;
      curPy = py;
    }
  }
  ctx.strokeStyle = cf ? pal.cinnabar : pal.indigo;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Practice-Cognition milestone dots each half cycle
  for (let k = 1; k <= 5; k++) {
    const theta = k * Math.PI * 1.15 - Math.PI / 2;
    const r = cf ? maxR * 0.78 : maxR * Math.pow(contraction, k * 0.65);
    const mx = cx + Math.cos(theta) * r;
    const my = cy + Math.sin(theta) * r;
    ctx.beginPath();
    ctx.arc(mx, my, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = k % 2 === 0 ? pal.gold : pal.cinnabar;
    ctx.fill();
  }

  // Moving epistemic particle
  ctx.beginPath();
  ctx.arc(curPx, curPy, 9, 0, Math.PI * 2);
  ctx.fillStyle = cf ? pal.cinnabarSoft : pal.emeraldSoft;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(curPx, curPy, 4.8, 0, Math.PI * 2);
  ctx.fillStyle = cf ? pal.cinnabar : pal.emerald;
  ctx.fill();

  const spiralPillText = isNarrow
    ? cf
      ? '偏见闭环(不收敛)'
      : '实践—认识螺旋'
    : cf
      ? '主观偏见闭环（永不收敛）'
      : '实践→认识→再实践螺旋';
  const spiralPillFont = isNarrow ? 10 : 11;
  const spiralPillHalf = measureLabelPill(ctx, spiralPillText, spiralPillFont) / 2;
  drawLabelPill(
    ctx,
    spiralPillText,
    clamp(cx, 12 + spiralPillHalf, splitX - spiralPillHalf - 4),
    22,
    cf ? pal.cinnabarSoft : pal.indigoSoft,
    cf ? pal.cinnabar : pal.indigo,
    'center',
    spiralPillFont
  );

  // Right panel: Cognitive error decay curve
  const rx = splitX + (isNarrow ? 12 : 18);
  const rw = Math.max(60, w - rx - (isNarrow ? 12 : 18));
  const ry = 42;
  const rh = h - 78;

  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.lineTo(rx, ry + rh);
  ctx.lineTo(rx + rw, ry + rh);
  ctx.stroke();

  ctx.font = `600 ${isNarrow ? 10 : 11}px system-ui, "PingFang SC", sans-serif`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.fillText(isNarrow ? '误差衰减 E(n)' : '认知误差衰减曲线 E(n)', rx, ry - 12);

  // Convergence threshold line (15%)
  const thY = ry + rh * 0.85;
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = pal.emerald;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(rx, thY);
  ctx.lineTo(rx + rw, thY);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = pal.emerald;
  ctx.font = `600 ${isNarrow ? 9.5 : 10}px system-ui, sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillText(isNarrow ? '校验线 15%' : '实践校验线 15%', rx + rw - 2, thY - 5);

  // Error curve
  ctx.beginPath();
  let finalErr = 100;
  let stepsToTarget = '未收敛';
  for (let n = 0; n <= 12; n++) {
    const err = cf
      ? clamp(78 + Math.sin(n * 0.9 + t * 2) * 6, 65, 92)
      : clamp(100 * Math.pow(contraction, n * 0.9), 2, 100);
    if (n === 12) finalErr = err;
    if (!cf && stepsToTarget === '未收敛' && err <= 15) {
      stepsToTarget = `第 ${n} 轮`;
    }
    const px = rx + (n / 12) * rw;
    const py = ry + rh - (err / 100) * rh;
    if (n === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = cf ? pal.cinnabar : pal.emerald;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = pal.ink3;
  ctx.font = '500 10px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('实践轮次 n →', rx + rw, ry + rh + 18);

  const convergencePct = Math.round(100 - finalErr);
  const metrics = [
    { label: '末轮认知误差', value: `${finalErr.toFixed(1)}%`, tone: cf ? 'accent' : 'emerald' },
    { label: '规律逼近度', value: `${convergencePct}%`, tone: cf ? 'accent' : 'emerald' },
    { label: '达标步数', value: stepsToTarget, tone: 'gold' },
    { label: '闭环诊断', value: cf ? '本本主义死循环' : '螺旋上升收敛', tone: cf ? 'accent' : 'indigo' },
  ];
  return { metrics, summary: `误差 ${finalErr.toFixed(1)}% · ${stepsToTarget}` };
}

/* ==================== 3. 持久战三阶段力量消长推演 ==================== */
function drawProtractedWar(ctx, w, h, params, cf, t, pal) {
  const { attritionRatio, mobilization, guerrillaFactor } = params;
  const isNarrow = w < 480;
  const padL = isNarrow ? 34 : 46;
  const padR = isNarrow ? 14 : 20;
  const padT = 38;
  const padB = 38;
  const pw = w - padL - padR;
  const ph = h - padT - padB;

  const evalStrength = (u) => {
    // u in [0, 1]
    const decayRate = 0.42 + (attritionRatio - 0.8) * 0.28 + (guerrillaFactor / 100) * 0.42;
    const enemy = clamp(92 * Math.exp(-decayRate * u * 1.35) + 12 * Math.exp(-u * 2.2), 14, 96);
    const growth = (mobilization / 100) * 0.95 + (guerrillaFactor / 100) * 0.32;
    const dip = -8 * Math.exp(-Math.pow((u - 0.14) / 0.1, 2));
    const ours = clamp(24 + dip + 66 * (1 - Math.exp(-growth * u * 1.45)), 15, 95);
    return { enemy, ours };
  };

  // Compute dynamic phase transition points t1 (stalemate start) and t2 (counter-offensive crossover)
  const t1 = clamp(0.32 - (guerrillaFactor / 100) * 0.1 - (mobilization / 100) * 0.06, 0.16, 0.36);
  let t2 = 0.88;
  for (let i = 10; i <= 100; i++) {
    const u = i / 100;
    const { enemy, ours } = evalStrength(u);
    if (ours >= enemy) {
      t2 = clamp(u, t1 + 0.18, 0.92);
      break;
    }
  }

  // Three phase background bands
  const x1 = padL + t1 * pw;
  const x2 = padL + t2 * pw;
  ctx.fillStyle = pal.indigoSoft;
  ctx.fillRect(padL, padT, x1 - padL, ph);
  ctx.fillStyle = pal.goldSoft;
  ctx.fillRect(x1, padT, x2 - x1, ph);
  ctx.fillStyle = pal.emeraldSoft;
  ctx.fillRect(x2, padT, padL + pw - x2, ph);

  // Stage headers with collision-free clamping & automatic stagger on narrow viewports
  ctx.font = `700 ${isNarrow ? 10 : 10.5}px system-ui, "PingFang SC", sans-serif`;
  ctx.textAlign = 'center';
  const lbl1 = isNarrow ? '①防御' : '① 战略防御';
  const lbl2 = isNarrow ? '②相持' : '② 战略相持（枢纽）';
  const lbl3 = isNarrow ? '③反攻' : '③ 战略反攻';
  const hw1 = ctx.measureText(lbl1).width / 2;
  const hw2 = ctx.measureText(lbl2).width / 2;
  const hw3 = ctx.measureText(lbl3).width / 2;

  const cx1 = clamp((padL + x1) / 2, padL + hw1 + 3, padL + pw - hw1 - 3);
  const cx2 = clamp((x1 + x2) / 2, padL + hw2 + 3, padL + pw - hw2 - 3);
  const cx3 = clamp((x2 + padL + pw) / 2, padL + hw3 + 3, padL + pw - hw3 - 3);
  const overlap12 = cx1 + hw1 + 4 > cx2 - hw2;
  const overlap23 = cx2 + hw2 + 4 > cx3 - hw3;
  const y2 = overlap12 || overlap23 ? padT + 27 : padT + 14;

  ctx.fillStyle = pal.indigo;
  ctx.fillText(lbl1, cx1, padT + 14);
  ctx.fillStyle = pal.gold;
  ctx.fillText(lbl2, cx2, y2);
  ctx.fillStyle = pal.emerald;
  ctx.fillText(lbl3, cx3, padT + 14);

  // Axes
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + ph);
  ctx.lineTo(padL + pw, padT + ph);
  ctx.stroke();

  // Enemy curve
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const u = i / 80;
    const { enemy } = evalStrength(u);
    const x = padL + u * pw;
    const y = padT + ph - (enemy / 100) * ph;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = pal.indigo;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Our strength curve
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const u = i / 80;
    const { ours } = evalStrength(u);
    const x = padL + u * pw;
    const y = padT + ph - (ours / 100) * ph;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = pal.cinnabar;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Counterfactual linear extrapolations (亡国论 vs 速胜论)
  if (cf) {
    ctx.save();
    ctx.setLineDash([6, 4]);
    // 亡国论: linear decline from initial dip
    ctx.strokeStyle = pal.ink3;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL, padT + ph - 0.24 * ph);
    ctx.lineTo(padL + pw, padT + ph - 0.04 * ph);
    ctx.stroke();
    drawLabelPill(ctx, '亡国论线性外推', padL + pw - 6, padT + ph - 14, pal.paperAlt, pal.ink2, 'right', isNarrow ? 10 : 11);

    // 速胜论: unrealistic steep jump
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL, padT + ph - 0.24 * ph);
    ctx.lineTo(padL + pw * 0.32, padT + ph - 0.92 * ph);
    ctx.stroke();
    const swiftW = measureLabelPill(ctx, '速胜论虚妄跃升', isNarrow ? 10 : 11);
    const swiftX = clamp(padL + pw * 0.34, padL + 4, padL + pw - swiftW - 4);
    drawLabelPill(ctx, '速胜论虚妄跃升', swiftX, padT + 38, pal.goldSoft, pal.gold, 'left', isNarrow ? 10 : 11);
    ctx.restore();
  }

  // Animated timeline cursor
  const curU = (t * 0.14) % 1;
  const curX = padL + curU * pw;
  const curVal = evalStrength(curU);
  ctx.save();
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(curX, padT + 22);
  ctx.lineTo(curX, padT + ph);
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(curX, padT + ph - (curVal.ours / 100) * ph, 5, 0, Math.PI * 2);
  ctx.fillStyle = pal.cinnabar;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(curX, padT + ph - (curVal.enemy / 100) * ph, 5, 0, Math.PI * 2);
  ctx.fillStyle = pal.indigo;
  ctx.fill();

  // Crossover badge
  const crossVal = evalStrength(t2);
  const crossY = padT + ph - (crossVal.ours / 100) * ph;
  ctx.beginPath();
  ctx.arc(x2, crossY, 6, 0, Math.PI * 2);
  ctx.fillStyle = pal.emerald;
  ctx.fill();
  ctx.strokeStyle = pal.paper;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '600 10.5px system-ui, sans-serif';
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'right';
  ctx.fillText('时间与战略纵深演化 →', padL + pw, padT + ph + 24);

  const endState = evalStrength(1);
  const initiative = clamp(Math.round(50 + (endState.ours - endState.enemy) * 0.8), 10, 99);
  const metrics = [
    { label: '相持切入点', value: `T=${Math.round(t1 * 100)}%`, tone: 'gold' },
    { label: '反攻临界期', value: `T=${Math.round(t2 * 100)}%`, tone: 'emerald' },
    { label: '终局主动权', value: `${initiative} 分`, tone: initiative >= 65 ? 'emerald' : 'accent' },
    { label: '推演范式', value: cf ? '机械静态外推（失真）' : '辩证消长动态均衡', tone: cf ? 'accent' : 'indigo' },
  ];
  return { metrics, summary: `相持 ${Math.round(t1 * 100)}% · 反攻 ${Math.round(t2 * 100)}%` };
}

/* ==================== 4. 统一战线与力量格局平衡推演 ==================== */
function drawUnitedFront(ctx, w, h, params, cf, t, pal) {
  const effTension = cf ? 98 : params.uniteStruggle;
  const effBalance = cf ? 10 : params.interestBalance;
  const effPrinciple = params.principleFirmness;

  // Sweet spot around tension=62: bell curve penalty for too-left (关门主义) or too-right (迁就投降)
  const tensionScore = Math.exp(-Math.pow((effTension - 62) / 26, 2));
  const middleLoyalty = clamp(
    Math.round(tensionScore * 55 + (effBalance / 100) * 35 + (effPrinciple / 100) * 14 - (cf ? 36 : 0)),
    6,
    97
  );
  const stubbornIsolation = clamp(
    Math.round(middleLoyalty * 0.65 + (effPrinciple / 100) * 32 - (effTension < 30 ? 25 : 0)),
    8,
    98
  );
  const coalitionForce = clamp(Math.round(middleLoyalty * 0.58 + stubbornIsolation * 0.42), 12, 99);

  // Three camp centers
  const prog = { x: w * 0.24, y: h * 0.56, r: 28 + (effPrinciple / 100) * 12 };
  const mid = { x: w * 0.54, y: h * 0.34, r: 26 + (middleLoyalty / 100) * 10 };
  const stub = { x: w * 0.80, y: h * 0.62, r: 28 - (stubbornIsolation / 100) * 10 };

  // Connecting relation lines
  ctx.save();
  ctx.strokeStyle = pal.emerald;
  ctx.lineWidth = Math.max(1.2, (middleLoyalty / 100) * 5);
  ctx.beginPath();
  ctx.moveTo(prog.x, prog.y);
  ctx.lineTo(mid.x, mid.y);
  ctx.stroke();

  ctx.strokeStyle = pal.indigo;
  ctx.lineWidth = Math.max(1, ((100 - middleLoyalty) / 100) * 4.2);
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(mid.x, mid.y);
  ctx.lineTo(stub.x, stub.y);
  ctx.stroke();
  ctx.restore();

  // Animated migrating particles representing intermediate forces
  const particleCount = 16;
  const pullToProg = middleLoyalty / 100;
  for (let i = 0; i < particleCount; i++) {
    const phase = ((t * 0.38 + i / particleCount) % 1);
    const goLeft = i / particleCount < pullToProg;
    const from = mid;
    const to = goLeft ? prog : stub;
    const px = from.x + (to.x - from.x) * phase + Math.sin(t * 2 + i) * 5;
    const py = from.y + (to.y - from.y) * phase + Math.cos(t * 2.2 + i) * 5;
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = goLeft ? pal.emerald : pal.cinnabar;
    ctx.fill();
  }

  // Camp circles
  const drawCamp = (node, fill, soft, title, sub) => {
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.r + 7 + Math.sin(t * 2.4) * 2, 0, Math.PI * 2);
    ctx.fillStyle = soft;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
    ctx.fillStyle = pal.paper;
    ctx.fill();
    ctx.strokeStyle = fill;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.font = '700 12px system-ui, "PingFang SC", sans-serif';
    ctx.fillStyle = fill;
    ctx.textAlign = 'center';
    ctx.fillText(title, node.x, node.y - 2);
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillStyle = pal.ink2;
    ctx.fillText(sub, node.x, node.y + 13);
  };

  drawCamp(prog, pal.cinnabar, pal.cinnabarSoft, '进步势力', `定力 ${effPrinciple}%`);
  drawCamp(mid, pal.gold, pal.goldSoft, '中间势力', `归心 ${middleLoyalty}%`);
  drawCamp(stub, pal.indigo, pal.indigoSoft, '顽固势力', `受制 ${stubbornIsolation}%`);

  // Resultant coalition power bar at bottom
  const barX = 36;
  const barW = w - 72;
  const barY = h - 30;
  ctx.fillStyle = pal.paperAlt;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(barX, barY, barW, 12, 6) : ctx.rect(barX, barY, barW, 12);
  ctx.fill();

  ctx.fillStyle = coalitionForce >= 65 ? pal.emerald : pal.cinnabar;
  ctx.beginPath();
  const fw = (coalitionForce / 100) * barW;
  ctx.roundRect ? ctx.roundRect(barX, barY, fw, 12, 6) : ctx.rect(barX, barY, fw, 12);
  ctx.fill();

  ctx.font = '600 11px system-ui, "PingFang SC", sans-serif';
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.fillText(`统一战线总合力：${coalitionForce} / 100`, barX, barY - 7);

  const diagnosis = cf
    ? '关门主义 · 自我孤立'
    : effTension > 82
      ? '左倾过激 · 中间派流失'
      : effTension < 34
        ? '右倾迁就 · 丧失主导'
        : '又联合又斗争 · 格局最优';

  drawLabelPill(ctx, diagnosis, w / 2, 22, coalitionForce >= 65 ? pal.emeraldSoft : pal.cinnabarSoft, coalitionForce >= 65 ? pal.emerald : pal.cinnabar, 'center');

  const metrics = [
    { label: '统一战线合力', value: `${coalitionForce} 分`, tone: coalitionForce >= 65 ? 'emerald' : 'accent' },
    { label: '中间势力归心', value: `${middleLoyalty}%`, tone: 'gold' },
    { label: '顽固派孤立度', value: `${stubbornIsolation}%`, tone: 'indigo' },
    { label: '策略诊断', value: diagnosis, tone: coalitionForce >= 65 ? 'emerald' : 'accent' },
  ];
  return { metrics, summary: `合力 ${coalitionForce} · ${diagnosis}` };
}

/* ==================== 5. 调查研究“解剖麻雀”信息熵收敛模型 ==================== */
function drawInvestigationSparrow(ctx, w, h, params, cf, t, pal) {
  const { sparrowDepth, sampleBreadth, grassrootsTrust } = params;
  const splitX = Math.round(w * 0.52);

  // Left: 6x6 grassroots lattice with 8 hidden structural cores
  const cols = 6;
  const rows = 5;
  const cellW = (splitX - 42) / cols;
  const cellH = (h - 76) / rows;
  const startX = 24;
  const startY = 42;

  const hiddenIndices = new Set([2, 7, 11, 14, 19, 22, 25, 28]);
  const sparrowTargets = new Set([7, 14, 22]); // 3 representative "sparrows"
  const revealProb = cf
    ? 0.18
    : clamp((sparrowDepth / 100) * 0.56 + (grassrootsTrust / 100) * 0.34 + (sampleBreadth / 100) * 0.18, 0.1, 0.98);
  const revealedCount = Math.round(hiddenIndices.size * revealProb);

  ctx.font = '600 11px system-ui, "PingFang SC", sans-serif';
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.fillText(cf ? '先入为主采样（确认偏误过滤）' : '基层单元与“解剖麻雀”穿透图', startX, 24);

  let hiddenSeen = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const cx = startX + c * cellW + cellW / 2;
      const cy = startY + r * cellH + cellH / 2;
      const isHidden = hiddenIndices.has(idx);
      const isSparrow = sparrowTargets.has(idx);

      let discovered = false;
      if (isHidden) {
        hiddenSeen += 1;
        discovered = hiddenSeen <= revealedCount;
      }

      // Breadth scan halo
      const inBreadth = idx / (rows * cols) <= sampleBreadth / 100;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(cellW, cellH) * 0.32, 0, Math.PI * 2);
      ctx.fillStyle = cf && !isHidden && idx % 3 === 0
        ? pal.goldSoft
        : discovered
          ? pal.cinnabarSoft
          : inBreadth
            ? pal.indigoSoft
            : pal.paperAlt;
      ctx.fill();
      ctx.strokeStyle = discovered ? pal.cinnabar : isSparrow ? pal.gold : pal.border;
      ctx.lineWidth = isSparrow ? 2 : 1.1;
      ctx.stroke();

      // Core dot
      ctx.beginPath();
      ctx.arc(cx, cy, discovered ? 4.2 : 2.6, 0, Math.PI * 2);
      ctx.fillStyle = discovered ? pal.cinnabar : inBreadth ? pal.indigo : pal.ink3;
      ctx.fill();

      // Sparrow deep dissection ripple
      if (isSparrow && !cf) {
        const rr = 6 + ((t * 16 + idx * 3) % 16) * (sparrowDepth / 100);
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.strokeStyle = pal.gold;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = clamp(1 - rr / 24, 0.1, 0.8);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }

  // Right: Information entropy & confidence interval decay
  const rx = splitX + 16;
  const rw = w - rx - 18;
  const ry = 42;
  const rh = h - 78;

  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.lineTo(rx, ry + rh);
  ctx.lineTo(rx + rw, ry + rh);
  ctx.stroke();

  ctx.font = '600 11px system-ui, "PingFang SC", sans-serif';
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.fillText('信息熵残余与决策置信收敛', rx, 24);

  // True value reference line
  const trueY = ry + rh * 0.38;
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = pal.emerald;
  ctx.beginPath();
  ctx.moveTo(rx, trueY);
  ctx.lineTo(rx + rw, trueY);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = pal.emerald;
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('客观实情基准', rx + rw - 2, trueY - 5);

  // Confidence band
  const upperPts = [];
  const lowerPts = [];
  const midPts = [];
  for (let i = 0; i <= 24; i++) {
    const f = i / 24;
    const x = rx + f * rw;
    const bias = cf ? 0.34 * rh * (0.4 + 0.6 * f) : 0.24 * rh * Math.exp(-f * (1.2 + (sparrowDepth / 100) * 2.5));
    const spread = cf
      ? 0.08 * rh * (1 - 0.5 * f) // falsely narrow!
      : 0.32 * rh * Math.exp(-f * (0.8 + (sparrowDepth / 100) * 1.8 + (grassrootsTrust / 100) * 1.2));
    const center = trueY + bias;
    midPts.push([x, center]);
    upperPts.push([x, clamp(center - spread, ry + 4, ry + rh - 4)]);
    lowerPts.push([x, clamp(center + spread, ry + 4, ry + rh - 4)]);
  }

  ctx.beginPath();
  upperPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  for (let i = lowerPts.length - 1; i >= 0; i--) ctx.lineTo(lowerPts[i][0], lowerPts[i][1]);
  ctx.closePath();
  ctx.fillStyle = cf ? pal.cinnabarSoft : pal.emeraldSoft;
  ctx.fill();

  ctx.beginPath();
  midPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.strokeStyle = cf ? pal.cinnabar : pal.emerald;
  ctx.lineWidth = 2.3;
  ctx.stroke();

  const revealPct = Math.round(revealProb * 100);
  const residualEntropy = cf ? 84 : clamp(Math.round(100 - revealPct * 0.88), 6, 92);
  const metrics = [
    { label: '隐情揭示率', value: `${revealPct}%`, tone: cf ? 'accent' : 'emerald' },
    { label: '信息熵残余', value: `${residualEntropy}%`, tone: residualEntropy < 30 ? 'emerald' : 'gold' },
    { label: '置信判断', value: cf ? '假精准 · 确认偏误' : `±${Math.max(4, Math.round(residualEntropy * 0.35))}% 可信收敛`, tone: cf ? 'accent' : 'indigo' },
    { label: '调研范式', value: cf ? '带答案下乡' : sparrowDepth >= sampleBreadth ? '解剖麻雀深访' : '广度普查偏浅', tone: cf ? 'accent' : 'gold' },
  ];
  return { metrics, summary: `隐情揭示 ${revealPct}% · 残余熵 ${residualEntropy}%` };
}

/* ==================== 6. 《论十大关系》多目标动态权衡模型 ==================== */
function drawTenRelationsPareto(ctx, w, h, params, cf, t, pal) {
  const heavy = cf ? 92 : params.heavyLightRatio;
  const coast = cf ? 22 : params.coastInlandSync;
  const local = cf ? 14 : params.centralLocalFlex;

  // 6 coupled axes from 《论十大关系》
  const heavyLightBalance = clamp(100 - Math.abs(heavy - 46) * 1.9, 12, 98);
  const lightAgriVitality = clamp(112 - heavy * 1.02, 10, 96);
  const coastInlandScore = clamp(coast * 0.92 + 8, 15, 98);
  const defenseEconScore = clamp(88 - Math.abs(heavy - 50) * 0.9 + local * 0.14, 18, 96);
  const centralLocalScore = clamp(100 - Math.abs(local - 68) * 1.45, 14, 98);
  const stateIndScore = clamp((lightAgriVitality * 0.55 + centralLocalScore * 0.45), 14, 98);

  const axes = [
    { label: '重工-轻农', val: heavyLightBalance },
    { label: '沿海-内地', val: coastInlandScore },
    { label: '经济-国防', val: defenseEconScore },
    { label: '中央-地方', val: centralLocalScore },
    { label: '三方兼顾', val: stateIndScore },
    { label: '轻农底座', val: lightAgriVitality },
  ];

  const vitalityIndex = Math.round(axes.reduce((acc, a) => acc + a.val, 0) / axes.length);

  // Left: 6-axis radar
  const rcx = w * 0.31;
  const rcy = h * 0.52;
  const radius = Math.min(w * 0.21, h * 0.36);

  [0.33, 0.66, 1.0].forEach((frac, ringIdx) => {
    ctx.beginPath();
    axes.forEach((_, i) => {
      const ang = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
      const px = rcx + Math.cos(ang) * radius * frac;
      const py = rcy + Math.sin(ang) * radius * frac;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = ringIdx === 1 ? pal.gold : pal.border;
    ctx.lineWidth = ringIdx === 1 ? 1.2 : 1;
    if (ringIdx === 1) ctx.setLineDash([3, 3]);
    else ctx.setLineDash([]);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Axes spokes + labels
  ctx.font = '600 10px system-ui, "PingFang SC", sans-serif';
  axes.forEach((ax, i) => {
    const ang = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
    const ex = rcx + Math.cos(ang) * radius;
    const ey = rcy + Math.sin(ang) * radius;
    ctx.strokeStyle = pal.grid;
    ctx.beginPath();
    ctx.moveTo(rcx, rcy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    const lx = rcx + Math.cos(ang) * (radius + 17);
    const ly = rcy + Math.sin(ang) * (radius + 13);
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ax.label, lx, ly);
  });

  // Data polygon
  const pulse = 1 + Math.sin(t * 2.2) * 0.015;
  ctx.beginPath();
  axes.forEach((ax, i) => {
    const ang = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
    const r = radius * (ax.val / 100) * pulse;
    const px = rcx + Math.cos(ang) * r;
    const py = rcy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = cf ? pal.cinnabarSoft : pal.emeraldSoft;
  ctx.fill();
  ctx.strokeStyle = cf ? pal.cinnabar : pal.emerald;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Right: Pareto frontier (短期重工积累 X vs 长期系统活力 Y)
  const px0 = Math.round(w * 0.58);
  const pw = w - px0 - 22;
  const py0 = 42;
  const ph = h - 78;

  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(px0, py0);
  ctx.lineTo(px0, py0 + ph);
  ctx.lineTo(px0 + pw, py0 + ph);
  ctx.stroke();

  ctx.font = '600 11px system-ui, "PingFang SC", sans-serif';
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.fillText('多目标统筹帕累托前沿', px0, 24);

  // Concave frontier curve
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const x = px0 + u * pw;
    const fy = Math.sqrt(Math.max(0, 1 - Math.pow(u, 1.85)));
    const y = py0 + ph - (0.1 + 0.84 * fy) * ph;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Current operating point
  const opU = clamp(heavy / 100, 0.1, 0.94);
  const frontierY = 0.1 + 0.84 * Math.sqrt(Math.max(0, 1 - Math.pow(opU, 1.85)));
  const effGap = cf ? 0.38 : clamp(0.32 - (coast / 100) * 0.16 - (local / 100) * 0.14, 0.02, 0.34);
  const opYNorm = clamp(frontierY - effGap, 0.08, 0.94);
  const opX = px0 + opU * pw;
  const opY = py0 + ph - opYNorm * ph;

  ctx.beginPath();
  ctx.arc(opX, opY, 10 + Math.sin(t * 3.5) * 2, 0, Math.PI * 2);
  ctx.fillStyle = cf ? pal.cinnabarSoft : pal.emeraldSoft;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(opX, opY, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = cf ? pal.cinnabar : pal.emerald;
  ctx.fill();
  ctx.strokeStyle = pal.paper;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  drawLabelPill(ctx, cf ? '失衡塌陷点' : '当前运行点', clamp(opX, px0 + 42, px0 + pw - 42), opY - 16, cf ? pal.cinnabar : pal.emerald, '#FFFDF9', 'center');

  ctx.font = '500 10px system-ui, sans-serif';
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'right';
  ctx.fillText('短期积累倾斜 →', px0 + pw, py0 + ph + 18);

  const paretoCloseness = clamp(Math.round((1 - effGap / 0.45) * 100), 12, 99);
  const statusText = cf
    ? '单极冒进 · 瓶颈报警'
    : vitalityIndex >= 74
      ? '统筹兼顾 · 活力充沛'
      : '局部偏斜 · 可继续调优';

  const metrics = [
    { label: '整体发展活力', value: `${vitalityIndex} 分`, tone: vitalityIndex >= 74 ? 'emerald' : 'accent' },
    { label: '帕累托贴近度', value: `${paretoCloseness}%`, tone: 'gold' },
    { label: '轻农底座韧性', value: `${Math.round(lightAgriVitality)}%`, tone: lightAgriVitality >= 55 ? 'emerald' : 'accent' },
    { label: '系统状态', value: statusText, tone: cf ? 'accent' : 'indigo' },
  ];
  return { metrics, summary: `活力 ${vitalityIndex} 分 · 帕累托 ${paretoCloseness}%` };
}

/**
 * Mounts an interactive methodology Canvas 2D simulation lab inside `container`.
 * @param {HTMLElement} container
 * @param {string} labId
 * @param {object} options - { compact?, title?, badge?, counterfactual?, onCounterfactualChange?, onMetrics? }
 * @returns {{ cleanup: () => void, setCounterfactual: (bool: boolean) => void, reset: () => void }}
 */
export function mountLab(container, labId, options = {}) {
  if (!container) {
    return { cleanup() {}, setCounterfactual() {}, reset() {} };
  }
  ensureLabStyles();

  const resolved = resolveLabModel(labId);
  const modelId = resolved.model;
  const meta = resolved.meta;
  const defaults = { ...resolved.preset };
  const sliders = getSliderSpecs(modelId);

  const state = {
    params: { ...defaults },
    counterfactual: Boolean(options.counterfactual),
    time: 0,
    destroyed: false,
    rafId: null,
    lastTs: 0,
    lastMetricsKey: '',
  };

  const displayTitle = options.title || meta.title;
  const displayBadge = options.badge || meta.badge;

  container.innerHTML = `
    <div class="pf-lab-card" data-pf-lab="${escapeHtml(modelId)}">
      <div class="pf-lab-head">
        <strong class="pf-lab-title">${escapeHtml(displayTitle)}</strong>
        <span class="pf-lab-badge">${escapeHtml(displayBadge)}</span>
      </div>
      <div class="pf-lab-stage${options.compact ? ' is-compact' : ''}">
        <canvas class="pf-lab-canvas" aria-label="${escapeHtml(displayTitle)}交互式方法论仿真画布"></canvas>
        <span class="pf-lab-cf-pill" data-pf-cf-pill ${state.counterfactual ? '' : 'hidden'}>${escapeHtml(meta.counterfactualLabel)}</span>
      </div>
      <div class="pf-lab-controls" data-pf-controls>
        ${sliders
          .map(
            (s) => `
          <div class="pf-lab-ctrl">
            <label for="pf-sl-${escapeHtml(modelId)}-${escapeHtml(s.key)}">${escapeHtml(s.label)}</label>
            <input
              id="pf-sl-${escapeHtml(modelId)}-${escapeHtml(s.key)}"
              type="range"
              min="${s.min}"
              max="${s.max}"
              step="${s.step}"
              value="${state.params[s.key]}"
              data-pf-param="${escapeHtml(s.key)}"
            />
            <span class="pf-lab-val" data-pf-val="${escapeHtml(s.key)}">${escapeHtml(s.fmt(state.params[s.key]))}</span>
          </div>
        `
          )
          .join('')}
      </div>
      <div class="pf-lab-actions">
        <button type="button" class="pf-lab-cf-btn${state.counterfactual ? ' is-active' : ''}" data-pf-cf-toggle aria-pressed="${state.counterfactual ? 'true' : 'false'}">
          <span>⚡</span>
          <span>${escapeHtml(meta.counterfactualLabel)}</span>
        </button>
        <button type="button" class="pf-lab-reset-btn" data-pf-reset>↺ 恢复默认参数</button>
      </div>
      <div class="pf-lab-footer">
        <div class="pf-lab-metrics" data-pf-metrics></div>
        <div class="pf-lab-hint" data-pf-hint>${escapeHtml(state.counterfactual ? meta.counterfactualDesc : meta.hint)}</div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('.pf-lab-canvas');
  const metricsEl = container.querySelector('[data-pf-metrics]');
  const hintEl = container.querySelector('[data-pf-hint]');
  const cfPill = container.querySelector('[data-pf-cf-pill]');
  const cfBtn = container.querySelector('[data-pf-cf-toggle]');
  const resetBtn = container.querySelector('[data-pf-reset]');

  const drawModel = (ctx, w, h, pal) => {
    switch (modelId) {
      case 'contradiction_phase':
        return drawContradictionPhase(ctx, w, h, state.params, state.counterfactual, state.time, pal);
      case 'practice_spiral':
        return drawPracticeSpiral(ctx, w, h, state.params, state.counterfactual, state.time, pal);
      case 'protracted_war':
        return drawProtractedWar(ctx, w, h, state.params, state.counterfactual, state.time, pal);
      case 'united_front':
        return drawUnitedFront(ctx, w, h, state.params, state.counterfactual, state.time, pal);
      case 'investigation_sparrow':
        return drawInvestigationSparrow(ctx, w, h, state.params, state.counterfactual, state.time, pal);
      case 'ten_relations_pareto':
      default:
        return drawTenRelationsPareto(ctx, w, h, state.params, state.counterfactual, state.time, pal);
    }
  };

  function renderFrame() {
    if (state.destroyed || !canvas) return;
    const pal = readPalette();
    const { ctx, w, h } = setupCanvas(canvas);
    drawRicePaperBg(ctx, w, h, pal);
    const res = drawModel(ctx, w, h, pal);

    if (res && Array.isArray(res.metrics) && metricsEl) {
      const mKey = res.metrics.map((m) => `${m.label}:${m.value}`).join('|');
      if (mKey !== state.lastMetricsKey) {
        state.lastMetricsKey = mKey;
        metricsEl.innerHTML = res.metrics
          .map(
            (m) =>
              `<span class="pf-lab-metric pf-lab-metric--${escapeHtml(m.tone || 'accent')}">${escapeHtml(m.label)}<strong>${escapeHtml(m.value)}</strong></span>`
          )
          .join('');
        if (typeof options.onMetrics === 'function') {
          try {
            options.onMetrics(res);
          } catch {
            // ignore consumer callback error
          }
        }
      }
    }
  }

  function syncCfUi() {
    if (cfBtn) {
      cfBtn.classList.toggle('is-active', state.counterfactual);
      cfBtn.setAttribute('aria-pressed', state.counterfactual ? 'true' : 'false');
    }
    if (cfPill) {
      cfPill.hidden = !state.counterfactual;
    }
    if (hintEl) {
      hintEl.textContent = state.counterfactual ? meta.counterfactualDesc : meta.hint;
    }
  }

  function setCounterfactual(flag) {
    state.counterfactual = Boolean(flag);
    syncCfUi();
    renderFrame();
    if (typeof options.onCounterfactualChange === 'function') {
      try {
        options.onCounterfactualChange(state.counterfactual);
      } catch {
        // ignore
      }
    }
  }

  function reset() {
    state.params = { ...defaults };
    state.counterfactual = false;
    state.time = 0;
    sliders.forEach((s) => {
      const inp = container.querySelector(`[data-pf-param="${s.key}"]`);
      const valEl = container.querySelector(`[data-pf-val="${s.key}"]`);
      if (inp) inp.value = String(state.params[s.key]);
      if (valEl) valEl.textContent = s.fmt(state.params[s.key]);
    });
    syncCfUi();
    renderFrame();
  }

  // Bind controls
  const onInput = (e) => {
    const inp = e.target.closest('[data-pf-param]');
    if (!inp) return;
    const key = inp.dataset.pfParam;
    const spec = sliders.find((s) => s.key === key);
    if (!spec) return;
    const num = Number(inp.value);
    if (!Number.isFinite(num)) return;
    state.params[key] = num;
    const valEl = container.querySelector(`[data-pf-val="${key}"]`);
    if (valEl) valEl.textContent = spec.fmt(num);
    renderFrame();
  };
  container.addEventListener('input', onInput);

  const onCfClick = () => setCounterfactual(!state.counterfactual);
  if (cfBtn) cfBtn.addEventListener('click', onCfClick);
  if (resetBtn) resetBtn.addEventListener('click', reset);

  // Theme & resize observers
  const onThemeChange = () => renderFrame();
  if (typeof window !== 'undefined') {
    window.addEventListener('praxisforge:themechange', onThemeChange);
  }
  let mo = null;
  if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && document.documentElement) {
    mo = new MutationObserver(() => renderFrame());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  }
  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => renderFrame());
    ro.observe(container);
  }

  // Animation loop (respects prefers-reduced-motion)
  const reduceMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  renderFrame();

  if (!reduceMotion && typeof requestAnimationFrame === 'function') {
    const tick = (ts) => {
      if (state.destroyed) return;
      if (!state.lastTs) state.lastTs = ts;
      const dt = Math.min(0.08, (ts - state.lastTs) / 1000);
      state.lastTs = ts;
      state.time += dt;
      renderFrame();
      state.rafId = requestAnimationFrame(tick);
    };
    state.rafId = requestAnimationFrame(tick);
  }

  function cleanup() {
    state.destroyed = true;
    if (state.rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    container.removeEventListener('input', onInput);
    if (cfBtn) cfBtn.removeEventListener('click', onCfClick);
    if (resetBtn) resetBtn.removeEventListener('click', reset);
    if (typeof window !== 'undefined') {
      window.removeEventListener('praxisforge:themechange', onThemeChange);
    }
    if (mo) {
      try { mo.disconnect(); } catch {}
    }
    if (ro) {
      try { ro.disconnect(); } catch {}
    }
  }

  return { cleanup, setCounterfactual, reset };
}
