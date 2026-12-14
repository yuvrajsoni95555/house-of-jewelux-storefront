/* RIVANE homepage. Catalogue, bag and wishlist come from catalog.js. */
const $=selector=>document.querySelector(selector);
const $$=selector=>[...document.querySelectorAll(selector)];
let activeSort='featured';

function productCard(p){
 const wished=wishlist.includes(p.id);
 return `<article class="product-card"><div class="product-image photo-product" data-detail="${p.id}" role="link" tabindex="0" aria-label="View ${p.name}"><img src="${p.image}" alt="Model wearing ${p.name}" loading="lazy" decoding="async"><img class="alternate" src="${p.flat}" alt="" loading="lazy" decoding="async"><span class="product-tools"><button class="round-tool ${wished?'active':''}" type="button" data-wishlist="${p.id}" aria-pressed="${wished}" aria-label="${wished?'Remove':'Save'} ${p.name} ${wished?'from':'to'} wishlist">${wished?'♥':'♡'}</button></span><button class="quick-add" type="button" data-detail="${p.id}">View product</button></div><div class="product-meta"><div><div class="product-name">${p.name}</div><div class="product-sub">${p.color} · ${productKind(p)}</div></div><div class="product-price">${money(p.price)}<small>Price to be confirmed</small></div></div></article>`;
}
const featuredJewellery=[
 {slug:'radiant',name:'Radiant Stud Earrings',image:'jewels/08-radiant.webp',kind:'Earrings',description:'Four polished prongs frame each radiant-cut stone, with an open setting that reveals the facets.'},
 {slug:'duet',name:'Duet Necklaces',image:'jewels/11-duet.webp',kind:'Necklaces',description:'Blue and green stones follow one curve, while clear stones trace the other.'},
 {slug:'serpent',name:'Serpent Bracelet',image:'jewels/09-serpent.webp',kind:'Bracelet',description:'Curved rows of clear stones meet a tapered tip on a rose-toned beaded band.'},
 {slug:'facet',name:'Facet Signet Ring',image:'jewels/10-facet.webp',kind:'Ring',description:'A rectangular stone sits across a wide gold-toned band, framed by small round stones.'},
 {slug:'rose-weave',name:'Rose Weave Bracelet',image:'jewels/02-rose-weave.webp',kind:'Bracelet',description:'Rose-toned bars weave through three rows of open, stepped links.'},
 {slug:'lion',name:'Lion Brooch',image:'jewels/06-lion.webp',kind:'Brooch',description:'Ruby-red eyes, a pavé face and a sweeping gold-toned mane.'},
 {slug:'canary',name:'Canary Cufflinks',image:'jewels/07-canary.webp',kind:'Cufflinks',description:'Clear baguettes trace the edges of each canary-yellow centre stone.'}
];
function jewelleryCard(p){
 return `<article class="product-card featured-jewellery"><a class="page-product-link" href="jewellery.html?piece=${p.slug}" aria-label="View ${p.name}"><div class="product-image photo-product"><img src="${p.image}" alt="${p.name}" loading="lazy" decoding="async"></div><div class="product-meta"><div><div class="product-sub">Jewellery · ${p.kind}</div><div class="product-name">${p.name}</div><p class="jewel-description">${p.description}</p></div></div></a></article>`;
}
function renderCatalogues(){
 const featured=$('#featured-grid');
 featured.innerHTML=featured.hasAttribute('data-jewellery-first')?featuredJewellery.map(jewelleryCard).join(''):products.slice(0,3).map(productCard).join('');
 const list=[...products];if(activeSort==='low')list.sort((a,b)=>a.price-b.price);if(activeSort==='high')list.sort((a,b)=>b.price-a.price);
 const grid=$('#catalogue-grid');if(grid)grid.innerHTML=list.map(productCard).join('');
}
function emptyState(title,copy){return `<div class="empty-state"><h3>${title}</h3><p>${copy}</p><button type="button" data-empty-action>Explore pieces</button></div>`;}
const thumb=p=>`<div class="bag-thumb" style="background-image:url('${p.flat}');background-size:cover;background-position:center"></div>`;
function renderCart(){
 const container=$('#cart-items');
 container.innerHTML=cart.length?cart.map(item=>{const p=findProduct(item.id);return `<article class="bag-item">${thumb(p)}<div class="bag-info"><h3>${p.name}</h3><p>${p.color} / ${item.size} / ${money(p.price)} · Price to be confirmed</p><div class="qty"><button type="button" data-quantity="${p.id}|${item.size}|-1" aria-label="Decrease quantity">−</button><span>${item.quantity}</span><button type="button" data-quantity="${p.id}|${item.size}|1" aria-label="Increase quantity" ${item.quantity>=MAX_QTY?'disabled':''}>+</button></div></div><button type="button" class="remove-button" data-quantity="${p.id}|${item.size}|remove">Remove</button></article>`;}).join(''):emptyState('Your bag is waiting.','Start with a piece that earns repeat wear.');
 $('[data-cart-total]').textContent=money(subtotal());
}
function renderWishlist(){
 $('#wishlist-items').innerHTML=wishlist.length?wishlist.map(findProduct).map(p=>`<article class="bag-item">${thumb(p)}<div class="bag-info"><h3>${p.name}</h3><p>${p.color} / ${money(p.price)} · Price to be confirmed</p><a class="remove-button" href="product.html?id=${p.id}">Choose size</a></div><button type="button" class="remove-button" data-wishlist="${p.id}">Remove</button></article>`).join(''):emptyState('Nothing saved yet.','Keep the pieces that stay on your mind.');
}
function renderAll(){save();renderCatalogues();renderCart();renderWishlist();}
const panels='.drawer,.search-panel,.mobile-menu';
function closePanels(){$$(panels).forEach(el=>{el.classList.remove('open');el.setAttribute('aria-hidden','true');});$('[data-overlay]').classList.remove('show');document.body.style.overflow='';}
function openPanel(selector){closePanels();const el=$(selector);el.classList.add('open');el.setAttribute('aria-hidden','false');$('[data-overlay]').classList.add('show');document.body.style.overflow='hidden';}
function openShop(){closePanels();($('#new-arrivals')||$('#shop')).scrollIntoView({behavior:'smooth'});}

document.addEventListener('click',event=>{
 const t=event.target;
 const wish=t.closest('[data-wishlist]');
 if(wish){const saved=toggleWishlist(wish.dataset.wishlist);renderCatalogues();renderWishlist();toast(saved?'Saved to your wishlist':'Removed from wishlist');return;}
 const detail=t.closest('[data-detail]');
 if(detail){location.href=`product.html?id=${encodeURIComponent(detail.dataset.detail)}`;return;}
 const qty=t.closest('[data-quantity]');
 if(qty){const [id,size,change]=qty.dataset.quantity.split('|');changeQuantity(id,size,change);renderCart();if(change==='remove')toast('Removed from your bag');return;}
 if(t.closest('[data-empty-action]'))return openShop();
 if(t.closest('[data-cart-open]'))return openPanel('[data-cart-drawer]');
 if(t.closest('[data-wishlist-open]'))return openPanel('[data-wishlist-drawer]');
 if(t.closest('[data-search-open]')){openPanel('[data-search-panel]');setTimeout(()=>$('#search-input').focus(),400);return;}
 if(t.closest('[data-menu-toggle]')){const open=!$('[data-mobile-menu]').classList.contains('open');return open?openPanel('[data-mobile-menu]'):closePanels();}
 if(t.closest('[data-cart-close],[data-wishlist-close],[data-search-close],[data-overlay],[data-menu-link]'))return closePanels();
 if(t.closest('[data-checkout]'))location.href='cart.html';
});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape')return closePanels();
 const card=event.target.closest('.product-image[data-detail]');
 if(card&&event.target===card&&(event.key==='Enter'||event.key===' ')){event.preventDefault();location.href=`product.html?id=${encodeURIComponent(card.dataset.detail)}`;}
});
$('#sort-select')?.addEventListener('change',event=>{activeSort=event.target.value;renderCatalogues();});
$('#search-input').addEventListener('input',event=>{
 const q=event.target.value.trim().toLowerCase();
 const hits=products.filter(p=>(p.name+' '+p.color).toLowerCase().includes(q));
 const jewellery=$('#featured-grid')?.hasAttribute('data-jewellery-first')?featuredJewellery.filter(p=>(p.name+' '+p.kind+' jewellery').toLowerCase().includes(q)):[];
 const jewelleryResults=jewellery.map(p=>`<a class="search-result" href="jewellery.html?piece=${p.slug}"><span>${p.name} <small>Jewellery · ${p.kind}</small></span><strong>↗</strong></a>`).join('');
 const clothingResults=hits.map(p=>`<button type="button" class="search-result" data-detail="${p.id}"><span>${p.name} <small>${p.color} · Price to be confirmed</small></span><strong>${money(p.price)}</strong></button>`).join('');
 $('#search-results').innerHTML=!q?'':jewellery.length||hits.length?jewelleryResults+clothingResults+`<a class="search-result search-all" href="shop.html?q=${encodeURIComponent(q)}">See clothing results ↗</a>`:'<div class="empty-state"><h3>No result yet.</h3><p>Try another search.</p></div>';
});
$('#search-input').addEventListener('keydown',event=>{if(event.key!=='Enter'||!event.target.value.trim())return;const first=$('#search-results a[href^="jewellery.html?piece="]');location.href=first?first.href:`shop.html?q=${encodeURIComponent(event.target.value.trim())}`;});
window.addEventListener('scroll',()=>$('#site-header').classList.toggle('scrolled',window.scrollY>70),{passive:true});
document.addEventListener('rivane:sync',renderAll);
$('#year').textContent=new Date().getFullYear();renderAll();
