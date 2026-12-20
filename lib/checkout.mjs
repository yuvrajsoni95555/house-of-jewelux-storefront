import { createHash, randomUUID } from 'node:crypto';

const money = amount => 'INR ' + amount.toLocaleString('en-IN');
const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max + 1) : '';
const respond = (res, status, body) => {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(body));
};

export async function checkout(req, res, {store, config, sendMail}){
  const enabled = Boolean(config.enabled && config.sender && config.mailKey);
  if(req.method==='GET') return respond(res,200,{enabled});
  if(req.method!=='POST') return respond(res,405,{error:'Method not allowed.'});
  if(!enabled) return respond(res,503,{error:'Online order requests are temporarily unavailable.'});
  if(req.headers.origin!==config.origin || req.headers['content-type']?.split(';')[0]!=='application/json')
    return respond(res,403,{error:'Submit the request from the storefront.'});

  try {
    let body=req.body;
    if(body===undefined){
      let raw='';
      for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>8192)return respond(res,413,{error:'Order request too large.'});}
      body=raw;
    }
    if(typeof body==='string'){
      if(Buffer.byteLength(body)>8192)return respond(res,413,{error:'Order request too large.'});
      try{body=JSON.parse(body);}catch{return respond(res,400,{error:'Invalid order request.'});}
    }
    if(!body || !Array.isArray(body.items) || !body.items.length || body.items.length>12 ||
       !/^[0-9a-f-]{36}$/.test(body.key||'')) return respond(res,400,{error:'Review the items in your bag.'});
    const limits={fullName:100,email:254,phone:10,address:300,landmark:100,city:100,state:80,pin:6};
    const customer=Object.fromEntries(Object.entries(limits).map(([key,max])=>[key,text(body.customer?.[key],max)]));
    if(Object.entries(limits).some(([key,max])=>customer[key].length>max||(key!=='landmark'&&!customer[key]) ) ||
       !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) || !/^[6-9]\d{9}$/.test(customer.phone) || !/^[1-9]\d{5}$/.test(customer.pin))
      return respond(res,400,{error:'Check your contact and delivery details.'});

    const signature=createHash('sha256').update(JSON.stringify([customer,body.items])).digest('hex');
    let order=await store.readOrder(body.key);
    if(!order){
      const {products}=await store.loadContent();
      const quantities=new Map(),items=[];
      for(const line of body.items){
        const p=products.find(product=>product.id===line?.id && product.published);
        const allowedSizes=p?.kind==='Rings' ? (p.availableSizes||'').split(/[,;/\s]+/) : ['One size'];
        if(!p || !Number.isSafeInteger(p.price) || p.price<=0 || p.price!==line.price ||
           !Number.isInteger(line.quantity) || line.quantity<1 || line.quantity>10 || !allowedSizes.includes(line.size))
          return respond(res,409,{error:'An item, price or size changed. Review your bag and try again.'});
        const quantity=(quantities.get(p.id)||0)+line.quantity;
        if(quantity>10 || (Number.isInteger(p.stockQuantity) && quantity>p.stockQuantity))
          return respond(res,409,{error:'The requested quantity is unavailable.'});
        quantities.set(p.id,quantity);
        items.push({id:p.id,name:p.name,size:line.size,quantity:line.quantity,price:p.price});
      }
      order={reference:'JX-'+randomUUID().toUpperCase(),status:'pending_review',customer,items,signature,shipping:0,
        subtotal:items.reduce((sum,line)=>sum+line.price*line.quantity,0),createdAt:new Date().toISOString()};
      order=await store.createOrder(body.key,order);
    }
    if(order.signature!==signature)return respond(res,409,{error:'Refresh checkout before submitting a different request.'});
    const mailText=[
      'We received your House of Jewelux order request.', 'Reference: '+order.reference,
      ...order.items.map(i=>i.quantity+' × '+i.name+' ('+i.size+') — '+money(i.price*i.quantity)),
      'Items subtotal: '+money(order.subtotal),
      'Shipping within India: free. Availability and the final tax treatment will be confirmed before payment. No payment has been taken.',
    ].join('\n');
    let emailAccepted=false;
    try{emailAccepted=await sendMail(order,mailText,config);}catch{}
    return respond(res,201,{reference:order.reference,emailAccepted});
  } catch {
    return respond(res,503,{error:'We could not complete this request. Try again from this page.'});
  }
}

export async function sendOrderEmail(order, message, config){
  const response=await fetch('https://api.resend.com/emails',{
    method:'POST',signal:AbortSignal.timeout(7000),
    headers:{Authorization:'Bearer '+config.mailKey,'Content-Type':'application/json','Idempotency-Key':order.reference},
    body:JSON.stringify({from:config.sender,to:[order.customer.email],subject:(config.subject||'House of Jewelux order request')+' '+order.reference,text:message}),
  });
  return response.ok;
}
