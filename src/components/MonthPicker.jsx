import { formatMonth, shiftMonth } from '../utils/ledger.js';

export default function MonthPicker({ month, onChange }) {
  return (
    <div className="month-picker" aria-label="Choose month">
      <button className="icon-button" aria-label="Previous month" onClick={() => onChange(shiftMonth(month, -1))}>‹</button>
      <span>{formatMonth(month)}</span>
      <button className="icon-button" aria-label="Next month" onClick={() => onChange(shiftMonth(month, 1))}>›</button>
    </div>
  );
}
