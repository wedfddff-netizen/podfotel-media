// The scroll cue moves on by a number of screens, so it lands where the next scene has fully opened, to the next section,
// to the next city ("world") or straight to a place on the page ("#name").
document.querySelectorAll('[data-cue]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let to = el.dataset.cue;
    const world = to === 'world' && el.closest('s-pf-worlds');
    if (world && !calm) { world.go(Math.min(world.active + 1, world.last + 1)); return; }
    if (world) to = el.getAttribute('href');
    // The scenes add their length with the first scroll, so the page has to know before it moves.
    dispatchEvent(new Event('scroll'));
    requestAnimationFrame(() => {
      if (to[0] === '#') { scrollTo({ top: document.querySelector(to).getBoundingClientRect().top + scrollY, behavior: 'instant' }); return; }
      const top = to === 'next' ? el.closest('section').getBoundingClientRect().bottom + scrollY + 1 : innerHeight * Number(to);
      scrollTo({ top, behavior: calm ? 'auto' : 'smooth' });
    });
  });
});
