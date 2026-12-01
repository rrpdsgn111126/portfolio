(() => {
  // Adapt Finam's separate text/image entrances to homepage card content.
  const cards=[...document.querySelectorAll('#home-work .home-project')];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(!cards.length||!('IntersectionObserver' in window)||motion.matches)return;
  const records=cards.map(card=>({
    card,
    texts:[...card.querySelectorAll('.home-project__copy h2,.home-project__copy p')]
      .filter(element=>!element.childElementCount&&element.textContent.trim())
      .map(element=>({element,source:element.textContent}))
  }));
  let observer=null,textObserver=null,mediaObserver=null,resizeTimer=0,initialized=false;
  const listening=new WeakSet();

  function restore(){
    observer?.disconnect();observer=null;
    textObserver?.disconnect();textObserver=null;
    mediaObserver?.disconnect();mediaObserver=null;
    document.documentElement.classList.remove('home-motion');
    for(const {card,texts} of records){
      card.classList.remove('is-visible');
      for(const {element,source} of texts){
        element.replaceChildren(document.createTextNode(source));
        element.classList.remove('text-reveal-ready','text-reveal-visible');
      }
      card.querySelectorAll('.home-project__shot').forEach(image=>image.classList.remove('home-shot-visible'));
      card.querySelector('.home-tags')?.classList.remove('home-tags-visible');
    }
    initialized=false;
  }

  function splitLines(item,orderStart){
    const {element,source}=item;
    const tokens=source.match(/\S+\s*|\s+/gu)||[source];
    const probes=tokens.map(token=>{
      const span=document.createElement('span');span.textContent=token;return span;
    });
    element.replaceChildren(...probes);
    const lines=[];let lastTop=null;
    for(let i=0;i<probes.length;i++){
      const rect=probes[i].getClientRects()[0];
      const top=rect?rect.top:lastTop;
      if(lastTop===null||(top!==null&&Math.abs(top-lastTop)>2)){lines.push('');lastTop=top;}
      lines[lines.length-1]+=tokens[i];
    }
    if(!lines.length){element.textContent=source;return -1;}
    const fragment=document.createDocumentFragment();
    lines.forEach((line,index)=>{
      const outer=document.createElement('span');outer.className='text-reveal-line';
      const inner=document.createElement('span');inner.className='text-reveal-line-inner';
      inner.style.setProperty('--reveal-order',orderStart+index);
      inner.textContent=line;outer.append(inner);fragment.append(outer);
    });
    element.replaceChildren(fragment);
    if(element.textContent!==source){element.textContent=source;return -1;}
    element.classList.add('text-reveal-ready');
    return lines.length;
  }

  function showImage(img){
    const finish=()=>img.classList.add('home-shot-visible');
    if(img.complete&&img.naturalWidth>0){finish();return;}
    if(listening.has(img))return;
    listening.add(img);
    img.addEventListener('load',finish,{once:true});
    img.addEventListener('error',finish,{once:true});
  }

  function reveal(card){
    if(card.classList.contains('is-visible'))return;
    card.classList.add('is-visible');
    observer?.unobserve(card);
  }

  function prepare(){
    if(motion.matches){restore();return;}
    observer?.disconnect();
    textObserver?.disconnect();
    mediaObserver?.disconnect();
    document.documentElement.classList.remove('home-motion');
    for(const {texts} of records){
      let order=0;
      for(const item of texts){
        const n=splitLines(item,order);
        if(n<0){restore();return;}
        order+=n+1;
      }
    }
    observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.isIntersecting&&entry.intersectionRatio>=0.18)reveal(entry.target);
      }
    },{threshold:[0,0.18]});
    // Finam observes each text block independently, rather than starting all
    // text when the top of a tall mobile project card first enters the viewport.
    textObserver=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting||entry.intersectionRatio<0.05)continue;
        entry.target.classList.add('text-reveal-visible');
        textObserver?.unobserve(entry.target);
      }
    },{rootMargin:'0px 0px -12% 0px',threshold:0.05});
    mediaObserver=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting||entry.intersectionRatio<0.18)continue;
        if(entry.target.matches('.home-project__shot'))showImage(entry.target);
        else if(entry.target.matches('.home-tags'))entry.target.classList.add('home-tags-visible');
        mediaObserver?.unobserve(entry.target);
      }
    },{threshold:[0,0.18]});
    document.documentElement.classList.add('home-motion');
    for(const {card,texts} of records){
      for(const {element} of texts){
        if(!element.classList.contains('text-reveal-visible'))textObserver.observe(element);
      }
      for(const image of card.querySelectorAll('.home-project__shot')){
        if(image.offsetWidth&&image.offsetHeight&&!image.classList.contains('home-shot-visible'))
          mediaObserver.observe(image);
      }
      const tags=card.querySelector('.home-tags');
      if(tags&&!tags.classList.contains('home-tags-visible'))mediaObserver.observe(tags);
    }
    const initiallyVisible=[];
    for(const {card} of records){
      if(card.classList.contains('is-visible'))continue;
      const rect=card.getBoundingClientRect();
      const visible=Math.max(0,Math.min(rect.bottom,innerHeight)-Math.max(rect.top,0));
      if(rect.height>0&&visible/rect.height>=0.18)initiallyVisible.push(card);
      else observer.observe(card);
    }
    // Establish the hidden first frame before starting Finam's transitions.
    if(initiallyVisible.length){
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(motion.matches)return;
        initiallyVisible.forEach(reveal);
      }));
    }
    initialized=true;
  }

  const recheck=()=>{
    if(motion.matches||!initialized)return;
    for(const {card} of records){
      if(card.classList.contains('is-visible'))continue;
      const rect=card.getBoundingClientRect();
      const visible=Math.max(0,Math.min(rect.bottom,innerHeight)-Math.max(rect.top,0));
      if(rect.height>0&&visible/rect.height>=0.18)reveal(card);
    }
  };
  addEventListener('resize',()=>{
    if(!initialized||motion.matches)return;
    clearTimeout(resizeTimer);resizeTimer=setTimeout(prepare,120);
  },{passive:true});
  addEventListener('pageshow',()=>requestAnimationFrame(recheck));
  addEventListener('load',()=>requestAnimationFrame(recheck),{once:true});
  const onMotion=()=>motion.matches?restore():prepare();
  if(motion.addEventListener)motion.addEventListener('change',onMotion);
  else motion.addListener?.(onMotion);
  (document.fonts?.ready||Promise.resolve()).then(prepare).catch(restore);
})();


/* Align the union of the two screenshots with the union of the heading,
   description and tags. Their absolute positioning makes container centering
   inaccurate, especially when text wraps at different viewport widths. */
(() => {
  const cards = [...document.querySelectorAll('.home-project')];
  if (!cards.length) return;
  const desktop = window.matchMedia('(min-width: 768px)');
  let queued = false;

  function alignImagePairs() {
    queued = false;
    for (const card of cards) {
      if (!desktop.matches) {
        card.style.removeProperty('--home-shot-center-offset');
        continue;
      }
      const copy = card.querySelector('.home-project__copy');
      const textParts = [...copy.querySelectorAll('h2, p, .home-tags')];
      const images = [...card.querySelectorAll('.home-project__shot')];
      if (!textParts.length || images.some(img => !img.offsetHeight)) continue;
      const textTop = copy.offsetTop + Math.min(...textParts.map(el => el.offsetTop));
      const textBottom = copy.offsetTop + Math.max(...textParts.map(el => el.offsetTop + el.offsetHeight));
      const imageTop = Math.min(...images.map(img => img.offsetTop));
      const imageBottom = Math.max(...images.map(img => img.offsetTop + img.offsetHeight));
      const offset = (textTop + textBottom - imageTop - imageBottom) / 2;
      card.style.setProperty('--home-shot-center-offset', `${offset.toFixed(2)}px`);
    }
  }

  const requestAlignment = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(alignImagePairs);
  };

  for (const card of cards) {
    for (const img of card.querySelectorAll('.home-project__shot')) {
      img.addEventListener('load', requestAlignment);
    }
  }
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(requestAlignment);
    for (const card of cards) {
      observer.observe(card.querySelector('.home-project__copy'));
      observer.observe(card.querySelector('.home-tags'));
      for (const img of card.querySelectorAll('.home-project__shot')) observer.observe(img);
    }
  }
  window.addEventListener('resize', requestAlignment, { passive: true });
  document.fonts?.ready.then(requestAlignment);
  requestAlignment();
})();
