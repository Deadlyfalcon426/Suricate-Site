const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');

menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('open', open);
});

navigation.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('open');
  });
});
