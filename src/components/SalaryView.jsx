import { useEffect, useState } from 'react';
import SectionHeading from './SectionHeading.jsx';
import { formatMoney, formatMonth } from '../utils/ledger.js';

export default function SalaryView({ salary, month, openingBalance, onMonthChange, onSave }) {
  const [value, setValue] = useState(salary ? String(salary) : '');
  useEffect(() => {
    setValue(salary ? String(salary) : '');
  }, [salary, month]);

  return (
    <>
      <SectionHeading title="Monthly income" month={month} onMonthChange={onMonthChange} eyebrow="A GOOD PLACE TO START" />
      <form className="glass-card form-card" onSubmit={(event) => {
        event.preventDefault();
        onSave(value);
      }}>
        <div className="form-intro">
          <span className="feature-orb mint-orb" aria-hidden="true">↙</span>
          <div><h2>Your income for {formatMonth(month)}</h2><p>Enter this month’s salary. Any remaining balance from the previous month carries forward automatically.</p></div>
        </div>
        <label className="field-label" htmlFor="salary">Monthly salary (₹)
          <input id="salary" type="number" min="0" step="1" inputMode="numeric" placeholder="0" value={value} onChange={(event) => setValue(event.target.value)} />
        </label>
        {openingBalance !== 0 && <div className="soft-note"><span>✦</span> Balance carried forward: <b>{formatMoney(openingBalance)}</b></div>}
        {salary > 0 && <div className="soft-note"><span>✦</span> Salary saved for this month: <b>{formatMoney(salary)}</b></div>}
        <button className="primary-button submit-button" type="submit">Save income <span>→</span></button>
        <p className="form-footnote">This salary applies only to {formatMonth(month)}. Categories stay the same across months.</p>
      </form>
    </>
  );
}
