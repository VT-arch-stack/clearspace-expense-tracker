const STORAGE_KEY = 'clearspace-ledger-v1';

export const CATEGORY_COLORS = [
  '#ff8b72',
  '#83a6ff',
  '#ffc266',
  '#c6a0ff',
  '#55d6b0',
  '#f28db6',
  '#67cfdf',
  '#bddb77',
  '#a5b0c5',
  '#f18b86',
];

export const todayISO = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export const monthKey = (date = todayISO()) => date.slice(0, 7);

export const shiftMonth = (month, offset) => {
  const [year, value] = month.split('-').map(Number);
  const date = new Date(year, value - 1 + offset, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

export const formatMonth = (month) =>
  new Date(`${month}-01T12:00:00`).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

export const formatMoney = (value) =>
  `${value < 0 ? '-' : ''}₹${Math.abs(Math.round(value)).toLocaleString('en-IN')}`;

export const formatDate = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const makeId = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const emptyLedger = () => ({ salary: 0, categories: [], transactions: [] });

export function loadLedger() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || localStorage.getItem('ledger2'));
    const categories = saved?.categories ?? saved?.cats;
    const transactions = saved?.transactions ?? saved?.tx;
    if (Array.isArray(categories) && Array.isArray(transactions)) {
      return {
        salary: Number(saved.salary ?? saved.sal) || 0,
        categories: categories.map((category) => ({
          name: String(category.name ?? category.n ?? ''),
          budget: Math.max(0, Math.round(Number(category.budget ?? category.b) || 0)),
        })).filter((category) => category.name),
        transactions: transactions.map((transaction) => ({
          id: String(transaction.id),
          type: (transaction.type ?? transaction.t) === 'income' || transaction.t === 'i' ? 'income' : 'expense',
          amount: Number(transaction.amount ?? transaction.a) || 0,
          category: String(transaction.category ?? transaction.c ?? ''),
          date: String(transaction.date ?? transaction.d ?? ''),
          note: String(transaction.note ?? transaction.n ?? ''),
          recurring: Boolean(transaction.recurring ?? transaction.r),
          source: String(transaction.source ?? transaction.src ?? ''),
          until: transaction.until ?? transaction.u,
        })).filter((transaction) => !transaction.source),
      };
    }
  } catch {
    return emptyLedger();
  }
  return emptyLedger();
}

export const transactionsForMonth = (ledger, month) =>
  ledger.transactions
    .filter((transaction) => transaction.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

export function getStats(ledger, month) {
  const transactions = transactionsForMonth(ledger, month);
  const expenses = transactions.filter((item) => item.type !== 'income');
  const byCategory = Object.fromEntries(ledger.categories.map((category) => [category.name, 0]));
  expenses.forEach((item) => {
    byCategory[item.category] = (byCategory[item.category] || 0) + item.amount;
  });
  const extraIncome = transactions
    .filter((item) => item.type === 'income')
    .reduce((sum, item) => sum + item.amount, 0);
  const spent = expenses.reduce((sum, item) => sum + item.amount, 0);
  return {
    transactions,
    byCategory,
    income: ledger.salary + extraIncome,
    spent,
    left: ledger.salary + extraIncome - spent,
    categories: Object.entries(byCategory).sort((a, b) => b[1] - a[1]),
  };
}

export const categoryColor = (categories, name) => {
  const index = categories.findIndex((category) => category.name === name);
  return index < 0 ? CATEGORY_COLORS[8] : CATEGORY_COLORS[index % CATEGORY_COLORS.length];
};

export const plannedBudget = (ledger) =>
  ledger.categories.reduce((total, category) => total + category.budget, 0);

export function categoryBudgetRemaining(ledger, categoryName, month) {
  const category = ledger.categories.find((item) => item.name === categoryName);
  if (!category?.budget) return null;
  return category.budget - (getStats(ledger, month).byCategory[categoryName] || 0);
}

export function parseDate(value) {
  const text = String(value).trim();
  let year;
  let month;
  let day;
  let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) [, year, month, day] = match;
  else if ((match = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/))) {
    [, day, month, year] = match;
  } else return null;

  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseCSV(text) {
  const rows = [[]];
  let cell = '';
  let quoted = false;
  const source = text.replace(/^\uFEFF/, '');

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (source[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      rows.at(-1).push(cell);
      cell = '';
    } else if (char === '\n') {
      rows.at(-1).push(cell);
      cell = '';
      rows.push([]);
    } else if (char !== '\r') cell += char;
  }
  rows.at(-1).push(cell);
  return rows;
}

export function importLedgerText(text, ledger) {
  let imported = 0;
  let result = {
    salary: ledger.salary,
    categories: ledger.categories.map((category) => ({ ...category })),
    transactions: [...ledger.transactions],
  };

  if (text.trim().startsWith('{')) {
    let backup;
    try {
      backup = JSON.parse(text);
    } catch {
      return { error: 'That backup file could not be read.' };
    }
    if (!Array.isArray(backup.transactions ?? backup.tx) || !Array.isArray(backup.categories ?? backup.cats)) {
      return { error: 'That is not a backup from this app.' };
    }

    const categories = backup.categories ?? backup.cats;
    const transactions = backup.transactions ?? backup.tx;
    categories.forEach((category) => {
      const name = String(category.name ?? category.n ?? '').trim();
      if (!name || result.categories.some((item) => item.name.toLowerCase() === name.toLowerCase())) return;
      result.categories.push({
        name,
        budget: Math.max(0, Math.round(Number(category.budget ?? category.b) || 0)),
      });
    });

    transactions.forEach((item) => {
      const id = String(item.id ?? '');
      const date = String(item.date ?? item.d ?? '');
      const amount = Math.round(Number(item.amount ?? item.a));
      if (!id || (item.source ?? item.src) || !amount || amount < 1 || parseDate(date) !== date || result.transactions.some((entry) => entry.id === id)) return;
      result.transactions.push({
        id,
        type: (item.type ?? item.t) === 'income' || item.t === 'i' ? 'income' : 'expense',
        amount,
        category: String(item.category ?? item.c ?? ''),
        date,
        note: String(item.note ?? item.n ?? ''),
        recurring: Boolean(item.recurring ?? item.r),
        source: String(item.source ?? item.src ?? ''),
        until: item.until ?? item.u,
      });
      imported += 1;
    });
    if (!result.salary) result.salary = Math.max(0, Math.round(Number(backup.salary ?? backup.sal) || 0));
  } else {
    parseCSV(text).forEach((row) => {
      const date = parseDate(row[0] || '');
      const name = (row[1] || '').trim();
      const amount = Math.round(Number((row[2] || '').replace(/[₹,\s]/g, '')));
      if (!date || !name || !(amount > 0) || !Number.isFinite(amount)) return;
      const isIncome = /^(income|salary)$/i.test(name);
      if (!isIncome && !result.categories.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
        result.categories.push({ name, budget: 0 });
      }
      result.transactions.push({
        id: makeId(),
        type: isIncome ? 'income' : 'expense',
        amount,
        category: isIncome ? 'Income' : result.categories.find((item) => item.name.toLowerCase() === name.toLowerCase()).name,
        date,
        note: (row[3] || '').trim(),
        recurring: false,
        source: '',
      });
      imported += 1;
    });
    if (!imported) return { error: 'No valid rows found. Check the columns: Date, Category, Amount, Note.' };
  }

  return { ledger: result, imported };
}

export function csvCell(value) {
  let text = String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
