import { useEffect, useRef, useState } from 'react';
import { SocialLinks } from './SocialLinks.tsx';
import type { SocialLink } from '../types/content.ts';

export function Footer({ socials, floating }: { socials: SocialLink[]; floating: boolean }) {
  const footer = useRef<HTMLElement>(null);
  const footerSocials = useRef<HTMLDivElement>(null);
  const floatingSocials = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [right, setRight] = useState<number>();
  useEffect(() => {
    const bar = footerSocials.current;
    const floatingBar = floatingSocials.current;
    if (!floating || !bar || !floatingBar || !('IntersectionObserver' in window)) return;
    const align = () =>
      setRight(document.documentElement.clientWidth - bar.getBoundingClientRect().right);
    align();
    window.addEventListener('resize', align);
    const resize = new ResizeObserver(align);
    if (footer.current) resize.observe(footer.current);
    resize.observe(bar);
    let active = true;
    void document.fonts.ready.then(() => {
      if (active) align();
    });
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      align();
      const focused = document.activeElement;
      if (entry.isIntersecting && focused instanceof HTMLElement && floatingBar.contains(focused)) {
        const platform = focused.closest<HTMLElement>('[data-platform]')?.dataset.platform;
        bar
          .querySelector<HTMLElement>(`[data-platform="${platform}"]`)
          ?.focus({ preventScroll: true });
      }
      setVisible(!entry.isIntersecting);
    });
    observer.observe(bar);
    return () => {
      active = false;
      window.removeEventListener('resize', align);
      resize.disconnect();
      observer.disconnect();
    };
  }, [floating]);
  return (
    <>
      <footer className="site-footer" ref={footer}>
        <a className="footer-brand" href="/index.html">
          PROJECT SURICATE ↗
        </a>
        <p>On the lookout. For wildlife.</p>
        <a href="/index.html#transparency">Our commitment</a>
        <div
          className="social-links"
          role="group"
          aria-label="Project Suricate socials"
          data-footer-socials=""
          ref={footerSocials}
        >
          <SocialLinks links={socials} newTab />
        </div>
      </footer>
      {floating && (
        <div
          className="social-links social-links--floating"
          role="group"
          aria-label="Project Suricate socials"
          data-floating-socials=""
          hidden={!visible}
          style={{ right }}
          ref={floatingSocials}
        >
          <SocialLinks links={socials} newTab />
        </div>
      )}
    </>
  );
}
