(() => {
  'use strict';
  const root = document.documentElement;
  const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wide = window.matchMedia('(min-width: 701px)');
  const toggle = document.getElementById('motion-control');
  const toggleText = document.getElementById('motion-control-text');
  const hero = document.querySelector('.launch-hero');
  const robot = document.querySelector('.launch-robot');
  const steps = [...document.querySelectorAll('[data-story-step]')];
  const scenes = [...document.querySelectorAll('[data-scene]')];
  const dots = [...document.querySelectorAll('[data-story-dot]')];
  let preference = false;
  try { preference = localStorage.getItem('tedkod_reduce_motion') === '1'; } catch (_) { /* Optional preference storage. */ }
  let reduced = true, frame = 0, active = -1;
  function selectScene(index) {
    if (index === active) return;
    active = index;
    scenes.forEach((scene, i) => scene.classList.toggle('is-active', i === index));
    dots.forEach((dot, i) => dot.classList.toggle('is-active', i === index));
  }
  function paint() {
    frame = 0;
    if (reduced || !wide.matches || document.hidden) return;
    const middle = window.innerHeight * .53;
    let next = 0, nearest = Infinity;
    steps.forEach((step, i) => {
      const box = step.getBoundingClientRect();
      const distance = Math.abs(box.top + box.height / 2 - middle);
      if (distance < nearest) { next = i; nearest = distance; }
    });
    selectScene(next);
    if (hero && robot) {
      const box = hero.getBoundingClientRect();
      if (box.bottom > 0 && box.top < innerHeight) {
        const progress = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height)));
        robot.style.setProperty('--hero-lift', `${(progress * -55).toFixed(1)}px`);
        robot.style.setProperty('--hero-turn', `${(progress * -4).toFixed(2)}deg`);
      }
    }
  }
  function schedule() { if (!frame && !reduced && wide.matches && !document.hidden) frame = requestAnimationFrame(paint); }
  function applyMotion() {
    reduced = preference || systemMotion.matches;
    root.dataset.motion = reduced ? 'reduced' : 'full';
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    if (toggle) {
      toggle.hidden = false;
      toggle.setAttribute('aria-pressed', String(reduced));
      toggle.disabled = systemMotion.matches;
      toggle.title = systemMotion.matches ? 'Cihazının hareketi azalt ayarı kullanılıyor.' : '';
    }
    if (toggleText) toggleText.textContent = reduced ? 'Hareket azaltıldı' : 'Hareketi azalt';
    if (reduced || !wide.matches) {
      document.querySelectorAll('.reveal-wait').forEach(el => el.classList.remove('reveal-wait'));
      robot?.style.removeProperty('--hero-lift');
      robot?.style.removeProperty('--hero-turn');
    }
    schedule();
  }
  toggle?.addEventListener('click', () => {
    preference = !preference;
    try { localStorage.setItem('tedkod_reduce_motion', preference ? '1' : '0'); } catch (_) { /* Current visit still works. */ }
    applyMotion();
  });
  systemMotion.addEventListener?.('change', applyMotion);
  wide.addEventListener?.('change', applyMotion);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && frame) { cancelAnimationFrame(frame); frame = 0; }
    else schedule();
  });
  applyMotion();
  if ('IntersectionObserver' in window && !reduced) {
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.remove('reveal-wait'); reveal.unobserve(entry.target); } });
    }, { threshold: .08, rootMargin: '0px 0px 20px 0px' });
    document.querySelectorAll('.section-heading,.teaser-copy,.teaser-board,.team-copy,.idea-card,.join-banner').forEach(el => {
      // Already visible content never flashes or becomes hidden during startup.
      if (el.getBoundingClientRect().top > innerHeight + 30) {
        el.setAttribute('data-reveal', ''); el.classList.add('reveal-wait'); reveal.observe(el);
      }
    });
  }
})();
