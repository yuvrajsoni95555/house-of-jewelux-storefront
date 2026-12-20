import { indiaTotals } from './pricing.js';

(() => {
  const params=new URLSearchParams(location.search);
  const showMoney=paise=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(paise/100);
  const receipt=document.querySelector('#receipt-message');
  if(receipt){
    const title=document.querySelector('#receipt-title');
    const label=document.querySelector('#receipt-label');
    const key=params.get('checkout');
    const statusUrl='/api/payment-status?'+new URLSearchParams({checkout:key||''});
    const statuses={
      expired:'This payment link expired. Go back to your bag to start again.',
      unavailable:'No order is available for this checkout. Return to your bag.',
      pending:'Payment is still being checked. If you already paid, keep this page open or refresh it before trying again.',
    };
    async function check(attempt=0){
      if(!key){title.textContent='No receipt available.';receipt.textContent=statuses.unavailable;return;}
      try{
        const response=await fetch(statusUrl,{cache:'no-store'});
        if(!response.ok)throw new Error();
        const order=await response.json();
        if(order.status==='paid'){
          title.textContent='Thank you.';
          label.textContent='PAYMENT CONFIRMED';
          receipt.textContent='Order '+order.reference+' · '+showMoney(order.total)+'. '+
            (order.emailAccepted?'We have queued your confirmation email.':'Please keep this reference. We could not queue the confirmation email yet.');
          try{
            const basket=JSON.parse(sessionStorage.getItem('jewelux-payment-basket')||'null');
            if(basket?.key===key){
              loadStore();
              if(JSON.stringify(cart)===basket.items){cart=[];save();}
              sessionStorage.removeItem('jewelux-payment-basket');
            }
          }catch{}
          return;
        }
        title.textContent=order.status==='pending'?'Checking your order.':'Payment not confirmed.';
        receipt.textContent=statuses[order.status]||statuses.unavailable;
        if(order.status==='pending'&&attempt<5)setTimeout(()=>check(attempt+1),3000);
      }catch{
        title.textContent='Payment status unavailable.';
        receipt.textContent='Refresh this page to check again. If you already paid, wait for confirmation before retrying payment.';
      }
    }
    check();
    return;
  }

  const form=document.querySelector('#checkout-form');
  if(!form)return;
  const notice=document.querySelector('.checkout-notice');
  const submit=document.querySelector('#place-order');
  const status=document.querySelector('#checkout-status');
  const totalPanel=document.querySelector('#checkout-total');
  const enquiry=document.querySelector('#checkout-enquiry');
  let requestKey,requestSignature,busy=false;

  function refreshEnquiry(totals){
    const number=String(settings.whatsapp||settings.phone||'').replace(/\D/g,'');
    if(!/^[1-9]\d{7,14}$/.test(number))return;
    const siteOrigin='https://houseofjewelux.com/';
    const message=['Hi House of Jewelux, I’d like to enquire about an order.'];
    for(const {id,size,quantity} of cart){
      const product=findProduct(id);
      const productUrl=new URL('product.html',siteOrigin);
      productUrl.searchParams.set('id',id);
      message.push('',product.name+' × '+quantity+' · '+showMoney(product.price*quantity*100));
      if(size&&size!=='One size')message.push('Size: '+size);
      message.push('Product: '+productUrl.href);
      if(product.image){
        const photo=new URL(product.image,siteOrigin);
        if(photo.protocol==='https:')message.push('Photo: '+photo.href);
      }
    }
    if(cart.length)message.push('','Items subtotal: '+showMoney(totals.subtotal),'GST (3%): '+showMoney(totals.gst),
      'Delivery within India: Free','Order total: '+showMoney(totals.total));
    enquiry.href='https://wa.me/'+number+'?text='+encodeURIComponent(message.join('\n'));
    enquiry.target='_blank';
    enquiry.rel='noopener noreferrer';
    enquiry.textContent='WhatsApp us about this order';
  }

  function renderTotal(){
    const totals=indiaTotals(subtotal()*100);
    const {gst,total}=totals;
    refreshEnquiry(totals);
    totalPanel.hidden=!cart.length;
    totalPanel.innerHTML='<p>GST (3%) <strong>'+showMoney(gst)+
      '</strong></p><p>Order total <strong>'+showMoney(total)+'</strong></p>';
    if(form.dataset.requestsEnabled){
      submit.textContent='Pay '+showMoney(total)+' securely';
      submit.disabled=busy||!cart.length;
    }
  }

  async function configure(){
    try{
      const response=await fetch('/api/checkout',{cache:'no-store'});
      if(!response.ok)return;
      const availability=await response.json();
      if(!availability.enabled || availability.taxMode!=='added')return;
      document.querySelector('#checkout-fields').hidden=false;
      form.dataset.requestsEnabled='yes';
      notice.textContent='Delivery within India is free. You will pay securely on Razorpay and return here for your confirmation.';
      renderTotal();
    }catch{}
  }
  document.addEventListener('rivane:sync',renderTotal);

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!form.dataset.requestsEnabled || busy || !cart.length || !form.reportValidity())return;
    const customer=Object.fromEntries(new FormData(form));
    const items=cart.map(({id,size,quantity})=>({id,size,quantity,price:findProduct(id).price}));
    const signature=JSON.stringify([customer,items]);
    if(signature!==requestSignature){requestKey=crypto.randomUUID();requestSignature=signature;}
    busy=true;
    renderTotal();
    status.textContent='Preparing secure payment…';
    try{
      const response=await fetch('/api/checkout',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({key:requestKey,customer,items}),
      });
      const result=await response.json();
      if(!response.ok || !(result.paymentUrl||result.returnUrl)){
        status.textContent=result.error||'Could not open payment. Try again.';
        return;
      }
      try{sessionStorage.setItem('jewelux-payment-basket',JSON.stringify({key:requestKey,items:JSON.stringify(cart)}));}catch{}
      location.assign(result.paymentUrl||result.returnUrl);
    }catch{
      status.textContent='Could not open payment. Try again from this page.';
    }finally{
      busy=false;
      renderTotal();
    }
  });
  renderTotal();
  configure();
})();
