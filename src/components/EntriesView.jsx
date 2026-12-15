import SectionHeading from './SectionHeading.jsx';
import { categoryColor, formatDate, formatMoney, getStats } from '../utils/ledger.js';

export default function EntriesView({ ledger, month, onMonthChange, onRemove, query = '' }) {
  const allEntries = getStats(ledger, month).transactions;
  const normalizedQuery = query.trim().toLowerCase();
  const entries = normalizedQuery
    ? allEntries.filter((entry) => `${entry.category} ${entry.note} ${entry.amount}`.toLowerCase().includes(normalizedQuery))
    : allEntries;
  return (
    <>
      <SectionHeading title="Activity" month={month} onMonthChange={onMonthChange} />
      <section className="glass-card entries-card">
        <div className="card-heading">
          <div><span className="eyebrow">THE LITTLE DETAILS</span><h2>Your entries</h2></div>
          <span className="count-badge">{entries.length}{normalizedQuery ? ` / ${allEntries.length}` : ''} {entries.length === 1 ? 'entry' : 'entries'}</span>
        </div>
        {entries.length ? (
          <div className="entry-list">
            {entries.map((entry) => {
              const isIncome = entry.type === 'income';
              return (
                <article className="entry-row" key={entry.id}>
                  <span className={`entry-icon ${isIncome ? 'entry-income' : ''}`} style={!isIncome ? { '--category-color': categoryColor(ledger.categories, entry.category) } : undefined}>
                    {isIncome ? '↙' : [...(entry.category || '?')][0].toUpperCase()}
                  </span>
                  <div className="entry-details">
                    <b>{entry.note || entry.category}</b>
                    <small>{formatDate(entry.date)} · {entry.category}</small>
                  </div>
                  <div className="entry-total">
                    <b className={isIncome ? 'text-mint' : ''}>{isIncome ? '+' : '−'}{formatMoney(entry.amount)}</b>
                    <button className="subtle-remove" onClick={() => onRemove(entry.id)}>Remove</button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <span aria-hidden="true">☼</span>
            <p>{normalizedQuery ? 'No matching entries' : 'A fresh page'}</p>
            <small>{normalizedQuery ? 'Try another search or clear the search box.' : 'No entries for this month. Add one whenever you’re ready.'}</small>
          </div>
        )}
      </section>
    </>
  );
}
