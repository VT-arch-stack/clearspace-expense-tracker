import MonthPicker from './MonthPicker.jsx';

export default function SectionHeading({ title, month, onMonthChange, eyebrow = 'YOUR FINANCES' }) {
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
      </div>
      {month && <MonthPicker month={month} onChange={onMonthChange} />}
    </div>
  );
}
