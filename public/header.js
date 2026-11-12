const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');

for (const link of document.querySelectorAll('a[href]')) {
  const href = link.getAttribute('href');
  if (['#collection', 'index.html#collection', '/#collection', '/index.html#collection'].includes(href)) {
    link.setAttribute('href', '/collection.html');
    if (navigation?.contains(link)) link.textContent = 'Clothing';
  }
}

// Reconnect the shared Stripe button to the sandbox-only checkout landing page.
for (const link of document.querySelectorAll('a.bag-button')) {
  link.setAttribute('href', '/checkout.html');
  link.setAttribute('aria-label', 'Open Stripe sandbox test checkout, no real payments');
  link.textContent = 'Stripe test checkout';
}

// Keep mobile text free of platform-dependent emoji and decorative glyphs.
const decoration = /(?:\p{Extended_Pictographic}(?:[\uFE0E\uFE0F]|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:[\uFE0E\uFE0F]|\p{Emoji_Modifier})?)*)|[\u2190-\u21FF\u2733\u2734]/gu;
const plainText = text => text.replace(decoration, '');
for (const element of document.querySelectorAll('.asterisk, .brand-dot')) element.remove();
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
  acceptNode(node) {
    return node.parentElement?.closest('script, style, svg, pre, code, textarea')
      ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
  }
});
let textNode;
while ((textNode = walker.nextNode())) {
  const cleaned = plainText(textNode.nodeValue);
  if (cleaned !== textNode.nodeValue) textNode.nodeValue = cleaned;
}
for (const element of document.querySelectorAll('[aria-label], [title], img[alt]')) {
  for (const attribute of ['aria-label', 'title', 'alt']) {
    if (element.hasAttribute(attribute)) {
      const original = element.getAttribute(attribute);
      const cleaned = plainText(original);
      if (cleaned !== original) element.setAttribute(attribute, cleaned.trim());
    }
  }
}

if (menu && navigation) {
  function closeMenu() {
    menu.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('open');
  }
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    navigation.classList.toggle('open', open);
  });
  navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
}
