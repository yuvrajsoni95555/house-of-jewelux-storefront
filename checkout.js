import { bagOrderLines, onlineOrdering, orderTotals, setOrderLink, showMoney, totalsMarkup } from './ordering.js?v=thanks-1';

(() => {
  const params=new URLSearchParams(location.search);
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

  function renderTotal(){
    const lines=bagOrderLines();
    const totals=orderTotals(lines);
    enquiry.hidden=!lines.length;
    if(lines.length)setOrderLink(enquiry,lines);
    totalPanel.hidden=!lines.length;
    totalPanel.innerHTML=totalsMarkup(totals);
    if(form.dataset.requestsEnabled){
      submit.textContent='Pay '+showMoney(totals.total)+' securely';
      submit.disabled=busy||!lines.length;
    }
  }

  async function configure(){
    if(!await onlineOrdering())return;
    document.querySelector('#checkout-fields').hidden=false;
    form.dataset.requestsEnabled='yes';
    notice.textContent='Delivery within India is free. You will pay securely on Razorpay and return here for your confirmation.';
    enquiry.textContent='Enquire on WhatsApp';
    renderTotal();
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
