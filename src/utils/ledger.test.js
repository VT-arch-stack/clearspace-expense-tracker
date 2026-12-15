import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyLedger, getStats, importLedgerText, loadLedger } from './ledger.js';

test('a recurring-marked January entry stays in January and is not copied into February', () => {
  const ledger = {
    salary: 0,
    categories: [{ name: 'Rent', budget: 1000 }],
    transactions: [{
      id: 'rent-jan',
      type: 'expense',
      amount: 900,
      category: 'Rent',
      date: '2026-01-03',
      note: 'January rent',
      recurring: true,
    }],
  };

  assert.equal(getStats(ledger, '2026-01').spent, 900);
  assert.equal(getStats(ledger, '2026-02').spent, 0);
  assert.equal(ledger.transactions.length, 1);
});

test('importing a legacy backup skips copies that were generated for later months', () => {
  const backup = {
    sal: 0,
    cats: [{ n: 'Rent', b: 1000 }],
    tx: [
      { id: 'rent-jan', t: 'e', a: 900, c: 'Rent', d: '2026-01-03', r: true },
      { id: 'rent-feb-copy', t: 'e', a: 900, c: 'Rent', d: '2026-02-03', src: 'rent-jan' },
    ],
  };
  const result = importLedgerText(JSON.stringify(backup), emptyLedger());

  assert.equal(result.ledger.transactions.length, 1);
  assert.equal(getStats(result.ledger, '2026-02').spent, 0);
});

test('loading the original browser data migrates income and removes auto-generated month copies', () => {
  const previousStorage = globalThis.localStorage;
  const original = {
    sal: 42000,
    cats: [{ n: 'Rent', b: 15000 }],
    tx: [
      { id: 'rent-jan', t: 'e', a: 900, c: 'Rent', d: '2026-01-03', r: true },
      { id: 'rent-feb-copy', t: 'e', a: 900, c: 'Rent', d: '2026-02-03', src: 'rent-jan' },
      { id: 'bonus', t: 'i', a: 500, c: 'Income', d: '2026-01-15' },
    ],
  };
  globalThis.localStorage = {
    getItem: (key) => key === 'ledger2' ? JSON.stringify(original) : null,
  };

  try {
    const migrated = loadLedger();
    assert.equal(migrated.salary, 42000);
    assert.equal(getStats(migrated, '2026-01').income, 42500);
    assert.equal(getStats(migrated, '2026-02').spent, 0);
    assert.equal(migrated.transactions.length, 2);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
