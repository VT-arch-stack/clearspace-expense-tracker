import { useRef, useState } from 'react';
import SectionHeading from './SectionHeading.jsx';
import { monthKey } from '../utils/ledger.js';

export default function DataView({ ledger, onImport, onDownload }) {
  const fileInput = useRef(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const chooseFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage('');
    try {
      const result = await onImport(await file.text());
      setMessage(result.error || `Lovely — ${result.imported} ${result.imported === 1 ? 'entry' : 'entries'} added.`);
    } catch {
      setMessage('We couldn’t read that file. Please try another one.');
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  };

  const downloadBackup = () => {
    const backup = {
      salary: ledger.salaries[monthKey()] || ledger.legacySalary || 0,
      salaries: ledger.salaries,
      legacySalary: ledger.legacySalary,
      rolloverStartMonth: ledger.rolloverStartMonth,
      categories: ledger.categories.map(({ name, budget }) => ({ name, budget })),
      transactions: ledger.transactions,
    };
    onDownload('clearspace-backup.json', new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
  };

  return (
    <>
      <SectionHeading title="Your data" eyebrow="KEEP IT YOURS" />
      <section className="glass-card data-card">
        <div className="data-feature">
          <span className="feature-orb blue-orb" aria-hidden="true">⇧</span>
          <div><span className="eyebrow">BRING THINGS IN</span><h2>Import your entries</h2><p>Choose a CSV with Date, Category, Amount, and Note columns—or restore a Clearspace JSON backup. Entries stay in the month they’re dated.</p></div>
        </div>
        <input ref={fileInput} className="visually-hidden" type="file" accept=".csv,.json,text/csv,application/json" onChange={chooseFile} />
        <button className="primary-button" disabled={busy} onClick={() => fileInput.current?.click()}>{busy ? 'Reading your file…' : 'Choose a file'} <span>↑</span></button>
        {message && <div className="import-message" role="status">{message}</div>}
      </section>
      <section className="glass-card data-card">
        <div className="data-feature">
          <span className="feature-orb lilac-orb" aria-hidden="true">↧</span>
          <div><span className="eyebrow">TAKE A COPY</span><h2>A little peace of mind</h2><p>Your information stays in this browser. Download a backup anytime and keep it somewhere safe.</p></div>
        </div>
        <div className="data-actions">
          <button className="secondary-button" onClick={downloadBackup}>Save a backup <span>↧</span></button>
          <button className="tertiary-button" onClick={() => onDownload('clearspace-template.csv', new Blob(['Date,Category,Amount,Note\n'], { type: 'text/csv;charset=utf-8' }))}>Blank CSV template</button>
        </div>
      </section>
      <p className="privacy-note"><span aria-hidden="true">♧</span> Your data lives on this device. It is never sent anywhere.</p>
    </>
  );
}
