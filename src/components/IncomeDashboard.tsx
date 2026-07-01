import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { ApiErrorResponse, Income, IncomeType, User } from '../types.js';
import { Trash2, Calendar, ArrowUpRight, DollarSign, Sparkles } from 'lucide-react';
import { formatDate, formatMonth, toPersianDigits } from '../utils/calendarUtils.js';
import { ContextDatePicker } from './ContextDatePicker.js';
import { ContextMonthPicker } from './ContextMonthPicker.js';

interface IncomeDashboardProps {
  user: User;
  onRefreshAnalytics: () => void;
  refreshTrigger?: number;
}

export const IncomeDashboard: React.FC<IncomeDashboardProps> = ({ 
  user, 
  onRefreshAnalytics,
  refreshTrigger
}) => {
  const { t, direction, language } = useLanguage();
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const currencySymbol = user.currency || '$';
  const calendarType = user.calendar_type || 'Gregorian';

  // Form states
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<IncomeType>('Fixed Salary');
  const [depositDate, setDepositDate] = useState(new Date().toISOString().split('T')[0]);
  const [targetMonth, setTargetMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM

  const incomeTypes: IncomeType[] = ['Fixed Salary', 'Freelance', 'Investment', 'Gift', 'Other'];

  const fetchIncomes = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/incomes?year=${selectedYear}`);
      if (!response.ok) throw new Error('Failed to fetch incomes');
      const data = await response.json();
      setIncomes(data);
    } catch (err: any) {
      setError(err.message || t.errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncomes();
  }, [selectedYear, refreshTrigger]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!amount || parseFloat(amount) <= 0) {
      setError(language === 'fa' ? 'لطفاً یک مبلغ معتبر وارد کنید' : 'Please enter a valid amount');
      return;
    }

    try {
      const response = await fetch('/api/incomes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parseFloat(amount),
          type,
          deposit_date: depositDate,
          target_month: type === 'Fixed Salary' ? targetMonth : null,
        }),
      });

      if (!response.ok) {
        const errData = await response.json() as ApiErrorResponse;
        throw new Error(errData.error || t.errorMessage);
      }

      setSuccess(t.successMessage);
      setAmount('');
      setType('Fixed Salary');
      setDepositDate(new Date().toISOString().split('T')[0]);
      setTargetMonth(new Date().toISOString().slice(0, 7));
      fetchIncomes();
      onRefreshAnalytics();
      setTimeout(() => setSuccess(''), 2500);
    } catch (err: any) {
      setError(err.message || t.errorMessage);
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    setSuccess('');
    try {
      const response = await fetch(`/api/incomes/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete income record');
      setSuccess(t.successMessage);
      fetchIncomes();
      onRefreshAnalytics();
      setTimeout(() => setSuccess(''), 2500);
    } catch (err: any) {
      setError(err.message || t.errorMessage);
    }
  };

  // Grouped deposits by type
  const groupedSummary = incomes.reduce((acc, inc) => {
    acc[inc.type] = (acc[inc.type] || 0) + inc.amount;
    return acc;
  }, {} as Record<IncomeType, number>);

  const totalDeposits = incomes.reduce((sum, inc) => sum + inc.amount, 0);

  const getIncomeTypeLabel = (it: IncomeType) => {
    switch (it) {
      case 'Fixed Salary': return t.fixedSalary;
      case 'Freelance': return t.freelance;
      case 'Investment': return t.investment;
      case 'Gift': return t.gift;
      case 'Other': return t.other;
      default: return it;
    }
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-300">
      
      {/* Top filter and header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-white/[0.06] pb-6 gap-4">
        <div>
          <h1 className="text-xl font-mono font-bold tracking-wider text-white uppercase flex items-center gap-2">
            <ArrowUpRight className="h-5 w-5 text-indigo-500" />
            {t.incomes}
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            {t.actualDeposits}
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs text-neutral-400">
          <span>{t.year}:</span>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="border border-white/[0.06] bg-neutral-900 rounded-xl px-3 py-1.5 focus:border-indigo-500 outline-none"
          >
            {Array.from({ length: 6 }, (_, i) => (new Date().getFullYear() - 3 + i).toString()).map(yr => (
              <option key={yr} value={yr} className="bg-neutral-950 text-white">
                {yr}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid of inputs & lists */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Form and Quick Category breakdown */}
        <div className="lg:col-span-4 space-y-8">
          
          {/* Form Card */}
          <div className="linear-card p-6">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400 mb-6 pb-2 border-b border-white/[0.04] flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              {language === 'fa' ? '[+] ثبت درآمد جدید' : '[+] Add Income Entry'}
            </h2>

            {error && (
              <div className="mb-4 border border-red-900/30 bg-red-950/20 p-3 text-xs font-mono rounded-xl text-red-200">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-4 border border-emerald-900/30 bg-emerald-950/20 p-3 text-xs font-mono rounded-xl text-emerald-200">
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="block text-[10px] font-mono text-neutral-400 uppercase tracking-widest">
                  {t.amount} ({currencySymbol})
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono text-neutral-500 text-sm">
                    {currencySymbol}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl pl-12 pr-4 py-3 text-white text-sm font-mono focus:border-indigo-500 outline-none transition-all"
                    placeholder="2500.00"
                    style={{ direction: 'ltr', textAlign: language === 'fa' ? 'right' : 'left' }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-mono text-neutral-400 uppercase tracking-widest">
                  {t.incomeType}
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as IncomeType)}
                  className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl px-4 py-3 text-white text-sm focus:border-indigo-500 outline-none transition-all"
                >
                  {incomeTypes.map((it) => (
                    <option key={it} value={it} className="bg-neutral-950 text-white">
                      {getIncomeTypeLabel(it)}
                    </option>
                  ))}
                </select>
              </div>

              {type === 'Fixed Salary' && (
                <ContextMonthPicker
                  value={targetMonth}
                  onChange={setTargetMonth}
                  calendarType={calendarType}
                  language={language}
                  label={t.targetMonth}
                />
              )}

              <ContextDatePicker
                value={depositDate}
                onChange={setDepositDate}
                calendarType={calendarType}
                language={language}
                label={t.depositDate}
              />

              <button
                type="submit"
                className="w-full bg-indigo-500 hover:bg-indigo-600 text-white py-3 text-xs font-mono uppercase tracking-widest font-bold rounded-xl transition-all shadow-lg shadow-indigo-500/10"
              >
                {t.save}
              </button>
            </form>
          </div>

          {/* Quick breakdown card */}
          <div className="linear-card p-6">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400 mb-4 pb-2 border-b border-white/[0.04]">
              {t.actualDeposits} ({selectedYear})
            </h3>
            <div className="space-y-3 font-mono text-xs text-neutral-400">
              {incomeTypes.map((it) => {
                const total = groupedSummary[it] || 0;
                const percentage = totalDeposits > 0 ? (total / totalDeposits) * 100 : 0;
                return (
                  <div key={it} className="flex justify-between items-center">
                    <span>{getIncomeTypeLabel(it)}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-neutral-500">({percentage.toFixed(0)}%)</span>
                      <span className="font-bold text-white">
                        {currencySymbol}&nbsp;{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div className="border-t border-dashed border-white/[0.06] pt-3 flex justify-between items-center font-bold text-white">
                <span className="uppercase text-neutral-400">Total</span>
                <span>{currencySymbol}&nbsp;{totalDeposits.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: List of Incomes */}
        <div className="lg:col-span-8 space-y-6">
          <div className="linear-card overflow-hidden">
            <div className="p-6 border-b border-white/[0.04]">
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400">
                [ {t.incomes} - {selectedYear} ]
              </h2>
            </div>

            {loading ? (
              <div className="p-12 text-center text-xs font-mono text-neutral-500 animate-pulse">...</div>
            ) : incomes.length === 0 ? (
              <div className="p-12 text-center text-xs font-mono text-neutral-500">
                {t.noData}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className={`w-full text-xs font-mono ${direction === 'rtl' ? 'text-right' : 'text-left'}`}>
                  <thead>
                    <tr className="border-b border-white/[0.04] bg-white/[0.01] text-neutral-400">
                      <th className="py-4 px-6 font-medium">{t.amount}</th>
                      <th className="py-4 px-6 font-medium">{t.incomeType}</th>
                      <th className="py-4 px-6 font-medium">{t.depositDate}</th>
                      <th className="py-4 px-6 font-medium">{t.targetMonth}</th>
                      <th className="py-4 px-6 text-right font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {incomes.map((inc) => (
                      <tr key={inc.id} className="border-b border-white/[0.03] hover:bg-white/[0.02] text-neutral-300 transition-colors">
                        <td className="py-4 px-6 font-bold text-white">
                          {currencySymbol}&nbsp;{inc.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-4 px-6 text-neutral-400">
                          {getIncomeTypeLabel(inc.type)}
                        </td>
                        <td className="py-4 px-6 text-neutral-400">
                          {formatDate(inc.deposit_date, calendarType, language)}
                        </td>
                        <td className="py-4 px-6 text-neutral-500">
                          {inc.target_month 
                            ? formatMonth(inc.target_month, calendarType, language) 
                            : '-'}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => handleDelete(inc.id)}
                            className="p-1 text-neutral-500 hover:text-white transition-colors cursor-pointer"
                            title={t.delete}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
