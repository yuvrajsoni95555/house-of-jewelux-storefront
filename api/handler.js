import { get } from '@vercel/blob';
import { createAdmin } from '../lib/admin.mjs';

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
 // The retired owner panel has no public login or write endpoints.
 if(!['site.js','robots.txt','sitemap.xml'].includes(route) && !route.startsWith('media/')){
  res.statusCode=404;
  return res.end('Not found');
 }
 return handle(req,res,route);
}
