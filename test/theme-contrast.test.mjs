import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Reads the palettes from theme.css and checks the text pairs against WCAG AA (4.5:1).
const css=readFileSync('theme.css','utf8');
const block=selector=>{
 const body=css.slice(css.indexOf(selector+'{')+selector.length+1);
 return Object.fromEntries([...body.slice(0,body.indexOf('}')).matchAll(/--([\w-]+):(#[0-9a-f]{6})/gi)].map(m=>[m[1],m[2]]));
};
const home=block('html:root,html [data-theme]');
const themes={home,women:{...home,...block('html [data-theme=women]')},men:{...home,...block('html [data-theme=men]')}};
const lum=hex=>{
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
};
const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
const pairs=[['text','bg'],['text','surface'],['muted','bg'],['muted','surface'],['accent-text','accent'],['accent-text','accent-hover'],['footer-text','footer-bg'],['footer-muted','footer-bg']];

for(const [name,t] of Object.entries(themes))test(`${name} theme text meets WCAG AA`,()=>{
 for(const [fg,bg] of pairs){
  assert.ok(t[fg]&&t[bg],`${name}: --${fg} or --${bg} missing`);
  const r=ratio(t[fg],t[bg]);
  assert.ok(r>=4.5,`${name}: --${fg} on --${bg} is ${r.toFixed(2)}:1`);
 }
});

test('accent is readable as link text on light themes and on men',()=>{
 for(const t of Object.values(themes))assert.ok(ratio(t.accent,t.bg)>=4.5,`${t.accent} on ${t.bg}`);
});

test('white text is never placed on light pink',()=>{
 // The pale petal shades are decoration only: white text on them fails AA.
 for(const c of ['petal-1','petal-2','surface'])assert.ok(ratio('#FFFFFF',themes.women[c])<4.5);
 assert.doesNotMatch(css,/color:\s*(#fff\b|#ffffff|white)[^}]*background:\s*var\(--(petal|surface)/i);
});

test('every page loads theme.css',async()=>{
 const {readdirSync}=await import('node:fs');
 for(const f of readdirSync('.').filter(f=>f.endsWith('.html')))assert.match(readFileSync(f,'utf8'),/href="theme\.css/,f);
});
