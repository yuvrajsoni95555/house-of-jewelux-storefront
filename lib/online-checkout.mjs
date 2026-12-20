import { createHash, randomUUID } from 'node:crypto';
import { indiaTotals } from '../pricing.js';
export { indiaTotals } from '../pricing.js';

const checkoutKey = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const providerId = /^plink_[A-Za-z0-9]+$/;
const fail = (status, message) => Object.assign(new Error(message), {status});
const format = paise => 'INR ' + (paise/100).toLocaleString('en-IN',{minimumFractionDigits:2});

function parseCheckout(body){
  if(!checkoutKey.test(body?.key||'') || !Array.isArray(body.items) || !body.items.length || body.items.length>12)
    throw fail(400,'Review the items in your bag.');
  const limits={fullName:100,email:254,phone:10,address:300,landmark:100,city:100,state:80,pin:6};
  const customer={};
  for(const [field,max] of Object.entries(limits)){
    const value=typeof body.customer?.[field]==='string'?body.customer[field].trim():'';
    if(value.length>max || (!value && field!=='landmark'))throw fail(400,'Check your contact and delivery details.');
    customer[field]=value;
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)||!/^[6-9]\d{9}$/.test(customer.phone)||!/^[1-9]\d{5}$/.test(customer.pin))
    throw fail(400,'Check your email, Indian mobile number and PIN code.');
  const items=body.items.map(item=>{
    if(!item||typeof item.id!=='string'||!/^[a-z0-9-]{1,40}$/.test(item.id)||typeof item.size!=='string'||item.size.length>30||
       !Number.isSafeInteger(item.price)||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>10)
      throw fail(400,'Review the items in your bag.');
    const {id,price,quantity,size}=item;
    return {id,price,quantity,size};
  });
  return {customer,items,signature:createHash('sha256').update(JSON.stringify([customer,items])).digest('hex')};
}

const matches = (link,order) => providerId.test(link?.id||'') && link.reference_id===order.reference &&
  link.currency==='INR' && link.amount===order.total;

async function settle(order,link,deps){
  if(!matches(link,order)||link.id!==order.linkId)throw fail(409,'Payment could not be matched to this order.');
  if(link.status==='paid' && link.amount_paid===order.total){
    const paid=await deps.change(orders=>{
      const current=orders[order.key];
      if(!current||current.linkId!==link.id)throw fail(409,'Payment needs review.');
      return current.status==='paid'?current:(orders[order.key]={...current,status:'paid',paidAt:Date.now()});
    });
    if(paid.emailAccepted || Date.now()-paid.paidAt>23*60*60*1000)return paid;
    const message=['Thank you for your House of Jewelux order.','Order reference: '+paid.reference,
      ...paid.items.map(item=>item.quantity+' × '+item.name+' ('+item.size+')'),
      'GST (3%): '+format(paid.gst),'Delivery within India: free','Total paid: '+format(paid.total)].join('\n');
    let emailAccepted=false;
    try{emailAccepted=await deps.email(paid,message);}catch{}
    if(!emailAccepted)return paid;
    return deps.change(orders=>orders[paid.key]={...orders[paid.key],emailAccepted:true});
  }
  if(['expired','cancelled'].includes(link.status) && link.amount_paid===0){
    await deps.change(orders=>{
      if(orders[order.key]?.status==='held' && orders[order.key].linkId===link.id)delete orders[order.key];
    });
    return {...order,status:'expired'};
  }
  return order;
}

export async function beginPayment(body,deps){
  const {customer,items,signature}=parseCheckout(body);
  const key=body.key;
  const {products}=await deps.loadContent();
  for(const order of Object.values(await deps.read())){
    if(order.status==='held' && order.linkId && order.expiresAt<=Date.now() &&
       order.items.some(held=>items.some(item=>item.id===held.id)))
      await settle(order,await deps.provider.fetch(order.linkId),deps);
  }
  const order=await deps.change(orders=>{
    if(orders[key]){
      if(orders[key].signature!==signature)throw fail(409,'Start a fresh checkout after changing your details.');
      return orders[key];
    }
    const quantities=new Map();
    const validated=items.map(line=>{
      const p=products.find(product=>product.id===line.id&&product.published);
      const sizes=p?.kind==='Rings'?String(p.availableSizes||'').split(/[,;/\s]+/):['One size'];
      if(!p||p.price<=0||p.price!==line.price||!sizes.includes(line.size))
        throw fail(409,'An item, price or size changed. Review your bag.');
      const requested=(quantities.get(p.id)||0)+line.quantity;
      const allocated=Object.values(orders).flatMap(o=>o.items).filter(i=>i.id===p.id).reduce((sum,i)=>sum+i.quantity,0);
      if(!Number.isSafeInteger(p.stockQuantity)||allocated+requested>p.stockQuantity)
        throw fail(409,'A piece in your bag is no longer available for checkout.');
      quantities.set(p.id,requested);
      return {...line,name:p.name};
    });
    const subtotal=validated.reduce((sum,item)=>sum+item.price*item.quantity*100,0);
    return orders[key]={key,signature,customer,items:validated,status:'held',
      reference:'JX-'+randomUUID().replaceAll('-','').toUpperCase(),expiresAt:Date.now()+30*60*1000,
      ...indiaTotals(subtotal,deps.taxMode)};
  });
  const returnUrl=deps.origin+'/order-received.html?checkout='+key;
  if(order.status==='paid')return {returnUrl};
  let link;
  if(order.linkId)link=await deps.provider.fetch(order.linkId);
  else{
    link=await deps.provider.byReference(order.reference);
    if(!link){
      if(order.expiresAt<Date.now()+15*60*1000)throw fail(409,'This reservation needs review. Contact us before retrying.');
      try{link=await deps.provider.create(order,returnUrl);}
      catch(error){link=await deps.provider.byReference(order.reference);if(!link)throw error;}
    }
    if(!matches(link,order))throw fail(409,'Payment could not be matched to this order.');
    await deps.change(orders=>{
      if(!orders[key] || (orders[key].linkId && orders[key].linkId!==link.id))throw fail(409,'Payment needs review.');
      orders[key].linkId=link.id;
    });
    order.linkId=link.id;
  }
  const current=await settle(order,link,deps);
  if(current.status==='paid')return {returnUrl};
  if(current.status==='expired')throw fail(409,'The payment link expired. Review your bag and start again.');
  const url=new URL(link.short_url);
  if(url.protocol!=='https:'||!['rzp.io','razorpay.com'].some(host=>url.hostname===host||url.hostname.endsWith('.'+host)))
    throw fail(503,'Could not open the payment link.');
  return {paymentUrl:url.href};
}

export async function verifyPayment(key,deps){
  const order=checkoutKey.test(key||'')?(await deps.read())[key]:null;
  if(!order)return {status:'unavailable'};
  if(!order.linkId)return {status:'pending'};
  const verified=await settle(order,await deps.provider.fetch(order.linkId),deps);
  if(verified.status!=='paid')return {status:verified.status==='expired'?'expired':'pending'};
  return {status:'paid',reference:verified.reference,total:verified.total,emailAccepted:!!verified.emailAccepted};
}
