import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { ApiErrorResponse, Expense, ExpenseCategory, ExpenseStatus, User } from '../types.js';
import { Trash2, Search, ArrowDownLeft, Sparkles, FileText } from 'lucide-react';
import { formatDate, formatMonth, toPersianDigits } from '../utils/calendarUtils.js';
import { ContextDatePicker } from './ContextDatePicker.js';
import { ContextMonthPicker } from './ContextMonthPicker.js';

interface ExpenseDashboardProps {
  user: User;
  onRefreshAnalytics: () => void;
  refreshTrigger?: number;
}

export const ExpenseDashboard: React.FC<ExpenseDashboardProps> = ({ 
  user, 
  onRefreshAnalytics,
  refreshTrigger
}) => {
  const { t, direction, language } = useLanguage();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const currencySymbol = user.currency || '$';
  const calendarType = user.calendar_type || 'Gregorian';

  // Filters
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ExpenseStatus>('Paid');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [targetMonth, setTargetMonth] = useState(new Date().toISOString().slice(0, 7)); // For draft

  const categories: ExpenseCategory[] = [
    'Food',
    'Rent/Utilities',
    'Transport',
    'Health',
    'Entertainment',
    'Subscriptions',
    'Insurance',
    'Other'
  ];

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      let queryUrl = `/api/expenses?year=${selectedYear}`;
      if (filterCategory) queryUrl += `&category=${filterCategory}`;
      if (filterStatus) queryUrl += `&status=${filterStatus}`;
      if (searchQuery) queryUrl += `&search=${encodeURIComponent(searchQuery)}`;

      const response = await fetch(queryUrl);
      if (!response.ok) throw new Error('Failed to fetch expenses');
      const data = await response.json();
      setExpenses(data);
    } catch (err: any) {
      setError(err.message || t.errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [selectedYear, filterCategory, filterStatus, searchQuery, refreshTrigger]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!amount || parseFloat(amount) <= 0) {
      setError(language === 'fa' ? 'لطفاً یک مبلغ معتبر وارد کنید' : 'Please enter a valid amount');
      return;
    }

    try {
      const response = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parseFloat(amount),
          category,
          description,
          status,
          date: status === 'Paid' ? date : null,
          target_month: status === 'Draft/Committed' ? targetMonth : null,
        }),
      });

      if (!response.ok) {
        const errData = await response.json() as ApiErrorResponse;
        throw new Error(errData.error || t.errorMessage);
      }

      setSuccess(t.successMessage);
      setAmount('');
      setDescription('');
      setDate(new Date().toISOString().split('T')[0]);
      setTargetMonth(new Date().toISOString().slice(0, 7));
      fetchExpenses();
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
      const response = await fetch(`/api/expenses/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete expense record');
      setSuccess(t.successMessage);
      fetchExpenses();
      onRefreshAnalytics();
      setTimeout(() => setSuccess(''), 2500);
    } catch (err: any) {
      setError(err.message || t.errorMessage);
    }
  };

  const handleToggleStatus = async (expense: Expense) => {
    setError('');
    setSuccess('');
    const nextStatus: ExpenseStatus = expense.status === 'Paid' ? 'Draft/Committed' : 'Paid';
    try {
      const response = await fetch(`/api/expenses/${expense.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...expense,
          status: nextStatus,
          date: nextStatus === 'Paid' ? new Date().toISOString().split('T')[0] : null,
          target_month: nextStatus === 'Draft/Committed' ? new Date().toISOString().slice(0, 7) : null,
        }),
      });

      if (!response.ok) throw new Error('Failed to update status');
      setSuccess(t.successMessage);
      fetchExpenses();
      onRefreshAnalytics();
      setTimeout(() => setSuccess(''), 2500);
    } catch (err: any) {
      setError(err.message || t.errorMessage);
    }
  };

  const getCategoryLabel = (cat: ExpenseCategory) => {
    switch (cat) {
      case 'Food': return t.food;
      case 'Rent/Utilities': return t.rentUtilities;
      case 'Transport': return t.transport;
      case 'Health': return t.health;
      case 'Entertainment': return t.entertainment;
      case 'Subscriptions': return t.subscriptions;
      case 'Insurance': return t.insurance;
      case 'Other': return t.other;
      default: return cat;
    }
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-300">
      
      {/* Header and simple year selection */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-white/[0.06] pb-6 gap-4">
        <div>
          <h1 className="text-xl font-mono font-bold tracking-wider text-white uppercase flex items-center gap-2">
            <ArrowDownLeft className="h-5 w-5 text-indigo-500" />
            {t.expenses}
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            {t.totalExpense} & budget reservations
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

      {/* Grid of Inputs & Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Creation Form */}
        <div className="lg:col-span-4">
          <div className="linear-card p-6">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400 mb-6 pb-2 border-b border-white/[0.04] flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              {language === 'fa' ? '[+] ثبت هزینه جدید' : '[+] Add Expense Entry'}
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
                    placeholder="120.00"
                    style={{ direction: 'ltr', textAlign: language === 'fa' ? 'right' : 'left' }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-mono text-neutral-400 uppercase tracking-widest">
                  {t.category}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl px-4 py-3 text-white text-sm focus:border-indigo-500 outline-none transition-all"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat} className="bg-neutral-950 text-white">
                      {getCategoryLabel(cat)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-mono text-neutral-400 uppercase tracking-widest">
                  {t.description}
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500">
                    <FileText className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl pl-12 pr-4 py-3 text-white text-sm focus:border-indigo-500 outline-none transition-all"
                    placeholder="e.g. Weekly Groceries"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-mono text-neutral-400 uppercase tracking-widest">
                  {t.status}
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ExpenseStatus)}
                  className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl px-4 py-3 text-white text-sm focus:border-indigo-500 outline-none transition-all"
                >
                  <option value="Paid" className="bg-neutral-950 text-white">
                    {t.paid}
                  </option>
                  <option value="Draft/Committed" className="bg-neutral-950 text-white">
                    {t.draft}
                  </option>
                </select>
              </div>

              {status === 'Paid' ? (
                <ContextDatePicker
                  value={date}
                  onChange={setDate}
                  calendarType={calendarType}
                  language={language}
                  label={t.date}
                />
              ) : (
                <ContextMonthPicker
                  value={targetMonth}
                  onChange={setTargetMonth}
                  calendarType={calendarType}
                  language={language}
                  label={t.targetMonth}
                />
              )}

              <button
                type="submit"
                className="w-full bg-indigo-500 hover:bg-indigo-600 text-white py-3 text-xs font-mono uppercase tracking-widest font-bold rounded-xl transition-all shadow-lg shadow-indigo-500/10"
              >
                {t.save}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Filters and Ledger Table */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Filtering bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border border-white/[0.04] p-4 bg-white/[0.01] rounded-2xl">
            <div>
              <label className="block text-[10px] font-mono text-neutral-500 uppercase tracking-wider mb-1.5">{t.category}</label>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="w-full border border-white/[0.06] bg-neutral-900 rounded-xl px-3 py-2 text-xs text-white focus:border-indigo-500 outline-none"
              >
                <option value="">{t.all}</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {getCategoryLabel(cat)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-neutral-500 uppercase tracking-wider mb-1.5">{t.status}</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full border border-white/[0.06] bg-neutral-900 rounded-xl px-3 py-2 text-xs text-white focus:border-indigo-500 outline-none"
              >
                <option value="">{t.all}</option>
                <option value="Paid">{t.paid}</option>
                <option value="Draft/Committed">{t.draft}</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-neutral-500 uppercase tracking-wider mb-1.5">{t.search}</label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full border border-white/[0.06] bg-neutral-900 rounded-xl px-3 py-2 text-xs text-white focus:border-indigo-500 outline-none"
                placeholder={t.search}
              />
            </div>
          </div>

          {/* Ledger Table Card */}
          <div className="linear-card overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-xs font-mono text-neutral-500 animate-pulse">...</div>
            ) : expenses.length === 0 ? (
              <div className="p-12 text-center text-xs font-mono text-neutral-500">
                {t.noData}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className={`w-full text-xs font-mono ${direction === 'rtl' ? 'text-right' : 'text-left'}`}>
                  <thead>
                    <tr className="border-b border-white/[0.04] bg-white/[0.01] text-neutral-400">
                      <th className="py-4 px-6 font-medium">{t.amount}</th>
                      <th className="py-4 px-6 font-medium">{t.category}</th>
                      <th className="py-4 px-6 font-medium">{t.description}</th>
                      <th className="py-4 px-6 font-medium">{t.status}</th>
                      <th className="py-4 px-6 font-medium">{t.date} / {t.targetMonth}</th>
                      <th className="py-4 px-6 text-right font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.map((exp) => (
                      <tr key={exp.id} className="border-b border-white/[0.03] hover:bg-white/[0.02] text-neutral-300 transition-colors">
                        <td className="py-4 px-6 font-bold text-white">
                          {currencySymbol}&nbsp;{exp.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-4 px-6 text-neutral-400">
                          {getCategoryLabel(exp.category)}
                        </td>
                        <td className="py-4 px-6 text-neutral-400 truncate max-w-[150px]" title={exp.description}>
                          {exp.description || '-'}
                        </td>
                        <td className="py-4 px-6">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(exp)}
                            className={`px-2 py-1 text-[10px] font-mono uppercase tracking-wider rounded-lg border transition-all cursor-pointer ${
                              exp.status === 'Paid'
                                ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
                                : 'bg-neutral-950 text-neutral-500 border-white/[0.04] hover:text-white'
                            }`}
                          >
                            {exp.status === 'Paid' ? t.paid : t.draft}
                          </button>
                        </td>
                        <td className="py-4 px-6 text-neutral-500">
                          {exp.status === 'Paid'
                            ? (exp.date ? formatDate(exp.date, calendarType, language) : '-')
                            : (exp.target_month ? formatMonth(exp.target_month, calendarType, language) : '-')}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => handleDelete(exp.id)}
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
