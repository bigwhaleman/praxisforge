// 求是天枢 · PraxisForge — 开放式方法论思维实验沙盒宿主 (V2.4: 去门禁、去押注判分、零评测写入)
// 挂载 js/labs/praxis-labs.js 中的 HERO_SANDBOX_MODES 与 mountLab，附加可选启发问题与反事实推演

import { HERO_SANDBOX_MODES, mountLab } from './labs/praxis-labs.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const FALLBACK_MODES = [
  { id: 'contradiction_phase', label: '矛盾主次转化', desc: '调节力量对比与转化条件，直观观察主次矛盾相变跃迁。' },
  { id: 'practice_spiral', label: '实践认识螺旋', desc: '对比实践调研迭代与脱离实践空谈的误差收敛轨迹。' },
  { id: 'protracted_war', label: '持久战三阶段', desc: '推演防御、相持、反攻三阶段敌我力量消长曲线。' },
];

const HERO_EXPERIMENTS = {
  contradiction_phase: {
    topicId: 'mx-contradiction',
    pillarId: 'pillar-philosophy',
    prompt: '启发问题：当次要矛盾方面在特定条件下急剧上升，但决策仍按旧主线平均用力时，局势通常会如何演化？',
    options: [
      { id: 'stable', label: '保持稳态缓慢演化' },
      { id: 'flip', label: '触发主次翻转与重心失控' },
      { id: 'vanish', label: '矛盾自然消解' },
    ],
    refId: 'flip',
    explain: '《矛盾论》指出：矛盾的主要方面与次要方面在一定条件下相互转化；留心转化拐点，才能及时调整工作重心。',
  },
  practice_spiral: {
    topicId: 'mx-practice',
    pillarId: 'pillar-philosophy',
    prompt: '启发问题：若关闭「实践调研反馈」只靠书本演绎，认知误差会呈现怎样的轨迹？',
    options: [
      { id: 'converge', label: '照样单调收敛至真值' },
      { id: 'drift', label: '逐步滑向教条漂移与系统偏差' },
      { id: 'zero', label: '误差直接归零' },
    ],
    refId: 'drift',
    explain: '《实践论》强调「实践、认识、再实践、再认识」循环往复；缺少实践检验，纯理性推演容易与现实渐行渐远。',
  },
  protracted_war: {
    topicId: 'mx-protracted-war',
    pillarId: 'pillar-strategy',
    prompt: '启发问题：敌强我弱格局下，战略相持阶段能否转向反攻的核心变量是什么？',
    options: [
      { id: 'gamble', label: '初期孤注一掷决战（速胜论）' },
      { id: 'mobilize', label: '持久消耗叠加民众动员与条件积累' },
      { id: 'wait', label: '被动等待外部转机' },
    ],
    refId: 'mobilize',
    explain: '《论持久战》辨析了亡国论与速胜论：在相持阶段积小胜为大胜、逐步改变敌我力量与人心对比，才会迎来转折。',
  },
};

export function mountHeroSandbox(containerEl, { onJumpTopic = null } = {}) {
  if (!containerEl) return () => {};

  const modes = Array.isArray(HERO_SANDBOX_MODES) && HERO_SANDBOX_MODES.length > 0
    ? HERO_SANDBOX_MODES
    : FALLBACK_MODES;

  let activeId = modes[0].id;
  let activeHandle = null;
  let cfOn = false;
  const expState = {}; // { [modeId]: { picked: string|null, showExplain: boolean } }

  containerEl.innerHTML = `
    <div class="af-sb-card">
      <div class="af-sb-head">
        <div class="af-sb-tabs" role="tablist" aria-label="方法论思维实验切换">
          ${modes
            .map(
              (m, idx) => `
            <button type="button" class="af-sb-tab${idx === 0 ? ' is-active' : ''}" data-hero-mode="${escapeHtml(m.id)}" role="tab" aria-selected="${idx === 0}">
              ${escapeHtml(m.label)}
            </button>
          `
            )
            .join('')}
        </div>
        <span class="af-sb-badge">互动思维实验</span>
      </div>

      <div class="af-sb-stage" data-hero-lab-host></div>

      <div class="af-sb-footer">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span class="af-sb-hint" data-hero-mode-desc style="margin:0;"></span>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" class="af-sb-btn" data-hero-cf-btn>○ 反事实推演</button>
            <button type="button" class="af-sb-btn" data-hero-jump-btn>读原篇 →</button>
          </div>
        </div>
        <div data-hero-bet-slot style="padding-top:8px;border-top:1px dashed var(--af-border-strong);display:flex;flex-direction:column;gap:6px;"></div>
      </div>
    </div>
  `;

  const labHost = containerEl.querySelector('[data-hero-lab-host]');
  const descEl = containerEl.querySelector('[data-hero-mode-desc]');
  const cfBtn = containerEl.querySelector('[data-hero-cf-btn]');
  const betSlot = containerEl.querySelector('[data-hero-bet-slot]');
  const tabBtns = Array.from(containerEl.querySelectorAll('[data-hero-mode]'));

  function cleanupActiveLab() {
    if (activeHandle) {
      try {
        if (typeof activeHandle.cleanup === 'function') activeHandle.cleanup();
        else if (typeof activeHandle === 'function') activeHandle();
      } catch {
        // ignore
      }
      activeHandle = null;
    }
  }

  function renderGuideBar() {
    if (!betSlot) return;
    const spec = HERO_EXPERIMENTS[activeId] || HERO_EXPERIMENTS.contradiction_phase;
    const st = expState[activeId] || { picked: null, showExplain: false };
    const refOpt = spec.options.find((o) => o.id === spec.refId);

    betSlot.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11.5px;">
        <span style="font-weight:620;color:var(--af-ink);">${escapeHtml(spec.prompt)}</span>
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
          ${spec.options
            .map((opt) => {
              const active = st.picked === opt.id;
              const styleExtra = active
                ? 'border-color:var(--af-accent-border);background:var(--af-accent-soft);color:var(--af-accent);'
                : '';
              return `<button type="button" class="af-sb-btn" style="padding:3px 9px;font-size:11px;${styleExtra}" data-hero-bet-opt="${escapeHtml(opt.id)}">${escapeHtml(opt.label)}</button>`;
            })
            .join('')}
          <button type="button" class="af-sb-btn" style="padding:3px 9px;font-size:11px;" data-hero-toggle-explain>
            ${st.showExplain ? '收起解析' : '看原著解析'}
          </button>
        </div>
      </div>
      ${
        st.showExplain
          ? `<div style="font-size:11.5px;color:var(--af-ink-2);line-height:1.58;padding:7px 10px;border-radius:7px;background:var(--af-surface-2);border-left:2.5px solid var(--pf-gold);">
              <strong style="color:var(--af-ink);">原著思路对照${refOpt ? `（${escapeHtml(refOpt.label)}）` : ''}：</strong>${escapeHtml(spec.explain)}
            </div>`
          : ''
      }
    `;
  }

  function mountCurrentMode() {
    cleanupActiveLab();
    cfOn = false;
    if (cfBtn) {
      cfBtn.classList.remove('is-active');
      cfBtn.textContent = '○ 开启反事实推演';
    }
    const modeObj = modes.find((m) => m.id === activeId) || modes[0];
    if (descEl) descEl.textContent = modeObj?.desc || '';
    tabBtns.forEach((btn) => {
      const act = btn.dataset.heroMode === activeId;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-selected', String(act));
    });

    if (labHost && typeof mountLab === 'function') {
      labHost.innerHTML = '';
      try {
        activeHandle = mountLab(labHost, activeId, { compact: true, isHero: true });
      } catch {
        labHost.innerHTML = `<div class="af-empty" style="margin:16px;">方法论沙盒初始化中…</div>`;
      }
    }
    renderGuideBar();
  }

  function handleClick(e) {
    const tab = e.target.closest('[data-hero-mode]');
    if (tab && tab.dataset.heroMode && tab.dataset.heroMode !== activeId) {
      activeId = tab.dataset.heroMode;
      mountCurrentMode();
      return;
    }

    if (e.target.closest('[data-hero-cf-btn]')) {
      cfOn = !cfOn;
      if (activeHandle && typeof activeHandle.setCounterfactual === 'function') {
        activeHandle.setCounterfactual(cfOn);
      }
      if (cfBtn) {
        cfBtn.classList.toggle('is-active', cfOn);
        cfBtn.textContent = cfOn ? '● 反事实推演已开启' : '○ 开启反事实推演';
      }
      return;
    }

    if (e.target.closest('[data-hero-jump-btn]')) {
      const spec = HERO_EXPERIMENTS[activeId] || HERO_EXPERIMENTS.contradiction_phase;
      if (typeof onJumpTopic === 'function') onJumpTopic(spec.topicId);
      else location.hash = `#curriculum/${spec.topicId}`;
      return;
    }

    if (e.target.closest('[data-hero-toggle-explain]')) {
      const prev = expState[activeId] || { picked: null, showExplain: false };
      expState[activeId] = { ...prev, showExplain: !prev.showExplain };
      renderGuideBar();
      return;
    }

    const betBtn = e.target.closest('[data-hero-bet-opt]');
    if (betBtn) {
      const optId = betBtn.dataset.heroBetOpt;
      expState[activeId] = { picked: optId, showExplain: true };
      renderGuideBar();
    }
  }

  containerEl.addEventListener('click', handleClick);
  mountCurrentMode();

  return () => {
    containerEl.removeEventListener('click', handleClick);
    cleanupActiveLab();
  };
}
