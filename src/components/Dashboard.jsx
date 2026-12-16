import { useEffect, useState } from 'react';
import SectionHeading from './SectionHeading.jsx';
import QuickExpenseForm from './QuickExpenseForm.jsx';
import {
  categoryBudgetRemaining,
  categoryColor,
  formatDate,
  formatMonth,
  formatMoney,
  getStats,
  plannedBudget,
  shiftMonth,
  todayISO,
} from '../utils/ledger.js';

function MetricCard({ title, value, note, icon, tone, trend }) {
  return (
    <article className={`metric-card metric-${tone}`}>
      <div className="metric-card-top"><span>{title}</span><span className="metric-card-icon" aria-hidden="true">{icon}</span></div>
      <strong>{value}</strong>
      <div className="metric-card-bottom"><span>{trend && <b>{trend}</b>} {note}</span><span className="metric-spark" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span></div>
    </article>
  );
}

function ExpenseChart({ ledger, month, stats }) {
  const weeks = [0, 0, 0, 0, 0];
  stats.transactions.forEach((transaction) => {
    if (transaction.type !== 'income') {
      const day = Number(transaction.date.slice(8));
      weeks[Math.min(Math.floor((day - 1) / 7), 4)] += transaction.amount;
    }
  });
  const max = Math.max(...weeks, 1);
  const labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'];
  return (
    <section className="dashboard-panel chart-panel">
      <div className="panel-heading">
        <div><h2>Spending overview</h2><p>A week-by-week look at the month.</p></div>
        <span className="chart-total">{formatMoney(stats.spent)}</span>
      </div>
      <div className="chart-legend"><span><i className="legend-expense" /> Expenses</span><span>{formatMonth(month)}</span></div>
      <div className="chart-bars" role="img" aria-label="Weekly expenses chart">
        {weeks.map((amount, index) => (
          <div className="chart-column" key={labels[index]}>
            <div className="chart-bar-space">
              <span className="chart-bar-value">{amount ? formatMoney(amount) : ''}</span>
              <div className="chart-bar" style={{ height: `${Math.max(amount ? amount / max * 100 : 0, 3)}%` }} />
            </div>
            <small>{labels[index]}</small>
          </div>
        ))}
      </div>
      <div className="chart-bottom"><span>Income <b className="text-blue">{formatMoney(stats.income)}</b></span><span>Remaining <b className={stats.left < 0 ? 'text-danger' : 'text-mint'}>{formatMoney(stats.left)}</b></span></div>
      <div className="chart-spacer" aria-hidden="true" />
      <span className="visually-hidden">{ledger.categories.length} categories in this budget</span>
    </section>
  );
}

function BudgetPanel({ ledger, stats, onManage }) {
  const planned = plannedBudget(ledger);
  const used = planned ? Math.round(stats.spent / planned * 100) : 0;
  const top = stats.categories.filter(([, value]) => value > 0).slice(0, 4);
  return (
    <section className="dashboard-panel budget-panel">
      <div className="panel-heading">
        <div><h2>Budget & categories</h2><p>Your monthly spending plan.</p></div>
        <button className="panel-link" onClick={onManage}>Manage <span>↗</span></button>
      </div>
      <div className="budget-compact">
        <div className="budget-ring" style={{ '--progress': `${Math.min(used, 100)}%`, '--ring-color': used >= 100 ? 'var(--coral)' : 'var(--blue)' }}>
          <div><b>{planned ? `${used}%` : '—'}</b><small>{planned ? 'used' : 'budget'}</small></div>
        </div>
        <div className="budget-summary-copy">
          <small>{planned ? `${formatMoney(planned)} planned` : 'No limits set yet'}</small>
          <strong className={planned - stats.spent < 0 ? 'text-danger' : 'text-blue'}>{planned ? formatMoney(Math.abs(planned - stats.spent)) : formatMoney(stats.spent)}</strong>
          <span>{planned ? (planned - stats.spent < 0 ? 'over plan' : 'budget remaining') : 'spent so far'}</span>
        </div>
      </div>
      <div className="panel-category-list">
        {top.length ? top.map(([name, amount]) => {
          const item = ledger.categories.find((category) => category.name === name);
          const progress = item?.budget ? Math.min(amount / item.budget * 100, 100) : stats.spent ? amount / stats.spent * 100 : 0;
          return (
            <div className="panel-category-row" key={name}>
              <span className="panel-category-dot" style={{ background: categoryColor(ledger.categories, name) }} />
              <span className="panel-category-name">{name}</span>
              <span className="panel-category-total">{formatMoney(amount)}</span>
              <div className="progress-track"><div style={{ width: `${progress}%`, background: item?.budget && amount > item.budget ? 'var(--coral)' : categoryColor(ledger.categories, name) }} /></div>
            </div>
          );
        }) : <div className="panel-empty">Add a category to start planning your monthly spend.</div>}
      </div>
      <button className="panel-footer-action" onClick={onManage}>{ledger.categories.length ? 'View all categories' : 'Create your first category'} <span>→</span></button>
    </section>
  );
}

function CategoryActivityGroup({ category, ledger, month, entries, expanded, onToggle, onSave, onRemove, onRemoveEntry }) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [expenseFormOpen, setExpenseFormOpen] = useState(false);
  const stats = getStats(ledger, month);
  const spent = stats.byCategory[category.name] || 0;
  const remaining = categoryBudgetRemaining(ledger, category.name, month);

  useEffect(() => {
    if (!expanded) setExpenseFormOpen(false);
  }, [expanded]);

  function submit(event) {
    event.preventDefault();
    if (onSave({ amount, category: category.name, date, note: '' })) {
      setAmount('');
      setDate(todayISO());
    }
  }

  function toggleCategory() {
    if (expanded) setExpenseFormOpen(false);
    onToggle();
  }

  return (
    <article className={`activity-category-group ${expanded ? 'activity-category-expanded' : ''}`}>
      <div className="activity-category-heading">
        <button className="activity-category-toggle" type="button" aria-expanded={expanded} onClick={toggleCategory}>
          <span className="recent-icon" style={{ '--category-color': categoryColor(ledger.categories, category.name) }}>{[...category.name][0].toUpperCase()}</span>
          <span className="activity-category-copy">
            <b>{category.name}</b>
            <small>{category.budget > 0 ? `${formatMoney(category.budget)} budget` : 'No monthly budget set'}</small>
          </span>
          <span className="activity-category-spent">
            <span>{formatMoney(spent)} spent</span>
            {remaining !== null && (
              <small className={remaining < 0 ? 'text-danger' : ''}>
                {remaining < 0 ? `${formatMoney(Math.abs(remaining))} over budget` : `${formatMoney(remaining)} left`}
              </small>
            )}
          </span>
          <span className="activity-category-chevron" aria-hidden="true">{expanded ? '−' : '+'}</span>
        </button>
        <button className="subtle-remove activity-category-remove" type="button" onClick={() => onRemove(category.name)}>Remove</button>
      </div>
      {expanded && (
        <div className="activity-category-content">
          {entries.length ? (
            <div className="category-transaction-list">
              {entries.map((entry) => (
                <article className="category-transaction-row" key={entry.id}>
                  <span>{entry.note || category.name}</span>
                  <small>{formatDate(entry.date)}</small>
                  <strong>−{formatMoney(entry.amount)}</strong>
                  <button className="subtle-remove category-transaction-remove" type="button" aria-label={`Remove ${entry.note || category.name} transaction`} onClick={() => onRemoveEntry(entry.id)}>Remove</button>
                </article>
              ))}
            </div>
          ) : <p className="category-transaction-empty">No {category.name} expenses this month yet.</p>}
          <button
            className="category-form-toggle"
            type="button"
            aria-expanded={expenseFormOpen}
            onClick={() => setExpenseFormOpen((open) => !open)}
          >
            Add expense <span aria-hidden="true">{expenseFormOpen ? '⌃' : '⌄'}</span>
          </button>
          {expenseFormOpen && (
            <form className="category-detail-form" onSubmit={submit}>
              <label className="field-label">Amount
                <span className="currency-input"><span>₹</span><input aria-label={`${category.name} expense amount`} type="number" min="1" step="1" inputMode="numeric" placeholder="0" value={amount} onChange={(event) => setAmount(event.target.value)} required /></span>
              </label>
              <label className="field-label">Date
                <input aria-label={`${category.name} expense date`} type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
              </label>
              <button className="primary-button" type="submit">Add expense <span>+</span></button>
            </form>
          )}
        </div>
      )}
    </article>
  );
}

function RecentActivity({ ledger, month, onShowAll, onAdd, onCategoryExpense, onRemoveCategory, onRemoveEntry }) {
  const [selectedCategory, setSelectedCategory] = useState('');
  const entries = getStats(ledger, month).transactions;
  const categoryNames = new Set(ledger.categories.map((category) => category.name));
  const otherEntries = entries.filter((entry) => !categoryNames.has(entry.category)).slice(0, 5);
  const categories = ledger.categories
    .map((category) => ({
      category,
      entries: entries.filter((entry) => entry.type !== 'income' && entry.category === category.name),
    }))
    .sort((a, b) => (b.entries[0]?.date || '').localeCompare(a.entries[0]?.date || ''));

  return (
    <section className="dashboard-panel recent-panel">
      <div className="panel-heading">
        <div><h2>Recent activity</h2><p>Your latest entries this month.</p></div>
        <button className="panel-link" onClick={onShowAll}>View all <span>↗</span></button>
      </div>
      {categories.map(({ category, entries: categoryEntries }) => (
        <CategoryActivityGroup
          key={category.name}
          category={category}
          ledger={ledger}
          month={month}
          entries={categoryEntries}
          expanded={selectedCategory === category.name}
          onToggle={() => setSelectedCategory((current) => current === category.name ? '' : category.name)}
          onSave={onCategoryExpense}
          onRemove={onRemoveCategory}
          onRemoveEntry={onRemoveEntry}
        />
      ))}
      {otherEntries.length > 0 && (
        <div className="recent-list recent-uncategorized-list">
          {otherEntries.map((entry) => {
            const income = entry.type === 'income';
            return (
              <article className="recent-row" key={entry.id}>
                <span className={`recent-icon ${income ? 'recent-income' : ''}`} style={!income ? { '--category-color': categoryColor(ledger.categories, entry.category) } : undefined}>{income ? '↙' : [...(entry.note || '?')][0].toUpperCase()}</span>
                <div className="recent-copy"><b>{entry.note || entry.category}</b><small>{formatDate(entry.date)} · {income ? entry.category : 'Quick expense'}</small></div>
                <strong className={income ? 'text-mint' : ''}>{income ? '+' : '−'}{formatMoney(entry.amount)}</strong>
                <button className="subtle-remove recent-entry-remove" type="button" aria-label={`Remove ${entry.note || entry.category} transaction`} onClick={() => onRemoveEntry(entry.id)}>Remove</button>
              </article>
            );
          })}
        </div>
      )}
      {!categories.length && !otherEntries.length && (
        <div className="recent-empty"><span aria-hidden="true">◷</span><p>A fresh start</p><small>No activity for this month yet.</small></div>
      )}
      <button className="panel-footer-action" onClick={onAdd}>Add a transaction <span>+</span></button>
    </section>
  );
}

function QuickActions({ onAdd, onManage, onSalary, onReport }) {
  return (
    <section className="dashboard-panel quick-panel">
      <div className="panel-heading"><div><h2>Quick actions</h2><p>Make yourself at home.</p></div></div>
      <div className="quick-action-grid">
        <button onClick={onAdd}><span className="quick-action-icon quick-blue">＋</span><b>Add expense</b></button>
        <button onClick={onSalary}><span className="quick-action-icon quick-mint">↙</span><b>Set income</b></button>
        <button onClick={onManage}><span className="quick-action-icon quick-violet">◫</span><b>Budgets</b></button>
        <button onClick={onReport}><span className="quick-action-icon quick-orange">▥</span><b>View report</b></button>
      </div>
    </section>
  );
}

export default function Dashboard({ ledger, month, onMonthChange, onManage, onAdd, onEntries, onSalary, onReport, quickExpenseOpen, onToggleQuickExpense, onQuickExpense, onCategoryExpense, onRemoveCategory, onRemoveEntry }) {
  const stats = getStats(ledger, month);
  const previous = getStats(ledger, shiftMonth(month, -1));
  const change = previous.spent ? Math.round((stats.spent - previous.spent) / previous.spent * 100) : null;
  const planned = plannedBudget(ledger);
  const used = planned ? Math.round(stats.spent / planned * 100) : 0;
  return (
    <>
      <SectionHeading
        title="Welcome back, friend ✨"
        month={month}
        onMonthChange={onMonthChange}
        eyebrow="HERE'S YOUR MONEY AT A GLANCE"
        action={<button className="quick-expense-toggle" onClick={onToggleQuickExpense} aria-expanded={quickExpenseOpen}>{quickExpenseOpen ? '× Cancel' : '+ Quick expense'}</button>}
      />
      {quickExpenseOpen && <QuickExpenseForm onSave={onQuickExpense} onClose={onToggleQuickExpense} />}
      <div className="metric-grid">
        <MetricCard title="Available balance" value={formatMoney(stats.left)} note={stats.openingBalance ? `${formatMoney(stats.openingBalance)} carried forward` : 'after expenses'} icon="◈" tone="blue" />
        <MetricCard title="Income this month" value={formatMoney(stats.income)} note="monthly total" icon="↙" tone="green" />
        <MetricCard title="Expenses this month" value={formatMoney(stats.spent)} note={change === null ? 'just getting started' : 'vs last month'} trend={change === null ? '' : `${change > 0 ? '↑' : '↓'} ${Math.abs(change)}%`} icon="↗" tone="violet" />
        <MetricCard title="Budget used" value={`${planned ? used : 0}%`} note={planned ? `${formatMoney(Math.max(0, planned - stats.spent))} still available` : 'set a monthly limit'} icon="◉" tone="orange" />
      </div>
      <div className="dashboard-grid">
        <ExpenseChart ledger={ledger} month={month} stats={stats} />
        <BudgetPanel ledger={ledger} stats={stats} onManage={onManage} />
        <RecentActivity
          ledger={ledger}
          month={month}
          onShowAll={onEntries}
          onAdd={onAdd}
          onCategoryExpense={onCategoryExpense}
          onRemoveCategory={onRemoveCategory}
          onRemoveEntry={onRemoveEntry}
        />
        <QuickActions onAdd={onAdd} onManage={onManage} onSalary={onSalary} onReport={onReport} />
      </div>
    </>
  );
}
