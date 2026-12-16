import test from 'node:test';
import assert from 'node:assert/strict';
import { categoryBudgetRemaining, emptyLedger, getStats, importLedgerText, loadLedger, normalizeLedger, removeTransaction } from './ledger.js';

test('category budget remaining decreases with expenses in the selected month only', () => {
  const ledger = {
    salary: 0,
    categories: [{ name: 'Travel', budget: 1600 }],
    transactions: [
      { id: 'travel-today', type: 'expense', amount: 20, category: 'Travel', date: '2026-12-15', note: '' },
      { id: 'travel-other-month', type: 'expense', amount: 50, category: 'Travel', date: '2026-11-15', note: '' },
    ],
  };

  assert.equal(categoryBudgetRemaining(ledger, 'Travel', '2026-12'), 1580);
  ledger.transactions.push({ id: 'travel-next-day', type: 'expense', amount: 20, category: 'Travel', date: '2026-12-16', note: '' });
  assert.equal(categoryBudgetRemaining(ledger, 'Travel', '2026-12'), 1560);
  ledger.transactions.push({ id: 'travel-over-budget', type: 'expense', amount: 1600, category: 'Travel', date: '2026-12-16', note: '' });
  assert.equal(categoryBudgetRemaining(ledger, 'Travel', '2026-12'), -40);
});

test('unexpected expenses without a user-selected category reduce available balance', () => {
  const ledger = {
    salary: 1000,
    categories: [],
    transactions: [{ id: 'unexpected', type: 'expense', amount: 30, category: 'Unexpected', date: '2026-12-15', note: 'Coffee' }],
  };

  assert.equal(getStats(ledger, '2026-12').left, 970);
});

test('removing an expense returns its amount to the available balance', () => {
  const ledger = normalizeLedger({
    salaries: { '2026-12': 1000 },
    rolloverStartMonth: '2026-12',
    categories: [],
    transactions: [
      { id: 'keep', type: 'expense', amount: 25, category: 'Food', date: '2026-12-14' },
      { id: 'remove', type: 'expense', amount: 30, category: 'Unexpected', date: '2026-12-15' },
    ],
  }, '2026-12');

  const afterRemoval = removeTransaction(ledger, 'remove');
  assert.equal(getStats(ledger, '2026-12').left, 945);
  assert.equal(getStats(afterRemoval, '2026-12').left, 975);
  assert.deepEqual(afterRemoval.transactions.map(({ id }) => id), ['keep']);
});

test('monthly salary is separate and the previous month closing balance carries forward', () => {
  const ledger = {
    salary: 0,
    salaries: { '2026-01': 20000, '2026-02': 20000 },
    legacySalary: 0,
    rolloverStartMonth: '2026-01',
    categories: [{ name: 'Food', budget: 5000 }],
    transactions: [
      { id: 'jan-food', type: 'expense', amount: 19800, category: 'Food', date: '2026-01-20', note: '' },
      { id: 'feb-food', type: 'expense', amount: 100, category: 'Food', date: '2026-02-02', note: '' },
    ],
  };

  const january = getStats(ledger, '2026-01');
  const february = getStats(ledger, '2026-02');
  assert.equal(january.left, 200);
  assert.equal(february.openingBalance, 200);
  assert.equal(february.income, 20000);
  assert.equal(february.left, 20100);
  assert.equal(february.byCategory.Food, 100);
});

test('legacy salary migration does not invent a previous month closing balance', () => {
  const ledger = normalizeLedger({
    salary: 20000,
    categories: [],
    transactions: [{ id: 'jan-expense', type: 'expense', amount: 19800, category: 'Food', date: '2026-01-20', note: '' }],
  }, '2026-02');

  assert.equal(getStats(ledger, '2026-01').left, 200);
  assert.equal(getStats(ledger, '2026-02').openingBalance, 0);
  assert.equal(getStats(ledger, '2026-02').income, 20000);
  assert.equal(getStats(ledger, '2026-02').left, 20000);
  assert.equal(getStats(ledger, '2026-03').openingBalance, 20000);
  assert.equal(getStats(ledger, '2026-03').income, 0);
  assert.equal(getStats(ledger, '2025-12').income, 20000);
});

test('starting in December shows only December salary minus December expenses', () => {
  const ledger = normalizeLedger({
    salary: 30000,
    categories: [],
    transactions: [{ id: 'dec-expense', type: 'expense', amount: 8000, category: 'Food', date: '2026-12-10', note: '' }],
  }, '2026-12');

  const december = getStats(ledger, '2026-12');
  assert.equal(december.openingBalance, 0);
  assert.equal(december.income, 30000);
  assert.equal(december.spent, 8000);
  assert.equal(december.left, 22000);
});

test('repair saved duplicate legacy salary without clearing genuine prior-month carry-forward', () => {
  const previouslyMigrated = normalizeLedger({
    salary: 0,
    salaries: { '2026-11': 20000, '2026-12': 20000 },
    legacySalary: 20000,
    rolloverStartMonth: '2026-11',
    categories: [],
    transactions: [{ id: 'dec-expense', type: 'expense', amount: 16945, category: 'Other', date: '2026-12-10', note: '' }],
  }, '2026-12');

  assert.equal(previouslyMigrated.rolloverStartMonth, '2026-12');
  assert.equal(previouslyMigrated.salaries['2026-11'], undefined);
  assert.equal(getStats(previouslyMigrated, '2026-12').openingBalance, 0);
  assert.equal(getStats(previouslyMigrated, '2026-12').left, 3055);

  const legitimateCarryForward = normalizeLedger({
    salary: 0,
    salaries: { '2026-11': 20000, '2026-12': 20000 },
    legacySalary: 20000,
    rolloverStartMonth: '2026-11',
    categories: [],
    transactions: [{ id: 'nov-expense', type: 'expense', amount: 5000, category: 'Other', date: '2026-11-10', note: '' }],
  }, '2026-12');

  assert.equal(legitimateCarryForward.rolloverStartMonth, '2026-11');
  assert.equal(getStats(legitimateCarryForward, '2026-12').openingBalance, 15000);
});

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
    const migrated = loadLedger('2026-02');
    assert.equal(migrated.salaries['2026-02'], 42000);
    assert.equal(migrated.legacySalary, 42000);
    assert.equal(getStats(migrated, '2026-01').income, 42500);
    assert.equal(getStats(migrated, '2026-02').income, 42000);
    assert.equal(getStats(migrated, '2026-02').openingBalance, 0);
    assert.equal(getStats(migrated, '2026-02').spent, 0);
    assert.equal(migrated.transactions.length, 2);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
