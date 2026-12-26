/* Home, shop and product pages. Needs data/site.js, catalog.js and header.js. */
(()=>{
const where=document.body.dataset.page,params=new URLSearchParams(location.search),e=escapeHtml;
const price=p=>p.price>0?money(p.price):'Price on discussion';
const art=(p,src=p.image,load='lazy')=>`<span class="art" data-kind="${e(p.kind||'')}"${p.back?` style="--room:url('${e(new URL(p.back,location.href).href)}')"`:''}><img src="${e(src)}" alt="${e(p.name)}" loading="${load}" decoding="async"></span>`;
const card=(p,index)=>`<article class="piece"><a href="product.html?id=${e(p.id)}">${art(p,smallPhoto(p.image),where==='jewellery'&&index<4?'eager':'lazy')}<h3>${e(p.name)}</h3><p>${e(p.kind||'Jewellery')} · ${e(p.color)}</p><p class="piece__price">${price(p)}</p></a></article>`;
// Shown even before their first piece is added in admin.
const fixedKinds=['Necklaces','Nose Pins'];
const catalogueKinds=[...new Set([...products.map(p=>p.kind).filter(Boolean),...fixedKinds])];
const soonArt='<span class="art art--soon"><svg viewBox="0 0 80 100" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M28 22h24l9 11-21 23-21-23zM19 33h42M28 22l6 11 6 23 6-23 6-11M34 33l6-11 6 11M40 56v20c0 9 12 9 12 1"/></svg><small>Coming soon</small></span>';

if(where==='home'){
 document.querySelector('#home-grid').innerHTML=products.slice(0,4).map(card).join('');
 document.querySelector('#home-cats').innerHTML=catalogueKinds.map(k=>{const p=products.find(x=>x.kind===k);return `<a href="jewellery.html?kind=${encodeURIComponent(k)}">${p?art(p,smallPhoto(p.image)):soonArt}<span>${e(k)}</span></a>`;}).join('');
}

if(where==='shop'||where==='jewellery'){
 // Legacy store URLs still group pieces by their visible colour.
 const store=['silver','gold'].includes(params.get('store'))?params.get('store'):'';
 const collection=['men','women'].includes(params.get('collection'))?params.get('collection'):'';
 const stock=products.filter(p=>(!collection||p.collection===collection)&&(!store||(store==='silver'?p.color==='Silver tone':['Gold tone','Rose tone'].includes(p.color))));
 const kinds=[...new Set(stock.map(p=>p.kind).filter(Boolean))];
 const search=document.querySelector('#page-search'),sort=document.querySelector('#page-sort'),tone=document.querySelector('#tone'),chips=document.querySelector('#kinds');
 const requestedKind=params.get('kind')?.trim().toLowerCase();
 let kind=catalogueKinds.find(value=>value.toLowerCase()===requestedKind)||'';
 if(kind&&!kinds.includes(kind))kinds.push(kind);
 const heading=[kind,collection==='men'?'Men’s collection':collection==='women'?'Women’s collection':'',
  store==='silver'?'Silver-tone jewellery':store==='gold'?'Gold and rose-tone jewellery':''].filter(Boolean).join(' · ')||
  (params.get('q')?.trim()?'Search jewellery':'Shop jewellery');
 document.querySelector('#store-title').textContent=heading;
 if(heading!=='Shop jewellery')document.title=heading+' | House of Jewelux';
 const toneNote=document.querySelector('#tone-note');
 if(store&&toneNote)toneNote.hidden=false;
 tone.innerHTML=['',...new Set(stock.map(p=>p.color))].map(t=>`<option value="${e(t)}">${e(t||'All tones')}</option>`).join('');
 search.value=params.get('q')||'';
 const render=()=>{
  const list=searchProducts(search.value,stock.filter(p=>(!kind||p.kind===kind)&&(!tone.value||p.color===tone.value)));
  if(sort.value==='name')list.sort((a,b)=>a.name.localeCompare(b.name));
  // unpriced pieces sort last in both price orders
  if(sort.value==='low')list.sort((a,b)=>(a.price||Infinity)-(b.price||Infinity));
  if(sort.value==='high')list.sort((a,b)=>b.price-a.price);
  chips.innerHTML=['',...kinds].map(k=>`<button type="button" data-kind="${e(k)}" aria-pressed="${k===kind}">${e(k||'All')}</button>`).join('');
  document.querySelector('#page-products').innerHTML=list.length?list.map(card).join(''):(collection==='women'&&!stock.length?'<p>Women’s pieces are coming soon. <a href="info.html?topic=contact">Ask us what is available</a> or <a href="jewellery.html">view all jewellery</a>.</p>':kind&&!products.some(p=>p.kind===kind)?`<p>${e(kind)} are coming soon. <a href="info.html?topic=contact">Ask us what is available</a> or <a href="jewellery.html">view all jewellery</a>.</p>`:'<p>No pieces match. Try another category or search.</p>');
  document.querySelector('#result-count').textContent=`${list.length} ${list.length===1?'piece':'pieces'}`;
 };
 chips.addEventListener('click',ev=>{const b=ev.target.closest('[data-kind]');if(b){kind=b.dataset.kind;render();}});
 [search,sort,tone].forEach(el=>el.addEventListener('input',render));
 render();
}

if(where==='product'){
 const root=document.querySelector('#product-page'),p=findProduct(params.get('id'));
 if(!p){root.innerHTML='<h1 class="title">Piece not found.</h1><a href="jewellery.html#shop-collection">Back to the collection</a>';return;}
 document.title=`${p.name} | House of Jewelux`;document.querySelector('meta[name=description]').content=p.description;rememberViewed(p.id);
 const canonicalUrl=new URL('product.html?id='+encodeURIComponent(p.id),location.href).href;
 let canonical=document.querySelector('link[rel=canonical]');if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical);}canonical.href=canonicalUrl;
 const schema=document.createElement('script');schema.type='application/ld+json';schema.textContent=JSON.stringify({'@context':'https://schema.org','@type':'Product',name:p.name,description:p.description,image:new URL(p.image,location.href).href,url:canonicalUrl,brand:{'@type':'Brand',name:'House of Jewelux'}}).replace(/</g,'\\u003c');document.head.append(schema);
 const ring=p.kind==='Rings',sizeList=ring?sizes.filter(s=>s!=='One size'&&(p.availableSizes||'').split(/[,;/\s]+/).includes(s)):[sizes[0]];
 const fields=[['Metal',p.metalType],['Metal purity',p.metalPurity],['Stone specifications',p.gemstone],['Weight',p.weight],['Dimensions',p.dimensions],['Sizing',p.availableSizes],['Certification',p.certification]];
 const specifications=[['SKU',p.sku],...fields].filter(([,value])=>typeof value==='string'?value.trim():value);
 const missing=fields.filter(([,value])=>!value||(typeof value==='string'&&!value.trim())).map(([label])=>label.toLowerCase());
 const specs=(specifications.length?`<dl>${specifications.map(([label,value])=>`<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>`:'')+
  (missing.length?`<p>Confirm ${e(missing.join(', '))} with us before ordering.</p>`:'');
 const images=[...new Set([p.image,p.flat].filter(Boolean))];
 const gallery=`<div class="product-gallery" data-product-gallery><button type="button" class="product-zoom" data-zoom aria-label="Enlarge ${e(p.name)} photo">${art(p,p.image,'eager')}<span>Enlarge photo</span></button>${images.length>1?`<div class="product-thumbnails">${images.map((src,index)=>`<button type="button" data-gallery-src="${e(src)}" aria-label="View photo ${index+1}" aria-pressed="${index===0}"><img src="${e(smallPhoto(src))}" alt="" loading="lazy"></button>`).join('')}</div>`:''}<dialog class="product-photo-dialog" aria-label="${e(p.name)} photo"><form method="dialog"><button type="submit" autofocus aria-label="Close enlarged photo">Close ×</button></form><img alt="${e(p.name)}"></dialog></div>`;
 const buy=p.price>0&&sizeList.length&&p.stockQuantity!==0?`<label${ring?'':' hidden'}>Ring size <select id="size">${ring?'<option value="">Select</option>':''}${sizeList.map(s=>`<option>${s}</option>`).join('')}</select></label><button class="btn btn--line" type="button" id="add">Add to bag</button><p id="size-error" role="alert"></p>`:'';
 const canOrder=p.price>0&&p.stockQuantity!==0;
 const method=canOrder?'We’ll confirm availability and delivery on WhatsApp before you pay.':'Ask us for current availability and pricing.';
 const order=`<a class="btn btn--dark" data-product-order="${e(p.id)}" href="info.html?topic=contact">${canOrder?'Order through WhatsApp':'Enquire on WhatsApp'}</a>`;
 root.innerHTML=`<p class="crumbs"><a href="jewellery.html#shop-collection">Shop</a> / ${e(p.name)}</p><div class="detail">${gallery}<div><p class="kicker">${e(p.kind||'Jewellery')} · ${e(p.color)}</p><h1 class="title">${e(p.name)}</h1><p class="detail__price">${price(p)} ${p.price>0?'<small>+ 3% GST</small>':''}</p><p>${e(p.description)}</p><div class="order-actions">${order}${buy}<button type="button" class="btn btn--line" id="wish"></button></div><p data-product-method>${method}</p><details open><summary>Product details</summary>${specs}<p><a href="info.html?topic=size">Size guide</a></p></details><details><summary>Care</summary><p>${p.careInstructions?e(p.careInstructions):'Care information for this piece is available on enquiry.'} <a href="info.html?topic=care">Care guide</a></p></details><details open><summary>Returns</summary><p>Unused pieces within 3 days of delivery. Refunds are paid after a <strong>20% deduction</strong> on the price paid. <a href="info.html?topic=returns">Full terms</a></p></details></div></div><h2>You may also like</h2><div class="grid">${products.filter(x=>x.id!==p.id).sort((a,b)=>(b.kind===p.kind)-(a.kind===p.kind)).slice(0,4).map(card).join('')}</div>`;
 const wish=root.querySelector('#wish'),label=()=>{const on=wishlist.includes(p.id);wish.textContent=on?'♥ Saved':'♡ Save';wish.setAttribute('aria-pressed',on);};
 wish.addEventListener('click',()=>{toggleWishlist(p.id);label();});label();
 root.querySelector('#add')?.addEventListener('click',()=>{const size=root.querySelector('#size').value,out=root.querySelector('#size-error');
  if(!size){out.textContent='Please select a ring size.';return;}
  out.innerHTML=addItem(p.id,size)?'Added. <a href="cart.html">View bag</a>':'Bag limit reached for this piece.';});
}
})();
