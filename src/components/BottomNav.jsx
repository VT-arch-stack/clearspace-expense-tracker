const ITEMS = [
  ['home', '⌂', 'Home'],
  ['entries', '▤', 'Activity'],
  ['quickExpense', '+', 'Add'],
  ['more', '•••', 'More'],
];

export default function BottomNav({ view, onChange, onQuickExpense }) {
  const selected = ['salary', 'categories', 'data', 'auth', 'report'].includes(view) ? 'more' : view;
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {ITEMS.map(([id, icon, label]) => id === 'quickExpense' ? (
        <button key={id} className="nav-add" aria-label="Quick expense" onClick={onQuickExpense}>
          <span className="nav-icon" aria-hidden="true">{icon}</span>
          <span className="nav-label">{label}</span>
        </button>
      ) : (
        <button
          key={id}
          className={`nav-item ${selected === id ? 'selected' : ''}`}
          aria-label={label}
          aria-current={selected === id ? 'page' : undefined}
          onClick={() => onChange(id)}
        >
          <span className="nav-icon" aria-hidden="true">{icon}</span>
          <span className="nav-label">{label}</span>
        </button>
      ))}
      <button className="nav-floating-add" aria-label="Add a quick expense" onClick={onQuickExpense}>
        <span aria-hidden="true">+</span>
      </button>
    </nav>
  );
}
