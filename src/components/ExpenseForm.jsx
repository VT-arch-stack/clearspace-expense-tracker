import { useState } from 'react';
import SectionHeading from './SectionHeading.jsx';
import { todayISO } from '../utils/ledger.js';

export default function ExpenseForm({ categories, lastUsed, onSubmit, onManageCategories }) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(lastUsed.category || categories[0]?.name || '');
  const [date, setDate] = useState(lastUsed.date || todayISO());
  const [note, setNote] = useState('');

  if (!categories.length) {
    return (
      <>
        <SectionHeading title="Add expense" eyebrow="MAKE IT COUNT" />
        <section className="glass-card empty-state form-empty">
          <span aria-hidden="true">✧</span><p>First, create a category</p>
          <small>Categories help you see where your money goes.</small>
          <button className="primary-button" onClick={onManageCategories}>Set up categories <span>→</span></button>
        </section>
      </>
    );
  }

  return (
    <>
      <SectionHeading title="Add expense" eyebrow="MAKE IT COUNT" />
      <form className="glass-card form-card" onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ amount, category, date, note });
      }}>
        <div className="amount-field">
          <label htmlFor="expense-amount">How much?</label>
          <div className="amount-input-wrap"><span>₹</span><input id="expense-amount" type="number" min="1" step="1" inputMode="numeric" placeholder="0" value={amount} onChange={(event) => setAmount(event.target.value)} required autoFocus /></div>
          <small>Every little detail adds up</small>
        </div>
        <div className="form-grid">
          <label className="field-label" htmlFor="expense-category">Category
            <select id="expense-category" value={category} onChange={(event) => setCategory(event.target.value)}>
              {categories.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
            </select>
          </label>
          <label className="field-label" htmlFor="expense-date">Date
            <input id="expense-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
          </label>
        </div>
        <label className="field-label" htmlFor="expense-note">A note <span className="optional">(optional)</span>
          <input id="expense-note" type="text" maxLength="100" placeholder="Coffee with friends..." value={note} onChange={(event) => setNote(event.target.value)} />
        </label>
        <button className="primary-button submit-button" type="submit">Save expense <span>✦</span></button>
        <p className="form-footnote">This entry is saved only to the month selected above.</p>
      </form>
    </>
  );
}
