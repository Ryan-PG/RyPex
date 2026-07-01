import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { User, Income, Expense, IncomeType, ExpenseCategory } from '../types.js';
import { 
  AreaChart, Area, 
  BarChart, Bar, 
  PieChart, Pie, 
  XAxis, YAxis, 
  Tooltip, ResponsiveContainer, 
  Cell, Legend,
  CartesianGrid 
} from 'recharts';
import { Filter, TrendingUp, AlertCircle, Sparkles, Search, Calendar, Trash2 } from 'lucide-react';
import { g2j, j2g, formatDate, formatMonth, toPersianDigits } from '../utils/calendarUtils.js';

interface AnalyticsDashboardProps {
  user: User;
  refreshTrigger?: number;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ 
  user,
  refreshTrigger
}) => {
  const { t, direction, language } = useLanguage();
  const [timeframe, setTimeframe] = useState<'monthly' | 'annual' | 'custom'>('monthly');
  
  const currencySymbol = user.currency || '$';
  const calendarType = user.calendar_type || 'Gregorian';

  // Gregorian selections
  const [gYear, setGYear] = useState<string>(new Date().getFullYear().toString());
  const [gMonth, setGMonth] = useState<string>((new Date().getMonth() + 1).toString());

  // Jalali selections
  const [jYear, setJYear] = useState<string>('1405');
  const [jMonth, setJMonth] = useState<string>('1');

  // Custom date range bounds
  const [startDate, setStartDate] = useState<string>(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState<string>(
    new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0]
  );

  // Raw datasets from DB
  const [allIncomes, setAllIncomes] = useState<Income[]>([]);
  const [allExpenses, setAllExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Compounding Filters State
  const [filterTypeCategory, setFilterTypeCategory] = useState<string>('all'); // 'all', or specific income type or expense category
  const [searchQuery, setSearchQuery] = useState<string>('');

  const gMonths = Array.from({ length: 12 }, (_, i) => ({
    value: (i + 1).toString(),
    label: new Date(2000, i, 1).toLocaleString('default', { month: 'long' })
  }));

  const jMonths = [
    { value: '1', label: 'فروردین (Farvardin)' },
    { value: '2', label: 'اردیبهشت (Ordibehesht)' },
    { value: '3', label: 'خرداد (Khordad)' },
    { value: '4', label: 'تیر (Tir)' },
    { value: '5', label: 'مرداد (Mordad)' },
    { value: '6', label: 'شهریور (Shahrivar)' },
    { value: '7', label: 'مهر (Mehr)' },
    { value: '8', label: 'آبان (Aban)' },
    { value: '9', label: 'آذر (Azar)' },
    { value: '10', label: 'دی (Dey)' },
    { value: '11', label: 'بهمن (Bahman)' },
    { value: '12', label: 'اسفند (Esfand)' },
  ];

  // Load detailed arrays on mount & when refresh fires
  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const incRes = await fetch('/api/incomes');
      const expRes = await fetch('/api/expenses');
      
      if (!incRes.ok || !expRes.ok) throw new Error('Failed to retrieve transaction databases');
      
      const incomesData = await incRes.json();
      const expensesData = await expRes.json();
      
      setAllIncomes(incomesData);
      setAllExpenses(expensesData);
    } catch (err: any) {
      setError(err.message || t.errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [refreshTrigger]);

  const localizeFormattedDigits = (val: string | number) => {
    return language === 'fa' ? toPersianDigits(val) : val;
  };

  // 1. Calculate active date bounds based on timeframes & calendar system
  const getDateBounds = () => {
    let startG = '';
    let endG = '';

    if (calendarType === 'Jalali') {
      if (timeframe === 'monthly') {
        const jy = parseInt(jYear, 10);
        const jm = parseInt(jMonth, 10);
        const [gyS, gmS, gdS] = j2g(jy, jm, 1);
        startG = `${gyS}-${String(gmS).padStart(2, '0')}-${String(gdS).padStart(2, '0')}`;

        let nextJY = jy;
        let nextJM = jm + 1;
        if (nextJM > 12) {
          nextJY++;
          nextJM = 1;
        }
        const [gyN, gmN, gdN] = j2g(nextJY, nextJM, 1);
        const endD = new Date(gyN, gmN - 1, gdN);
        endD.setDate(endD.getDate() - 1);
        endG = `${endD.getFullYear()}-${String(endD.getMonth() + 1).padStart(2, '0')}-${String(endD.getDate()).padStart(2, '0')}`;
      } else if (timeframe === 'annual') {
        const jy = parseInt(jYear, 10);
        const [gyS, gmS, gdS] = j2g(jy, 1, 1);
        startG = `${gyS}-${String(gmS).padStart(2, '0')}-${String(gdS).padStart(2, '0')}`;

        const [gyN, gmN, gdN] = j2g(jy + 1, 1, 1);
        const endD = new Date(gyN, gmN - 1, gdN);
        endD.setDate(endD.getDate() - 1);
        endG = `${endD.getFullYear()}-${String(endD.getMonth() + 1).padStart(2, '0')}-${String(endD.getDate()).padStart(2, '0')}`;
      } else {
        startG = startDate;
        endG = endDate;
      }
    } else {
      if (timeframe === 'monthly') {
        const y = parseInt(gYear, 10);
        const m = parseInt(gMonth, 10);
        startG = `${y}-${String(m).padStart(2, '0')}-01`;
        const endD = new Date(y, m, 0);
        endG = `${y}-${String(m).padStart(2, '0')}-${String(endD.getDate()).padStart(2, '0')}`;
      } else if (timeframe === 'annual') {
        const y = parseInt(gYear, 10);
        startG = `${y}-01-01`;
        endG = `${y}-12-31`;
      } else {
        startG = startDate;
        endG = endDate;
      }
    }
    return { startG, endG };
  };

  const { startG, endG } = getDateBounds();

  // Helper to check if a date is within active timeframe bounds
  const isWithinTimeframe = (dateStr: string) => {
    return dateStr >= startG && dateStr <= endG;
  };

  // 2. Filter the arrays based on: Timeframe Bounds, Category/Type Selection, and Description search
  const filteredIncomes = allIncomes.filter(inc => {
    // A. Check date range bound
    if (!isWithinTimeframe(inc.deposit_date)) return false;

    // B. Check category/type filter
    if (filterTypeCategory !== 'all') {
      if (filterTypeCategory === 'only_expenses') return false;
      if (filterTypeCategory !== 'only_incomes' && inc.type !== filterTypeCategory) return false;
    }

    // C. Check text query matching description or category name
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const typeLabel = (t[inc.type === 'Fixed Salary' ? 'fixedSalary' : inc.type.toLowerCase() as any] || inc.type).toLowerCase();
      return typeLabel.includes(q);
    }

    return true;
  });

  const filteredExpenses = allExpenses.filter(exp => {
    const expDate = exp.status === 'Paid' ? exp.date : `${exp.target_month}-01`;
    if (!expDate) return false;

    // A. Check date range bound
    if (!isWithinTimeframe(expDate)) return false;

    // B. Check category/type filter
    if (filterTypeCategory !== 'all') {
      if (filterTypeCategory === 'only_incomes') return false;
      if (filterTypeCategory !== 'only_expenses' && exp.category !== filterTypeCategory) return false;
    }

    // C. Check text query matching description or category name
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const desc = (exp.description || '').toLowerCase();
      const catLabel = (t[exp.category.toLowerCase() as any] || exp.category).toLowerCase();
      return desc.includes(q) || catLabel.includes(q);
    }

    return true;
  });

  // Calculate high-level live summary metrics
  const totalFilteredIncome = filteredIncomes.reduce((sum, inc) => sum + inc.amount, 0);
  const totalFilteredExpense = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const filteredNetBalance = totalFilteredIncome - totalFilteredExpense;
  const savingsRate = totalFilteredIncome > 0 ? (filteredNetBalance / totalFilteredIncome) * 100 : 0;

  // 3. Generate Year-Round 12-Month Cashflow datasets (based on the active year)
  const build12MonthTrendData = () => {
    const trendMonths = Array.from({ length: 12 }, (_, i) => {
      const monthNum = i + 1;
      let label = '';
      if (calendarType === 'Jalali') {
        const jMonthNames = [
          'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
          'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
        ];
        label = language === 'fa' ? jMonthNames[i] : jMonths[i].label.split(' ')[0];
      } else {
        const gMonthNames = [
          'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
          'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
        ];
        label = gMonthNames[i];
      }

      return {
        month: monthNum,
        label,
        income: 0,
        expense: 0,
        fixedSalary: 0,
        freelance: 0,
        otherIncome: 0,
      };
    });

    const activeYearInt = parseInt(calendarType === 'Jalali' ? jYear : gYear, 10);

    // Populate all incomes for active year
    allIncomes.forEach((inc) => {
      const parts = inc.deposit_date.split('-');
      if (parts.length === 3) {
        const iy = parseInt(parts[0], 10);
        const im = parseInt(parts[1], 10);
        const id = parseInt(parts[2], 10);

        if (calendarType === 'Jalali') {
          const [jy, jm] = g2j(iy, im, id);
          if (jy === activeYearInt) {
            trendMonths[jm - 1].income += inc.amount;
            if (inc.type === 'Fixed Salary') {
              trendMonths[jm - 1].fixedSalary += inc.amount;
            } else if (inc.type === 'Freelance') {
              trendMonths[jm - 1].freelance += inc.amount;
            } else {
              trendMonths[jm - 1].otherIncome += inc.amount;
            }
          }
        } else {
          if (iy === activeYearInt) {
            trendMonths[im - 1].income += inc.amount;
            if (inc.type === 'Fixed Salary') {
              trendMonths[im - 1].fixedSalary += inc.amount;
            } else if (inc.type === 'Freelance') {
              trendMonths[im - 1].freelance += inc.amount;
            } else {
              trendMonths[im - 1].otherIncome += inc.amount;
            }
          }
        }
      }
    });

    // Populate all expenses for active year
    allExpenses.forEach((exp) => {
      let dateStr = '';
      if (exp.status === 'Paid' && exp.date) {
        dateStr = exp.date;
      } else if (exp.status === 'Draft/Committed' && exp.target_month) {
        dateStr = `${exp.target_month}-01`;
      }

      if (!dateStr) return;

      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const ey = parseInt(parts[0], 10);
        const em = parseInt(parts[1], 10);
        const ed = parseInt(parts[2], 10);

        if (calendarType === 'Jalali') {
          const [jy, jm] = g2j(ey, em, ed);
          if (jy === activeYearInt) {
            trendMonths[jm - 1].expense += exp.amount;
          }
        } else {
          if (ey === activeYearInt) {
            trendMonths[em - 1].expense += exp.amount;
          }
        }
      }
    });

    return trendMonths;
  };

  const trendData = build12MonthTrendData();

  // 4. Donut Category breakdown based on active filtered expenses
  const filteredExpenseCategorySummary = filteredExpenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {} as Record<string, number>);

  const donutChartData: { name: string; value: number }[] = Object.entries(filteredExpenseCategorySummary).map(([cat, total]) => ({
    name: t[cat.toLowerCase() as any] || cat,
    value: Number(total)
  })).sort((a, b) => b.value - a.value);

  // Modern Neutral/Indigo shades palette for donut cells
  const colorsPalette = [
    '#5E6AD2', // Core Indigo
    '#818cf8', // Slate Indigo
    '#4f46e5', // Deep Indigo
    '#a3a3a3', // Neutral Slate Grey
    '#737373', // Neutral Muted Grey
    '#404040', // Muted Border Dark Grey
    '#171717', // Extra Dark Charcoal
    '#262626'  // Deep Dark Charcoal
  ];

  // Combined detailed matching transaction list (compound results)
  const matchingTransactionsList = [
    ...filteredIncomes.map(inc => ({ ...inc, isIncome: true, keyDate: inc.deposit_date })),
    ...filteredExpenses.map(exp => ({ ...exp, isIncome: false, keyDate: exp.date || `${exp.target_month}-01` }))
  ].sort((a, b) => b.keyDate.localeCompare(a.keyDate));

  const handleDeleteRecord = async (id: string, isIncome: boolean) => {
    const path = isIncome ? `/api/incomes/${id}` : `/api/expenses/${id}`;
    try {
      const res = await fetch(path, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error('Delete error inside analytics ledger:', err);
    }
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-300">
      
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between border-b border-white/[0.06] pb-6 gap-6">
        <div>
          <h1 className="text-xl font-mono font-bold tracking-wider text-white uppercase flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-indigo-400" />
            {t.analytics}
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            {language === 'fa' 
              ? 'اتاق فرمان بودجه، پوشش درآمد، کسری مالی و رندرهای نمودار هوشمند'
              : 'Interactive financial command center with compounding ledger searches'}
          </p>
        </div>

        {/* Global Timeframe Settings Card */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 bg-white/[0.01] p-4 border border-white/[0.06] rounded-2xl font-mono text-xs text-neutral-300">
          <div className="flex items-center gap-2">
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as any)}
              className="border-none bg-transparent font-bold focus:outline-none outline-none text-white cursor-pointer"
            >
              <option value="monthly" className="bg-neutral-950 text-white">{language === 'fa' ? 'نمای ماهانه' : 'Monthly View'}</option>
              <option value="annual" className="bg-neutral-950 text-white">{language === 'fa' ? 'نمای سالانه' : 'Annual View'}</option>
              <option value="custom" className="bg-neutral-950 text-white">{language === 'fa' ? 'بازه زمانی دلخواه' : 'Custom Date Range'}</option>
            </select>
          </div>

          <div className="border-l border-white/[0.08] hidden sm:block h-4" />

          {/* DUAL SELECTS: Adapt selections to Calendar setting */}
          {calendarType === 'Jalali' ? (
            <>
              {timeframe === 'monthly' && (
                <div className="flex items-center gap-3">
                  <select
                    value={jYear}
                    onChange={(e) => setJYear(e.target.value)}
                    className="border-none bg-transparent focus:outline-none text-white cursor-pointer font-bold"
                  >
                    {['1402', '1403', '1404', '1405', '1406', '1407'].map(yr => (
                      <option key={yr} value={yr} className="bg-neutral-950 text-white">{localizeFormattedDigits(yr)}</option>
                    ))}
                  </select>

                  <select
                    value={jMonth}
                    onChange={(e) => setJMonth(e.target.value)}
                    className="border-none bg-transparent focus:outline-none text-white cursor-pointer font-bold"
                  >
                    {jMonths.map(m => (
                      <option key={m.value} value={m.value} className="bg-neutral-950 text-white font-mono">
                        {language === 'fa' ? toPersianDigits(m.label.split(' ')[0]) : m.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {timeframe === 'annual' && (
                <div>
                  <select
                    value={jYear}
                    onChange={(e) => setJYear(e.target.value)}
                    className="border-none bg-transparent focus:outline-none text-white cursor-pointer font-bold"
                  >
                    {['1402', '1403', '1404', '1405', '1406', '1407'].map(yr => (
                      <option key={yr} value={yr} className="bg-neutral-950 text-white">{localizeFormattedDigits(yr)}</option>
                    ))}
                  </select>
                </div>
              )}
            </>
          ) : (
            <>
              {timeframe === 'monthly' && (
                <div className="flex items-center gap-3">
                  <select
                    value={gYear}
                    onChange={(e) => setGYear(e.target.value)}
                    className="border-none bg-transparent focus:outline-none text-white cursor-pointer font-bold"
                  >
                    {Array.from({ length: 6 }, (_, i) => (new Date().getFullYear() - 3 + i).toString()).map(yr => (
                      <option key={yr} value={yr} className="bg-neutral-950 text-white">{yr}</option>
                    ))}
                  </select>

                  <select
                    value={gMonth}
                    onChange={(e) => setGMonth(e.target.value)}
                    className="border-none bg-transparent focus:outline-none text-white cursor-pointer font-bold"
                  >
                    {gMonths.map(m => (
                      <option key={m.value} value={m.value} className="bg-neutral-950 text-white">{m.label}</option>
                    ))}
                  </select>
                </div>
              )}

              {timeframe === 'annual' && (
                <div>
                  <select
                    value={gYear}
                    onChange={(e) => setGYear(e.target.value)}
                    className="border-none bg-transparent focus:outline-none text-white cursor-pointer font-bold"
                  >
                    {Array.from({ length: 6 }, (_, i) => (new Date().getFullYear() - 3 + i).toString()).map(yr => (
                      <option key={yr} value={yr} className="bg-neutral-950 text-white">{yr}</option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}

          {timeframe === 'custom' && (
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-neutral-950 border border-white/[0.06] px-2 py-1 text-[11px] rounded-lg text-white font-mono"
              />
              <span className="text-neutral-500">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-neutral-950 border border-white/[0.06] px-2 py-1 text-[11px] rounded-lg text-white font-mono"
              />
            </div>
          )}
        </div>
      </div>

      {/* COMPOUNDING FILTERS CARD */}
      <div className="linear-card p-6 border-indigo-500/10">
        <div className="flex flex-col md:flex-row gap-4 items-end">
          
          {/* A. Search Field */}
          <div className="flex-1 w-full space-y-2">
            <label className="block text-[10px] font-mono text-neutral-400 uppercase tracking-widest flex items-center gap-1">
              <Search className="h-3 w-3" />
              {language === 'fa' ? 'جستجوی متن و توضیحات' : 'Compounding Text Search'}
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={language === 'fa' ? 'مثال: خرید خواربار، حقوق فریلنس...' : 'Type to search descriptions...'}
                className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl pl-4 pr-4 py-2.5 text-xs text-white focus:border-indigo-500 outline-none font-mono"
              />
            </div>
          </div>

          {/* B. Category / Type Filter Selector */}
          <div className="w-full md:w-72 space-y-2">
            <label className="block text-[10px] font-mono text-neutral-400 uppercase tracking-widest flex items-center gap-1">
              <Filter className="h-3 w-3" />
              {language === 'fa' ? 'نوع یا دسته‌بندی تراکنش' : 'Transaction Category/Type'}
            </label>
            <select
              value={filterTypeCategory}
              onChange={(e) => setFilterTypeCategory(e.target.value)}
              className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl px-4 py-2.5 text-xs text-white focus:border-indigo-500 outline-none font-mono"
            >
              <option value="all" className="bg-neutral-950 text-white">{language === 'fa' ? 'همه موارد' : 'All Categories & Income Types'}</option>
              <option value="only_incomes" className="bg-neutral-950 text-indigo-400 font-bold">{language === 'fa' ? 'فقط کل درآمدها' : 'Show All Incomes Only'}</option>
              <option value="only_expenses" className="bg-neutral-950 text-neutral-400 font-bold">{language === 'fa' ? 'فقط کل هزینه‌ها' : 'Show All Expenses Only'}</option>
              
              {/* Income Types */}
              <optgroup label={language === 'fa' ? 'دسته‌های درآمد' : 'Income Types'} className="bg-neutral-950">
                <option value="Fixed Salary" className="bg-neutral-950 text-white">{t.fixedSalary}</option>
                <option value="Freelance" className="bg-neutral-950 text-white">{t.freelance}</option>
                <option value="Investment" className="bg-neutral-950 text-white">{t.investment}</option>
                <option value="Gift" className="bg-neutral-950 text-white">{t.gift}</option>
                <option value="Other" className="bg-neutral-950 text-white">{t.other}</option>
              </optgroup>

              {/* Expense Categories */}
              <optgroup label={language === 'fa' ? 'دسته‌های هزینه' : 'Expense Categories'} className="bg-neutral-950">
                <option value="Food" className="bg-neutral-950 text-white">{t.food}</option>
                <option value="Rent/Utilities" className="bg-neutral-950 text-white">{t.rentUtilities}</option>
                <option value="Transport" className="bg-neutral-950 text-white">{t.transport}</option>
                <option value="Health" className="bg-neutral-950 text-white">{t.health}</option>
                <option value="Entertainment" className="bg-neutral-950 text-white">{t.entertainment}</option>
                <option value="Subscriptions" className="bg-neutral-950 text-white">{t.subscriptions}</option>
                <option value="Insurance" className="bg-neutral-950 text-white">{t.insurance}</option>
                <option value="Other" className="bg-neutral-950 text-white">{t.other}</option>
              </optgroup>
            </select>
          </div>
        </div>
      </div>

      {loading && allIncomes.length === 0 ? (
        <div className="p-12 text-center text-xs font-mono text-neutral-500 animate-pulse">...</div>
      ) : (
        <div className="space-y-8 animate-in fade-in duration-300">
          
          {/* REAL-TIME FILTERED METRIC CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            
            <div className="linear-card p-6 space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">{t.totalIncome}</span>
              <p className="text-2xl font-bold font-mono text-white">
                {currencySymbol}&nbsp;{localizeFormattedDigits(totalFilteredIncome.toLocaleString(undefined, { minimumFractionDigits: 2 }))}
              </p>
              <div className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider">
                [ {filteredIncomes.length} matches ]
              </div>
            </div>

            <div className="linear-card p-6 space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">{t.totalExpense}</span>
              <p className="text-2xl font-bold font-mono text-white">
                {currencySymbol}&nbsp;{localizeFormattedDigits(totalFilteredExpense.toLocaleString(undefined, { minimumFractionDigits: 2 }))}
              </p>
              <div className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider">
                [ {filteredExpenses.length} matches ]
              </div>
            </div>

            <div className="linear-card p-6 space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">{t.netBalance}</span>
              <p className="text-2xl font-bold font-mono text-white">
                {filteredNetBalance >= 0 ? '+' : ''}{currencySymbol}&nbsp;{localizeFormattedDigits(filteredNetBalance.toLocaleString(undefined, { minimumFractionDigits: 2 }))}
              </p>
              <span className={`inline-block text-[9px] font-mono px-2 py-0.5 font-bold uppercase rounded-lg ${filteredNetBalance >= 0 ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400' : 'bg-red-500/10 border border-red-500/20 text-red-400'}`}>
                {filteredNetBalance >= 0 ? t.profit : t.deficit}
              </span>
            </div>

            <div className="linear-card p-6 space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">
                {language === 'fa' ? 'نرخ پس‌انداز فیلتر شده' : 'Filtered Savings Rate'}
              </span>
              <p className="text-2xl font-bold font-mono text-indigo-400">
                {localizeFormattedDigits(savingsRate.toFixed(1))}%
              </p>
              <div className="w-full bg-neutral-950 border border-white/[0.04] h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(0, Math.min(100, savingsRate))}%` }}
                />
              </div>
            </div>

          </div>

          {/* ADVANCED VISUALIZATIONS GRID (BENTO GRID STYLE) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* 1. VISUALIZATION: MoM CASHFLOW TREND AREA CHART (Spans 12 columns) */}
            <div className="linear-card p-6 lg:col-span-12 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-white/[0.04]">
                <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                  {language === 'fa' ? 'روند جریان نقدی ماه به ماه (درآمد در مقابل هزینه)' : 'Month-over-Month Cashflow Trend'} ({calendarType === 'Jalali' ? jYear : gYear})
                </h2>
                <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider">
                  {language === 'fa' ? 'نمای سالانه پیوسته' : 'Annual Continuous View'}
                </span>
              </div>

              <div className="h-72 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={trendData}
                    margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#5E6AD2" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#5E6AD2" stopOpacity={0.0}/>
                      </linearGradient>
                      <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#d4d4d4" stopOpacity={0.15}/>
                        <stop offset="95%" stopColor="#d4d4d4" stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" />
                    <XAxis 
                      dataKey="label" 
                      tickLine={false}
                      tick={{ fill: '#737373', fontSize: 10, fontFamily: 'monospace' }}
                    />
                    <YAxis 
                      tickLine={false}
                      tickFormatter={(v) => `${currencySymbol}${v}`}
                      tick={{ fill: '#737373', fontSize: 10, fontFamily: 'monospace' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0a0a0c',
                        borderColor: 'rgba(255,255,255,0.08)',
                        borderRadius: '12px',
                        color: '#fff',
                        fontFamily: 'monospace',
                        fontSize: '11px',
                      }}
                      formatter={(v) => [`${currencySymbol} ${Number(v).toLocaleString(undefined, { minimumFractionDigits: 2 })}`]}
                    />
                    <Legend 
                      verticalAlign="top" 
                      height={36}
                      wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace', textTransform: 'uppercase' }}
                    />
                    <Area 
                      type="monotone" 
                      name={t.totalIncome} 
                      dataKey="income" 
                      stroke="#5E6AD2" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorIncome)" 
                    />
                    <Area 
                      type="monotone" 
                      name={t.totalExpense} 
                      dataKey="expense" 
                      stroke="#a3a3a3" 
                      strokeWidth={1.5}
                      fillOpacity={1} 
                      fill="url(#colorExpense)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 2. VISUALIZATION: DONUT PIE CHART - EXPENSES BREAKDOWN (Spans 4 columns) */}
            <div className="linear-card p-6 lg:col-span-4 space-y-4">
              <div className="pb-2 border-b border-white/[0.04]">
                <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400">
                  {language === 'fa' ? 'تسهیم دسته‌بندی هزینه‌های فیلتر شده' : 'Filtered Outlays Distribution'}
                </h2>
              </div>

              {donutChartData.length === 0 ? (
                <div className="h-56 flex flex-col justify-center items-center text-xs font-mono text-neutral-500 gap-1">
                  <AlertCircle className="h-4 w-4 text-neutral-600" />
                  <span>{t.noData}</span>
                </div>
              ) : (
                <div className="h-56 relative flex justify-center items-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {donutChartData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={colorsPalette[index % colorsPalette.length]} 
                            className="stroke-neutral-950 stroke-2 outline-none focus:outline-none"
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0a0a0c',
                          borderColor: 'rgba(255,255,255,0.08)',
                          borderRadius: '12px',
                          color: '#fff',
                          fontFamily: 'monospace',
                          fontSize: '11px',
                        }}
                        formatter={(v) => [`${currencySymbol} ${Number(v).toLocaleString()}`]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  
                  {/* Absolute Center Labels */}
                  <div className="absolute text-center pointer-events-none">
                    <p className="text-[9px] font-mono text-neutral-500 uppercase tracking-widest">{t.totalExpense}</p>
                    <p className="text-xs font-bold font-mono text-white mt-0.5">
                      {currencySymbol}&nbsp;{localizeFormattedDigits(totalFilteredExpense.toLocaleString(undefined, { maximumFractionDigits: 0 }))}
                    </p>
                  </div>
                </div>
              )}

              {/* Mini Legend */}
              <div className="space-y-1.5 pt-2 max-h-36 overflow-y-auto custom-scrollbar">
                {donutChartData.slice(0, 5).map((entry, idx) => {
                  const percent = totalFilteredExpense > 0 ? (entry.value / totalFilteredExpense) * 100 : 0;
                  return (
                    <div key={entry.name} className="flex justify-between items-center text-[10px] font-mono text-neutral-400">
                      <div className="flex items-center gap-1.5 truncate max-w-[140px]">
                        <span 
                          className="h-2 w-2 rounded-full shrink-0" 
                          style={{ backgroundColor: colorsPalette[idx % colorsPalette.length] }} 
                        />
                        <span className="truncate">{entry.name}</span>
                      </div>
                      <div className="space-x-1 flex items-center">
                        <span className="font-bold text-white">{currencySymbol}&nbsp;{localizeFormattedDigits(entry.value.toLocaleString(undefined, { maximumFractionDigits: 0 }))}</span>
                        <span className="text-[9px] text-neutral-500">({percent.toFixed(0)}%)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. VISUALIZATION: SOURCE-VS-OUTLAYS STACKED/GROUPED BAR CHART (Spans 8 columns) */}
            <div className="linear-card p-6 lg:col-span-8 space-y-4">
              <div className="pb-2 border-b border-white/[0.04] flex justify-between items-center">
                <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400">
                  {language === 'fa' ? 'مقایسه تفکیکی منابع درآمد با کل مخارج' : 'Income Streams vs. Outlays Outflow'} ({calendarType === 'Jalali' ? jYear : gYear})
                </h2>
                <span className="text-[9px] font-mono text-neutral-500 uppercase">Grouped Monthly</span>
              </div>

              <div className="h-72 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={trendData}
                    margin={{ top: 10, right: 10, left: 0, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" />
                    <XAxis 
                      dataKey="label" 
                      tickLine={false}
                      tick={{ fill: '#737373', fontSize: 10, fontFamily: 'monospace' }}
                    />
                    <YAxis 
                      tickLine={false}
                      tickFormatter={(v) => `${currencySymbol}${v}`}
                      tick={{ fill: '#737373', fontSize: 10, fontFamily: 'monospace' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0a0a0c',
                        borderColor: 'rgba(255,255,255,0.08)',
                        borderRadius: '12px',
                        color: '#fff',
                        fontFamily: 'monospace',
                        fontSize: '11px',
                      }}
                      formatter={(v) => [`${currencySymbol} ${Number(v).toLocaleString()}`]}
                    />
                    <Legend 
                      verticalAlign="top" 
                      height={36}
                      wrapperStyle={{ fontSize: '9px', fontFamily: 'monospace', textTransform: 'uppercase' }}
                    />
                    <Bar name={t.fixedSalary} dataKey="fixedSalary" fill="#5E6AD2" radius={[4, 4, 0, 0]} />
                    <Bar name={t.freelance} dataKey="freelance" fill="#a3a3a3" radius={[4, 4, 0, 0]} />
                    <Bar name={language === 'fa' ? 'سایر درآمدها' : 'Other Income'} dataKey="otherIncome" fill="#404040" radius={[4, 4, 0, 0]} />
                    <Bar name={t.totalExpense} dataKey="expense" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* DETAILED LEDGER RESULT LIST MATCHING THE COMPILING FILTERS */}
          <div className="linear-card overflow-hidden">
            <div className="p-6 border-b border-white/[0.04] flex justify-between items-center bg-white/[0.01]">
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400">
                [ {language === 'fa' ? 'تراکنش‌های منطبق بر فیلترهای کنونی' : 'Matches of active Filter Matrix'} - {matchingTransactionsList.length} {language === 'fa' ? 'مورد' : 'record(s)'} ]
              </h2>
            </div>

            {matchingTransactionsList.length === 0 ? (
              <div className="p-12 text-center text-xs font-mono text-neutral-500">
                {t.noData}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className={`w-full text-xs font-mono ${direction === 'rtl' ? 'text-right' : 'text-left'}`}>
                  <thead>
                    <tr className="border-b border-white/[0.04] bg-white/[0.01] text-neutral-400">
                      <th className="py-4 px-6 font-medium">{t.amount}</th>
                      <th className="py-4 px-6 font-medium">{t.category} / {t.incomeType}</th>
                      <th className="py-4 px-6 font-medium">{t.description}</th>
                      <th className="py-4 px-6 font-medium">{t.date}</th>
                      <th className="py-4 px-6 text-right font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {matchingTransactionsList.map((tx: any) => (
                      <tr key={`${tx.isIncome ? 'inc' : 'exp'}-${tx.id}`} className="border-b border-white/[0.03] hover:bg-white/[0.02] text-neutral-300 transition-colors">
                        <td className={`py-4 px-6 font-bold ${tx.isIncome ? 'text-white' : 'text-neutral-400'}`}>
                          {tx.isIncome ? '+' : '-'}{currencySymbol}&nbsp;{tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-4 px-6">
                          <span className={`inline-block px-2 py-0.5 rounded-md border text-[10px] ${
                            tx.isIncome 
                              ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' 
                              : 'bg-neutral-950 border-white/[0.04] text-neutral-400'
                          }`}>
                            {tx.isIncome ? (t[tx.type === 'Fixed Salary' ? 'fixedSalary' : tx.type.toLowerCase() as any] || tx.type) : (t[tx.category.toLowerCase() as any] || tx.category)}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-neutral-400 truncate max-w-[200px]" title={tx.description}>
                          {tx.isIncome ? '-' : (tx.description || '-')}
                        </td>
                        <td className="py-4 px-6 text-neutral-500">
                          {formatDate(tx.keyDate, calendarType, language)}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => handleDeleteRecord(tx.id, tx.isIncome)}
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
      )}
    </div>
  );
};
