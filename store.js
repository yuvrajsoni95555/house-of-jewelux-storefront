/* Home, shop and product pages. Needs data/site.js, catalog.js and header.js. */
(()=>{
const where=document.body.dataset.page,params=new URLSearchParams(location.search),e=escapeHtml;
const price=p=>p.price>0?money(p.price):'Price on discussion';
const art=p=>`<span class="art" data-kind="${e(p.kind||'')}"${p.back?` style="--room:url('${e(new URL(p.back,location.href).href)}')"`:''}><img src="${e(p.image)}" alt="${e(p.name)}" loading="lazy" decoding="async"></span>`;
const card=p=>`<article class="piece"><a href="product.html?id=${e(p.id)}">${art(p)}<h3>${e(p.name)}</h3><p>${e(p.kind||'Jewellery')} · ${e(p.color)}</p><p class="piece__price">${price(p)}</p></a></article>`;
const catalogueKinds=[...new Set(products.map(p=>p.kind).filter(Boolean))];

if(where==='home'){
 // Women first. Until women's pieces are published the page keeps its "Coming soon" markup.
 const women=products.filter(p=>p.collection==='women');
 if(women.length)document.querySelector('#women-new').innerHTML=`<div class="grid">${women.slice(-4).reverse().map(card).join('')}</div>`;
 document.querySelectorAll('[data-women-kind]').forEach(el=>{const n=women.filter(p=>p.kind===el.dataset.womenKind).length;if(n)el.textContent=`${n} ${n===1?'piece':'pieces'}`;});
 document.querySelector('#men-grid').innerHTML=products.filter(p=>p.collection==='men').slice(0,3).map(card).join('');
}

if(where==='shop'||where==='jewellery'||where==='collection'){
 // Legacy store URLs still group pieces by their visible colour.
 const store=['silver','gold'].includes(params.get('store'))?params.get('store'):'';
 const collection=[document.body.dataset.collection,params.get('collection')].find(c=>['men','women'].includes(c))||'';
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
 const comingSoon='<div class="coming-soon"><p class="kicker">Coming soon</p><h3>Our first women’s pieces are on their way.</h3><p>Ask us on WhatsApp and we’ll tell you when they arrive.</p><a class="btn btn--dark" href="https://wa.me/916377061020?text=Hi%20House%20of%20Jewelux%2C%20please%20tell%20me%20when%20the%20women%E2%80%99s%20collection%20arrives." rel="noopener noreferrer">Notify me on WhatsApp</a></div>';
 const toolbar=document.querySelector('.toolbar');
 if(toolbar&&!stock.length)toolbar.hidden=true;
 const toneNote=document.querySelector('#tone-note');
 if(store&&toneNote)toneNote.hidden=false;
 tone.innerHTML=['',...new Set(stock.map(p=>p.color))].map(t=>`<option value="${e(t)}">${e(t||'All tones')}</option>`).join('');
 search.value=params.get('q')||'';
 const render=()=>{
  const q=search.value.trim().toLowerCase();
  const list=stock.filter(p=>(!kind||p.kind===kind)&&(!tone.value||p.color===tone.value)&&`${p.name} ${p.kind} ${p.color}`.toLowerCase().includes(q));
  if(sort.value==='name')list.sort((a,b)=>a.name.localeCompare(b.name));
  // unpriced pieces sort last in both price orders
  if(sort.value==='low')list.sort((a,b)=>(a.price||Infinity)-(b.price||Infinity));
  if(sort.value==='high')list.sort((a,b)=>b.price-a.price);
  chips.innerHTML=['',...kinds].map(k=>`<button type="button" data-kind="${e(k)}" aria-pressed="${k===kind}">${e(k||'All')}</button>`).join('');
  document.querySelector('#page-products').innerHTML=list.length?list.map(card).join(''):(collection==='women'&&!stock.length?comingSoon:'<p>No pieces match. Try another category or search.</p>');
  document.querySelector('#result-count').textContent=stock.length?`${list.length} ${list.length===1?'piece':'pieces'}`:'';
 };
 chips.addEventListener('click',ev=>{const b=ev.target.closest('[data-kind]');if(b){kind=b.dataset.kind;render();}});
 [search,sort,tone].forEach(el=>el.addEventListener('input',render));
 render();
}

if(where==='product'){
 const root=document.querySelector('#product-page'),p=findProduct(params.get('id'));
 if(!p){root.innerHTML='<h1 class="title">Piece not found.</h1><a href="jewellery.html#shop-collection">Back to the collection</a>';return;}
 if(['men','women'].includes(p.collection))document.body.dataset.theme=p.collection;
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
 const gallery=`<div class="product-gallery" data-product-gallery><button type="button" class="product-zoom" data-zoom aria-label="Enlarge ${e(p.name)} photo">${art(p).replace('loading="lazy"','fetchpriority="high"')}<span>Enlarge photo</span></button>${images.length>1?`<div class="product-thumbnails">${images.map((src,index)=>`<button type="button" data-gallery-src="${e(src)}" aria-label="View photo ${index+1}" aria-pressed="${index===0}"><img src="${e(src)}" alt="" loading="lazy"></button>`).join('')}</div>`:''}<dialog class="product-photo-dialog" aria-label="${e(p.name)} photo"><form method="dialog"><button type="submit" autofocus aria-label="Close enlarged photo">Close ×</button></form><img alt="${e(p.name)}"></dialog></div>`;
 const buy=p.price>0&&sizeList.length&&p.stockQuantity!==0?`<label${ring?'':' hidden'}>Ring size <select id="size">${ring?'<option value="">Select</option>':''}${sizeList.map(s=>`<option>${s}</option>`).join('')}</select></label><button class="btn btn--line" type="button" id="add">Add to bag</button><p id="size-error" role="alert"></p>`:'';
 const canOrder=p.price>0&&p.stockQuantity!==0;
 const method=canOrder?'We’ll confirm availability and delivery on WhatsApp before you pay.':'Ask us for current availability and pricing.';
 const order=`<a class="btn btn--dark" data-product-order="${e(p.id)}" href="info.html?topic=contact">${canOrder?'Order through WhatsApp':'Enquire on WhatsApp'}</a>`;
 root.innerHTML=`<p class="crumbs"><a href="jewellery.html#shop-collection">Shop</a> / ${e(p.name)}</p><div class="detail">${gallery}<div><p class="kicker">${e(p.kind||'Jewellery')} · ${e(p.color)}</p><h1 class="title">${e(p.name)}</h1><p class="detail__price">${price(p)} ${p.price>0?'<small>+ 3% GST</small>':''}</p><p>${e(p.description)}</p><div class="order-actions">${order}${buy}</div><p data-product-method>${method}</p><button type="button" class="btn btn--line" id="wish"></button><details open><summary>Product details</summary>${specs}<p><a href="info.html?topic=size">Size guide</a></p></details><details><summary>Care</summary><p>${p.careInstructions?e(p.careInstructions):'Care information for this piece is available on enquiry.'} <a href="info.html?topic=care">Care guide</a></p></details><details><summary>Returns</summary><p>Unused pieces within 3 days of delivery. <a href="info.html?topic=returns">Full terms</a></p></details></div></div><h2>You may also like</h2><div class="grid">${products.filter(x=>x.id!==p.id).sort((a,b)=>(b.collection===p.collection)-(a.collection===p.collection)||(b.kind===p.kind)-(a.kind===p.kind)).slice(0,4).map(card).join('')}</div>`;
 const wish=root.querySelector('#wish'),label=()=>{const on=wishlist.includes(p.id);wish.textContent=on?'♥ Saved':'♡ Save';wish.setAttribute('aria-pressed',on);};
 wish.addEventListener('click',()=>{toggleWishlist(p.id);label();});label();
 root.querySelector('#add')?.addEventListener('click',()=>{const size=root.querySelector('#size').value,out=root.querySelector('#size-error');
  if(!size){out.textContent='Please select a ring size.';return;}
  out.innerHTML=addItem(p.id,size)?'Added. <a href="cart.html">View bag</a>':'Bag limit reached for this piece.';});
}
})();
