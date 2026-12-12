(() => {
 const find = selector => document.querySelector(selector);
 const film = find('dialog video'), dialog = find('dialog'), loop = find('.opening video');
 const home = find('.new-home'), toggle = find('.motion');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let paused = reduced.matches, visible = true;
 function sync() {
   toggle.setAttribute('aria-label',paused ? 'Resume motion' : 'Pause motion');
   home.classList.toggle('paused',paused);
   if (paused || !visible || dialog.open || document.hidden) loop.pause();
   else loop.play().catch(()=>{if(visible && !dialog.open && !document.hidden && loop.paused && !paused){paused=true;sync()}});
 }
 toggle.onclick=()=>{ paused=!paused; sync() };
 reduced.onchange=()=>{ paused=reduced.matches; sync() };
 document.addEventListener('visibilitychange',sync);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(loop);
 document.querySelectorAll('[data-film]').forEach(btn=>btn.onclick=()=>{
   const id=btn.dataset.film;
   film.src='assets/'+id+'.mp4';
   const title=id==='atrium'?'The Native collection':id==='kit'?'The match jersey':'We are Native';
   film.setAttribute('aria-label',title);
   find('dialog details span').textContent=id==='atrium'?'Three chrome figures in Native teamwear beneath an arched skylight. Close-ups of a hood seam and a spinning whistle.':id==='kit'?'Instrumental beat. Front and back views of the black Native jersey, followed by the Native wordmark on fabric.':'Instrumental beat. Native players in team jerseys, a close-up of the kit and the words “Two games. One team. Native Esports.”';
   dialog.showModal();
   sync();
   film.play().catch(()=>{});
 });
 find('dialog button').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
 dialog.onclose=()=>{film.pause();film.removeAttribute('src');film.load();sync()};
 // Load muted film previews only on deliberate hover or keyboard focus.
 document.querySelectorAll('#films [data-film]').forEach(btn=>{
   const preview=document.createElement('video');
   preview.muted=true;
   preview.playsInline=true;
   preview.loop=true;
   preview.setAttribute('aria-hidden','true');
   btn.querySelector('img').after(preview);
   const stop=()=>{preview.pause();preview.classList.remove('playing')};
   const start=()=>{
     if(paused || dialog.open || navigator.connection?.saveData)return;
     if(!preview.src) preview.src='assets/'+btn.dataset.film+'.mp4';
     preview.play().then(()=>{if(!preview.paused)preview.classList.add('playing')}).catch(()=>{});
   };
   btn.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')start()});
   btn.addEventListener('focus',start);
   for(const event of ['pointerleave','blur','click'])btn.addEventListener(event,stop);
   new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stop()}).observe(btn);
 });
 const reveal = new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(!entry.isIntersecting)return;
   reveal.unobserve(entry.target);
   if(!paused)entry.target.animate([{opacity:0,transform:'translateY(38px)'},{opacity:1,transform:'none'}],{duration:650,easing:'ease-out'});
 }));
 home.querySelectorAll('.pair > *, .heading,.new-jersey,.new-opportunity .wrap,.new-explore').forEach(el=>reveal.observe(el));
 sync();
})();
