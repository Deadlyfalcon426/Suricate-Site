export default `<header>
  <a href="/index.html" class="brand"><img src="/assets/logo.jpg" alt=""><span>PROJECT<br>SURICATE<span class="brand-dot">®</span></span></a>
  <button class="menu-toggle" aria-expanded="false" aria-controls="navigation">Menu +</button>
  <nav id="navigation" aria-label="Main navigation">
    <a href="/collection.html">Clothing</a>
    <a href="/animals.html">Animals</a>
    <a href="/team.html">Team</a>
    <a href="/updates.html">Updates</a>
  </nav>
  <div class="header-actions">
    <a class="bag-button" href="/checkout.html" aria-label="Open Stripe sandbox test checkout, no real payments">Stripe test checkout</a>
    <div class="account-menu">
      <button type="button" class="account-toggle" aria-label="More options" aria-expanded="false" aria-controls="account-options" hidden><span aria-hidden="true">&#8943;</span></button>
      <div id="account-options" class="account-options" hidden>
        <button type="button" class="theme-toggle"><img alt="" width="24" height="24" aria-hidden="true"><span>Dark mode</span></button>
        <a href="/api/auth/login" data-auth-login hidden>Login</a>
        <a href="/staff/dashboard" data-auth-dashboard hidden>Dashboard</a>
        <form method="post" action="/api/auth/logout" data-auth-logout hidden><button type="submit">Logout</button></form>
        <p data-session-status role="status">Checking session…</p>
        <button type="button" data-session-retry hidden>Retry</button>
      </div>
    </div>
  </div>
</header>`;
