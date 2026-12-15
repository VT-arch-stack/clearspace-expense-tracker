import { useState } from 'react';
import SectionHeading from './SectionHeading.jsx';
import { CATEGORY_COLORS, categoryBudgetRemaining, formatMoney, getStats, plannedBudget } from '../utils/ledger.js';

export default function CategoriesView({ ledger, month, onMonthChange, onAdd, onBudgetChange, onRemove }) {
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');
  const stats = getStats(ledger, month);
  const saveCategory = (event) => {
    event.preventDefault();
    if (onAdd(name, budget)) {
      setName('');
      setBudget('');
    }
  };
  return (
    <>
      <SectionHeading title="Categories" month={month} onMonthChange={onMonthChange} eyebrow="YOUR PERSONAL PLAN" />
      <form className="glass-card create-category-card" onSubmit={saveCategory}>
        <div className="card-heading">
          <div><span className="eyebrow">START WITH A NAME</span><h2>Create a category</h2></div>
          <span className="heading-emoji" aria-hidden="true">✦</span>
        </div>
        <div className="category-create-fields">
          <label className="field-label">Category name
            <input maxLength="30" placeholder="e.g. Groceries" value={name} onChange={(event) => setName(event.target.value)} required />
          </label>
          <label className="field-label">Monthly limit <span className="optional">(optional)</span>
            <span className="currency-input"><span>₹</span><input type="number" min="0" step="1" inputMode="numeric" placeholder="0" value={budget} onChange={(event) => setBudget(event.target.value)} /></span>
          </label>
        </div>
        <button className="secondary-button" type="submit"><span>+</span> Add category</button>
      </form>
      <section className="glass-card category-manage-card">
        <div className="card-heading">
          <div><span className="eyebrow">YOUR LITTLE BUCKETS</span><h2>Budgets & spending</h2></div>
          <span className="count-badge">{ledger.categories.length} total</span>
        </div>
        {ledger.categories.length ? (
          <div className="manage-list">
            {ledger.categories.map((category, index) => {
              const spent = stats.byCategory[category.name] || 0;
              const remaining = categoryBudgetRemaining(ledger, category.name, month);
              const progress = category.budget ? Math.min((spent / category.budget) * 100, 100) : 0;
              return (
                <article className="manage-category" key={category.name}>
                  <div className="manage-category-title">
                    <span className="category-mark" style={{ '--category-color': CATEGORY_COLORS[index % CATEGORY_COLORS.length] }}>{[...category.name][0].toUpperCase()}</span>
                    <span className="category-name"><b>{category.name}</b><small>{formatMoney(spent)} spent this month</small></span>
                    <button className="subtle-remove" onClick={() => onRemove(category.name)}>Remove</button>
                  </div>
                  <label className="budget-edit-label">Monthly limit
                    <span className="currency-input"><span>₹</span><input type="number" min="0" step="1" inputMode="numeric" aria-label={`${category.name} monthly budget`} value={category.budget || ''} placeholder="No limit" onChange={(event) => onBudgetChange(category.name, event.target.value)} /></span>
                  </label>
                  {category.budget > 0 && (
                    <>
                      <div className="progress-track"><div style={{ width: `${progress}%`, background: spent > category.budget ? 'var(--coral)' : CATEGORY_COLORS[index % CATEGORY_COLORS.length] }} /></div>
                      <small className={`budget-status ${remaining < 0 ? 'text-danger' : ''}`}>{remaining < 0 ? `${formatMoney(Math.abs(remaining))} over limit` : `${formatMoney(remaining)} remaining`}</small>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state compact-empty"><span aria-hidden="true">◫</span><p>Nothing to plan yet</p><small>Create your first category above.</small></div>
        )}
        {ledger.categories.length > 0 && <div className="planned-total"><span>Total planned</span><b>{formatMoney(plannedBudget(ledger))}</b></div>}
      </section>
    </>
  );
}
