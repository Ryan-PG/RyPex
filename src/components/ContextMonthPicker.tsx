import React from 'react';
import { g2j, j2g, toPersianDigits } from '../utils/calendarUtils.js';

interface ContextMonthPickerProps {
  value: string; // "YYYY-MM" in Gregorian
  onChange: (gregorianMonth: string) => void;
  calendarType: 'Gregorian' | 'Jalali';
  language: 'en' | 'fa';
  label?: string;
}

const J_MONTHS_FA = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
];

const J_MONTHS_EN = [
  'Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar',
  'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'
];

export const ContextMonthPicker: React.FC<ContextMonthPickerProps> = ({
  value,
  onChange,
  calendarType,
  language,
  label
}) => {
  // Parse current Gregorian value into numbers (defaults to current month if invalid)
  const parts = (value || '').split('-');
  const gy = parseInt(parts[0], 10) || new Date().getFullYear();
  const gm = parseInt(parts[1], 10) || (new Date().getMonth() + 1);

  // Convert to Jalali using the mid-month (15th) for stable bidirectional month mapping
  const [jy, jm] = g2j(gy, gm, 15);

  // Generate range of Jalali years around the current year
  const currentGYear = new Date().getFullYear();
  const [currentJY] = g2j(currentGYear, new Date().getMonth() + 1, new Date().getDate());
  const jalaliYears = Array.from({ length: 11 }, (_, i) => currentJY - 5 + i);

  const handleJalaliChange = (newJy: number, newJm: number) => {
    // Map selected Jalali month back to Gregorian using mid-month (15th) of that Jalali month
    const [gYear, gMonth] = j2g(newJy, newJm, 15);
    const gString = `${gYear}-${String(gMonth).padStart(2, '0')}`;
    onChange(gString);
  };

  const formatNumber = (num: number) => {
    return language === 'fa' ? toPersianDigits(num) : String(num);
  };

  if (calendarType === 'Jalali') {
    return (
      <div className="space-y-1.5 animate-in fade-in duration-150">
        {label && (
          <label className="block text-[10px] font-mono uppercase tracking-widest text-neutral-400">
            {label}
          </label>
        )}
        <div className="grid grid-cols-2 gap-2" style={{ direction: language === 'fa' ? 'rtl' : 'ltr' }}>
          
          {/* Jalali Year Selector */}
          <select
            value={jy}
            onChange={(e) => handleJalaliChange(parseInt(e.target.value, 10), jm)}
            className="bg-neutral-950 border border-white/[0.06] rounded-xl px-3 py-3 text-white text-xs font-mono focus:border-indigo-500 outline-none transition-all cursor-pointer w-full"
          >
            {jalaliYears.map(yr => (
              <option key={yr} value={yr} className="bg-neutral-900 text-white">
                {formatNumber(yr)}
              </option>
            ))}
          </select>

          {/* Jalali Month Selector */}
          <select
            value={jm}
            onChange={(e) => handleJalaliChange(jy, parseInt(e.target.value, 10))}
            className="bg-neutral-950 border border-white/[0.06] rounded-xl px-3 py-3 text-white text-xs focus:border-indigo-500 outline-none transition-all cursor-pointer w-full"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
              <option key={m} value={m} className="bg-neutral-900 text-white">
                {language === 'fa' ? J_MONTHS_FA[m - 1] : J_MONTHS_EN[m - 1]}
              </option>
            ))}
          </select>

        </div>
      </div>
    );
  }

  // Standard Gregorian Month Selector
  return (
    <div className="space-y-1.5 animate-in fade-in duration-150">
      {label && (
        <label className="block text-[10px] font-mono uppercase tracking-widest text-neutral-400">
          {label}
        </label>
      )}
      <input
        type="month"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl px-4 py-3 text-white text-sm font-mono focus:border-indigo-500 outline-none transition-all"
      />
    </div>
  );
};
