(() => {
  const receipt = document.querySelector('#receipt-message');
  if (receipt) {
    let order;
    try { order = JSON.parse(sessionStorage.getItem('jewelux-order-receipt')); } catch {}
    if (!order?.reference) {
      document.querySelector('#receipt-label').textContent = 'ORDER REQUEST';
      receipt.textContent = 'No order receipt is available in this tab. You can return to your bag.';
      return;
    }
    document.querySelector('#receipt-label').textContent = 'REQUEST RECEIVED';
    receipt.textContent = 'Reference: ' + order.reference + '. We will confirm availability and the final total before payment. ' +
      (order.emailAccepted ? 'A confirmation email has been queued.' : 'We could not queue your confirmation email. Please keep this reference.');
    return;
  }

  const form = document.querySelector('#checkout-form');
  if (!form) return;
  const notice = document.querySelector('.checkout-notice');
  const submit = document.querySelector('#place-order');
  const status = document.querySelector('#checkout-status');
  let requestKey, requestSignature, busy = false;

  async function configure() {
    try {
      const availability = await fetch('/api/checkout', { cache: 'no-store' });
      if (!availability.ok || !(await availability.json()).enabled) return;
      if (!cart.length) return;
      document.querySelector('#checkout-fields').hidden = false;
      document.querySelector('#checkout-enquiry').style.display = 'none';
      form.dataset.requestsEnabled = 'yes';
      notice.textContent = 'Send an order request. We will use these details to confirm availability and the final total. Delivery within India is free. No payment is taken now.';
      submit.textContent = 'Send order request';
      submit.disabled = !cart.length;
    } catch {}
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.dataset.requestsEnabled || busy || !cart.length || !form.reportValidity()) return;
    const customer = Object.fromEntries(new FormData(form));
    const items = cart.map(({id, size, quantity}) => ({id, size, quantity, price:findProduct(id).price}));
    const signature = JSON.stringify([customer, items]);
    if (signature !== requestSignature) {
      requestKey = crypto.randomUUID();
      requestSignature = signature;
    }
    busy = true;
    submit.disabled = true;
    status.textContent = 'Sending your order request…';
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({key:requestKey, customer, items}),
      });
      const result = await response.json();
      if (!response.ok || !result.reference) {
        status.textContent = result.error || 'Could not complete the request. Please try again.';
        return;
      }
      try {
        sessionStorage.setItem('jewelux-order-receipt', JSON.stringify(result));
        location.assign('order-received.html');
      } catch {
        status.textContent = 'Request received. Your reference is ' + result.reference + '.';
        delete form.dataset.requestsEnabled;
      }
    } catch {
      status.textContent = 'Could not check the request status. Try again from this page.';
    } finally {
      busy = false;
      submit.disabled = !form.dataset.requestsEnabled;
    }
  });
  configure();
})();
