import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { ApiErrorResponse, User, IncomeType, ExpenseCategory, ExpenseStatus } from '../types.js';
import { X, Calendar, DollarSign, Tag, FileText, CheckCircle2 } from 'lucide-react';
import { formatDate } from '../utils/calendarUtils.js';
import { ContextDatePicker } from './ContextDatePicker.js';
import { ContextMonthPicker } from './ContextMonthPicker.js';

interface QuickActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  onSuccess: () => void;
}

export const QuickActionModal: React.FC<QuickActionModalProps> = ({
  isOpen,
  onClose,
  user,
  onSuccess
}) => {
  const { t, language } = useLanguage();
  const [transactionType, setTransactionType] = useState<'income' | 'expense'>('income');
  const [amount, setAmount] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  // Income States
  const [incType, setIncType] = useState<IncomeType>('Fixed Salary');
  const [depositDate, setDepositDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [targetMonth, setTargetMonth] = useState<string>(new Date().toISOString().slice(0, 7));

  // Expense States
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Food');
  const [expStatus, setExpStatus] = useState<ExpenseStatus>('Paid');
  const [expDate, setExpDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [expTargetMonth, setExpTargetMonth] = useState<string>(new Date().toISOString().slice(0, 7));
  const [description, setDescription] = useState<string>('');

  const currencySymbol = user.currency || '$';
  const calendarType = user.calendar_type || 'Gregorian';

  // Handle Close & Reset
  const handleClose = () => {
    setAmount('');
    setDescription('');
    setSuccess(false);
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0) {
      setError(language === 'fa' ? 'لطفاً یک مبلغ معتبر وارد کنید' : 'Please enter a valid amount');
      return;
    }

    setLoading(true);
    setError(null);

    const url = transactionType === 'income' ? '/api/incomes' : '/api/expenses';
    
    const body: Record<string, any> = {
      amount: parseFloat(amount)
    };

    if (transactionType === 'income') {
      body.type = incType;
      body.deposit_date = depositDate;
      body.target_month = incType === 'Fixed Salary' ? targetMonth : null;
    } else {
      body.category = expCategory;
      body.status = expStatus;
      body.description = description;
      body.date = expStatus === 'Paid' ? expDate : null;
      body.target_month = expStatus === 'Draft/Committed' ? expTargetMonth : null;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const errData = await response.json() as ApiErrorResponse;
        throw new Error(errData.error || 'Failed to submit transaction');
      }

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        handleClose();
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || t.errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Blurred overlay background */}
      <div 
        className="absolute inset-0 bg-neutral-950/80 backdrop-blur-md transition-opacity"
        onClick={handleClose}
      />

      {/* Main Card */}
      <div className="relative w-full max-w-lg linear-card bg-neutral-900 border border-white/[0.06] rounded-2xl overflow-hidden shadow-2xl p-6 sm:p-8 z-10 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-6">
          <h2 className="text-lg font-bold tracking-tight text-white font-sans gradient-heading">
            {language === 'fa' ? 'افزودن تراکنش سریع' : 'Quick Add Transaction'}
          </h2>
          <button 
            onClick={handleClose}
            className="text-neutral-400 hover:text-white p-1 hover:bg-white/[0.05] rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {success ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-4">
            <CheckCircle2 className="h-16 w-16 text-emerald-500 animate-bounce" />
            <p className="text-white font-mono text-sm tracking-wider uppercase">
              {t.successMessage}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Segmented Controller (Income vs Expense) */}
            <div className="flex bg-neutral-950 p-1 rounded-xl border border-white/[0.04]">
              <button
                type="button"
                onClick={() => { setTransactionType('income'); setError(null); }}
                className={`flex-1 py-2 text-xs font-mono uppercase tracking-widest rounded-lg transition-all ${
                  transactionType === 'income'
                    ? 'bg-indigo-500 text-white font-bold shadow-md shadow-indigo-500/10'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {t.incomes}
              </button>
              <button
                type="button"
                onClick={() => { setTransactionType('expense'); setError(null); }}
                className={`flex-1 py-2 text-xs font-mono uppercase tracking-widest rounded-lg transition-all ${
                  transactionType === 'expense'
                    ? 'bg-indigo-500 text-white font-bold shadow-md shadow-indigo-500/10'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {t.expenses}
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 bg-red-950/20 border border-red-900/30 text-red-200 text-xs font-mono rounded-lg">
                {error}
              </div>
            )}

            {/* Amount (Global custom currency styled layout) */}
            <div className="space-y-2">
              <label className="block text-[10px] font-mono uppercase tracking-widest text-neutral-400">
                {t.amount} ({currencySymbol})
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono text-neutral-500 text-sm">
                  {currencySymbol}
                </span>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl pl-12 pr-4 py-3 text-white text-base font-mono focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 outline-none transition-all"
                  style={{ direction: 'ltr', textAlign: language === 'fa' ? 'right' : 'left' }}
                />
              </div>
            </div>

            {/* DYNAMIC FORM SWITCHING */}
            {transactionType === 'income' ? (
              /* INCOME FIELDS */
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-[10px] font-mono uppercase tracking-widest text-neutral-400">
                    {t.incomeType}
                  </label>
                  <select
                    value={incType}
                    onChange={(e) => setIncType(e.target.value as IncomeType)}
                    className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl px-4 py-3 text-white text-sm focus:border-indigo-500 outline-none transition-all"
                  >
                    <option value="Fixed Salary">{t.fixedSalary}</option>
                    <option value="Freelance">{t.freelance}</option>
                    <option value="Investment">{t.investment}</option>
                    <option value="Gift">{t.gift}</option>
                    <option value="Other">{t.other}</option>
                  </select>
                </div>

                <ContextDatePicker
                  value={depositDate}
                  onChange={setDepositDate}
                  calendarType={calendarType}
                  language={language}
                  label={t.depositDate}
                />

                {incType === 'Fixed Salary' && (
                  <ContextMonthPicker
                    value={targetMonth}
                    onChange={setTargetMonth}
                    calendarType={calendarType}
                    language={language}
                    label={t.targetMonth}
                  />
                )}
              </div>
            ) : (
              /* EXPENSE FIELDS */
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-neutral-400">
                      {t.category}
                    </label>
                    <select
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                      className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl px-4 py-3 text-white text-sm focus:border-indigo-500 outline-none transition-all"
                    >
                      <option value="Food">{t.food}</option>
                      <option value="Rent/Utilities">{t.rentUtilities}</option>
                      <option value="Transport">{t.transport}</option>
                      <option value="Health">{t.health}</option>
                      <option value="Entertainment">{t.entertainment}</option>
                      <option value="Subscriptions">{t.subscriptions}</option>
                      <option value="Insurance">{t.insurance}</option>
                      <option value="Other">{t.other}</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-neutral-400">
                      {t.status}
                    </label>
                    <select
                      value={expStatus}
                      onChange={(e) => setExpStatus(e.target.value as ExpenseStatus)}
                      className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl px-4 py-3 text-white text-sm focus:border-indigo-500 outline-none transition-all"
                    >
                      <option value="Paid">{t.paid}</option>
                      <option value="Draft/Committed">{t.draft}</option>
                    </select>
                  </div>
                </div>

                {expStatus === 'Paid' ? (
                  <ContextDatePicker
                    value={expDate}
                    onChange={setExpDate}
                    calendarType={calendarType}
                    language={language}
                    label={t.date}
                  />
                ) : (
                  <ContextMonthPicker
                    value={expTargetMonth}
                    onChange={setExpTargetMonth}
                    calendarType={calendarType}
                    language={language}
                    label={t.targetMonth}
                  />
                )}

                <div className="space-y-2">
                  <label className="block text-[10px] font-mono uppercase tracking-widest text-neutral-400">
                    {t.description}
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-3 text-neutral-500">
                      <FileText className="h-4 w-4" />
                    </span>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={language === 'fa' ? 'توضیحات تراکنش...' : 'AWS Hosting, Groceries, Rent, etc.'}
                      rows={2}
                      className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl pl-12 pr-4 py-3 text-white text-sm focus:border-indigo-500 outline-none transition-all resize-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 py-3 border border-white/[0.06] hover:bg-white/[0.04] text-neutral-400 hover:text-white text-xs font-mono uppercase tracking-widest rounded-xl transition-all"
              >
                {language === 'fa' ? 'انصراف' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-mono uppercase tracking-widest rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? '...' : t.add}
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
};
