/* Light motion for every page: scroll reveal, the optional workshop video. */
(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const root=document.documentElement;

 // Scroll reveal. Without IntersectionObserver or with reduced motion, everything simply stays visible.
 const items=document.querySelectorAll('[data-reveal]');
 if(!reduce&&'IntersectionObserver' in window&&items.length){
  root.classList.add('reveal-on');
  const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target);}}),{rootMargin:'0px 0px -8% 0px'});
  items.forEach(el=>io.observe(el));
 }

 // Workshop video: the section stays hidden unless the video file exists.
 const making=document.querySelector('[data-making]');
 if(making){
  const src=making.dataset.src;
  fetch(src,{method:'HEAD'}).then(r=>{
   if(!r.ok||!/^video\//.test(r.headers.get('content-type')||''))return;
   const video=making.querySelector('video');
   video.src=src;
   if(reduce){video.controls=true;}else{video.autoplay=true;video.play().catch(()=>{video.controls=true;});}
   making.hidden=false;
  }).catch(()=>{});
 }
})();
