import { useEffect, useRef, useState } from 'react';
import { useSession } from '../client/SessionProvider.tsx';
import { useTheme } from '../client/useTheme.ts';

export function Header({ path }: { path: string }) {
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  const navigationButton = useRef<HTMLButtonElement>(null);
  const { session, refresh, message } = useSession();
  const { theme, toggle } = useTheme();
  useEffect(() => {
    setReady(true);
  }, []);
  useEffect(() => {
    const outside = (event: MouseEvent) => {
      if (event.target instanceof Node && !menu.current?.contains(event.target))
        setAccountOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (accountOpen) {
        setAccountOpen(false);
        accountButton.current?.focus();
      } else if (navigationOpen) {
        setNavigationOpen(false);
        navigationButton.current?.focus();
      }
    };
    document.addEventListener('click', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('click', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [accountOpen, navigationOpen]);
  const themeLabel = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <header>
      <a href="/index.html" className="brand">
        <img src="/assets/logo.jpg" alt="" />
        <span>
          PROJECT
          <br />
          SURICATE<span className="brand-dot">®</span>
        </span>
      </a>
      <button
        ref={navigationButton}
        className="menu-toggle"
        aria-expanded={navigationOpen}
        aria-controls="navigation"
        onClick={() => {
          setNavigationOpen(!navigationOpen);
          setAccountOpen(false);
        }}
      >
        Menu +
      </button>
      <nav
        id="navigation"
        aria-label="Main navigation"
        className={navigationOpen ? 'open' : undefined}
      >
        {[
          ['collection.html', 'Clothing'],
          ['animals.html', 'Animals'],
          ['team.html', 'Team'],
          ['updates.html', 'Updates']
        ].map(([destination, label]) => (
          <a
            key={destination}
            href={'/' + destination}
            aria-current={path === destination ? 'page' : undefined}
            onClick={() => setNavigationOpen(false)}
          >
            {label}
          </a>
        ))}
      </nav>
      <div className="header-actions">
        <a
          className="bag-button"
          href="/checkout.html"
          aria-label="Open Stripe sandbox test checkout, no real payments"
        >
          Stripe test checkout
        </a>
        <div
          className="account-menu"
          ref={menu}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setAccountOpen(false);
          }}
        >
          <button
            ref={accountButton}
            type="button"
            className="account-toggle"
            aria-label="More options"
            aria-expanded={accountOpen}
            aria-controls="account-options"
            hidden={!ready}
            onClick={() => {
              setAccountOpen(!accountOpen);
              setNavigationOpen(false);
            }}
          >
            <span aria-hidden="true">⋯</span>
          </button>
          <div id="account-options" className="account-options" hidden={!accountOpen}>
            <button
              type="button"
              className="theme-toggle"
              aria-label={themeLabel}
              title={themeLabel}
              onClick={toggle}
            >
              <img
                src={
                  theme === 'dark'
                    ? '/assets/icons/icons8-sun.svg'
                    : '/assets/icons/icons8-moon.svg'
                }
                alt=""
                width="24"
                height="24"
                aria-hidden="true"
              />
              <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            </button>
            <a href="/api/auth/login" data-auth-login="" hidden={session.status !== 'anonymous'}>
              Login
            </a>
            <a
              href="/staff/dashboard"
              data-auth-dashboard=""
              hidden={session.status !== 'authenticated'}
            >
              Dashboard
            </a>
            <form
              method="post"
              action="/api/auth/logout"
              data-auth-logout=""
              hidden={session.status !== 'authenticated'}
            >
              <button type="submit">Logout</button>
            </form>
            <p data-session-status="" role="status" hidden={session.status === 'authenticated'}>
              {message}
            </p>
            <button
              type="button"
              data-session-retry=""
              hidden={session.status !== 'error'}
              onClick={refresh}
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
