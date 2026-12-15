import { useState } from 'react';
import SectionHeading from './SectionHeading.jsx';
import {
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

function RecentActivity({ ledger, month, onShowAll, onAdd }) {
  const entries = getStats(ledger, month).transactions.slice(0, 5);
  return (
    <section className="dashboard-panel recent-panel">
      <div className="panel-heading">
        <div><h2>Recent activity</h2><p>Your latest entries this month.</p></div>
        <button className="panel-link" onClick={onShowAll}>View all <span>↗</span></button>
      </div>
      {entries.length ? (
        <div className="recent-list">
          {entries.map((entry) => {
            const income = entry.type === 'income';
            return (
              <article className="recent-row" key={entry.id}>
                <span className={`recent-icon ${income ? 'recent-income' : ''}`} style={!income ? { '--category-color': categoryColor(ledger.categories, entry.category) } : undefined}>{income ? '↙' : [...(entry.category || '?')][0].toUpperCase()}</span>
                <div className="recent-copy"><b>{entry.note || entry.category}</b><small>{formatDate(entry.date)} · {entry.category}</small></div>
                <strong className={income ? 'text-mint' : ''}>{income ? '+' : '−'}{formatMoney(entry.amount)}</strong>
              </article>
            );
          })}
        </div>
      ) : (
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

function DailySpending({ ledger, month, onSave, onManage }) {
  const categories = ledger.categories;
  const stats = getStats(ledger, month);
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const selectedCategory = categories.some((item) => item.name === category)
    ? category
    : categories[0]?.name || '';

  function submit(event) {
    event.preventDefault();
    if (onSave({ amount, category: selectedCategory, note })) {
      setAmount('');
      setNote('');
    }
  }

  return (
    <section className="dashboard-panel daily-spending-panel">
      <div className="panel-heading">
        <div><h2>Daily category spend</h2><p>Log today’s spend and see what remains in each monthly budget.</p></div>
      </div>
      {categories.length ? (
        <>
          <form className="daily-spend-form" onSubmit={submit}>
            <label className="field-label">Category
              <select value={selectedCategory} onChange={(event) => setCategory(event.target.value)}>
                {categories.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
              </select>
            </label>
            <label className="field-label">Amount today
              <span className="currency-input"><span>₹</span><input aria-label="Daily spend amount" type="number" min="1" step="1" inputMode="numeric" placeholder="0" value={amount} onChange={(event) => setAmount(event.target.value)} required /></span>
            </label>
            <label className="field-label daily-spend-note">Note <span className="optional">(optional)</span>
              <input maxLength="100" placeholder="e.g. Taxi fare" value={note} onChange={(event) => setNote(event.target.value)} />
            </label>
            <button className="primary-button" type="submit">Add today’s spend <span>+</span></button>
          </form>
          <div className="daily-budget-list">
            {categories.filter((item) => item.budget > 0).map((item) => {
              const remaining = item.budget - (stats.byCategory[item.name] || 0);
              const spent = stats.byCategory[item.name] || 0;
              const progress = Math.min(spent / item.budget * 100, 100);
              return (
                <div className="daily-budget-row" key={item.name}>
                  <span className="panel-category-dot" style={{ background: categoryColor(categories, item.name) }} />
                  <b>{item.name}</b>
                  <span className={remaining < 0 ? 'text-danger' : 'text-blue'}>{formatMoney(remaining)} left</span>
                  <div className="progress-track"><div style={{ width: `${progress}%`, background: categoryColor(categories, item.name) }} /></div>
                </div>
              );
            })}
            {!categories.some((item) => item.budget > 0) && <p className="daily-budget-empty">Set a monthly limit in Budgets to see what remains here.</p>}
          </div>
        </>
      ) : (
        <div className="panel-empty">Create a category first, then log daily spending against it.</div>
      )}
      {!categories.length && <button className="panel-footer-action" onClick={onManage}>Create a category <span>→</span></button>}
    </section>
  );
}

function UnexpectedExpenseForm({ onSave, onClose }) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  function submit(event) {
    event.preventDefault();
    if (onSave({ amount, note })) {
      setAmount('');
      setNote('');
      onClose();
    }
  }

  return (
    <form className="dashboard-panel quick-expense-form" onSubmit={submit}>
      <div className="panel-heading">
        <div><h2>Unexpected expense</h2><p>Quickly deduct an uncategorized spend from your available balance.</p></div>
        <button className="panel-link" type="button" onClick={onClose}>Cancel</button>
      </div>
      <div className="quick-expense-fields">
        <label className="field-label">Amount
          <span className="currency-input"><span>₹</span><input aria-label="Unexpected expense amount" type="number" min="1" step="1" inputMode="numeric" placeholder="0" value={amount} onChange={(event) => setAmount(event.target.value)} required autoFocus /></span>
        </label>
        <label className="field-label">Note <span className="optional">(optional)</span>
          <input maxLength="100" placeholder="e.g. Coffee" value={note} onChange={(event) => setNote(event.target.value)} />
        </label>
        <button className="primary-button" type="submit">Deduct from balance <span>→</span></button>
      </div>
    </form>
  );
}

export default function Dashboard({ ledger, month, onMonthChange, onManage, onAdd, onEntries, onSalary, onReport, onDailySpend, onUnexpectedExpense }) {
  const [quickExpenseOpen, setQuickExpenseOpen] = useState(false);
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
        action={<button className="quick-expense-toggle" onClick={() => setQuickExpenseOpen((open) => !open)} aria-expanded={quickExpenseOpen}>{quickExpenseOpen ? '× Cancel' : '+ Quick expense'}</button>}
      />
      {quickExpenseOpen && <UnexpectedExpenseForm onSave={onUnexpectedExpense} onClose={() => setQuickExpenseOpen(false)} />}
      <div className="metric-grid">
        <MetricCard title="Available balance" value={formatMoney(stats.left)} note="after expenses" icon="◈" tone="blue" />
        <MetricCard title="Income this month" value={formatMoney(stats.income)} note="monthly total" icon="↙" tone="green" />
        <MetricCard title="Expenses this month" value={formatMoney(stats.spent)} note={change === null ? 'just getting started' : 'vs last month'} trend={change === null ? '' : `${change > 0 ? '↑' : '↓'} ${Math.abs(change)}%`} icon="↗" tone="violet" />
        <MetricCard title="Budget used" value={`${planned ? used : 0}%`} note={planned ? `${formatMoney(Math.max(0, planned - stats.spent))} still available` : 'set a monthly limit'} icon="◉" tone="orange" />
      </div>
      <DailySpending ledger={ledger} month={month} onSave={onDailySpend} onManage={onManage} />
      <div className="dashboard-grid">
        <ExpenseChart ledger={ledger} month={month} stats={stats} />
        <BudgetPanel ledger={ledger} stats={stats} onManage={onManage} />
        <RecentActivity ledger={ledger} month={month} onShowAll={onEntries} onAdd={onAdd} />
        <QuickActions onAdd={onAdd} onManage={onManage} onSalary={onSalary} onReport={onReport} />
      </div>
    </>
  );
}
