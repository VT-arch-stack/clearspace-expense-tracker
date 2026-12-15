import QuickExpenseForm from './QuickExpenseForm.jsx';

const ITEMS = [
  ['home', '⌂', 'Home'],
  ['entries', '▤', 'Activity'],
  ['quickExpense', '+', 'Add'],
  ['more', '•••', 'More'],
];

export default function BottomNav({ view, onChange, onQuickExpense, floatingQuickExpenseOpen, onToggleFloatingQuickExpense, onCloseFloatingQuickExpense, onSaveQuickExpense }) {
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
      {floatingQuickExpenseOpen && (
        <QuickExpenseForm className="nav-quick-expense-popover" onSave={onSaveQuickExpense} onClose={onCloseFloatingQuickExpense} />
      )}
      <button className="nav-floating-add" aria-label={floatingQuickExpenseOpen ? 'Close quick expense form' : 'Add a quick expense'} aria-expanded={floatingQuickExpenseOpen} onClick={onToggleFloatingQuickExpense}>
        <span aria-hidden="true">{floatingQuickExpenseOpen ? '×' : '+'}</span>
      </button>
    </nav>
  );
}
