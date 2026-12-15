import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { isSameMonth, isSameYear, isSameDay, isSameWeek, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { parseLocalDate } from '../lib/utils';

export const Savings = () => {
  const { transactions } = useFinance();
  const [period, setPeriod] = useState('month'); // month, year, day, week, custom
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const now = new Date();

  // Filter transactions based on period dynamically compounding inherently
  const filtered = transactions.filter(t => {
    const d = parseLocalDate(t.date);
    if (!d) return false;
    if (period === 'month') return isSameMonth(d, now);
    if (period === 'year') return isSameYear(d, now);
    if (period === 'day') return isSameDay(d, now);
    if (period === 'week') return isSameWeek(d, now, { weekStartsOn: 1 }); // Start week on Monday
    if (period === 'custom' && customStart && customEnd) {
      const parsedStart = parseLocalDate(customStart);
      const parsedEnd = parseLocalDate(customEnd);
      if (!parsedStart || !parsedEnd) return false;
      const start = startOfDay(parsedStart);
      const end = endOfDay(parsedEnd);
      if (start > end) return false;
      return isWithinInterval(d, { start, end });
    }
    return true; // fallback
  });

  const income = filtered.reduce((acc, t) => t.type === 'income' ? acc + Number(t.amount) : acc, 0);
  const expense = filtered.reduce((acc, t) => t.type === 'expense' ? acc + Number(t.amount) : acc, 0);
  const savings = income - expense;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50">Savings History</h2>
      </div>

      <div className="flex flex-wrap gap-2 w-full">
        {['month', 'year', 'week', 'day', 'custom'].map(btn => (
          <button
            key={btn}
            onClick={() => setPeriod(btn)}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-sm font-semibold transition-colors capitalize shrink-0 ${period === btn ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-200 text-slate-600 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'}`}
          >
            This {btn}
          </button>
        ))}
      </div>

      {period === 'custom' && (
        <div className="flex gap-4 items-center bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 max-w-lg">
          <div className="flex-1">
            <label className="text-xs text-slate-500 block mb-1">Start Date</label>
            <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-2 text-sm outline-none text-slate-900 dark:text-white"/>
          </div>
          <span className="text-slate-400 mt-4">-</span>
          <div className="flex-1">
            <label className="text-xs text-slate-500 block mb-1">End Date</label>
            <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-2 text-sm outline-none text-slate-900 dark:text-white"/>
          </div>
        </div>
      )}

      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col items-center justify-center text-center min-h-[400px] w-full overflow-hidden">
         <h3 className="text-lg font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
           Period Savings
         </h3>
         <div className={`mt-4 text-5xl sm:text-7xl font-bold tracking-tight break-all w-full px-2 ${savings >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
            ₹{savings.toLocaleString('en-IN', {minimumFractionDigits: 2})}
         </div>

         <div className="mt-8 sm:mt-12 flex flex-col sm:flex-row gap-6 sm:gap-12 text-center sm:text-left bg-slate-50 dark:bg-slate-800 px-6 sm:px-8 py-4 sm:py-6 rounded-2xl border border-slate-100 dark:border-slate-700 w-full sm:w-auto">
           <div className="flex-1 min-w-[120px] overflow-hidden">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">Income Logged</p>
              <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate">₹{income.toLocaleString('en-IN')}</p>
           </div>
           <div className="hidden sm:block border-l border-slate-200 dark:border-slate-700"></div>
           <div className="block sm:hidden border-t border-slate-200 dark:border-slate-700 w-full"></div>
           <div className="flex-1 min-w-[120px] overflow-hidden">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">Expense Logged</p>
              <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate">₹{expense.toLocaleString('en-IN')}</p>
           </div>
         </div>
      </div>
    </div>
  );
};
