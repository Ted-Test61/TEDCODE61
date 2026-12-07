(() => {
  'use strict';
  const root = document.documentElement;
  const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wide = window.matchMedia('(min-width: 701px)');
  const toggle = document.getElementById('motion-control');
  const toggleText = document.getElementById('motion-control-text');
  const hero = document.querySelector('.launch-hero');
  const robot = document.querySelector('.launch-robot');
  const story = document.querySelector('.scroll-story');
  const steps = [...document.querySelectorAll('[data-story-step]')];
  const scenes = [...document.querySelectorAll('[data-scene]')];
  const dots = [...document.querySelectorAll('[data-story-dot]')];
  let preference = false;
  try { preference = localStorage.getItem('tedkod_reduce_motion') === '1'; } catch (_) { /* Optional preference storage. */ }
  let reduced = true, frame = 0, active = -1, dirty = true;
  let heroBounds = null, storyBounds = null, stepCenters = [];
  let heroPromoted = false, lastLift = '', lastTurn = '', reveal = null;
  const scrollTop = () => window.scrollY || window.pageYOffset || 0;
  const visible = (bounds, top, height) => bounds && bounds.bottom > top && bounds.top < top + height;
  const enabled = () => !reduced && wide.matches && !document.hidden;
  function measure() {
    const top = scrollTop();
    const bounds = element => {
      if (!element) return null;
      const box = element.getBoundingClientRect();
      return {top: box.top + top, bottom: box.bottom + top, height: box.height};
    };
    // Measure all geometry together, before any scene/style writes. Scroll frames
    // then use cached document coordinates instead of forcing layout repeatedly.
    heroBounds = bounds(hero);
    storyBounds = bounds(story);
    stepCenters = steps.map(step => { const box = bounds(step); return box.top + box.height / 2; });
    dirty = false;
  }
  function selectScene(index) {
    if (index === active) return;
    active = index;
    scenes.forEach((scene, i) => scene.classList.toggle('is-active', i === index));
    dots.forEach((dot, i) => dot.classList.toggle('is-active', i === index));
  }
  function paint() {
    frame = 0;
    if (!enabled()) return;
    if (dirty) measure();
    const top = scrollTop(), height = window.innerHeight;
    const heroVisible = Boolean(robot && visible(heroBounds, top, height));
    if (visible(storyBounds, top, height)) {
      const middle = top + height * .53;
      let next = 0, nearest = Infinity;
      stepCenters.forEach((center, i) => {
        const distance = Math.abs(center - middle);
        if (distance < nearest) { next = i; nearest = distance; }
      });
      selectScene(next);
    }
    if (heroVisible !== heroPromoted) {
      heroPromoted = heroVisible;
      hero?.classList.toggle('is-in-view', heroVisible);
    }
    if (heroVisible) {
      const progress = Math.min(1, Math.max(0, (top - heroBounds.top) / Math.max(1, heroBounds.height)));
      const lift = `${(progress * -55).toFixed(1)}px`, turn = `${(progress * -4).toFixed(2)}deg`;
      if (lift !== lastLift) { robot.style.setProperty('--hero-lift', lift); lastLift = lift; }
      if (turn !== lastTurn) { robot.style.setProperty('--hero-turn', turn); lastTurn = turn; }
    }
  }
  function schedule() {
    if (frame || !enabled()) return;
    const top = scrollTop(), height = window.innerHeight;
    // No animation-frame or geometry work while games, forms or the footer are in view.
    if (dirty || heroPromoted || visible(heroBounds, top, height) || visible(storyBounds, top, height)) frame = requestAnimationFrame(paint);
  }
  function invalidate() { dirty = true; schedule(); }
  function releaseHero() {
    hero?.classList.remove('is-in-view'); heroPromoted = false;
  }
  function cancelFrame() { if (frame) cancelAnimationFrame(frame); frame = 0; }
  function applyMotion() {
    reduced = preference || systemMotion.matches;
    root.dataset.motion = reduced ? 'reduced' : 'full';
    cancelFrame();
    if (toggle) {
      toggle.hidden = false;
      toggle.setAttribute('aria-pressed', String(reduced));
      toggle.disabled = systemMotion.matches;
      toggle.title = systemMotion.matches ? 'Cihazının hareketi azalt ayarı kullanılıyor.' : '';
    }
    if (toggleText) toggleText.textContent = reduced ? 'Hareket azaltıldı' : 'Hareketi azalt';
    if (reduced || !wide.matches) {
      document.querySelectorAll('.reveal-wait').forEach(el => el.classList.remove('reveal-wait'));
      reveal?.disconnect();
      releaseHero();
      robot?.style.removeProperty('--hero-lift');
      robot?.style.removeProperty('--hero-turn');
      lastLift = ''; lastTurn = '';
    }
    invalidate();
  }
  toggle?.addEventListener('click', () => {
    preference = !preference;
    try { localStorage.setItem('tedkod_reduce_motion', preference ? '1' : '0'); } catch (_) { /* Current visit still works. */ }
    applyMotion();
  });
  const onMediaChange = query => {
    if (query.addEventListener) query.addEventListener('change', applyMotion);
    else query.addListener?.(applyMotion);
  };
  onMediaChange(systemMotion); onMediaChange(wide);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', invalidate, { passive: true });
  window.addEventListener('load', invalidate, { once: true });
  window.addEventListener('pageshow', invalidate);
  window.addEventListener('pagehide', () => { cancelFrame(); releaseHero(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelFrame(); releaseHero(); }
    else invalidate();
  });
  if ('ResizeObserver' in window) {
    const layout = new ResizeObserver(invalidate);
    [hero, story, ...steps, document.querySelector('.site-header'), document.querySelector('.school-bar')].filter(Boolean).forEach(element => layout.observe(element));
  }
  document.fonts?.ready.then(invalidate).catch(() => {});
  applyMotion();
  if ('IntersectionObserver' in window && !reduced && wide.matches) {
    reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.remove('reveal-wait'); reveal.unobserve(entry.target); } });
    }, { threshold: .08, rootMargin: '0px 0px 20px 0px' });
    const candidates = [...document.querySelectorAll('.section-heading,.teaser-copy,.teaser-board,.team-copy,.idea-card,.join-banner')];
    const waiting = candidates.filter(el => el.getBoundingClientRect().top > window.innerHeight + 30);
    waiting.forEach(el => {
      // Already visible content never flashes or becomes hidden during startup.
      el.setAttribute('data-reveal', ''); el.classList.add('reveal-wait'); reveal.observe(el);
    });
  }
})();
