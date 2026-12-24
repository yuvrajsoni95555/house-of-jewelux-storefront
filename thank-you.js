import { showMoney, orderTotals, totalsMarkup } from './ordering.js?v=thanks-1';

let order = null;
try { order = JSON.parse(sessionStorage.getItem('jewelux-whatsapp-order')); } catch {}
if (order?.lines?.length && String(order.url).startsWith('https://wa.me/')) {
  document.querySelector('#thanks-items').innerHTML = order.lines.map(line =>
    '<li><span>' + escapeHtml(line.name) + (line.size && line.size !== 'One size' ? ' · Size ' + escapeHtml(line.size) : '') +
    ' × ' + Number(line.quantity) + '</span><strong>' + showMoney(line.price * line.quantity * 100) + '</strong></li>').join('');
  document.querySelector('#thanks-totals').innerHTML = totalsMarkup(orderTotals(order.lines));
  document.querySelector('#thanks-whatsapp').href = order.url;
  document.querySelector('#thanks-order').hidden = false;
}
