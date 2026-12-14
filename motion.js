/* Motion layer for every page: page morphs, split-word headings, scroll reveals, parallax, progress bar,
   magnetic buttons and the add-to-bag flight. Nothing runs when the visitor prefers reduced motion. */
(()=>{
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const root=document.documentElement;root.classList.add('motion');
 /* A skipped transition (fast clicks, redirects) is fine; keep it out of the console. */
 ['pagereveal','pageswap'].forEach(t=>addEventListener(t,e=>{const vt=e.viewTransition;if(vt){vt.ready.catch(()=>{});vt.finished.catch(()=>{});vt.updateCallbackDone?.catch(()=>{});}}));

 /* Product image morphs from the clicked card into the product page (cross-document View Transitions). */
 const productHref=el=>el.closest('a[href^="product.html"]')||el.closest('[data-detail]');
 document.addEventListener('click',e=>{
  const link=productHref(e.target);if(!link||e.target.closest('[data-wishlist],[data-wish]'))return;
  const img=(link.closest('.product-card')||link).querySelector('.product-image img, img');if(!img)return;
  document.querySelectorAll('#gallery-image').forEach(g=>g.style.viewTransitionName='none');
  img.style.viewTransitionName='product-hero';
 },true);
 addEventListener('pageshow',()=>document.querySelectorAll('.product-image img').forEach(i=>i.style.viewTransitionName=''));

 /* Split headings into words that rise from a mask. */
 const headings='h1,.section-heading h2,.feature-story h2,.values h2,.newsletter h2';
 function split(el){
  if(el.dataset.split)return;el.dataset.split='1';let i=0;
  const walk=node=>[...node.childNodes].forEach(n=>{
   if(n.nodeType===3){const frag=document.createDocumentFragment();n.textContent.split(/(\s+)/).forEach(part=>{if(!part)return;if(/^\s+$/.test(part))return frag.append(part);const w=document.createElement('span'),s=document.createElement('span');w.className='w';s.textContent=part;s.style.setProperty('--i',i++);w.append(s);frag.append(w);});n.replaceWith(frag);}
   else if(n.nodeType===1&&n.tagName!=='BR')walk(n);
  });
  walk(el);el.classList.add('split');io.observe(el);
 }

 /* Scroll reveals with a small stagger per batch. */
 const reveals='.category-card,.product-card,.values__list article,.feature-story__image,.feature-story__copy>:not(h2),.section-heading>:not(div),.section-heading .eyebrow,.cart-line,.cart-summary,.rivane-footer__main>*,.detail-copy>:not(h1),.page-intro>:not(h1),.newsletter-form,.post-card,.post-hero,.post-body>*,.post-aside,.policy-summary p,.contact-card,.about-intro>*,.about-figure,.about-pillars article,.about-promise,.checkout-form>label,.related .eyebrow,.order-card,.info-page p,.catalogue-controls';
 const io=new IntersectionObserver(entries=>{let n=0;entries.forEach(en=>{if(!en.isIntersecting)return;en.target.style.setProperty('--d',`${Math.min(n++,6)*80}ms`);en.target.classList.add('in');io.unobserve(en.target);});},{rootMargin:'0px 0px -8% 0px',threshold:.08});
 function scan(scope){
  if(scope.nodeType!==1)return;
  const selector=`${headings},${reveals}`;
  const targets=scope.matches(selector)?[scope,...scope.querySelectorAll(selector)]:scope.querySelectorAll(selector);
  targets.forEach(el=>{
   if(el.matches(headings))split(el);
   else if(el.matches(reveals)&&!el.classList.contains('reveal')){
    /* Re-rendered content already on screen (filters, wishlist toggles) appears at once instead of fading again. */
    if(ready&&el.getBoundingClientRect().top<innerHeight){el.classList.add('reveal','in');return;}
    el.classList.add('reveal');io.observe(el);
   }
  });
 }
 let ready=false;scan(document.body);setTimeout(()=>{ready=true;},1200);
 new MutationObserver(list=>list.forEach(m=>m.addedNodes.forEach(scan))).observe(document.body,{childList:true,subtree:true});

 /* Scroll progress and parallax, batched into one frame. */
 const layers=[['.hero__object',.18,1]].flatMap(([sel,speed,scale])=>[...document.querySelectorAll(sel)].map(el=>{el.dataset.parallax='';el.style.setProperty('--ps',scale);return {el,speed};}));
 let ticking=false;
 function frame(){
  ticking=false;
  layers.forEach(({el,speed})=>{const r=el.parentElement.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;el.style.setProperty('--py',`${((r.top+r.height/2)-innerHeight/2)*-speed}px`);});
 }
 if(layers.length){addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(frame);}},{passive:true});frame();}

 /* Magnetic primary buttons on precise pointers. */
 if(matchMedia('(pointer: fine)').matches){
  document.addEventListener('pointermove',e=>{const b=e.target.closest('.button');if(!b)return;const r=b.getBoundingClientRect();b.style.setProperty('--mx',`${(e.clientX-r.left-r.width/2)*.12}px`);b.style.setProperty('--my',`${(e.clientY-r.top-r.height/2)*.25}px`);});
  document.addEventListener('pointerout',e=>{const b=e.target.closest('.button');if(b&&!b.contains(e.relatedTarget)){b.style.removeProperty('--mx');b.style.removeProperty('--my');}});
 }

 /* Added to bag: a thumbnail flies into the bag counter, which then pulses. */
 document.addEventListener('rivane:added',()=>{
  const from=document.querySelector('#gallery-image'),target=[...document.querySelectorAll('[data-count],[data-cart-count]')].find(el=>el.offsetParent);
  if(!target)return;
  const pulse=()=>{target.classList.remove('bump');void target.offsetWidth;target.classList.add('bump');};
  if(!from)return pulse();
  const a=from.getBoundingClientRect(),b=target.getBoundingClientRect(),ghost=from.cloneNode();
  ghost.removeAttribute('id');ghost.className='fly-ghost';ghost.alt='';Object.assign(ghost.style,{left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px'});document.body.append(ghost);
  const dx=b.left+b.width/2-(a.left+a.width/2),dy=b.top+b.height/2-(a.top+a.height/2);
  ghost.animate([{transform:'translate(0,0) scale(1)',opacity:1,borderRadius:'0'},{transform:`translate(${dx*.6}px,${dy*.4-60}px) scale(.35)`,opacity:.9,borderRadius:'12px',offset:.6},{transform:`translate(${dx}px,${dy}px) scale(.04)`,opacity:.2,borderRadius:'50%'}],{duration:850,easing:'cubic-bezier(.5,0,.2,1)'}).finished.then(()=>{ghost.remove();pulse();});
 });
})();
