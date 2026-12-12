(() => {
 const shop=document.body.classList.contains('shop');
 const products=[
  ['jersey','Match jersey','£45.00','Black with deep green panels and the Native wordmark.','match-shirt','teamwear'],
  ['zip','Grey zip-up hoodie','Enquire for price','Heather grey zip-up with the Native crest, split pockets and ribbed cuffs.','zip','layers'],
  ['joggers','Grey joggers','Enquire for price','Matching heather grey joggers with a drawcord waist, cuffed ankles and Native marks on both thighs.','joggers','layers'],
  ['hoodie','Native hoodie','Enquire for price','White with forest green sleeves, a lined hood and front pouch.','hoodie','layers'],
  ['beanie','Native beanie','Enquire for price','Green and white ribbed knit with a folded cuff and embroidered Native lettering.','beanie','accessories']
 ];
 const grid=document.querySelector('.garments');
 const picture=([id,name,,,src])=>'<span class="cut '+id+'"><img src="'+(shop?'../':'')+'assets/'+src+'.webp" alt="'+name+'"></span>';
 for(const product of products){
  const [id,name,price,,,type]=product;
  const link=document.createElement('a');
  link.href=(shop?'':'merch/')+'#'+id;
  link.dataset.group=type;
  link.innerHTML='<div class="studio">'+picture(product)+'</div><strong>'+name+'</strong><span>'+price+'</span>';
  if(shop)link.onclick=()=>{if(location.hash==='#'+id)show()};
  grid.append(link);
 }
 const filters=document.querySelectorAll('[data-type]');
 filters.forEach(button=>button.onclick=()=>{
  filters.forEach(b=>b.setAttribute('aria-pressed',b===button));
  let count=0;
  for(const link of grid.children){
   link.hidden=button.dataset.type!=='all' && link.dataset.group!==button.dataset.type;
   if(!link.hidden)count++;
  }
  grid.classList.toggle('filtered',count!==products.length);
  document.querySelector('.categories output').textContent=count+' product'+(count===1?'':'s');
 });
 function show(){
  const selected=products.find(p=>'#'+p[0]===location.hash);
  const product=selected||products[0];
  const view=document.querySelector('.product-view');
  view.querySelector('.studio').innerHTML=picture(product);
  const flip=view.querySelector("button");
  flip.hidden=product[0]!=="jersey";
  flip.textContent="View back";
  flip.onclick=()=>{const back=view.querySelector(".jersey").classList.toggle("reverse");flip.textContent=back?"View front":"View back";view.querySelector("img").alt=back?"Jersey back":"Jersey front"};
  view.querySelector('h2').textContent=product[1];
  view.querySelector('strong').textContent=product[2];
  view.querySelector('p').textContent=product[3];
  view.querySelector('.cta').href='mailto:nativeesports.com@gmail.com?subject='+encodeURIComponent(product[1]+' enquiry');
  if(selected)requestAnimationFrame(()=>view.scrollIntoView({block:'start'}));
 }
 if(shop){show();addEventListener('hashchange',show)}
 else new IntersectionObserver(([e])=>document.body.classList.toggle('past',!e.isIntersecting),{rootMargin:'-190px 0px 0px'}).observe(document.querySelector('.opening'));
})();
