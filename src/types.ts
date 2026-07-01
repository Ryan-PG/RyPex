export type Language = 'en' | 'fa';

export interface User {
  id: string;
  email: string;
  name: string;
  currency?: string;
  calendar_type?: 'Gregorian' | 'Jalali';
}

export interface ApiErrorResponse {
  error?: string;
}

export interface AuthResponse extends ApiErrorResponse {
  user?: User | null;
}

export type IncomeType = 'Fixed Salary' | 'Freelance' | 'Investment' | 'Gift' | 'Other';

export interface Income {
  id: string;
  user_id: string;
  amount: number;
  type: IncomeType;
  deposit_date: string;
  target_month?: string | null;
}

export type ExpenseCategory =
  | 'Food'
  | 'Rent/Utilities'
  | 'Transport'
  | 'Health'
  | 'Entertainment'
  | 'Subscriptions'
  | 'Insurance'
  | 'Other';

export type ExpenseStatus = 'Draft/Committed' | 'Paid';

export interface Expense {
  id: string;
  user_id: string;
  amount: number;
  date?: string | null;
  category: ExpenseCategory;
  description: string;
  status: ExpenseStatus;
  target_month?: string | null;
}

export interface AnalyticsSummary {
  totalIncome: number;
  totalExpense: number;
  totalPaidExpense: number;
  totalDraftExpense: number;
  netBalance: number;
  remainingProgrammableBudget: number;
}

export interface AnalyticsData {
  timeframe: 'monthly' | 'annual' | 'custom';
  range: {
    year: string;
    month: string;
    startDate?: string;
    endDate?: string;
  };
  summary: AnalyticsSummary;
  incomeBreakdown: Record<IncomeType, number>;
  expenseBreakdown: Record<ExpenseCategory, number>;
  coverage: {
    fixedSalaryCoverage: number;
    freelanceCoverage: number;
    fixedSalaryTotal: number;
    freelanceTotal: number;
  };
  alerter: {
    isOverspendingFixedSalary: boolean;
    fixedSalaryDeficit: number;
    message: string;
  };
  momTrend: {
    previousMonth: string;
    prevIncome: number;
    prevExpense: number;
    incomeChangePercent: number;
    expenseChangePercent: number;
    incomeChangeAbsolute: number;
    expenseChangeAbsolute: number;
  } | null;
}
