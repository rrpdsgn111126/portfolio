(() => {
  const gallery = document.getElementById('examples-stack');
  if (!gallery) return;

  const slides = [...gallery.querySelectorAll('.page-shot')];
  if (slides.length < 2) return;

  const mobile = window.matchMedia('(max-width: 767px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let active = -1;

  const update = () => {
    frame = 0;
    if (!mobile.matches) {
      gallery.style.removeProperty('--examples-active-height');
      gallery.removeAttribute('tabindex');
      gallery.removeAttribute('role');
      gallery.removeAttribute('aria-roledescription');
      gallery.removeAttribute('aria-label');
      active = -1;
      return;
    }

    gallery.tabIndex = 0;
    gallery.setAttribute('role', 'region');
    gallery.setAttribute('aria-roledescription', 'carousel');
    gallery.setAttribute('aria-label', 'Finam page examples, swipe or use arrow keys');

    const step = slides[1].offsetLeft - slides[0].offsetLeft;
    if (step <= 0) return;
    const next = Math.max(0, Math.min(slides.length - 1, Math.round(gallery.scrollLeft / step)));
    const padding = getComputedStyle(gallery);
    const height = slides[next].offsetHeight + parseFloat(padding.paddingTop) + parseFloat(padding.paddingBottom);
    if (!Number.isFinite(height) || height <= 0) return;
    gallery.style.setProperty('--examples-active-height', `${Math.ceil(height)}px`);
    active = next;
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  gallery.addEventListener('scroll', schedule, { passive: true });
  gallery.addEventListener('keydown', event => {
    if (!mobile.matches || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = active < 0 ? 0 : active;
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? slides.length - 1
      : Math.max(0, Math.min(slides.length - 1, index + (event.key === 'ArrowRight' ? 1 : -1)));
    gallery.scrollTo({
      left: slides[target].offsetLeft - slides[0].offsetLeft,
      behavior: reducedMotion.matches ? 'auto' : 'smooth'
    });
  });

  for (const slide of slides) slide.querySelector('img')?.addEventListener('load', schedule);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(schedule);
    for (const slide of slides) observer.observe(slide);
  }
  mobile.addEventListener?.('change', schedule);
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('pageshow', schedule);
  schedule();
})();
