import { useState } from 'react';

export default function QuickExpenseForm({ onSave, onClose, className = '' }) {
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');

  function submit(event) {
    event.preventDefault();
    if (onSave({ amount, name })) {
      setAmount('');
      setName('');
      onClose();
    }
  }

  return (
    <form className={`dashboard-panel quick-expense-form ${className}`.trim()} onSubmit={submit}>
      <div className="panel-heading">
        <div><h2>Quick expense</h2><p>Add a name and amount to deduct it from your available balance.</p></div>
        <button className="panel-link" type="button" onClick={onClose}>Cancel</button>
      </div>
      <div className="quick-expense-fields">
        <label className="field-label">Name
          <input aria-label="Quick expense name" maxLength="100" placeholder="e.g. Tea" value={name} onChange={(event) => setName(event.target.value)} required autoFocus />
        </label>
        <label className="field-label">Amount
          <span className="currency-input"><span>₹</span><input aria-label="Quick expense amount" type="number" min="1" step="1" inputMode="numeric" placeholder="0" value={amount} onChange={(event) => setAmount(event.target.value)} required /></span>
        </label>
        <button className="primary-button" type="submit">Deduct from balance <span>→</span></button>
      </div>
    </form>
  );
}
