(() => {
  'use strict';
  const slides = [...document.querySelectorAll('main .slide')];
  const stage = document.querySelector('main');
  const controls = document.querySelector('.deck-controls');
  if (!slides.length || !stage || !controls) return;
  const first = controls.querySelector('.deck-first');
  const prev = controls.querySelector('.deck-prev');
  const next = controls.querySelector('.deck-next');
  const count = controls.querySelector('.deck-count');
  const live = controls.querySelector('.deck-sr');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, busyUntil = 0, leavingTimer;
  let gestureUsed = false, wheelSum = 0, wheelTimer;
  let touch = null;
  const root = document.documentElement;
  document.addEventListener('pointerdown', () => root.classList.remove('deck-tab-focus'), true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Tab') root.classList.add('deck-tab-focus');
  }, true);
  const boundary = (slide, dir) => dir > 0
    ? slide.scrollTop + slide.clientHeight >= slide.scrollHeight - 2
    : slide.scrollTop <= 2;
  function update() {
    count.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
    controls.style.setProperty('--deck-progress', ((index + 1) / slides.length * 100) + '%');
    if (first) first.disabled = index === 0;
    prev.disabled = index === 0;
    next.disabled = index === slides.length - 1;
    live.textContent = 'Слайд ' + (index + 1) + ' из ' + slides.length + '. ' + slides[index].querySelector('h1,h2').textContent;
  }
  function go(target) {
    if (target < 0 || target >= slides.length || target === index || performance.now() < busyUntil) return false;
    root.classList.remove('deck-tab-focus');
    const old = slides[index], current = slides[target], dir = Math.sign(target-index);
    const focusedInside = old.contains(document.activeElement);
    const focusedControl = document.activeElement;
    clearTimeout(leavingTimer);
    slides.forEach(s => s.classList.remove('is-leaving'));
    current.style.setProperty('--slide-offset', (dir * 36) + 'px');
    current.scrollTop = 0;
    // Establish the offscreen starting position before changing opacity.
    current.getBoundingClientRect();
    old.style.setProperty('--slide-offset', (-dir * 36) + 'px');
    old.classList.add('is-leaving');
    old.classList.remove('is-current');
    old.inert = true;
    old.setAttribute('aria-hidden','true');
    current.inert = false;
    current.removeAttribute('aria-hidden');
    current.classList.add('is-current');
    index = target;
    busyUntil = performance.now() + (reduced.matches ? 0 : 450);
    update();
    if (focusedInside || ([first, prev, next].includes(focusedControl) && focusedControl.disabled)) {
      current.focus({preventScroll:true});
    }
    leavingTimer = setTimeout(() => old.classList.remove('is-leaving'), reduced.matches ? 0 : 450);
    return true;
  }
  slides.forEach((s,i) => {
    s.tabIndex = -1;
    s.inert = i !== 0;
    if (i) s.setAttribute('aria-hidden','true');
    else s.classList.add('is-current');
  });
  document.documentElement.classList.add('discovery-deck');
  controls.hidden = false;
  update();
  first?.addEventListener('click', () => go(0));
  prev.addEventListener('click', () => go(index - 1));
  next.addEventListener('click', () => go(index + 1));
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat) return;
    if (e.target.closest('input,textarea,select,[contenteditable]')) return;
    if (e.target.closest('.table-wrap') && ['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' '].includes(e.key)) return;
    if (e.key === ' ' && e.target.closest('button')) return;
    const keys = {ArrowDown:index+1,ArrowRight:index+1,PageDown:index+1,' ':index+1,ArrowUp:index-1,ArrowLeft:index-1,PageUp:index-1,Home:0,End:slides.length-1};
    if (!Object.prototype.hasOwnProperty.call(keys,e.key)) return;
    e.preventDefault();
    go(keys[e.key]);
  });
  stage.addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? slides[index].clientHeight : 1);
    const dir = Math.sign(dy), slide = slides[index];
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {gestureUsed=false;wheelSum=0;}, 180);
    if (performance.now() < busyUntil) {e.preventDefault();gestureUsed=true;return;}
    if (!boundary(slide,dir)) {gestureUsed=true;wheelSum=0;return;}
    e.preventDefault();
    if (gestureUsed) return;
    wheelSum += dy;
    if (Math.abs(wheelSum) >= 35) {gestureUsed=true;go(index+Math.sign(wheelSum));}
  },{passive:false});
  stage.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) {touch=null;return;}
    const t=e.touches[0], s=slides[index];
    touch={x:t.clientX,y:t.clientY,idx:index,top:boundary(s,-1),bottom:boundary(s,1),table:!!e.target.closest('.table-wrap')};
  },{passive:true});
  stage.addEventListener('touchcancel', () => {touch=null;},{passive:true});
  stage.addEventListener('touchend', e => {
    if (!touch || touch.idx !== index || !e.changedTouches.length) {touch=null;return;}
    const start=touch,t=e.changedTouches[0];touch=null;
    const dy=start.y-t.clientY, dx=start.x-t.clientX;
    if (Math.abs(dy) < 65 || Math.abs(dy) < Math.abs(dx)*1.3) return;
    if (start.table && Math.abs(dx)>25) return;
    if (dy>0 && start.bottom) go(index+1);
    else if(dy<0 && start.top) go(index-1);
  },{passive:true});
})();
