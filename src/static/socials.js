(() => {
  const floating = document.querySelector('[data-floating-socials]');
  const footerSocials = document.querySelector('[data-footer-socials]');
  if (!floating || !footerSocials || !('IntersectionObserver' in window)) return;

  // Measure the actual footer position, including wrapping and wide-screen margins.
  /**
   * Align floating social links with the actual footer social bar.
   * @returns {void}
   */
  const alignWithFooter = () => {
    const { right } = footerSocials.getBoundingClientRect();
    floating.style.right = `${document.documentElement.clientWidth - right}px`;
  };
  alignWithFooter();
  window.addEventListener('resize', alignWithFooter);
  if ('ResizeObserver' in window) {
    const resizeObserver = new ResizeObserver(alignWithFooter);
    resizeObserver.observe(footerSocials.closest('.site-footer'));
    resizeObserver.observe(footerSocials);
  }
  document.fonts?.ready.then(alignWithFooter);

  const observer = new IntersectionObserver(([entry]) => {
    alignWithFooter();
    const wasFocused = floating.contains(document.activeElement);
    floating.hidden = entry.isIntersecting;
    if (entry.isIntersecting && wasFocused) {
      const platform = document.activeElement.dataset.platform;
      footerSocials.querySelector(`[data-platform="${platform}"]`)?.focus({ preventScroll: true });
    }
  });
  observer.observe(footerSocials);
})();
