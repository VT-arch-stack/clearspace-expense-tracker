import MonthPicker from './MonthPicker.jsx';

export default function SectionHeading({ title, month, onMonthChange, eyebrow = 'YOUR FINANCES', action }) {
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
      </div>
      {(month || action) && (
        <div className="section-heading-actions">
          {month && <MonthPicker month={month} onChange={onMonthChange} />}
          {action}
        </div>
      )}
    </div>
  );
}
