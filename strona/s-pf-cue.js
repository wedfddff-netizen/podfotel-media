// The scroll cue moves on by a number of screens, so it lands where the next scene has fully opened, or to the next section.
document.querySelectorAll('[data-cue]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    // The scenes add their length with the first scroll, so the page has to know before it moves.
    dispatchEvent(new Event('scroll'));
    requestAnimationFrame(() => {
      const top = el.dataset.cue === 'next' ? el.closest('section').getBoundingClientRect().bottom + scrollY + 1 : innerHeight * Number(el.dataset.cue);
      scrollTo({ top, behavior: calm ? 'auto' : 'smooth' });
    });
  });
});
