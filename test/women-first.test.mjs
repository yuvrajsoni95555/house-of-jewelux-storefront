import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('women’s pieces lead the catalogue and saved order is kept within each group',()=>{
 const products=[['m1','men'],['w1','women'],['m2','men'],['w2','women']].map(([id,collection])=>({id,collection}));
 const window={RIVANE:{products},addEventListener(){}};
 const context=vm.createContext({window,localStorage:{getItem:()=>null,setItem(){}},document:{querySelectorAll:()=>[]}});
 vm.runInContext(readFileSync('catalog.js','utf8')+';this.ids=products.map(p=>p.id).join()',context);
 assert.equal(context.ids,'w1,w2,m1,m2');
});

test('search finds whole words, collections and small typos',()=>{
 const products=[
  {id:'studs',name:'Radiant Stud Earrings',kind:'Earrings',color:'Silver tone',collection:'women'},
  {id:'link',name:'Link Ring',kind:'Rings',color:'Rose tone',collection:'women'},
  {id:'cuffs',name:'Canary Cufflinks',kind:'Cufflinks',color:'Gold tone',collection:'men'}];
 const context=vm.createContext({window:{RIVANE:{products},addEventListener(){}},localStorage:{getItem:()=>null,setItem(){}},document:{querySelectorAll:()=>[]}});
 vm.runInContext(readFileSync('catalog.js','utf8')+';this.find=q=>searchProducts(q).map(p=>p.id).join()',context);
 assert.deepEqual(['ring','rings','earing','women','men','gold cufflinks','silver ring','diamond',''].map(context.find),
  ['link','link','studs','studs,link','cuffs','cuffs','studs,link','','studs,link,cuffs']);
});

test('every product photo and Journal cover in jewels/ has a light copy for lists',()=>{
 const content=JSON.parse(readFileSync('data/content.json','utf8'));
 const photos=[...content.products.flatMap(p=>[p.image,p.flat]),...content.posts.map(p=>p.cover)].filter(src=>src?.startsWith('jewels/'));
 for(const src of photos)assert.ok(readFileSync(src.replace('jewels/','jewels/small/')).length<120_000,src);
});
