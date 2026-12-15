import QuickExpenseForm from './QuickExpenseForm.jsx';

const ITEMS = [
  ['home', '⌂', 'Home'],
  ['entries', '▤', 'Activity'],
  ['categories', '+', 'Categories'],
  ['more', '•••', 'More'],
  ['report', '⇧', 'Export'],
];

export default function BottomNav({ view, onChange, floatingQuickExpenseOpen, onToggleFloatingQuickExpense, onCloseFloatingQuickExpense, onSaveQuickExpense }) {
  const selected = ['salary', 'data', 'auth'].includes(view) ? 'more' : view;
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {ITEMS.map(([id, icon, label]) => id === 'categories' ? (
        <button key={id} className={`nav-add ${selected === id ? 'selected' : ''}`} aria-label="Categories and budgets" aria-current={selected === id ? 'page' : undefined} onClick={() => onChange(id)}>
          <span className="nav-icon" aria-hidden="true">{icon}</span>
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
