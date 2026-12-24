// The scroll cue moves on by a number of screens, so it lands where the next scene has fully opened.
document.querySelectorAll('[data-cue]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    // The scenes add their length with the first scroll, so the page has to know before it moves.
    dispatchEvent(new Event('scroll'));
    requestAnimationFrame(() => scrollTo({ top: innerHeight * Number(el.dataset.cue), behavior: calm ? 'auto' : 'smooth' }));
  });
});
