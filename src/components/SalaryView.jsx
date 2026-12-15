import { useState } from 'react';
import SectionHeading from './SectionHeading.jsx';
import { formatMoney } from '../utils/ledger.js';

export default function SalaryView({ salary, onSave }) {
  const [value, setValue] = useState(salary ? String(salary) : '');
  return (
    <>
      <SectionHeading title="Monthly income" eyebrow="A GOOD PLACE TO START" />
      <form className="glass-card form-card" onSubmit={(event) => {
        event.preventDefault();
        onSave(value);
      }}>
        <div className="form-intro">
          <span className="feature-orb mint-orb" aria-hidden="true">↙</span>
          <div><h2>Your steady income</h2><p>This amount will be included in each month’s overview.</p></div>
        </div>
        <label className="field-label" htmlFor="salary">Monthly salary (₹)
          <input id="salary" type="number" min="0" step="1" inputMode="numeric" placeholder="0" value={value} onChange={(event) => setValue(event.target.value)} />
        </label>
        {salary > 0 && <div className="soft-note"><span>✦</span> Currently set to <b>{formatMoney(salary)}</b> each month</div>}
        <button className="primary-button submit-button" type="submit">Save income <span>→</span></button>
        <p className="form-footnote">You can change this whenever life changes.</p>
      </form>
    </>
  );
}
