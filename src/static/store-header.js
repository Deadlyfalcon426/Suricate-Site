document
  .querySelector('#view-favorites')
  .addEventListener('click', () => document.querySelector('#bag').showModal());
const panel = document.querySelector('#collection aside');
if (panel) {
  panel.querySelector('h3').textContent = 'Checkout unavailable';
  panel.querySelector('p').textContent =
    'The cart is currently unavailable. Real sales are not open yet.';
  panel.querySelector('a').textContent = 'Open multi-item test cart ↗';
}
document.querySelector('#collection .fine-print').textContent =
  'Concept illustrations only. The cart is currently unavailable. Save your favorites on this device. No real sales or shipments.';
for (const detail of document.querySelectorAll('.faq details')) {
  if (detail.querySelector('summary')?.textContent === 'Can I buy something today?')
    detail.querySelector('p').textContent =
      'Real sales are not open. The cart is currently unavailable. You can still preview designs and save your favorites on this device.';
}
