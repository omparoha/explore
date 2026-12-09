import { Calculator, Info, Users } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

const CATEGORIES = [
  { key: 'accommodation', label: 'Hotels & Stay', color: 'bg-indigo-500' },
  { key: 'food', label: 'Food & Dining', color: 'bg-orange-500' },
  { key: 'transportation', label: 'Transportation', color: 'bg-teal-500' },
  { key: 'activities', label: 'Activities & Entry', color: 'bg-emerald-500' },
  { key: 'miscellaneous', label: 'Miscellaneous & Buffer', color: 'bg-slate-500' },
];

export default function BudgetCalculator({
  expenses,
  onChange,
  targetBudget = 0,
  travellers = 1,
  currency = 'INR',
  readOnly = false,
}) {
  const safeExpenses = {
    accommodation: Number(expenses?.accommodation || 0),
    food: Number(expenses?.food || 0),
    transportation: Number(expenses?.transportation || 0),
    activities: Number(expenses?.activities || 0),
    miscellaneous: Number(expenses?.miscellaneous || 0),
  };

  const total =
    safeExpenses.accommodation +
    safeExpenses.food +
    safeExpenses.transportation +
    safeExpenses.activities +
    safeExpenses.miscellaneous;

  const perPerson = travellers > 0 ? total / travellers : total;
  const diff = Number(targetBudget || 0) - total;

  const handleFieldChange = (key, rawVal) => {
    if (!onChange || readOnly) return;
    const numeric = Math.max(0, Number(rawVal) || 0);
    const next = { ...safeExpenses, [key]: numeric };
    next.total =
      next.accommodation +
      next.food +
      next.transportation +
      next.activities +
      next.miscellaneous;
    next.currency = currency;
    onChange(next);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">Trip Budget Calculator</h3>
            <p className="text-xs text-slate-500">
              Adjust individual expense estimates to match your travel priorities
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-semibold text-amber-800">
          <Info className="h-3.5 w-3.5" />
          Estimated Costs (Not Confirmed Live Quotes)
        </span>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-slate-50 p-4 border border-slate-200/70">
          <p className="text-xs font-medium text-slate-500">Total Estimated Cost</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
            {formatCurrency(total, currency)}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-4 border border-slate-200/70">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            Per Person ({travellers} {travellers === 1 ? 'traveller' : 'travellers'})
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-teal-700">
            {formatCurrency(perPerson, currency)}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-4 border border-slate-200/70">
          <p className="text-xs font-medium text-slate-500">vs Target Budget</p>
          {targetBudget > 0 ? (
            <p
              className={`mt-1 font-display text-lg font-bold ${
                diff >= 0 ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {diff >= 0
                ? `${formatCurrency(diff, currency)} under`
                : `${formatCurrency(Math.abs(diff), currency)} over`}
            </p>
          ) : (
            <p className="mt-1 text-sm font-semibold text-slate-600">No target set</p>
          )}
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="space-y-4">
        {CATEGORIES.map((cat) => {
          const val = safeExpenses[cat.key];
          const pct = total > 0 ? Math.round((val / total) * 100) : 0;
          return (
            <div key={cat.key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2 font-medium text-slate-700">
                  <span className={`h-2.5 w-2.5 rounded-full ${cat.color}`} />
                  {cat.label}
                  <span className="text-xs text-slate-400">({pct}%)</span>
                </div>

                {readOnly ? (
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(val, currency)}
                  </span>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-slate-400">{currency}</span>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={val}
                      onChange={(e) => handleFieldChange(cat.key, e.target.value)}
                      className="w-28 rounded-lg border border-slate-300 px-2.5 py-1 text-right text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                )}
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${cat.color} transition-all duration-300`}
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
