/* Shared navigation for secondary storefront pages; homepage uses equivalent drawers. Needs catalog.js. */
const header=document.querySelector('.page-header');
if(header){
 const here=location.pathname.split('/').pop()||'index.html',cur=f=>f===here||f===here+location.search?' aria-current="page"':'';
 const svg=(d,label)=>`<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">${d}</svg><span class="sr-only">${label}</span>`;
 const icons={
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>',
  heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  user:'<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5"/>',
  bag:'<path d="M5 8.5h14l-1.2 12H6.2z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
  menu:'<path d="M3.5 7h17M3.5 12h17M3.5 17h17"/>',close:'<path d="M5 5l14 14M19 5 5 19"/>'};
 const kinds=['Rings','Earrings','Necklaces','Pendants','Bracelets'];
 const menPieces=products.filter(p=>p.collection==='men'),menKinds=[...new Set(menPieces.map(p=>p.kind).filter(Boolean))];
 const thumb=p=>`<a class="mega__photo" href="product.html?id=${escapeHtml(p.id)}"><span><img src="${escapeHtml(p.image)}" alt="" loading="lazy" decoding="async"></span>${escapeHtml(p.name)}</a>`;
 const womenPieces=products.filter(p=>p.collection==='women');
 const megaWomen=`<div class="mega"><div class="mega__links"><p class="kicker">Shop women’s</p>${kinds.map(k=>`<a href="women.html?kind=${k}">${k}</a>`).join('')}<a href="women.html">All women’s jewellery</a></div><div class="mega__visuals">${womenPieces.length?womenPieces.slice(-2).map(thumb).join(''):`<a class="mega__feature" href="women.html"><span class="mega__ring" aria-hidden="true"></span><strong>The women’s edit</strong><small>Silver, gold and diamond</small></a>`}</div></div>`;
 const megaMen=`<div class="mega"><div class="mega__links"><p class="kicker">Shop men’s</p>${menKinds.map(k=>`<a href="men.html?kind=${encodeURIComponent(k)}">${escapeHtml(k)}</a>`).join('')}<a href="men.html">All men’s jewellery</a></div><div class="mega__visuals">${menPieces.slice(0,2).map(thumb).join('')}</div></div>`;
 const item=(href,label,mega='')=>`<div class="nav-item${mega?' has-mega':''}"><a href="${href}"${cur(href)}>${label}</a>${mega}</div>`;
 const nav=item('women.html','Women',megaWomen)+item('men.html','Men',megaMen)+item('jewellery.html?store=silver','Silver')+item('jewellery.html?store=gold','Gold')+item('blog.html','Journal');
 const mobileLinks=`<p class="kicker">Women</p><a href="women.html">All women’s</a>${kinds.map(k=>`<a class="sub" href="women.html?kind=${k}">${k}</a>`).join('')}<p class="kicker">Men</p><a href="men.html">All men’s</a><p class="kicker">Explore</p><a href="jewellery.html?store=silver">Silver</a><a href="jewellery.html?store=gold">Gold</a><a href="blog.html">Journal</a><a href="account.html">Account</a><a href="info.html?topic=contact">Contact</a>`;
 header.innerHTML=`<button class="shared-menu-button" type="button" aria-expanded="false" aria-controls="shared-mobile-nav">${svg(icons.menu,'Open menu')}</button><a href="index.html" class="page-logo"><img src="assets/jewelux-wordmark-white.webp" alt="House of Jewelux home"></a><nav class="shared-nav" aria-label="Main navigation">${nav}</nav><div class="shared-actions"><button type="button" id="shared-search-open">${svg(icons.search,'Search products')}</button><button type="button" id="shared-wishlist-open">${svg(icons.heart,'View wishlist')}<span class="nav-badge" data-wishlist-count hidden>0</span></button><a href="account.html" class="account-link"${cur('account.html')}>${svg(icons.user,'My account')}</a><a href="cart.html" class="bag-link"${cur('cart.html')}>${svg(icons.bag,'Bag')}<span class="nav-badge" data-count hidden>0</span></a></div><nav id="shared-mobile-nav" class="shared-mobile-nav" aria-label="Mobile navigation" hidden><button type="button" class="mobile-close">${svg(icons.close,'Close menu')}</button>${mobileLinks}</nav>`;
 const menu=header.querySelector('.shared-menu-button'),mobile=header.querySelector('#shared-mobile-nav');
 const setMenu=open=>{mobile.hidden=!open;menu.setAttribute('aria-expanded',String(open));document.documentElement.classList.toggle('menu-open',open);if(open)mobile.querySelector('.mobile-close').focus();};
 menu.addEventListener('click',()=>setMenu(mobile.hidden));
 mobile.querySelector('.mobile-close').addEventListener('click',()=>{setMenu(false);menu.focus();});
 header.addEventListener('keydown',event=>{if(event.key==='Escape'&&!mobile.hidden){setMenu(false);menu.focus();}});
 // Transparent over the hero, solid once the page scrolls.
 const solid=()=>header.classList.toggle('is-solid',scrollY>8);
 addEventListener('scroll',solid,{passive:true});solid();
 const dialog=document.createElement('dialog');dialog.className='shared-dialog';dialog.innerHTML='<button type="button" class="shared-dialog-close" aria-label="Close">×</button><div class="shared-dialog-content"></div>';document.body.append(dialog);
 dialog.querySelector('.shared-dialog-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
 const content=dialog.querySelector('.shared-dialog-content');
 header.querySelector('#shared-search-open').addEventListener('click',()=>{
  content.innerHTML='<h2>Search the collection</h2><label for="shared-search">Piece name or metal tone</label><input id="shared-search" type="search" autocomplete="off" placeholder="Try “gold” or “ring”"><div class="shared-results" aria-live="polite"></div>';
  const input=content.querySelector('input'),results=content.querySelector('.shared-results');
  input.addEventListener('input',()=>{const q=input.value.trim().toLowerCase();const hits=products.filter(p=>(p.name+' '+p.color+' '+(p.kind||'')).toLowerCase().includes(q));results.innerHTML=!q?'':hits.length?hits.map(p=>`<a href="product.html?id=${p.id}">${p.name} <span>${p.color} · ${p.price>0?money(p.price):'Price on discussion'}</span></a>`).join('')+`<a href="jewellery.html?q=${encodeURIComponent(q)}">See all results ↗</a>`:'<p>No results found.</p>';});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&input.value.trim())location.href=`jewellery.html?q=${encodeURIComponent(input.value.trim())}`;});
  dialog.showModal();input.focus();
 });
 const renderWish=()=>{content.innerHTML='<h2>Saved pieces</h2><div class="shared-results">'+(wishlist.length?wishlist.map(findProduct).map(p=>`<p class="wish-row"><a href="product.html?id=${p.id}">${p.name}<span>${p.color} · ${p.price>0?money(p.price):'Price on discussion'}</span></a><button type="button" class="remove-button" data-unwish="${p.id}">Remove</button></p>`).join(''):'<p>No pieces saved yet.</p>')+'</div>';};
 content.addEventListener('click',e=>{const b=e.target.closest('[data-unwish]');if(b){toggleWishlist(b.dataset.unwish);renderWish();document.dispatchEvent(new Event('rivane:sync'));}});
 header.querySelector('#shared-wishlist-open').addEventListener('click',()=>{renderWish();dialog.showModal();});
 save();
}
