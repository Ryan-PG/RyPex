import React, { createContext, useContext, useState, useEffect } from 'react';
import { Language } from '../types.js';

interface Translations {
  appName: string;
  dashboard: string;
  incomes: string;
  expenses: string;
  futurePlanning: string;
  analytics: string;
  login: string;
  register: string;
  logout: string;
  amount: string;
  incomeType: string;
  depositDate: string;
  targetMonth: string;
  category: string;
  description: string;
  status: string;
  draft: string;
  paid: string;
  save: string;
  add: string;
  delete: string;
  filter: string;
  year: string;
  month: string;
  welcome: string;
  email: string;
  password: string;
  name: string;
  dontHaveAccount: string;
  alreadyHaveAccount: string;
  noData: string;
  all: string;
  search: string;
  budgetPrediction: string;
  smartBalanceExplain: string;
  remainingProgrammableBudget: string;
  totalIncome: string;
  totalExpense: string;
  netBalance: string;
  actualDeposits: string;
  monthlyTrend: string;
  fixedSalary: string;
  freelance: string;
  investment: string;
  gift: string;
  other: string;
  food: string;
  rentUtilities: string;
  transport: string;
  health: string;
  entertainment: string;
  subscriptions: string;
  insurance: string;
  salaryCoverage: string;
  overspendingAlert: string;
  momComparison: string;
  coverageExplain: string;
  profit: string;
  deficit: string;
  pastSavingsConsumed: string;
  date: string;
  upcomingExpenses: string;
  assignDate: string;
  convertToPaid: string;
  successMessage: string;
  errorMessage: string;
}

const enTranslations: Translations = {
  appName: "MONO FINANCE",
  dashboard: "Dashboard",
  incomes: "Incomes",
  expenses: "Expenses",
  futurePlanning: "Future Budgeting",
  analytics: "Analytics",
  login: "Log In",
  register: "Register",
  logout: "Log Out",
  amount: "Amount",
  incomeType: "Income Type",
  depositDate: "Deposit Date",
  targetMonth: "Target/Maturity Month",
  category: "Category",
  description: "Description",
  status: "Status",
  draft: "Draft/Committed",
  paid: "Paid",
  save: "Save",
  add: "Add Transaction",
  delete: "Delete",
  filter: "Filter",
  year: "Year",
  month: "Month",
  welcome: "Welcome back",
  email: "Email address",
  password: "Password",
  name: "Full Name",
  dontHaveAccount: "Don't have an account?",
  alreadyHaveAccount: "Already have an account?",
  noData: "No transactions recorded yet.",
  all: "All Categories",
  search: "Search description...",
  budgetPrediction: "Future Budget Prediction",
  smartBalanceExplain: "Projected income subtracts committed expenses for next month automatically.",
  remainingProgrammableBudget: "Remaining Programmable Budget",
  totalIncome: "Total Income",
  totalExpense: "Total Expense",
  netBalance: "Net Balance",
  actualDeposits: "Actual Deposits",
  monthlyTrend: "Monthly Trend",
  fixedSalary: "Fixed Salary",
  freelance: "Freelance",
  investment: "Investment",
  gift: "Gift",
  other: "Other",
  food: "Food",
  rentUtilities: "Rent/Utilities",
  transport: "Transport",
  health: "Health",
  entertainment: "Entertainment",
  subscriptions: "Subscriptions",
  insurance: "Insurance",
  salaryCoverage: "Salary Coverage Analysis",
  overspendingAlert: "Overspending / Deficit Alerter",
  momComparison: "Month-over-Month Trend",
  coverageExplain: "Calculates what percentage of your expenses are covered by Fixed Salary vs. Freelance.",
  profit: "In Profit",
  deficit: "Overspending Deficit",
  pastSavingsConsumed: "of past savings or freelance consumed.",
  date: "Date",
  upcomingExpenses: "Upcoming Future Expenses",
  assignDate: "Assign Date",
  convertToPaid: "Mark as Paid",
  successMessage: "Operation completed successfully.",
  errorMessage: "An error occurred. Please try again.",
};

const faTranslations: Translations = {
  appName: "مونو فایننس",
  dashboard: "داشبورد",
  incomes: "درآمدها",
  expenses: "هزینه‌ها",
  futurePlanning: "بودجه‌ریزی آینده",
  analytics: "آنالیز و تحلیل",
  login: "ورود به سیستم",
  register: "ثبت‌نام",
  logout: "خروج",
  amount: "مبلغ (دلار)",
  incomeType: "نوع درآمد",
  depositDate: "تاریخ واریز",
  targetMonth: "ماه هدف/سررسید",
  category: "دسته‌بندی",
  description: "توضیحات",
  status: "وضعیت",
  draft: "پیش‌نویس / متعهد شده",
  paid: "پرداخت شده",
  save: "ذخیره",
  add: "افزودن تراکنش",
  delete: "حذف",
  filter: "فیلتر",
  year: "سال",
  month: "ماه",
  welcome: "خوش آمدید",
  email: "آدرس ایمیل",
  password: "رمز عبور",
  name: "نام کامل",
  dontHaveAccount: "حساب کاربری ندارید؟",
  alreadyHaveAccount: "قبلاً ثبت‌نام کرده‌اید؟",
  noData: "هنوز هیچ تراکنشی ثبت نشده است.",
  all: "همه دسته‌بندی‌ها",
  search: "جستجوی توضیحات...",
  budgetPrediction: "پیش‌بینی بودجه آینده",
  smartBalanceExplain: "درآمد پیش‌بینی‌شده به طور خودکار منهای هزینه‌های متعهد شده ماه آینده می‌شود.",
  remainingProgrammableBudget: "بودجه برنامه‌ریزی شده باقیمانده",
  totalIncome: "کل درآمد",
  totalExpense: "کل هزینه",
  netBalance: "تراز خالص",
  actualDeposits: "واریزی‌های واقعی",
  monthlyTrend: "روند ماهیانه",
  fixedSalary: "حقوق ثابت",
  freelance: "فریلنسری",
  investment: "سرمایه‌گذاری",
  gift: "هدیه",
  other: "سایر موارد",
  food: "غذا / خوراک",
  rentUtilities: "اجاره / قبوض",
  transport: "حمل و نقل",
  health: "سلامت و درمان",
  entertainment: "سرگرمی / تفریح",
  subscriptions: "اشتراک‌ها",
  insurance: "بیمه",
  salaryCoverage: "تحلیل پوشش حقوق",
  overspendingAlert: "هشدار هزینه‌کرد بیش از حد",
  momComparison: "روند ماه به ماه",
  coverageExplain: "محاسبه درصد هزینه‌های پوشش داده شده با حقوق ثابت در مقابل درآمد فریلنسری.",
  profit: "در وضعیت سود",
  deficit: "کسری هزینه‌کرد",
  pastSavingsConsumed: "از پس‌اندازهای گذشته یا کار فریلنس مصرف شده است.",
  date: "تاریخ",
  upcomingExpenses: "هزینه‌های آینده",
  assignDate: "تخصیص تاریخ",
  convertToPaid: "تغییر به پرداخت شده",
  successMessage: "عملیات با موفقیت انجام شد.",
  errorMessage: "خطایی رخ داد. لطفاً دوباره تلاش کنید.",
};

interface LanguageContextType {
  language: Language;
  direction: 'ltr' | 'rtl';
  t: Translations;
  toggleLanguage: () => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('mono_finance_lang');
    return (saved as Language) || 'en';
  });

  const toggleLanguage = () => {
    setLanguage(prev => {
      const next = prev === 'en' ? 'fa' : 'en';
      localStorage.setItem('mono_finance_lang', next);
      return next;
    });
  };

  const direction = language === 'fa' ? 'rtl' : 'ltr';
  const t = language === 'fa' ? faTranslations : enTranslations;

  useEffect(() => {
    document.documentElement.dir = direction;
    document.documentElement.lang = language;
  }, [direction, language]);

  return (
    <LanguageContext.Provider value={{ language, direction, t, toggleLanguage }}>
      <div style={{ direction }} className={direction === 'rtl' ? 'font-sans text-right' : 'font-sans text-left'}>
        {children}
      </div>
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
