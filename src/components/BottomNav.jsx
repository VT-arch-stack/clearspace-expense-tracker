const ITEMS = [
  ['home', '⌂', 'Home'],
  ['entries', '▤', 'Activity'],
  ['add', '+', 'Add'],
  ['report', '◒', 'Insights'],
  ['more', '•••', 'More'],
];

export default function BottomNav({ view, onChange }) {
  const selected = ['salary', 'categories', 'data', 'auth'].includes(view) ? 'more' : view;
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {ITEMS.map(([id, icon, label]) => (
        <button
          key={id}
          className={`${id === 'add' ? 'nav-add' : 'nav-item'} ${selected === id ? 'selected' : ''}`}
          aria-label={id === 'add' ? 'Add expense' : label}
          aria-current={selected === id ? 'page' : undefined}
          onClick={() => onChange(id)}
        >
          <span className="nav-icon" aria-hidden="true">{icon}</span>
          {id !== 'add' && <span className="nav-label">{label}</span>}
        </button>
      ))}
    </nav>
  );
}
