export const checkoutTaxMode='added';

export function indiaTotals(subtotal,taxMode=checkoutTaxMode){
  if(!Number.isSafeInteger(subtotal)||subtotal<0||!['included','added'].includes(taxMode))
    throw new Error('Invalid checkout tax configuration');
  const gst=Math.round(subtotal*3/(taxMode==='included'?103:100));
  return {subtotal,gst,shipping:0,total:subtotal+(taxMode==='added'?gst:0)};
}
