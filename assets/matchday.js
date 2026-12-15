(() => {
 const find = selector => document.querySelector(selector);
 const loop = find('.opening video');
 const home = find('.new-home'), toggle = find('.motion');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let paused = reduced.matches, visible = true;
 // Source selection handles unsupported formats. Recover from a 4K decode
 // failure after playback starts as well, keeping the visitor's pause state.
 const hd = loop.querySelector('source:last-of-type');
 function retryHD() {
   if (!hd || loop.currentSrc === hd.src || loop.src === hd.src) return;
   const time = loop.currentTime;
   loop.src = hd.src;
   loop.addEventListener('loadedmetadata', () => {
     if (time > 0 && time < loop.duration) loop.currentTime = time;
     sync();
   }, {once:true});
 }
 loop.addEventListener('error',retryHD,{once:true});
 if (loop.error) retryHD();
 function sync() {
   toggle.setAttribute('aria-label',paused ? 'Resume motion' : 'Pause motion');
   home.classList.toggle('paused',paused);
   if (paused || !visible || document.hidden) loop.pause();
   else loop.play().catch(error=>{if(error.name!=='AbortError' && visible && !document.hidden && loop.paused && !paused){paused=true;sync()}});
 }
 toggle.onclick=()=>{ paused=!paused; sync() };
 reduced.onchange=()=>{ paused=reduced.matches; sync() };
 document.addEventListener('visibilitychange',sync);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(loop);
 const reveal = new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(!entry.isIntersecting)return;
   reveal.unobserve(entry.target);
   if(!paused)entry.target.animate([{opacity:0,transform:'translateY(38px)'},{opacity:1,transform:'none'}],{duration:650,easing:'ease-out'});
 }));
 home.querySelectorAll('.pair > *, .heading,.new-jersey,.new-opportunity .wrap,.new-explore').forEach(el=>reveal.observe(el));
 sync();
})();
