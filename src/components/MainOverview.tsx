import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { Income, Expense, User } from '../types.js';
import { ArrowUpRight, ArrowDownLeft, Wallet, AlertCircle, PlusCircle } from 'lucide-react';
import { g2j, formatDate, toPersianDigits } from '../utils/calendarUtils.js';

interface MainOverviewProps {
  user: User;
  onNavigate: (tab: string) => void;
  refreshTrigger?: number;
}

export const MainOverview: React.FC<MainOverviewProps> = ({ user, onNavigate, refreshTrigger }) => {
  const { t, direction, language } = useLanguage();
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(false);

  const currencySymbol = user.currency || '$';
  const calendarType = user.calendar_type || 'Gregorian';

  const fetchLatestData = async () => {
    setLoading(true);
    try {
      const incRes = await fetch('/api/incomes');
      const expRes = await fetch('/api/expenses');
      if (incRes.ok && expRes.ok) {
        const incData = await incRes.json();
        const expData = await expRes.json();
        setIncomes(incData);
        setExpenses(expData);
      }
    } catch (err) {
      console.error('Error fetching dashboard summary:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLatestData();
  }, [refreshTrigger]);

  // Compute stats for the current calendar month
  const today = new Date();
  const [jy, jm] = g2j(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const currentJalaliYearMonth = `${jy}-${String(jm).padStart(2, '0')}`;
  const currentGregorianYearMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

  const currentMonthIncomes = incomes.filter((inc) => {
    if (calendarType === 'Jalali') {
      const parts = inc.deposit_date.split('-');
      if (parts.length === 3) {
        const [iy, im] = g2j(parseInt(parts[0], 10), parseInt(parts[1], 10), parseInt(parts[2], 10));
        return `${iy}-${String(im).padStart(2, '0')}` === currentJalaliYearMonth;
      }
      return false;
    } else {
      return inc.deposit_date.startsWith(currentGregorianYearMonth);
    }
  });

  const currentMonthExpenses = expenses.filter((exp) => {
    if (calendarType === 'Jalali') {
      if (exp.status === 'Paid' && exp.date) {
        const parts = exp.date.split('-');
        if (parts.length === 3) {
          const [ey, em] = g2j(parseInt(parts[0], 10), parseInt(parts[1], 10), parseInt(parts[2], 10));
          return `${ey}-${String(em).padStart(2, '0')}` === currentJalaliYearMonth;
        }
      } else if (exp.status === 'Draft/Committed' && exp.target_month) {
        const parts = exp.target_month.split('-');
        if (parts.length === 2) {
          const [ey, em] = g2j(parseInt(parts[0], 10), parseInt(parts[1], 10), 1);
          return `${ey}-${String(em).padStart(2, '0')}` === currentJalaliYearMonth;
        }
      }
      return false;
    } else {
      if (exp.status === 'Paid' && exp.date) {
        return exp.date.startsWith(currentGregorianYearMonth);
      } else if (exp.status === 'Draft/Committed' && exp.target_month) {
        return exp.target_month === currentGregorianYearMonth;
      }
      return false;
    }
  });

  const totalIncomes = currentMonthIncomes.reduce((sum, inc) => sum + inc.amount, 0);
  const totalExpenses = currentMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const currentNet = totalIncomes - totalExpenses;

  // Format month name for display
  const displayMonthYear = () => {
    if (calendarType === 'Jalali') {
      const monthNames = [
        'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
        'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
      ];
      const name = monthNames[jm - 1];
      const result = `${name} ${jy}`;
      return language === 'fa' ? toPersianDigits(result) : result;
    } else {
      const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      const name = monthNames[today.getMonth()].slice(0, 3);
      const result = `${name} ${today.getFullYear()}`;
      return language === 'fa' ? toPersianDigits(result) : result;
    }
  };

  // Combine latest 5 transactions
  const combinedTransactions = [
    ...incomes.map(inc => ({ ...inc, isIncome: true, keyDate: inc.deposit_date })),
    ...expenses.map(exp => ({ ...exp, isIncome: false, keyDate: exp.date || exp.target_month || '' }))
  ]
    .sort((a, b) => b.keyDate.localeCompare(a.keyDate))
    .slice(0, 5);

  return (
    <div className="space-y-10 animate-in fade-in duration-300">
      
      {/* Welcome banner */}
      <div className="border-b border-white/[0.06] pb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white font-sans gradient-heading">
            {t.welcome}, {user.name}
          </h1>
          <p className="text-xs text-neutral-400 font-mono uppercase tracking-wider mt-1">
            {language === 'fa' ? 'نمای کلی وضعیت مالی و حساب کاربری مونو' : 'Overview of your mono personal accounts'}
          </p>
        </div>
        
        {/* Date Display Card */}
        <div className="px-4 py-2 border border-white/[0.06] bg-neutral-900/40 rounded-xl flex items-center gap-2 text-xs font-mono text-neutral-400">
          <span>
            {formatDate(today.toISOString().split('T')[0], calendarType, language)}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs font-mono text-neutral-500 animate-pulse">...</div>
      ) : (
        <>
          {/* Main big numbers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="linear-card p-6 flex flex-col justify-between min-h-[160px]">
              <div>
                <div className="flex justify-between items-center text-neutral-400">
                  <span className="text-[10px] font-mono uppercase tracking-widest">{t.incomes} ({displayMonthYear()})</span>
                  <ArrowUpRight className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="text-3xl font-light tracking-tighter mt-4 text-white font-mono">
                  {currencySymbol}&nbsp;{totalIncomes.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div className="mt-4 pt-4 border-t border-white/[0.04]">
                <button
                  onClick={() => onNavigate('incomes')}
                  className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  + {language === 'fa' ? 'افزودن درآمد' : 'Add Income'}
                </button>
              </div>
            </div>

            <div className="linear-card p-6 flex flex-col justify-between min-h-[160px]">
              <div>
                <div className="flex justify-between items-center text-neutral-400">
                  <span className="text-[10px] font-mono uppercase tracking-widest">{t.expenses} ({displayMonthYear()})</span>
                  <ArrowDownLeft className="h-4 w-4 text-red-400" />
                </div>
                <p className="text-3xl font-light tracking-tighter mt-4 text-white font-mono">
                  {currencySymbol}&nbsp;{totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div className="mt-4 pt-4 border-t border-white/[0.04]">
                <button
                  onClick={() => onNavigate('expenses')}
                  className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  + {language === 'fa' ? 'افزودن هزینه' : 'Add Expense'}
                </button>
              </div>
            </div>

            <div className="linear-card bg-neutral-900 border-indigo-500/20 p-6 flex flex-col justify-between min-h-[160px]">
              <div>
                <div className="flex justify-between items-center text-neutral-400">
                  <span className="text-[10px] font-mono uppercase tracking-widest">{t.netBalance}</span>
                  <Wallet className="h-4 w-4 text-indigo-400" />
                </div>
                <p className="text-3xl font-bold tracking-tighter mt-4 text-white font-mono">
                  {currentNet >= 0 ? '+' : '-'} {currencySymbol}&nbsp;{Math.abs(currentNet).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
              
              <div className="mt-4 flex items-end gap-1.5 pt-4 border-t border-white/[0.04]">
                <div className="h-5 w-2 bg-indigo-500 opacity-20"></div>
                <div className="h-7 w-2 bg-indigo-500 opacity-40"></div>
                <div className="h-9 w-2 bg-indigo-500 opacity-60"></div>
                <div className="h-6 w-2 bg-indigo-500 opacity-80"></div>
                <div className="h-10 w-2 bg-indigo-500"></div>
                <div className="flex-1 text-right text-[9px] text-neutral-400 uppercase tracking-wider font-mono">
                  {t.status}: <span className={`${currentNet >= 0 ? 'text-indigo-400' : 'text-neutral-500'} font-bold`}>{currentNet >= 0 ? t.profit : t.deficit}</span>
                </div>
              </div>
            </div>

          </div>

          {/* Quick shortcuts and Recent Transactions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Recent list */}
            <div className="lg:col-span-8 space-y-4">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400">
                [ {language === 'fa' ? 'تراکنش‌های اخیر' : 'Recent Transactions'} ]
              </h3>

              <div className="linear-card overflow-hidden">
                {combinedTransactions.length === 0 ? (
                  <div className="p-12 text-center text-xs font-mono text-neutral-500">
                    {t.noData}
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.04]">
                    {combinedTransactions.map((tx: any) => (
                      <div key={tx.id} className="p-4 flex items-center justify-between text-xs font-mono hover:bg-white/[0.02] transition-colors">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg border ${tx.isIncome ? 'border-indigo-500/10 bg-indigo-500/5 text-indigo-400' : 'border-neutral-800 bg-neutral-950 text-neutral-400'}`}>
                            {tx.isIncome ? (
                              <ArrowUpRight className="h-4 w-4" />
                            ) : (
                              <ArrowDownLeft className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-white">
                              {tx.isIncome ? t[tx.type === 'Fixed Salary' ? 'fixedSalary' : tx.type.toLowerCase() as any] || tx.type : tx.description || tx.category}
                            </p>
                            <span className="text-[10px] text-neutral-500">
                              {tx.keyDate.includes('-') && tx.keyDate.split('-').length === 3
                                ? formatDate(tx.keyDate, calendarType, language)
                                : tx.keyDate.includes('-') && tx.keyDate.split('-').length === 2
                                  ? tx.keyDate // Year-month target
                                  : tx.keyDate}
                            </span>
                          </div>
                        </div>

                        <span className={`font-mono font-bold ${tx.isIncome ? 'text-white' : 'text-neutral-500'}`}>
                          {tx.isIncome ? '+' : '-'}{currencySymbol}&nbsp;{tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Tips */}
            <div className="lg:col-span-4 space-y-6">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400">
                [ {language === 'fa' ? 'میانبرهای بودجه‌ریزی خرد' : 'Quick Planning Shortcuts'} ]
              </h3>

              <div className="linear-card p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <PlusCircle className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-xs font-mono font-bold text-white uppercase">Project Upcoming Expenses</h4>
                    <p className="text-[11px] font-mono text-neutral-400 leading-relaxed">
                      Plan expenses for the upcoming month using the Future Budgeting section.
                    </p>
                    <button
                      onClick={() => onNavigate('future')}
                      className="text-[10px] font-mono font-bold uppercase text-indigo-400 hover:text-indigo-300 mt-1 cursor-pointer"
                    >
                      Plan Now →
                    </button>
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-4 border-t border-dashed border-white/[0.06]">
                  <AlertCircle className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-xs font-mono font-bold text-white uppercase">Salary Coverage</h4>
                    <p className="text-[11px] font-mono text-neutral-400 leading-relaxed">
                      Check what percentage of your spending is covered by Fixed Salary versus Freelancing in Analytics.
                    </p>
                    <button
                      onClick={() => onNavigate('analytics')}
                      className="text-[10px] font-mono font-bold uppercase text-indigo-400 hover:text-indigo-300 mt-1 cursor-pointer"
                    >
                      View Report →
                    </button>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </>
      )}
    </div>
  );
};
