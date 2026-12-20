import test from 'node:test';
import assert from 'node:assert/strict';
import {beginPayment,verifyPayment,indiaTotals} from '../lib/online-checkout.mjs';

test('tax math keeps free shipping and handles both approved price configurations',()=>{
  assert.deepEqual(indiaTotals(12000000,'added'),{subtotal:12000000,gst:360000,shipping:0,total:12360000});
  assert.deepEqual(indiaTotals(12000000,'included'),{subtotal:12000000,gst:349515,shipping:0,total:12000000});
  assert.throws(()=>indiaTotals(12000000,'unknown'));
});

test('the last piece can be held once and requires the full verified payment before email',async()=>{
  let ledger={};
  let writes=Promise.resolve();
  const links=new Map();
  const mail=[];
  const deps={
    taxMode:'added',origin:'https://example.test',
    loadContent:async()=>({products:[{id:'radiant',name:'Radiant',price:120000,stockQuantity:1,published:true}]}),
    read:async()=>structuredClone(ledger),
    change(fn){
      const result=writes.then(()=>{
        const copy=structuredClone(ledger);
        const value=fn(copy);
        ledger=copy;
        return structuredClone(value);
      });
      writes=result.catch(()=>{});
      return result;
    },
    provider:{
      byReference:async reference=>[...links.values()].find(link=>link.reference_id===reference),
      fetch:async id=>links.get(id),
      async create(order){
        assert.equal(ledger[order.key].status,'held');
        const link={id:'plink_Radiant',reference_id:order.reference,amount:order.total,amount_paid:0,
          currency:'INR',status:'created',short_url:'https://rzp.io/i/radiant'};
        links.set(link.id,link);
        return link;
      },
    },
    async email(order,body){assert.equal(ledger[order.key].status,'paid');assert.match(body,/Total paid: INR 1,23,600.00/);mail.push(order.reference);return true;},
  };
  const customer={fullName:'Test Customer',phone:'9876543210',email:'test@example.test',address:'Test Street',city:'Jaipur',state:'Rajasthan',pin:'302001'};
  const key='dc52237c-7e26-453e-9472-a17d4217cb09',other='3e18a0d3-83c4-4614-b1de-5b37c1af35f1';
  const items=[{id:'radiant',size:'One size',quantity:1,price:120000}];
  await assert.rejects(beginPayment({key,customer,items:[{...items[0],price:1}]},deps),{status:409});
  const [first,second]=await Promise.allSettled([beginPayment({key,customer,items},deps),beginPayment({key:other,customer,items},deps)]);
  assert.equal(first.value.paymentUrl,'https://rzp.io/i/radiant');
  assert.equal(second.reason.status,409);
  assert.equal((await verifyPayment(key,deps)).status,'pending');
  const link=links.get('plink_Radiant');
  link.status='paid';
  link.amount_paid=1;
  assert.equal((await verifyPayment(key,deps)).status,'pending');
  assert.equal(mail.length,0);
  link.amount_paid=12360000;
  assert.equal((await verifyPayment(key,deps)).status,'paid');
  assert.equal((await verifyPayment(key,deps)).emailAccepted,true);
  assert.equal(mail.length,1);
});
