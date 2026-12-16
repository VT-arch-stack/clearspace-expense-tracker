import { useEffect, useState } from 'react';
import AuthView from './components/AuthView.jsx';
import BottomNav from './components/BottomNav.jsx';
import CategoriesView from './components/CategoriesView.jsx';
import Dashboard from './components/Dashboard.jsx';
import DataView from './components/DataView.jsx';
import EntriesView from './components/EntriesView.jsx';
import ExpenseForm from './components/ExpenseForm.jsx';
import MoreView from './components/MoreView.jsx';
import ReportsView from './components/ReportsView.jsx';
import SalaryView from './components/SalaryView.jsx';
import SideNav from './components/SideNav.jsx';
import {
  emptyLedger,
  getStats,
  importLedgerText,
  makeId,
  monthKey,
  normalizeLedger,
  removeTransaction,
  todayISO,
} from './utils/ledger.js';
import { supabase } from './lib/supabase.js';
import ConfirmationDialog from './components/ConfirmationDialog.jsx';

const initialView = 'auth';

export default function App() {
  const [ledger, setLedger] = useState(emptyLedger);
  const [view, setView] = useState(initialView);
  const [quickExpenseOpen, setQuickExpenseOpen] = useState(false);
  const [floatingQuickExpenseOpen, setFloatingQuickExpenseOpen] = useState(false);
  const [month, setMonth] = useState(monthKey());
  const [lastUsed, setLastUsed] = useState({ category: '', date: '' });
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [toastKey, setToastKey] = useState(0);
  const [confirmation, setConfirmation] = useState(null);
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [ledgerStatus, setLedgerStatus] = useState('loading');
  const [ledgerError, setLedgerError] = useState('');
  const [loadVersion, setLoadVersion] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveRetry, setSaveRetry] = useState(0);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return undefined;
    }
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
      setView(nextSession ? 'home' : 'auth');
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) showToast(`Could not restore your sign-in: ${error.message}`);
      setSession(data?.session || null);
      setAuthLoading(false);
      if (data?.session) setView('home');
    }).catch((error) => {
      if (active) {
        setAuthLoading(false);
        showToast(`Could not connect to Supabase: ${error.message}`);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const userId = session?.user?.id;
    if (!supabase || !userId) {
      setLedger(emptyLedger());
      setLedgerStatus('loading');
      setLedgerError('');
      return () => { active = false; };
    }
    setLedgerStatus('loading');
    setLedgerError('');
    supabase
      .from('user_ledgers')
      .select('ledger')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setLedgerStatus('error');
          setLedgerError(error.message);
          return;
        }
        setLedger(normalizeLedger(data?.ledger));
        setLedgerStatus('ready');
      })
      .catch((error) => {
        if (!active) return;
        setLedgerStatus('error');
        setLedgerError(error.message);
      });
    return () => { active = false; };
  }, [session?.user?.id, loadVersion]);

  useEffect(() => {
    const userId = session?.user?.id;
    if (!supabase || !userId || ledgerStatus !== 'ready') return undefined;
    let active = true;
    setSaving(true);
    setSaveError('');
    const timer = window.setTimeout(async () => {
      try {
        await writeLedger(userId, ledger);
      } catch (error) {
        if (active) {
          setSaveError(error.message);
          showToast(`Your changes could not be saved: ${error.message}`);
        }
      } finally {
        if (active) setSaving(false);
      }
    }, 500);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [ledger, session?.user?.id, ledgerStatus, saveRetry]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(timer);
  }, [toast, toastKey]);

  function showToast(message) {
    setToast(message);
    setToastKey((key) => key + 1);
  }

  function navigate(nextView) {
    if (!session) {
      setView('auth');
      if (nextView !== 'auth') showToast('Sign in or create an account to use KOSHA.');
      return;
    }
    setFloatingQuickExpenseOpen(false);
    setView(nextView);
    if (nextView === 'add') {
      setLastUsed((current) => ({
        ...current,
        date: current.date.startsWith(month)
          ? current.date
          : (month === monthKey() ? todayISO() : `${month}-01`),
      }));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleQuickExpense() {
    setQuickExpenseOpen((open) => !open);
  }

  function toggleFloatingQuickExpense() {
    setFloatingQuickExpenseOpen((open) => !open);
  }

  function closeFloatingQuickExpense() {
    setFloatingQuickExpenseOpen(false);
  }

  async function submitAuth({ mode, name, email, password }) {
    if (!supabase) {
      showToast('Account access is not ready yet. Your details were not saved.');
      return;
    }
    setAuthBusy(true);
    try {
      const result = mode === 'signup'
        ? await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: name } },
        })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) {
        showToast(result.error.message);
      } else if (mode === 'signup' && !result.data.session) {
        showToast('Account created. Check your email to confirm, then sign in.');
      } else {
        showToast(mode === 'signup' ? 'Your account is ready.' : 'You’re signed in.');
      }
    } catch (error) {
      showToast(`Authentication failed: ${error.message}`);
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    try {
      if (ledgerStatus === 'ready') await writeLedger(session.user.id, ledger);
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      setSaveError(error.message);
      showToast(`Your changes could not be saved: ${error.message}`);
    }
  }

  function saveExpense({ amount, category, date, note }) {
    const value = Math.round(Number(amount));
    if (!(value > 0) || !Number.isFinite(value)) {
      showToast('Enter an amount of at least ₹1.');
      return false;
    }
    if (!category || !date) {
      showToast('Choose a category and date.');
      return false;
    }
    const next = {
      ...ledger,
      transactions: [
        ...ledger.transactions,
        { id: makeId(), type: 'expense', amount: value, category, date, note: note.trim() },
      ],
    };
    setLedger(next);
    setLastUsed({ category, date });
    setMonth(date.slice(0, 7));
    setView('home');
    showToast(`Saved ${formatMoneyShort(value)} for ${category}.`);
    return true;
  }

  function saveQuickExpense({ amount, name }) {
    const value = Math.round(Number(amount));
    const date = todayISO();
    if (!(value > 0) || !Number.isFinite(value)) {
      showToast('Enter an amount of at least ₹1.');
      return false;
    }
    const cleanName = name.trim();
    if (!cleanName) {
      showToast('Enter a name for this expense.');
      return false;
    }
    setLedger((current) => ({
      ...current,
      transactions: [
        ...current.transactions,
        { id: makeId(), type: 'expense', amount: value, category: 'Unexpected', date, note: cleanName },
      ],
    }));
    setMonth(date.slice(0, 7));
    showToast(`Deducted ${formatMoneyShort(value)} for ${cleanName} from your available balance.`);
    return true;
  }

  function addCategory(name, budget) {
    const cleanName = name.trim();
    const limit = Math.max(0, Math.round(Number(budget) || 0));
    if (!cleanName) {
      showToast('Give your category a name.');
      return false;
    }
    if (/^(income|salary)$/i.test(cleanName)) {
      showToast('That name is reserved for income.');
      return false;
    }
    if (ledger.categories.some((category) => category.name.toLowerCase() === cleanName.toLowerCase())) {
      showToast('That category already exists.');
      return false;
    }
    setLedger((current) => ({
      ...current,
      categories: [...current.categories, { name: cleanName, budget: limit }],
    }));
    showToast(`${cleanName} is ready.`);
    return true;
  }

  function removeCategory(name) {
    setConfirmation({
      title: `Remove ${name}?`,
      message: `The ${name} category will be removed. Existing entries will remain in your activity.`,
      confirmLabel: 'Remove category',
      onConfirm: () => {
        setLedger((current) => ({
          ...current,
          categories: current.categories.filter((category) => category.name !== name),
        }));
        showToast(`${name} category removed.`);
      },
    });
    return true;
  }

  function updateBudget(name, value) {
    const budget = Math.max(0, Math.round(Number(value) || 0));
    setLedger((current) => ({
      ...current,
      categories: current.categories.map((category) => category.name === name ? { ...category, budget } : category),
    }));
  }

  function saveSalary(value) {
    const amount = Math.round(Number(value));
    if (value === '' || !Number.isFinite(amount) || amount < 0) {
      showToast('Enter a valid monthly income.');
      return;
    }
    setLedger((current) => ({
      ...current,
      salaries: { ...current.salaries, [month]: amount },
      rolloverStartMonth: month < current.rolloverStartMonth ? month : current.rolloverStartMonth,
    }));
    setView('home');
    showToast('Monthly income saved.');
  }

  function removeEntry(id) {
    const entry = ledger.transactions.find((transaction) => transaction.id === id);
    if (!entry) return;
    const isIncome = entry.type === 'income';
    const amount = formatMoneyShort(entry.amount);
    setConfirmation({
      title: `Remove this ${isIncome ? 'income' : 'expense'}?`,
      message: isIncome
        ? `${amount} will be taken out of your available balance.`
        : `${amount} will be added back to your available balance.`,
      confirmLabel: 'Remove entry',
      onConfirm: () => {
        setLedger((current) => removeTransaction(current, id));
        showToast(isIncome
          ? `${amount} income removed from your available balance.`
          : `${amount} returned to your available balance.`);
      },
    });
  }

  function importText(text) {
    const result = importLedgerText(text, ledger);
    if (result.error) {
      showToast(result.error);
      return result;
    }
    setLedger(result.ledger);
    showToast(`${result.imported} ${result.imported === 1 ? 'entry' : 'entries'} added.`);
    return result;
  }

  function downloadFile(filename, data) {
    if (!data) {
      showToast('The PDF tool did not load. Reload and try again.');
      return;
    }
    try {
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      showToast('The download did not work. Please try again.');
    }
  }

  const screen = (() => {
    if (authLoading) return <div className="load-card">Checking your sign-in…</div>;
    if (!session) return <AuthView configured={Boolean(supabase)} busy={authBusy} onSubmit={submitAuth} />;
    if (ledgerStatus === 'loading') return <div className="load-card">Loading your saved finances…</div>;
    if (ledgerStatus === 'error') {
      return (
        <div className="load-card load-error">
          <h1>We couldn’t load your data.</h1>
          <p>{ledgerError}</p>
          <button className="primary-button" onClick={() => setLoadVersion((version) => version + 1)}>Try again</button>
        </div>
      );
    }
    switch (view) {
      case 'entries':
        return <EntriesView ledger={ledger} month={month} onMonthChange={setMonth} onRemove={removeEntry} query={query} />;
      case 'add':
        return <ExpenseForm categories={ledger.categories} lastUsed={lastUsed} onSubmit={saveExpense} onManageCategories={() => navigate('categories')} />;
      case 'report':
        return <ReportsView ledger={ledger} month={month} onMonthChange={setMonth} onDownload={downloadFile} onError={showToast} />;
      case 'more':
        return <MoreView onNavigate={navigate} />;
      case 'salary':
        return (
          <SalaryView
            salary={ledger.salaries[month] || 0}
            month={month}
            openingBalance={getStats(ledger, month).openingBalance}
            onMonthChange={setMonth}
            onSave={saveSalary}
          />
        );
      case 'categories':
        return <CategoriesView ledger={ledger} month={month} onMonthChange={setMonth} onAdd={addCategory} onBudgetChange={updateBudget} onRemove={removeCategory} />;
      case 'data':
        return <DataView ledger={ledger} onImport={importText} onDownload={downloadFile} />;
      default:
        return (
          <Dashboard
            ledger={ledger}
            month={month}
            onMonthChange={setMonth}
            onManage={() => navigate('categories')}
            onAdd={() => navigate('add')}
            onEntries={() => navigate('entries')}
            onSalary={() => navigate('salary')}
            onReport={() => navigate('report')}
            quickExpenseOpen={quickExpenseOpen}
            onToggleQuickExpense={toggleQuickExpense}
            onQuickExpense={saveQuickExpense}
            onCategoryExpense={saveExpense}
            onRemoveCategory={removeCategory}
            onRemoveEntry={removeEntry}
          />
        );
    }
  })();

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />
      {session && <SideNav view={view} userEmail={session.user.email} onChange={navigate} onSignOut={signOut} />}
      <div className={`app-main ${session ? '' : 'app-main-auth'}`}>
        {session && (
        <header className="topbar">
          <button className="mobile-brand" aria-label="KOSHA dashboard" onClick={() => navigate('home')}>
            <img className="side-brand-icon" src="/kosha-logo.svg" alt="" aria-hidden="true" /><b>KOSHA</b>
          </button>
          <form className="top-search" onSubmit={(event) => {
            event.preventDefault();
            navigate('entries');
          }} onClick={() => {
            if (!session) navigate('entries');
          }}>
            <span aria-hidden="true">⌕</span>
            <input aria-label="Search transactions" placeholder={session ? 'Search transactions...' : 'Sign in to search'} value={query} onChange={(event) => setQuery(event.target.value)} disabled={!session} />
            <kbd>↵</kbd>
          </form>
          <span className="topbar-date"><span aria-hidden="true">◷</span> {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
          {session && (
            <button
              className={`sync-status ${saveError ? 'sync-error' : ''}`}
              role="status"
              onClick={() => saveError && setSaveRetry((retry) => retry + 1)}
            >
              {saving ? 'Saving…' : saveError ? 'Save failed · retry' : 'Saved to your account'}
            </button>
          )}
          {session && <button className="top-signin" onClick={signOut}>Sign out <span>↗</span></button>}
        </header>
        )}
        <main className="main-content">
          <div className="page-content" key={view}>{screen}</div>
          <footer className="page-footer"><span className="footer-sparkle">✧</span> KOSHA · Personal finances, made clearer <span>·</span> Your data stays yours</footer>
        </main>
      </div>
      {session && (
        <BottomNav
          view={view}
          onChange={navigate}
          floatingQuickExpenseOpen={floatingQuickExpenseOpen}
          onToggleFloatingQuickExpense={toggleFloatingQuickExpense}
          onCloseFloatingQuickExpense={closeFloatingQuickExpense}
          onSaveQuickExpense={saveQuickExpense}
        />
      )}
      {confirmation && (
        <ConfirmationDialog
          title={confirmation.title}
          message={confirmation.message}
          confirmLabel={confirmation.confirmLabel}
          onCancel={() => setConfirmation(null)}
          onConfirm={() => {
            const { onConfirm } = confirmation;
            setConfirmation(null);
            onConfirm();
          }}
        />
      )}
      <div className={`toast ${toast ? 'toast-visible' : ''}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}

function formatMoneyShort(amount) {
  return `₹${amount.toLocaleString('en-IN')}`;
}

async function writeLedger(userId, ledger) {
  const { error } = await supabase
    .from('user_ledgers')
    .upsert(
      { user_id: userId, ledger, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    );
  if (error) throw error;
}
