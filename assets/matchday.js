(() => {
 const find = selector => document.querySelector(selector);
 const film = find('dialog video'), dialog = find('dialog'), loop = find('.opening video');
 const image = find('.opening img'), home = find('.new-home'), toggle = find('.motion');
 const ticker = find('.ticker');
 for(let i=0;i<3;i++) ticker.append(ticker.firstElementChild.cloneNode(true));
 const slides = [
   ['Competitive gaming','Native','Esports','native','Meet the roster','team/'],
   ['Official teamwear','Wear','Native','kit','Explore the kit','merch/','native-jersey-showcase'],
   ['Recruitment','Join','Native','native','Applications','applications/','native-fabric-banner']
 ];
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let index = 0, paused = reduced.matches, visible = true;
 function sync() {
   toggle.setAttribute('aria-label',paused ? 'Resume motion' : 'Pause motion');
   home.classList.toggle('paused',paused);
   if (paused || index || !visible || dialog.open || document.hidden) loop.pause();
   else loop.play().catch(()=>{});
 }
 toggle.onclick=()=>{ paused=!paused; sync() };
 reduced.onchange=()=>{ paused=reduced.matches; sync() };
 document.addEventListener('visibilitychange',sync);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(loop);
 function change(step) {
   index=(index+step+slides.length)%slides.length;
   const [tag,line1,line2,id,label,url,src]=slides[index];
   find('.headline .tag span').textContent=tag;
   find('.headline h1 span').textContent=line1;
   find('.headline h1 span+span').textContent=line2;
   find('.actions button').dataset.film=id;
   find('.actions a').href=url;
   find('.actions a').textContent=label;
   find('.count').textContent='0'+(index+1);
   find('.track').style.setProperty('--offset',index*100+'%');
   image.hidden=!index;
   loop.hidden=!!index;
   if(src) image.src='assets/'+src+'.webp';
   if(!paused) for(const el of [find('.headline'),find('.opening-photo')])
     el.animate([{opacity:.25,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:480,easing:'ease-out'});
   sync();
 }
 find('.slides button').onclick=()=>change(-1);
 find('.slides button+button').onclick=()=>change(1);
 document.querySelectorAll('[data-film]').forEach(btn=>btn.onclick=()=>{
   const id=btn.dataset.film;
   film.src='assets/'+id+'.mp4';
   const title=id==='kit'?'The match jersey':'We are Native';
   film.setAttribute('aria-label',title);
   find('dialog details span').textContent=id==='kit'?'Instrumental beat. Front and back views of the black Native jersey, followed by the Native wordmark on fabric.':'Instrumental beat. Native players in team jerseys, a close-up of the kit and the words “Two games. One team. Native Esports.”';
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
