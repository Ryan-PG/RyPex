import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { Expense, Income, User } from '../types.js';
import { Sparkles, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import { formatDate, formatMonth } from '../utils/calendarUtils.js';
import { ContextDatePicker } from './ContextDatePicker.js';
import { ContextMonthPicker } from './ContextMonthPicker.js';

interface FuturePlanningProps {
  user: User;
  onRefreshAnalytics: () => void;
  refreshTrigger?: number;
}

export const FuturePlanning: React.FC<FuturePlanningProps> = ({ 
  user, 
  onRefreshAnalytics,
  refreshTrigger
}) => {
  const { t, direction, language } = useLanguage();
  const [draftExpenses, setDraftExpenses] = useState<Expense[]>([]);
  const [fixedSalaries, setFixedSalaries] = useState<Income[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const currencySymbol = user.currency || '$';
  const calendarType = user.calendar_type || 'Gregorian';

  // Target Month selection (defaults to next month)
  const getNextMonthStr = () => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return d.toISOString().slice(0, 7); // YYYY-MM
  };
  const [targetMonth, setTargetMonth] = useState<string>(getNextMonthStr());

  // Input for custom simulation income
  const [customIncomeInput, setCustomIncomeInput] = useState<string>('3000');
  const [showDatePickerId, setShowDatePickerId] = useState<string | null>(null);
  const [selectedDateToSettle, setSelectedDateToSettle] = useState<string>(new Date().toISOString().split('T')[0]);

  // Fetch data
  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Fetch draft expenses
      const expRes = await fetch(`/api/expenses?status=Draft/Committed`);
      if (!expRes.ok) throw new Error('Failed to fetch draft expenses');
      const allDrafts: Expense[] = await expRes.json();

      const filteredDrafts = allDrafts.filter(exp => exp.target_month === targetMonth);
      setDraftExpenses(filteredDrafts);

      // 2. Fetch all incomes
      const incRes = await fetch('/api/incomes');
      if (!incRes.ok) throw new Error('Failed to fetch incomes');
      const allIncomes: Income[] = await incRes.json();

      const monthSalaries = allIncomes.filter(
        inc => inc.type === 'Fixed Salary' && inc.target_month === targetMonth
      );
      setFixedSalaries(monthSalaries);

      if (monthSalaries.length > 0) {
        const totalSalary = monthSalaries.reduce((sum, inc) => sum + inc.amount, 0);
        setCustomIncomeInput(totalSalary.toString());
      }
    } catch (err: any) {
      setError(err.message || t.errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [targetMonth, refreshTrigger]);

  // Settle draft to paid
  const handleSettleDraft = async (expense: Expense) => {
    setError('');
    setSuccess('');
    try {
      const response = await fetch(`/api/expenses/${expense.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...expense,
          status: 'Paid',
          date: selectedDateToSettle,
          target_month: null,
        }),
      });

      if (!response.ok) throw new Error('Failed to settle draft expense');
      setSuccess(t.successMessage);
      setShowDatePickerId(null);
      fetchData();
      onRefreshAnalytics();
      setTimeout(() => setSuccess(''), 2500);
    } catch (err: any) {
      setError(err.message || t.errorMessage);
    }
  };

  // Computations
  const totalDraftAmount = draftExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const projectedIncome = parseFloat(customIncomeInput) || 0;
  const remainingProgrammableBudget = projectedIncome - totalDraftAmount;
  const consumptionPercentage = projectedIncome > 0 ? (totalDraftAmount / projectedIncome) * 100 : 0;

  return (
    <div className="space-y-10 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="border-b border-white/[0.06] pb-6">
        <h1 className="text-xl font-mono font-bold tracking-wider text-white uppercase flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-indigo-500" />
          {t.futurePlanning}
        </h1>
        <p className="text-xs text-neutral-400 mt-1">
          {t.smartBalanceExplain}
        </p>
      </div>

      {error && (
        <div className="border border-red-900/30 bg-red-950/20 p-4 text-xs font-mono rounded-xl text-red-200">
          {error}
        </div>
      )}

      {success && (
        <div className="border border-emerald-900/30 bg-emerald-950/20 p-4 text-xs font-mono rounded-xl text-emerald-200">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Simulation settings & Gauge card */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Controls Card */}
          <div className="linear-card p-6 space-y-5">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400 pb-2 border-b border-white/[0.04]">
              [ {t.filter} ]
            </h2>

            <ContextMonthPicker
              value={targetMonth}
              onChange={setTargetMonth}
              calendarType={calendarType}
              language={language}
              label={t.month}
            />

            <div className="space-y-2">
              <label className="block text-[10px] font-mono text-neutral-500 uppercase tracking-widest">
                Projected Month Income ({currencySymbol})
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono text-neutral-500 text-sm">
                  {currencySymbol}
                </span>
                <input
                  type="number"
                  value={customIncomeInput}
                  onChange={(e) => setCustomIncomeInput(e.target.value)}
                  className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl pl-12 pr-4 py-3 text-white text-sm font-mono focus:border-indigo-500 outline-none transition-all"
                  style={{ direction: 'ltr', textAlign: language === 'fa' ? 'right' : 'left' }}
                />
              </div>
              {fixedSalaries.length > 0 && (
                <span className="block text-[10px] font-mono text-indigo-400 mt-1.5 leading-relaxed">
                  ✓ Pre-filled from {fixedSalaries.length} Fixed Salary record(s) logged for {formatMonth(targetMonth, calendarType, language)}.
                </span>
              )}
            </div>
          </div>

          {/* Budget predict indicator */}
          <div className="linear-card bg-neutral-900 border-indigo-500/20 p-6 space-y-6">
            <div className="flex justify-between items-start">
              <h3 className="text-[11px] font-mono uppercase tracking-widest text-indigo-400">
                Programmable Budget
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 border border-white/[0.06] bg-neutral-950 text-neutral-400 rounded-lg">
                {formatMonth(targetMonth, calendarType, language)}
              </span>
            </div>

            <div className="space-y-4 font-mono text-xs text-neutral-400">
              <div className="flex justify-between items-center">
                <span>Projected Income</span>
                <span className="text-white font-bold">{currencySymbol}&nbsp;{projectedIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Committed Drafts</span>
                <span className="text-neutral-500">-{currencySymbol}&nbsp;{totalDraftAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              
              <div className="pt-4 border-t border-white/[0.04] flex justify-between items-center">
                <span className="text-xs font-bold text-neutral-300">Remaining Cap</span>
                <span className="text-xl font-bold tracking-tight text-white">
                  {remainingProgrammableBudget < 0 ? '-' : ''}{currencySymbol}&nbsp;{Math.abs(remainingProgrammableBudget).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Simulated bar */}
            <div className="space-y-2 pt-2 border-t border-white/[0.04]">
              <div className="w-full bg-neutral-950 h-2 rounded-full overflow-hidden border border-white/[0.02]">
                <div
                  className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, consumptionPercentage)}%` }}
                />
              </div>
              <div className="flex justify-between text-[9px] font-mono text-neutral-500 uppercase tracking-wider">
                <span>Consumed: {consumptionPercentage.toFixed(0)}%</span>
                <span>Margin: {Math.max(0, 100 - consumptionPercentage).toFixed(0)}%</span>
              </div>
            </div>

            {remainingProgrammableBudget < 0 && (
              <div className="flex items-start gap-2 border border-red-900/30 p-3 bg-red-950/20 text-[10px] font-mono leading-relaxed text-red-200 rounded-xl">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
                <span>
                  [WARNING] Your committed future expenses exceed your projected income. Remaining programmable budget is in deficit.
                </span>
              </div>
            )}
          </div>

        </div>

        {/* Right Side: List of Committed draft expenses and settlement controls */}
        <div className="lg:col-span-7">
          <div className="linear-card overflow-hidden">
            <div className="p-6 border-b border-white/[0.04]">
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400">
                [ {t.upcomingExpenses} - {formatMonth(targetMonth, calendarType, language)} ]
              </h2>
            </div>

            {loading ? (
              <div className="p-12 text-center text-xs font-mono text-neutral-500 animate-pulse">...</div>
            ) : draftExpenses.length === 0 ? (
              <div className="p-12 text-center text-xs font-mono text-neutral-500">
                {t.noData}
              </div>
            ) : (
              <div className="divide-y divide-white/[0.04]">
                {draftExpenses.map((exp) => (
                  <div key={exp.id} className="p-6 space-y-4 hover:bg-white/[0.01] transition-colors">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <p className="text-xs font-mono font-bold text-white">
                          {exp.description || 'No Description'}
                        </p>
                        <span className="inline-block text-[10px] font-mono bg-white/[0.03] border border-white/[0.04] rounded-md px-2 py-0.5 text-neutral-400">
                          {exp.category}
                        </span>
                      </div>
                      <span className="text-sm font-mono font-bold text-white">
                        {currencySymbol}&nbsp;{exp.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    {showDatePickerId === exp.id ? (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 border border-white/[0.06] p-4 bg-neutral-950 rounded-xl animate-in fade-in duration-200">
                        <div className="flex-1">
                          <ContextDatePicker
                            value={selectedDateToSettle}
                            onChange={setSelectedDateToSettle}
                            calendarType={calendarType}
                            language={language}
                            label={t.depositDate}
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleSettleDraft(exp)}
                            className="bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-[10px] font-mono uppercase tracking-widest font-bold shadow-md cursor-pointer"
                          >
                            {t.save}
                          </button>
                          <button
                            onClick={() => setShowDatePickerId(null)}
                            className="border border-white/[0.06] text-neutral-400 hover:text-white hover:bg-white/[0.03] px-4 py-2.5 rounded-xl text-[10px] font-mono uppercase tracking-widest cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex justify-end">
                        <button
                          onClick={() => {
                            setShowDatePickerId(exp.id);
                            setSelectedDateToSettle(new Date().toISOString().split('T')[0]);
                          }}
                          className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer border border-indigo-500/15 hover:border-indigo-500/40 bg-indigo-500/5 px-2.5 py-1 rounded-lg"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t.convertToPaid}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
