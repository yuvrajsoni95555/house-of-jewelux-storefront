/* Shared catalogue, bag, wishlist and site settings for every page. */
/* Products, posts and settings come from data/site.js, which the admin panel generates. */
const site=window.RIVANE||{};
/* Women's pieces lead every list; the saved order is kept within each group. */
const products=(Array.isArray(site.products)?[...site.products]:[]).sort((a,b)=>(b.collection==='women')-(a.collection==='women'));
const posts=Array.isArray(site.posts)?site.posts:[];
const settings=site.settings||{};
const sizes=['One size','6','8','10','12','14','16','18','20','22'],MAX_QTY=10;
const findProduct=id=>products.find(p=>p.id===id);
const stockLimit=id=>{
 const stock=findProduct(id)?.stockQuantity;
 return Number.isSafeInteger(stock)&&stock>=0?Math.min(stock,MAX_QTY):MAX_QTY;
};
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
/* Best matches for a search: whole-word starts only, so "ring" does not find earrings. Plurals and doubled letters are forgiven. */
const searchWords=text=>String(text).toLowerCase().replace(/[’']s\b/g,'').replace(/(.)\1+/g,'$1').split(/[^a-z0-9]+/).filter(Boolean).map(w=>w.length>3?w.replace(/s$/,''):w);
function searchProducts(query,list=products){
 const wanted=searchWords(query);if(!wanted.length)return list.slice();
 const scored=list.map(p=>{const words=searchWords([p.name,p.kind,p.color,p.collection].join(' '));return [p,wanted.filter(w=>words.some(x=>x.startsWith(w))).length];});
 const best=Math.max(0,...scored.map(([,n])=>n));
 return best?scored.filter(([,n])=>n===best).map(([p])=>p):[];
}
const productKind=p=>p.demo?'Demo product':p.kind||'Jewellery';
function readList(key){try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v:[];}catch{return [];}}
function writeList(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
const validLine=i=>i&&findProduct(i.id)&&sizes.includes(i.size)&&Number.isSafeInteger(i.quantity)&&i.quantity>0;
let cart=[],wishlist=[];
function loadStore(){
 const restored=[];
 for(const item of readList('rivane-cart').filter(validLine)){
  const remaining=stockLimit(item.id)-restored.filter(line=>line.id===item.id).reduce((sum,line)=>sum+line.quantity,0);
  if(remaining>0){
   const count=Math.min(item.quantity,remaining),existing=restored.find(line=>line.id===item.id&&line.size===item.size);
   if(existing)existing.quantity+=count;
   else restored.push({...item,quantity:count});
  }
 }
 cart=restored;
 wishlist=[...new Set(readList('rivane-wishlist').filter(id=>findProduct(id)))];
}
loadStore();
const cartCount=()=>cart.reduce((n,i)=>n+i.quantity,0);
const subtotal=()=>cart.reduce((n,i)=>n+findProduct(i.id).price*i.quantity,0);
function save(){
 writeList('rivane-cart',cart);writeList('rivane-wishlist',wishlist);
 document.querySelectorAll('[data-count],[data-cart-count]').forEach(el=>{const n=cartCount();el.textContent=n;el.hidden=!n;});
 document.querySelectorAll('[data-wishlist-count]').forEach(el=>{el.textContent=wishlist.length;el.hidden=!wishlist.length;});
}
const remainingStock=id=>Math.max(0,stockLimit(id)-cart.filter(i=>i.id===id).reduce((sum,i)=>sum+i.quantity,0));
/* Returns false when the line is already at the per-item limit. */
function addItem(id,size,quantity=1){
 const product=findProduct(id);
 if(!product||!Number.isSafeInteger(product.price)||product.price<=0||!sizes.includes(size)||!Number.isSafeInteger(quantity)||quantity<1)return false;
 const line=cart.find(i=>i.id===id&&i.size===size);
 const amount=Math.min(quantity,remainingStock(id));
 if(amount<1)return false;
 if(line)line.quantity+=amount;else cart.push({id,size,quantity:amount});
 save();document.dispatchEvent(new CustomEvent('rivane:added',{detail:{id}}));return true;
}
function changeQuantity(id,size,change){
 const line=cart.find(i=>i.id===id&&i.size===size);if(!line)return;
 if(change==='remove')cart=cart.filter(i=>i!==line);else{const adjustment=Number(change);if(!Number.isSafeInteger(adjustment))return;line.quantity+=Math.min(remainingStock(id),adjustment);if(line.quantity<1)cart=cart.filter(i=>i!==line);}
 save();
}
function toggleWishlist(id){if(!findProduct(id))return false;wishlist=wishlist.includes(id)?wishlist.filter(x=>x!==id):[...wishlist,id];save();return wishlist.includes(id);}
function toast(message){
 let el=document.querySelector('[data-toast]');
 if(!el){el=document.createElement('div');el.className='toast';el.setAttribute('role','status');el.setAttribute('aria-live','polite');el.dataset.toast='';document.body.append(el);}
 el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2600);
}
function rememberViewed(id){writeList('rivane-viewed',[id,...readList('rivane-viewed').filter(x=>x!==id&&findProduct(x))].slice(0,6));}
const recentlyViewed=()=>readList('rivane-viewed').filter(id=>findProduct(id)).map(findProduct);
/* Lists and thumbnails use the 640px copy in jewels/small/; every product photo in jewels/ needs one (tested). */
const smallPhoto=src=>String(src).replace(/^jewels\/(?=[^/]+\.webp$)/,'jewels/small/');
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Keep bag and wishlist in step when another tab changes them. */
window.addEventListener('storage',e=>{if(e.key==='rivane-cart'||e.key==='rivane-wishlist'){loadStore();save();document.dispatchEvent(new Event('rivane:sync'));}});
/* Contact details and announcement from the admin Settings tab. */
const telHref=settings.phone?'tel:'+settings.phone.replace(/[^+\d]/g,''):'';
function applySettings(){
 document.querySelectorAll('[data-site-contact]').forEach(el=>{el.innerHTML=(settings.phone?`<a href="${telHref}">${escapeHtml(settings.phone)}</a><br>`:'')+(settings.address?`${escapeHtml(settings.address)}<br>`:"")+(settings.email?`<a href="mailto:${escapeHtml(settings.email)}">${escapeHtml(settings.email)}</a>`:'Email coming soon.');});
 document.querySelectorAll('[data-site-phone]').forEach(el=>{if(!settings.phone){el.hidden=true;return;}el.href=telHref;el.textContent=(el.dataset.prefix||'')+settings.phone;});
 document.querySelectorAll('[data-site-announcement]').forEach(el=>{el.textContent=settings.announcement||'';el.hidden=!settings.announcement;});
}
applySettings();
/* Official social accounts, shown in every footer. */
const socials=[
 ['Instagram','https://www.instagram.com/houseofjewelux/','<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>'],
 ['YouTube','https://www.youtube.com/@house_of_jewelux','<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>'],
 ['Facebook','https://www.facebook.com/houseofjewelux','<path d="M17 3h-2.5A4.5 4.5 0 0 0 10 7.5V10H7v4h3v7h4v-7h3l1-4h-4V8a1 1 0 0 1 1-1h2z"/>'],
 ['Pinterest','https://www.pinterest.com/houseofjewelux/','<circle cx="12" cy="12" r="9.5"/><path d="m10 19 2.5-10M9 13c-2.5-4 1-6.5 3.5-6.5s4.5 2 3.5 5-4 3.5-4.800 1.500"/>'],
];
document.querySelectorAll('[data-site-social]').forEach(el=>el.insertAdjacentHTML('beforeend',`<div class="store-footer__social">${socials.map(([name,url,icon])=>`<a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${name}" title="${name}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></a>`).join('')}</div>`));
/* Contact links open a WhatsApp chat. Their own href, the contact page, stays as the fallback. */
const whatsappNumber=String(settings.whatsapp||settings.phone||'').replace(/\D/g,'');
const whatsappChat=/^[1-9]\d{7,14}$/.test(whatsappNumber)?`https://wa.me/${whatsappNumber}?text=${encodeURIComponent('Hi House of Jewelux, I’d like to know more about your jewellery.')}`:'';
if(whatsappChat)document.addEventListener('click',event=>{
 const link=event.target.closest?.('a[href="info.html?topic=contact"]');
 if(!link||link.closest('.info-nav')||link.hasAttribute('data-product-order')||link.hasAttribute('data-bag-order')||link.id==='checkout-enquiry')return;
 link.href=whatsappChat;link.target='_blank';link.rel='noopener noreferrer';
},true);
/* Mailing list. shortcut: sign-ups arrive as WhatsApp messages, move to an email service when one is chosen. */
document.querySelectorAll('[data-mailing-list]').forEach(form=>{
 if(!whatsappChat)return;
 form.hidden=false;
 form.addEventListener('submit',event=>{event.preventDefault();window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent('Please add me to the House of Jewelux mailing list: '+form.querySelector('input').value.trim())}`,'_blank','noopener');});
});
/* Page titles and descriptions from the admin SEO tab, so edits show without a redeploy. */
(()=>{if(typeof location==='undefined')return;const file=location.pathname.split('/').pop()||'index.html',key={'index.html':'home','shop.html':'shop','about.html':'about','blog.html':'blog'}[file],p=key&&site.seo?.[key];if(!p)return;document.title=p.title;document.querySelector('meta[name=description]')?.setAttribute('content',p.description);})();
