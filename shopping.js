import { bagOrderLines, onlineOrdering, orderTotals, setOrderLink, totalsMarkup } from './ordering.js?v=thanks-1';

if (document.body.dataset.page === 'cart') {
  let online = false;
  function updateBag() {
    const link = document.querySelector('[data-bag-order]');
    if (!link) return;
    const lines = bagOrderLines();
    document.querySelector('[data-bag-totals]').innerHTML = totalsMarkup(orderTotals(lines));
    setOrderLink(link, lines);
    if (!online) return;
    link.className = 'text-link';
    link.textContent = 'Enquire on WhatsApp';
    const review = document.querySelector('[data-bag-review]');
    review.className = 'button button--dark button--full';
    review.textContent = 'Continue to secure checkout';
    document.querySelector('[data-bag-method]').textContent = 'Pay securely at checkout.';
    review.parentElement.prepend(review);
  }
  document.addEventListener('jewelux:bag-rendered', updateBag);
  updateBag();
  onlineOrdering().then(enabled => {
    online = enabled;
    updateBag();
  });
}

const productLink = document.querySelector('[data-product-order]');
if (productLink) {
  const product = findProduct(productLink.dataset.productOrder);
  const size = document.querySelector('#size');
  const update = () => setOrderLink(productLink, [{ ...product, size: size?.value, quantity: 1 }]);
  size?.addEventListener('change', update);
  update();
  onlineOrdering().then(enabled => {
    if (!enabled || !document.querySelector('#add')) return;
    productLink.textContent = 'Enquire on WhatsApp';
    productLink.classList.replace('btn--dark', 'btn--line');
    document.querySelector('#add').classList.replace('btn--line', 'btn--dark');
    document.querySelector('[data-product-method]').textContent = 'Add to bag to pay securely at checkout.';
  });
}

const gallery = document.querySelector('[data-product-gallery]');
if (gallery) {
  const image = gallery.querySelector('img');
  const dialog = gallery.querySelector('dialog');
  const zoomImage = dialog.querySelector('img');
  gallery.addEventListener('click', event => {
    const thumbnail = event.target.closest('[data-gallery-src]');
    if (thumbnail) {
      image.src = thumbnail.dataset.gallerySrc;
      gallery.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
      thumbnail.setAttribute('aria-pressed', 'true');
    }
    if (event.target.closest('[data-zoom]')) {
      zoomImage.src = image.src;
      dialog.showModal();
    }
    if (event.target === dialog) dialog.close();
  });
}
