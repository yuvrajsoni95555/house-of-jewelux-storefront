import test from 'node:test';
import assert from 'node:assert/strict';
import {checkout} from '../lib/checkout.mjs';

test('an unpaid order request is saved once, prices are checked, and email follows storage', async () => {
  const records = new Map();
  const config = {enabled:true,sender:'sender@example.test',mailKey:'stub',origin:'https://houseofjewelux.com'};
  const store = {
    loadContent:async()=>({products:[{id:'radiant',name:'Earrings',published:true,price:120000}]}),
    readOrder:async key=>records.get(key),
    createOrder:async(key,order)=>{assert.ok(!records.has(key)); records.set(key,order); return order;},
  };
  const sent=new Set();
  const sendMail=async(order, message)=>{
    assert.ok([...records.values()].includes(order));
    assert.match(message,/No payment has been taken/);
    sent.add(order.reference);
    return true;
  };
  const customer={fullName:'Test Customer',email:'customer@example.test',phone:'9876543210',address:'Test Street',city:'Jaipur',state:'Rajasthan',pin:'302001'};
  const items=[{id:'radiant',quantity:1,size:'One size',price:120000}];
  const key='dc52237c-7e26-453e-9472-a17d4217cb09';
  async function submit(body, settings=config){
    const req={method:'POST',headers:{origin:config.origin,'content-type':'application/json'},body};
    const result={};
    await checkout(req,{writeHead(status){result.status=status;},end(data){result.body=JSON.parse(data);}},
      {store,config:settings,sendMail});
    return result;
  }
  assert.equal((await submit({key,customer,items}, {...config, enabled:false})).status,503);
  assert.equal((await submit({key,customer,items:[{...items[0],price:1}]})).status,409);
  assert.equal(records.size,0);
  const first=await submit({key,customer,items});
  assert.equal(first.status,201);
  assert.equal(first.body.emailAccepted,true);
  const retry=await submit({key,customer,items});
  assert.equal(retry.body.reference,first.body.reference);
  assert.equal(records.size,1);
  assert.equal(records.get(key).subtotal,120000);
  assert.equal(records.get(key).status,'pending_review');
  assert.equal(sent.size,1);
  assert.equal((await submit({key,customer:{...customer,email:'another@example.test'},items})).status,409);
});
