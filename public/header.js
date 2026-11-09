const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');

// Supporting pages still contain links to the former homepage collection.
for (const link of document.querySelectorAll('a[href]')) {
  const href = link.getAttribute('href');
  if (['#collection', 'index.html#collection', '/#collection', '/index.html#collection'].includes(href)) {
    link.setAttribute('href', '/collection');
    if (navigation?.contains(link)) link.textContent = 'Clothing';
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
