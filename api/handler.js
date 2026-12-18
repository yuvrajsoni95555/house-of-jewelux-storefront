import { get, put } from '@vercel/blob';
import { createAdmin } from '../lib/admin.mjs';
import { checkout, sendOrderEmail } from '../lib/checkout.mjs';

// Vercel entry for /api/*, /data/site.js, /robots.txt, /sitemap.xml and /media/* (see vercel.json).
// Content and uploaded images live in the project's private Blob store.
const read=async pathname=>{const r=await get(pathname,{access:'private',useCache:false});if(!r)return null;return Buffer.from(await new Response(r.stream).arrayBuffer());};
const store={
 loadContent:async()=>{const b=await read('content.json');if(!b)throw new Error('content.json is missing from Blob storage');return JSON.parse(b.toString('utf8'));},
 readMedia:name=>read('media/'+name),
};
let handle;
export default async function handler(req,res){
 handle??=createAdmin({store,auth:process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?{publishableKey:process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}:null});
 const route=new URL(req.url,'http://x').searchParams.get('route')||'';
 if(route==='checkout'){
  const readOrder=async key=>{const data=await read('orders/'+key+'.json');return data?JSON.parse(data):null;};
  const createOrder=async(key,order)=>{
   try{await put('orders/'+key+'.json',JSON.stringify(order),{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'});return order;}
   catch(error){const existing=await readOrder(key);if(existing)return existing;throw error;}
  };
  return checkout(req,res,{store:{loadContent:store.loadContent,readOrder,createOrder},sendMail:sendOrderEmail,
    config:{enabled:process.env.CHECKOUT_REQUESTS_ENABLED==='true',origin:'https://houseofjewelux.com',
      sender:process.env.ORDER_EMAIL_FROM,mailKey:process.env.RESEND_API_KEY}});
 }
 // The retired owner panel has no public login or write endpoints.
 if(!['site.js','robots.txt','sitemap.xml'].includes(route) && !route.startsWith('media/')){
  res.statusCode=404;
  return res.end('Not found');
 }
 return handle(req,res,route);
}
