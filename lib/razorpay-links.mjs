export function razorpayLinks(keyId,keySecret){
  async function request(path,body){
    const response=await fetch('https://api.razorpay.com/v1/payment_links'+path,{
      method:body?'POST':'GET',
      signal:AbortSignal.timeout(8000),
      headers:{Authorization:'Basic '+Buffer.from(keyId+':'+keySecret).toString('base64'),'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined,
    });
    if(!response.ok)throw new Error('Razorpay could not complete the request.');
    return response.json();
  }
  return {
    fetch:id=>request('/'+encodeURIComponent(id)),
    async byReference(reference){
      const result=await request('?reference_id='+encodeURIComponent(reference));
      return result.payment_links?.find(link=>link.reference_id===reference);
    },
    create:(order,returnUrl)=>request('',{
      amount:order.total,currency:'INR',accept_partial:false,reference_id:order.reference,
      expire_by:Math.floor(order.expiresAt/1000),description:'House of Jewelux order',
      notify:{sms:false,email:false},reminder_enable:false,
      callback_url:returnUrl,callback_method:'get',
    }),
  };
}
