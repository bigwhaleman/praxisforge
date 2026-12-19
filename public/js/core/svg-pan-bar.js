// 求是天枢 · PraxisForge — 统一 SVG 横向滑块与全景适应控制器
// 为《毛选》知识星图提供显式可拖滑块、左右微调、全景适应与桌面鼠标拖拽平移

export function attachSvgPanBar(scrollEl, opts = {}) {
  if (!scrollEl || !(scrollEl instanceof HTMLElement)) {
    return () => {};
  }

  const {
    initialScrollLeft = 0,
    initialFit = false,
    onStateChange = null,
    sliderAriaLabel = '横向拖动浏览完整《毛选》星图',
    fitLabel = '全景适应',
    expandLabel = '清晰展开',
  } = opts;

  let shell = scrollEl.closest('.af-pan-shell');
  if (!shell) {
    shell = document.createElement('div');
    shell.className = 'af-pan-shell';
    if (scrollEl.parentNode) {
      scrollEl.parentNode.insertBefore(shell, scrollEl);
      shell.appendChild(scrollEl);
    }
  }

  shell.querySelectorAll(':scope > .af-pan-bar').forEach((el) => el.remove());

  const bar = document.createElement('div');
  bar.className = 'af-pan-bar';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', '星图横向导航控制条');
  bar.innerHTML = `
    <button type="button" class="af-pan-btn" data-pan-dir="-1" aria-label="向左平移" title="向左平移">‹</button>
    <input type="range" class="af-pan-slider" min="0" max="1000" step="1" value="0" aria-label="${sliderAriaLabel.replace(/"/g, '&quot;')}" />
    <button type="button" class="af-pan-btn" data-pan-dir="1" aria-label="向右平移" title="向右平移">›</button>
    <span class="af-pan-pct tabular-nums" aria-hidden="true">0%</span>
    <button type="button" class="af-pan-fit-btn" aria-pressed="false">${fitLabel}</button>
  `;
  shell.appendChild(bar);

  const btnLeft = bar.querySelector('[data-pan-dir="-1"]');
  const btnRight = bar.querySelector('[data-pan-dir="1"]');
  const slider = bar.querySelector('.af-pan-slider');
  const pctEl = bar.querySelector('.af-pan-pct');
  const fitBtn = bar.querySelector('.af-pan-fit-btn');

  let isFit = Boolean(initialFit);
  let savedScrollLeft = Math.max(0, Number(initialScrollLeft) || 0);
  let rafId = 0;
  let initRafId = 0;
  let disposed = false;

  let isDragging = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartScrollLeft = 0;
  let suppressNextClick = false;

  function getMaxScroll() {
    return Math.max(0, scrollEl.scrollWidth - scrollEl.clientWidth);
  }

  function emitState() {
    if (typeof onStateChange === 'function') {
      onStateChange({
        scrollLeft: isFit ? savedScrollLeft : scrollEl.scrollLeft,
        isFit,
      });
    }
  }

  function applyFitClass() {
    scrollEl.classList.toggle('is-fit', isFit);
    fitBtn.setAttribute('aria-pressed', isFit ? 'true' : 'false');
    fitBtn.classList.toggle('is-active', isFit);
    fitBtn.textContent = isFit ? expandLabel : fitLabel;
  }

  function syncUi() {
    if (disposed) return;
    const maxScroll = getMaxScroll();
    const canPan = !isFit && maxScroll > 4;
    const shouldShowBar = canPan || isFit;

    bar.hidden = !shouldShowBar;
    shell.classList.toggle('can-pan', canPan);

    if (!canPan) {
      shell.classList.remove('has-scroll-left', 'has-scroll-right');
      slider.disabled = true;
      btnLeft.disabled = true;
      btnRight.disabled = true;
      slider.value = '0';
      pctEl.textContent = isFit ? '全景' : '0%';
      return;
    }

    const cur = Math.max(0, Math.min(scrollEl.scrollLeft, maxScroll));
    const ratio = maxScroll > 0 ? cur / maxScroll : 0;
    slider.disabled = false;
    slider.value = String(Math.round(ratio * 1000));
    pctEl.textContent = `${Math.round(ratio * 100)}%`;

    const hasLeft = cur > 4;
    const hasRight = cur < maxScroll - 4;
    shell.classList.toggle('has-scroll-left', hasLeft);
    shell.classList.toggle('has-scroll-right', hasRight);
    btnLeft.disabled = !hasLeft;
    btnRight.disabled = !hasRight;
  }

  function scheduleSync(notify = false) {
    if (disposed || rafId) return;
    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      if (disposed) return;
      if (!isFit) savedScrollLeft = scrollEl.scrollLeft;
      syncUi();
      if (notify) emitState();
    });
  }

  function restoreScrollPosition() {
    if (disposed || isFit) return;
    const maxScroll = getMaxScroll();
    if (maxScroll > 0 && savedScrollLeft > 0) {
      scrollEl.scrollLeft = Math.min(savedScrollLeft, maxScroll);
    }
  }

  function onScroll() {
    if (isFit) return;
    savedScrollLeft = scrollEl.scrollLeft;
    scheduleSync(true);
  }

  function onSliderInput() {
    if (isFit) return;
    const maxScroll = getMaxScroll();
    const val = Number(slider.value) || 0;
    scrollEl.scrollLeft = (val / 1000) * maxScroll;
    savedScrollLeft = scrollEl.scrollLeft;
    syncUi();
    emitState();
  }

  function onNudgeClick(dir) {
    if (isFit) return;
    const maxScroll = getMaxScroll();
    if (maxScroll <= 4) return;
    const step = Math.max(120, Math.round(scrollEl.clientWidth * 0.38));
    const target = Math.max(0, Math.min(maxScroll, scrollEl.scrollLeft + dir * step));
    savedScrollLeft = target;
    if (typeof scrollEl.scrollTo === 'function') {
      scrollEl.scrollTo({ left: target, behavior: 'smooth' });
    } else {
      scrollEl.scrollLeft = target;
    }
    scheduleSync(true);
  }

  const onBtnLeftClick = () => onNudgeClick(-1);
  const onBtnRightClick = () => onNudgeClick(1);

  function onFitClick() {
    if (!isFit) {
      savedScrollLeft = scrollEl.scrollLeft;
      isFit = true;
      applyFitClass();
      syncUi();
      emitState();
    } else {
      isFit = false;
      applyFitClass();
      restoreScrollPosition();
      syncUi();
      emitState();
      window.requestAnimationFrame(() => {
        if (disposed || isFit) return;
        restoreScrollPosition();
        syncUi();
      });
    }
  }

  function onMouseDown(e) {
    if (e.button !== 0 || isFit || getMaxScroll() <= 4) return;
    isDragging = true;
    dragMoved = false;
    suppressNextClick = false;
    dragStartX = e.clientX;
    dragStartScrollLeft = scrollEl.scrollLeft;
  }

  function onMouseMove(e) {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    if (!dragMoved && Math.abs(dx) > 6) {
      dragMoved = true;
      scrollEl.classList.add('is-dragging');
    }
    if (dragMoved) {
      e.preventDefault();
      scrollEl.scrollLeft = dragStartScrollLeft - dx;
      savedScrollLeft = scrollEl.scrollLeft;
      scheduleSync(true);
    }
  }

  function onMouseUp() {
    if (!isDragging) return;
    isDragging = false;
    scrollEl.classList.remove('is-dragging');
    if (dragMoved) {
      suppressNextClick = true;
      window.setTimeout(() => {
        suppressNextClick = false;
      }, 60);
    }
    dragMoved = false;
  }

  function onCaptureClick(e) {
    if (suppressNextClick) {
      suppressNextClick = false;
      e.preventDefault();
      e.stopPropagation();
    }
  }

  const onWindowResize = () => scheduleSync(false);

  scrollEl.addEventListener('scroll', onScroll, { passive: true });
  scrollEl.addEventListener('mousedown', onMouseDown);
  scrollEl.addEventListener('click', onCaptureClick, true);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('resize', onWindowResize, { passive: true });
  slider.addEventListener('input', onSliderInput);
  btnLeft.addEventListener('click', onBtnLeftClick);
  btnRight.addEventListener('click', onBtnRightClick);
  fitBtn.addEventListener('click', onFitClick);

  let resizeObserver = null;
  if (typeof window.ResizeObserver === 'function') {
    resizeObserver = new window.ResizeObserver(() => scheduleSync(false));
    resizeObserver.observe(scrollEl);
    if (scrollEl.firstElementChild) resizeObserver.observe(scrollEl.firstElementChild);
  }

  applyFitClass();
  restoreScrollPosition();
  syncUi();

  initRafId = window.requestAnimationFrame(() => {
    initRafId = 0;
    if (disposed) return;
    restoreScrollPosition();
    syncUi();
  });

  return function cleanup() {
    if (disposed) return;
    disposed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    if (initRafId) window.cancelAnimationFrame(initRafId);
    if (resizeObserver) {
      try {
        resizeObserver.disconnect();
      } catch {
        // ignore
      }
    }
    scrollEl.removeEventListener('scroll', onScroll);
    scrollEl.removeEventListener('mousedown', onMouseDown);
    scrollEl.removeEventListener('click', onCaptureClick, true);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('resize', onWindowResize);
    slider.removeEventListener('input', onSliderInput);
    btnLeft.removeEventListener('click', onBtnLeftClick);
    btnRight.removeEventListener('click', onBtnRightClick);
    fitBtn.removeEventListener('click', onFitClick);
    scrollEl.classList.remove('is-dragging');
  };
}
