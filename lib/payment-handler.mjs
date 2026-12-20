import { get, head, put, BlobNotFoundError, BlobPreconditionFailedError } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';
import { beginPayment, verifyPayment } from './online-checkout.mjs';
import { razorpayLinks } from './razorpay-links.mjs';
import { sendOrderEmail } from './checkout.mjs';
import { checkoutTaxMode } from '../pricing.js';

function send(res,status,data){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}

function blobOrders(file){
  async function snapshot(){
    let before;
    try{before=await head(file);}
    catch(error){if(error instanceof BlobNotFoundError)return {orders:{},etag:null};throw error;}
    const blob=await get(file,{access:'private',useCache:false});
    if(blob?.statusCode!==200)throw new Error('Checkout storage is unavailable.');
    const orders=await new Response(blob.stream).json();
    if((await head(file)).etag!==before.etag)throw new BlobPreconditionFailedError();
    return {orders,etag:before.etag};
  }
  return {
    read:async()=>(await snapshot()).orders,
    async change(update){
      for(let i=0;i<5;i++){
        let etag;
        try{
          const record=await snapshot();
          etag=record.etag;
          const previous=JSON.stringify(record.orders);
          const output=update(record.orders);
          const next=JSON.stringify(record.orders);
          if(next!==previous)await put(file,next,{access:'private',contentType:'application/json',addRandomSuffix:false,
            allowOverwrite:!!etag,...(etag?{ifMatch:etag}:{})});
          return output;
        }catch(error){
          if(error instanceof BlobPreconditionFailedError)continue;
          // Simultaneous initial creation may report a duplicate instead of a precondition error.
          if(etag===null && /already exists/i.test(error.message))continue;
          throw error;
        }
      }
      throw new Error('Checkout is busy. Please retry.');
    },
  };
}

export async function withPaidInventory(content){
  if(process.env.VERCEL_ENV!=='production')return content;
  const orders=await blobOrders('online-orders/production.json').read();
  const sold=new Map();
  for(const order of Object.values(orders)){
    if(order.status!=='paid')continue;
    for(const {id,quantity} of order.items)sold.set(id,(sold.get(id)||0)+quantity);
  }
  return {...content,products:content.products.map(p=>sold.has(p.id)&&Number.isSafeInteger(p.stockQuantity)?
    {...p,stockQuantity:Math.max(0,p.stockQuantity-sold.get(p.id))}:p)};
}

export async function paymentHandler(req,res,url,loadContent){
  const {ONLINE_CHECKOUT_ENABLED,RAZORPAY_KEY_ID,RAZORPAY_KEY_SECRET,
    ORDER_EMAIL_FROM,RESEND_API_KEY,CHECKOUT_WEBHOOK_TOKEN,VERCEL_ENV,CHECKOUT_ORIGIN}=process.env;
  const production=VERCEL_ENV==='production';
  const origin=production?'https://houseofjewelux.com':CHECKOUT_ORIGIN;
  const configured=Boolean(origin&&RAZORPAY_KEY_ID?.startsWith(production?'rzp_live_':'rzp_test_')&&RAZORPAY_KEY_SECRET&&
    ORDER_EMAIL_FROM&&RESEND_API_KEY&&CHECKOUT_WEBHOOK_TOKEN?.length>=32);
  const enabled=configured&&ONLINE_CHECKOUT_ENABLED==='true';
  const route=url.searchParams.get('route');
  if(route==='checkout'&&req.method==='GET')return send(res,200,{enabled,mode:enabled?'online':null,taxMode:checkoutTaxMode});
  if(!configured)return send(res,503,{error:'Online checkout is unavailable.'});

  const deps={...blobOrders(production?'online-orders/production.json':'online-orders/test.json'),loadContent,origin,taxMode:checkoutTaxMode,
    provider:razorpayLinks(RAZORPAY_KEY_ID,RAZORPAY_KEY_SECRET),
    email:(order,message)=>sendOrderEmail(order,message,{sender:ORDER_EMAIL_FROM,mailKey:RESEND_API_KEY,subject:'House of Jewelux order confirmed'}),
  };
  try{
    if(route==='payment-status'&&req.method==='GET'){
      const result=await verifyPayment(url.searchParams.get('checkout'),deps);
      return send(res,200,result);
    }
    if(route==='payment-webhook'&&req.method==='POST'){
      const token=Buffer.from(url.searchParams.get('token')||'');
      const expected=Buffer.from(CHECKOUT_WEBHOOK_TOKEN);
      if(token.length!==expected.length || !timingSafeEqual(token,expected))return send(res,404,{});
      const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
      const hinted=body?.payload?.payment_link?.entity;
      // The webhook only wakes up reconciliation. Amount and status come directly from Razorpay.
      if(!hinted?.id||!hinted.reference_id)return send(res,200,{ok:true});
      const order=Object.values(await deps.read()).find(o=>o.linkId===hinted.id&&o.reference===hinted.reference_id);
      if(!order)return send(res,200,{ok:true});
      const result=await verifyPayment(order.key,deps);
      if(result.status==='paid'&&!result.emailAccepted&&Date.now()-(order.paidAt||Date.now())<23*60*60*1000)
        return send(res,503,{ok:false});
      return send(res,200,{ok:true});
    }
    if(route!=='checkout'||req.method!=='POST')return send(res,405,{error:'Method not allowed.'});
    if(!enabled)return send(res,503,{error:'Online checkout is unavailable.'});
    if(req.headers.origin!==origin||req.headers['content-type']?.split(';')[0]!=='application/json')
      return send(res,403,{error:'Submit checkout from the storefront.'});
    const raw=typeof req.body==='string'?req.body:JSON.stringify(req.body??null);
    if(Buffer.byteLength(raw)>8192)return send(res,413,{error:'Checkout request is too large.'});
    let body;
    try{body=JSON.parse(raw);}catch{return send(res,400,{error:'Invalid checkout request.'});}
    return send(res,200,await beginPayment(body,deps));
  }catch(error){
    return send(res,error.status||503,{error:error.status?error.message:'Could not complete checkout. Please try again.'});
  }
}
