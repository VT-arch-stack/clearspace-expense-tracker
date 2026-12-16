const LINKS = [
  ['home', '▦', 'Dashboard'],
  ['entries', '◷', 'Transactions'],
  ['report', '▥', 'Analytics'],
  ['categories', '◫', 'Categories'],
  ['data', '⇧', 'Data & exports'],
];

export default function SideNav({ view, userEmail, onChange, onSignOut }) {
  const active = ['salary', 'more'].includes(view) ? 'home' : view;
  return (
    <aside className="side-nav">
      <button className="side-brand" onClick={() => onChange('home')} aria-label="KOSHA dashboard">
        <img className="side-brand-icon" src="/kosha-logo.svg" alt="" aria-hidden="true" />
        <span><b>KOSHA</b><small>PERSONAL FINANCE</small></span>
      </button>
      <span className="side-label">WORKSPACE</span>
      <nav className="side-links" aria-label="Workspace">
        {LINKS.map(([id, icon, label]) => (
          <button key={id} className={`side-link ${active === id ? 'side-link-active' : ''}`} onClick={() => onChange(id)}>
            <span className="side-link-icon" aria-hidden="true">{icon}</span><span>{label}</span>
          </button>
        ))}
      </nav>
      <span className="side-label side-tools-label">PREFERENCES</span>
      <button className="side-link" onClick={() => onChange('salary')}><span className="side-link-icon" aria-hidden="true">⚙</span><span>Monthly income</span></button>
      <div className="side-spacer" />
      <div className="side-tip">
        <span aria-hidden="true">✧</span>
        <b>A little clarity goes a long way.</b>
        <small>Keep your finances in focus, one month at a time.</small>
      </div>
      <button className="side-profile" onClick={() => userEmail ? onSignOut() : onChange('auth')}>
        <span className="profile-avatar">{userEmail?.[0]?.toUpperCase() || 'V'}</span>
        <span><b>{userEmail || 'Your account'}</b><small>{userEmail ? 'Sign out' : 'Sign in or sign up'}</small></span>
        <span className="profile-menu" aria-hidden="true">···</span>
      </button>
    </aside>
  );
}
