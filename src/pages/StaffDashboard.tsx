import { useSession } from '../client/SessionProvider.tsx';

export function StaffDashboard() {
  const { session, refresh, message } = useSession();
  const staff = session.staff;
  return (
    <main className="dashboard">
      <p className="eyebrow">STAFF</p>
      <h1 data-staff-greeting="">{staff ? `Hi, ${staff.staffId}` : 'Staff dashboard'}</h1>
      <div data-staff-identity="" hidden={!staff}>
        <p data-staff-name="">{staff?.name ?? ''}</p>
        <ul data-staff-roles="" aria-label="Roles">
          {staff?.roles.map((role, index) => (
            <li key={index}>{role}</li>
          ))}
        </ul>
      </div>
      <p>Under development</p>
      <p data-dashboard-status="" role="status" hidden={session.status === 'authenticated'}>
        {message}
      </p>
      <a href="/api/auth/login" data-dashboard-login="" hidden={session.status !== 'anonymous'}>
        Login
      </a>
      <button
        type="button"
        data-session-retry=""
        hidden={session.status !== 'error'}
        onClick={refresh}
      >
        Retry
      </button>
      <form method="post" action="/api/auth/logout">
        <button className="button" type="submit">
          Logout
        </button>
      </form>
      <noscript>
        <p>Enable JavaScript to display your staff details. Logout remains available.</p>
      </noscript>
    </main>
  );
}
