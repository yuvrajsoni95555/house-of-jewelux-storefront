import { indiaTotals } from './pricing.js';

const origin = 'https://houseofjewelux.com/';
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
export const showMoney = paise => currency.format(paise / 100);

export function orderTotals(lines) {
  return indiaTotals(lines.reduce((sum, line) => sum + line.price * line.quantity * 100, 0));
}

export function totalsMarkup(totals) {
  return '<p>Items subtotal <strong>' + showMoney(totals.subtotal) +
    '</strong></p><p>GST (3%) <strong>' + showMoney(totals.gst) +
    '</strong></p><p>Delivery within India <strong>Free</strong></p><p class="order-total">Order total <strong>' +
    showMoney(totals.total) + '</strong></p>';
}

export function whatsappOrderUrl(lines, phone) {
  const number = String(phone || '').replace(/\D/g, '');
  if (!/^[1-9]\d{7,14}$/.test(number)) return '';
  const message = ['Hi House of Jewelux, I’d like to enquire about an order.'];
  for (const item of lines) {
    const url = new URL('product.html', origin);
    url.searchParams.set('id', item.id);
    message.push('', item.name + ' × ' + item.quantity);
    if (item.size && item.size !== 'One size') message.push('Size: ' + item.size);
    message.push('Product: ' + url.href);
    if (item.image) {
      const photo = new URL(item.image, origin);
      if (photo.protocol === 'https:') message.push('Photo: ' + photo.href);
    }
  }
  const totals = orderTotals(lines);
  if (lines.length && lines.every(item => item.price > 0)) message.push('', 'Items subtotal: ' + showMoney(totals.subtotal),
    'GST (3%): ' + showMoney(totals.gst), 'Delivery within India: Free', 'Order total: ' + showMoney(totals.total));
  return 'https://wa.me/' + number + '?text=' + encodeURIComponent(message.join('\n'));
}

export function setOrderLink(link, lines) {
  const url = whatsappOrderUrl(lines, settings.whatsapp || settings.phone);
  if (!url) return;
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  if (!orders.has(link)) link.addEventListener('click', () => showThanks(link));
  orders.set(link, lines);
}

const orders = new WeakMap();
// WhatsApp opens in its own tab, so this tab moves on to the thank you page. "Enquire" links stay put.
function showThanks(link) {
  if (!link.textContent.trim().startsWith('Order')) return;
  const lines = orders.get(link).map(({ name, size, quantity, price }) => ({ name, size, quantity, price }));
  try { sessionStorage.setItem('jewelux-whatsapp-order', JSON.stringify({ url: link.href, lines })); } catch {}
  setTimeout(() => location.assign('thank-you.html'), 300);
}

export function bagOrderLines() {
  return cart.map(line => ({ ...findProduct(line.id), ...line }));
}

let availability;
export function onlineOrdering() {
  return availability ??= fetch('/api/checkout', { cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(status => status?.enabled === true && status.taxMode === 'added')
    .catch(() => false);
}
