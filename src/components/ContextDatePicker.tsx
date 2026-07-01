import React, { useState, useEffect } from 'react';
import { g2j, j2g, toPersianDigits } from '../utils/calendarUtils.js';

interface ContextDatePickerProps {
  value: string; // "YYYY-MM-DD" in Gregorian
  onChange: (gregorianValue: string) => void;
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

export const ContextDatePicker: React.FC<ContextDatePickerProps> = ({
  value,
  onChange,
  calendarType,
  language,
  label
}) => {
  // Parse the current Gregorian value into numbers
  const [gy, gm, gd] = value.split('-').map(num => parseInt(num, 10));
  
  // Calculate Jalali equivalents
  const [jy, jm, jd] = g2j(gy, gm, gd);

  // Generate range of Jalali years around the current year
  const currentGYear = new Date().getFullYear();
  const [currentJY] = g2j(currentGYear, new Date().getMonth() + 1, new Date().getDate());
  const jalaliYears = Array.from({ length: 11 }, (_, i) => currentJY - 5 + i);

  // Determine number of days in the selected Jalali month
  const getDaysInJalaliMonth = (year: number, month: number) => {
    if (month >= 1 && month <= 6) return 31;
    if (month >= 7 && month <= 11) return 30;
    
    // Esfand check for leap year
    // If year % 33 is 1, 5, 9, 13, 17, 22, 26, 30, it is a leap year
    const leapRemainder = year % 33;
    const isLeap = [1, 5, 9, 13, 17, 22, 26, 30].includes(leapRemainder);
    return isLeap ? 30 : 29;
  };

  const daysCount = getDaysInJalaliMonth(jy, jm);
  const daysArray = Array.from({ length: daysCount }, (_, i) => i + 1);

  const handleJalaliChange = (newJy: number, newJm: number, newJd: number) => {
    // Clamp day to max days of new month
    const maxDays = getDaysInJalaliMonth(newJy, newJm);
    const clampedDay = Math.min(newJd, maxDays);

    const [gYear, gMonth, gDay] = j2g(newJy, newJm, clampedDay);
    const gString = `${gYear}-${String(gMonth).padStart(2, '0')}-${String(gDay).padStart(2, '0')}`;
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
        <div className="grid grid-cols-3 gap-2" style={{ direction: language === 'fa' ? 'rtl' : 'ltr' }}>
          
          {/* Jalali Year Selector */}
          <select
            value={jy}
            onChange={(e) => handleJalaliChange(parseInt(e.target.value, 10), jm, jd)}
            className="bg-neutral-950 border border-white/[0.06] rounded-xl px-3 py-3 text-white text-xs font-mono focus:border-indigo-500 outline-none transition-all cursor-pointer"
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
            onChange={(e) => handleJalaliChange(jy, parseInt(e.target.value, 10), jd)}
            className="bg-neutral-950 border border-white/[0.06] rounded-xl px-3 py-3 text-white text-xs focus:border-indigo-500 outline-none transition-all cursor-pointer"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
              <option key={m} value={m} className="bg-neutral-900 text-white">
                {language === 'fa' ? J_MONTHS_FA[m - 1] : J_MONTHS_EN[m - 1]}
              </option>
            ))}
          </select>

          {/* Jalali Day Selector */}
          <select
            value={jd}
            onChange={(e) => handleJalaliChange(jy, jm, parseInt(e.target.value, 10))}
            className="bg-neutral-950 border border-white/[0.06] rounded-xl px-3 py-3 text-white text-xs font-mono focus:border-indigo-500 outline-none transition-all cursor-pointer"
          >
            {daysArray.map(d => (
              <option key={d} value={d} className="bg-neutral-900 text-white">
                {formatNumber(d)}
              </option>
            ))}
          </select>

        </div>
      </div>
    );
  }

  // Standard Gregorian Date Selector
  return (
    <div className="space-y-1.5 animate-in fade-in duration-150">
      {label && (
        <label className="block text-[10px] font-mono uppercase tracking-widest text-neutral-400">
          {label}
        </label>
      )}
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl px-4 py-3 text-white text-sm font-mono focus:border-indigo-500 outline-none transition-all"
      />
    </div>
  );
};
