import SectionHeading from './SectionHeading.jsx';
import { categoryColor, csvCell, formatMoney, getStats, transactionsForMonth } from '../utils/ledger.js';

export default function ReportsView({ ledger, month, onMonthChange, onDownload, onError }) {
  const stats = getStats(ledger, month);
  const rows = stats.categories;
  const monthEntries = transactionsForMonth(ledger, month);
  const downloadCsv = () => {
    const body = [
      'Date,Category,Amount,Note',
      ...monthEntries.map((entry) => [entry.date, csvCell(entry.type === 'income' ? 'Income' : entry.category), entry.amount, csvCell(entry.note)].join(',')),
    ].join('\n');
    onDownload(`clearspace-${month}.csv`, new Blob(['\uFEFF', body], { type: 'text/csv;charset=utf-8' }));
  };
  const downloadPdf = async () => {
    try {
      const { jsPDF } = await import('jspdf');
      onDownload(`clearspace-${month}.pdf`, createPDF(ledger, month, jsPDF));
    } catch {
      onError('Could not generate the PDF report. Please try again.');
    }
  };
  const emailReport = () => {
    const body = [
      `Clearspace expense report — ${month}`,
      '',
      `Opening balance: ${formatMoney(stats.openingBalance)}`,
      `Income: ${formatMoney(stats.income)}`,
      `Expenses: ${formatMoney(stats.spent)}`,
      `Remaining: ${formatMoney(stats.left)}`,
      '',
      'Spending by category:',
      ...rows.map(([name, amount]) => `• ${name}: ${formatMoney(amount)}`),
      '',
      'This report contains entries for this month only.',
    ].join('\n');
    window.location.href = `mailto:?subject=${encodeURIComponent(`Expense report — ${month}`)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <>
      <SectionHeading title="Your insights" month={month} onMonthChange={onMonthChange} eyebrow="THE BIG PICTURE" />
      <section className="glass-card report-summary">
        <span className="eyebrow">A MONTH IN A MOMENT</span>
        <div className="report-total">{formatMoney(stats.left)}</div>
        <small>left after this month’s spending</small>
        {stats.openingBalance !== 0 && <small>{formatMoney(stats.openingBalance)} carried forward from earlier months</small>}
        <div className="report-stat-grid">
          <div><span className="report-stat-icon income-icon">↙</span><small>Income</small><b>{formatMoney(stats.income)}</b></div>
          <div><span className="report-stat-icon expense-icon">↗</span><small>Spent</small><b>{formatMoney(stats.spent)}</b></div>
        </div>
      </section>
      <section className="glass-card report-category-card">
        <div className="card-heading"><div><span className="eyebrow">A CLOSER LOOK</span><h2>Where it went</h2></div></div>
        {rows.length ? rows.map(([name, amount]) => {
          const share = stats.spent ? amount / stats.spent * 100 : 0;
          const category = ledger.categories.find((item) => item.name === name);
          const limit = category?.budget || 0;
          return (
            <div className="report-category-row" key={name}>
              <div className="report-category-heading"><span className="report-category-dot" style={{ background: categoryColor(ledger.categories, name) }} /><b>{name}</b><strong>{formatMoney(amount)}</strong></div>
              <div className="progress-track"><div style={{ width: `${share}%`, background: categoryColor(ledger.categories, name) }} /></div>
              <small>{Math.round(share)}% of spending{limit ? ` · ${formatMoney(limit)} limit` : ''}{limit && amount > limit ? ' · over limit' : ''}</small>
            </div>
          );
        }) : <div className="empty-state compact-empty"><span aria-hidden="true">◒</span><p>Your story starts here</p><small>Add entries to see how this month unfolds.</small></div>}
      </section>
      <section className="glass-card export-card">
        <div><span className="eyebrow">TAKE IT WITH YOU</span><h2>Your report, your way</h2><p>Keep a copy or open it in your favorite spreadsheet.</p></div>
        <div className="export-actions">
          <button className="secondary-button" onClick={downloadPdf}>Download PDF</button>
          <button className="tertiary-button" onClick={downloadCsv}>Export CSV <span>↗</span></button>
          <button className="tertiary-button" onClick={emailReport}>Email this month <span>↗</span></button>
        </div>
      </section>
    </>
  );
}

function createPDF(ledger, month, jsPDF) {
  const stats = getStats(ledger, month);
  const pdfMoney = (amount) => formatMoney(amount).replace(/₹/g, 'Rs ');
  const document = new jsPDF();
  document.setFontSize(20);
  document.text('Clearspace expense report', 14, 20);
  document.setFontSize(12);
  document.text(month, 14, 29);
  document.text(`Opening balance: ${pdfMoney(stats.openingBalance)}`, 14, 42);
  document.text(`Income: ${pdfMoney(stats.income)}`, 14, 50);
  document.text(`Spent: ${pdfMoney(stats.spent)}`, 14, 58);
  document.text(`Left: ${pdfMoney(stats.left)}`, 14, 66);
  let y = 80;
  document.setFontSize(10);
  document.text('Category', 14, y);
  document.text('Spent', 100, y);
  document.text('Budget', 145, y);
  y += 7;
  stats.categories.forEach(([name, amount]) => {
    if (y > 280) {
      document.addPage();
      y = 20;
    }
    const budget = ledger.categories.find((item) => item.name === name)?.budget || 0;
    document.text(name.slice(0, 40), 14, y);
    document.text(pdfMoney(amount), 100, y);
    document.text(budget ? pdfMoney(budget) : '—', 145, y);
    y += 7;
  });
  return document.output('blob');
}
