import { useMemo, useState } from 'react';
import { useTripActions, useTripState } from '../context/TripProvider.jsx';
import { CURRENCIES, formatMoney, tripTotals } from '../utils/helpers.js';
import { isValidBudget } from '../utils/validators.js';
import InlineEditor from './InlineEditor.jsx';

function BudgetInput({ budget, onSave }) {
  const [draft, setDraft] = useState(null);
  const save = () => {
    if (draft !== null && isValidBudget(draft) && Number(draft) !== budget) {
      onSave(Number(draft));
    }
    setDraft(null);
  };
  return (
    <label className="flex items-center gap-2 text-sm">
      Budget (L.E.)
      <input
        type="number"
        min="0"
        className="field w-28!"
        value={draft ?? budget}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => event.key === 'Enter' && save()}
      />
    </label>
  );
}

export default function Header({ currency, onCurrency, theme, onTheme }) {
  const { data } = useTripState();
  const { renameTrip, setBudget } = useTripActions();
  const { spend, scheduled } = useMemo(() => tripTotals(data), [data]);
  const over = spend - data.budget;

  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-teal-900 bg-teal-800 px-4 py-3 text-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <h1 className="text-xl font-bold text-white">
        <InlineEditor value={data.meta.name} label="trip name" onSave={renameTrip} />
      </h1>
      <p className="text-sm">
        Spend: <strong>{formatMoney(spend, currency)}</strong> of{' '}
        {formatMoney(data.budget, currency)}
      </p>
      <p className="text-sm">
        Scheduled activities: <strong>{scheduled}</strong>
      </p>
      <p
        aria-live="polite"
        className="text-sm font-semibold text-red-700 dark:text-red-300"
      >
        {over > 0 && `Over budget by ${formatMoney(over, currency)}`}
      </p>
      <div className="ml-auto flex flex-wrap items-center gap-3">
        <BudgetInput budget={data.budget} onSave={setBudget} />
        <label className="flex items-center gap-2 text-sm">
          Currency
          <select
            className="field"
            value={currency}
            onChange={(event) => onCurrency(event.target.value)}
          >
            {Object.entries(CURRENCIES).map(([code, { label }]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn" onClick={onTheme}>
          {theme === 'dark' ? 'Light theme' : 'Dark theme'}
        </button>
      </div>
    </header>
  );
}
