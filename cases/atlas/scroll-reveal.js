/* Atlas-specific selectors using the exact Finam reveal mechanics.
   The shared Finam controllers and approved Finam components remain unchanged. */
(() => {
  // Canonical Finam line reveal for matching Atlas sections. No media or layout mutation.
  // Never touch artwork, carousel slides, controls or layout sections.
  const selectors = [
    '#product-challenges > .atlas-narrow > .portfolio-section-title',
    '#challenges-grid .portfolio-info-card h3', '#challenges-grid .portfolio-info-card p',
    '#identity-copy h2', '#identity-copy p',
    '#money-copy h2', '#money-copy p',
    '#cards-copy h2', '#cards-copy p',
    '#affiliate-copy h2', '#affiliate-copy p',
    '#results-copy h2', '#results-copy p',
    '#results-grid .portfolio-info-card h3', '#results-grid .portfolio-info-card p'
  ];
  const texts = [...document.querySelectorAll(selectors.join(','))]
    .filter(element => element.childElementCount === 0 && element.textContent.trim())
    .map(element => ({element, source: element.textContent, shown: false}));
  if (!texts.length || !('IntersectionObserver' in window)) return;

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let observer = null;
  let resizeTimer = 0;
  let initialized = false;

  function restore() {
    observer?.disconnect();
    observer = null;
    document.documentElement.classList.remove('has-text-reveal');
    for (const {element, source} of texts) {
      element.replaceChildren(document.createTextNode(source));
      element.classList.remove('text-reveal-ready', 'text-reveal-visible');
    }
    initialized = false;
  }

  function splitByRenderedLines(item) {
    const {element, source} = item;
    element.replaceChildren();
    const tokens = source.match(/\S+\s*|\s+/gu) || [source];
    const probe = document.createDocumentFragment();
    const pieces = tokens.map(token => {
      const span = document.createElement('span');
      span.textContent = token;
      probe.append(span);
      return span;
    });
    element.append(probe);

    const lines = [];
    let lineTop = null;
    for (let index = 0; index < pieces.length; index++) {
      const rect = pieces[index].getClientRects()[0];
      const top = rect ? rect.top : lineTop;
      if (lineTop === null || (top !== null && Math.abs(top - lineTop) > 2)) {
        lines.push('');
        lineTop = top;
      }
      lines[lines.length - 1] += tokens[index];
    }

    const fragment = document.createDocumentFragment();
    lines.forEach((line, index) => {
      const clip = document.createElement('span');
      clip.className = 'text-reveal-line';
      const inner = document.createElement('span');
      inner.className = 'text-reveal-line-inner';
      inner.style.setProperty('--reveal-order', index);
      inner.textContent = line;
      clip.append(inner);
      fragment.append(clip);
    });
    element.replaceChildren(fragment);
    // Text must be byte-for-byte identical to the source, including spaces.
    if (element.textContent !== source) {
      element.replaceChildren(document.createTextNode(source));
      return false;
    }
    element.classList.add('text-reveal-ready');
    return true;
  }

  function prepare() {
    if (reduceMotion.matches) { restore(); return; }
    observer?.disconnect();
    document.documentElement.classList.remove('has-text-reveal');
    const prepared = [];
    for (const item of texts) {
      item.element.replaceChildren(document.createTextNode(item.source));
      if (splitByRenderedLines(item)) prepared.push(item);
    }

    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('text-reveal-visible');
        const item = texts.find(candidate => candidate.element === entry.target);
        if (item) item.shown = true;
        observer.unobserve(entry.target);
      }
    }, {rootMargin: '0px 0px -12% 0px', threshold: 0.05});

    for (const item of prepared) {
      // Never flash already-visible content back to hidden on first init / resize.
      const rect = item.element.getBoundingClientRect();
      if (item.shown || (rect.top < innerHeight * 0.72 && rect.bottom > 0)) {
        item.element.classList.add('text-reveal-visible');
        item.shown = true;
      } else {
        item.element.classList.remove('text-reveal-visible');
        observer.observe(item.element);
      }
    }
    document.documentElement.classList.add('has-text-reveal');
    initialized = true;
  }

  function onResize() {
    if (!initialized || reduceMotion.matches) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(prepare, 120);
  }
  window.addEventListener('resize', onResize, {passive:true});
  if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', prepare);
  else reduceMotion.addListener?.(prepare);
  // Wait until web fonts settle so line grouping matches the rendered line breaks.
  if (document.fonts?.ready) document.fonts.ready.then(prepare);
  else prepare();
})();

(() => {
  // Finam image entrance adapted to Atlas: only screens animate, not the panels.
  const standalone = [
    ...document.querySelectorAll('#hero-artboard .atlas-hero-tile'),
    ...document.querySelectorAll('#identity-media img, #money-media img, #cards-media img, #affiliate-media img')
  ];
  const records = standalone.map(surface => ({
    watch: surface,
    image: () => surface,
    prepared: null,
    done: false
  }));

  if (!records.length || !('IntersectionObserver' in window)) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;

  let observer;
  const clearPending = record => {
    record.prepared?.classList.remove('image-reveal-pending');
    record.prepared = null;
  };
  const reveal = record => {
    if (record.done) return;
    record.done = true;
    const image = record.image();
    clearPending(record);
    if (!motion.matches && image) image.classList.add('image-scroll-reveal');
    observer?.unobserve(record.watch);
  };

  try {
    const lookup = new Map(records.map(record => [record.watch, record]));
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.18) continue;
        const record = lookup.get(entry.target);
        if (record) reveal(record);
      }
    }, {threshold: [0, 0.18]});

    // Apply the hidden starting state only after the observer exists.
    // Inactive carousel slides never receive it, preserving crossfade navigation.
    for (const record of records) {
      const image = record.image();
      if (image) {
        record.prepared = image;
        image.classList.add('image-reveal-pending');
      }
      observer.observe(record.watch);
    }
  } catch (_) {
    observer?.disconnect();
    records.forEach(clearPending); // Fail open if observer setup fails.
    return;
  }

  // Restore-to-scroll and bfcache can position images inside the viewport on load.
  const revealVisible = () => {
    if (motion.matches) return;
    for (const record of records) {
      if (record.done) continue;
      const rect = record.watch.getBoundingClientRect();
      if (!rect.height || !rect.width) continue;
      const visibleHeight = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
      if (visibleHeight / rect.height >= 0.18) reveal(record);
    }
  };
  window.addEventListener('pageshow', () => requestAnimationFrame(revealVisible));
  window.addEventListener('load', () => requestAnimationFrame(revealVisible), {once: true});

  const onPreferenceChange = () => {
    if (!motion.matches) return;
    observer?.disconnect();
    for (const record of records) {
      clearPending(record);
      record.image()?.classList.remove('image-scroll-reveal');
    }
  };
  if (motion.addEventListener) motion.addEventListener('change', onPreferenceChange);
  else motion.addListener?.(onPreferenceChange);
})();
