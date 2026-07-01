import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { AuthResponse, User } from '../types.js';
import { Settings, User as UserIcon, Coins, Calendar, CheckCircle2 } from 'lucide-react';

interface SettingsViewProps {
  user: User;
  onUpdateUser: (updatedUser: User) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ user, onUpdateUser }) => {
  const { t, language } = useLanguage();
  const [name, setName] = useState(user.name);
  const [currency, setCurrency] = useState(user.currency || '$');
  const [calendarType, setCalendarType] = useState<'Gregorian' | 'Jalali'>(user.calendar_type || 'Gregorian');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch('/api/auth/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          currency,
          calendar_type: calendarType
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update settings');
      }

      const data = await response.json() as AuthResponse;
      if (!data.user) {
        throw new Error('Failed to update settings');
      }

      onUpdateUser(data.user);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred while saving.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Title block */}
      <div className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tight text-white font-sans gradient-heading">
          {language === 'fa' ? 'تنظیمات سیستم' : 'System Configuration'}
        </h2>
        <p className="text-xs text-neutral-400 font-mono uppercase tracking-wider">
          {language === 'fa' ? 'شخصی‌سازی واحد پول، تقویم و نمایه کاربری' : 'Personalize currency, calendar system, and account settings'}
        </p>
      </div>

      {/* Main Settings Form */}
      <form onSubmit={handleSubmit} className="linear-card p-6 sm:p-8 space-y-8">
        
        {/* Status Alerts */}
        {success && (
          <div className="flex items-center gap-3 p-4 bg-emerald-950/20 border border-emerald-900/30 text-emerald-200 text-xs font-mono rounded-xl animate-in fade-in duration-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
            <span>
              {language === 'fa' ? 'تنظیمات با موفقیت ذخیره شدند.' : 'Configuration saved and synchronized successfully.'}
            </span>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-950/20 border border-red-900/30 text-red-200 text-xs font-mono rounded-xl">
            {error}
          </div>
        )}

        <div className="space-y-6">
          
          {/* Section 1: User Profile */}
          <div className="space-y-4">
            <h3 className="text-xs font-mono uppercase tracking-widest text-neutral-400 border-b border-white/[0.04] pb-2 flex items-center gap-2">
              <UserIcon className="h-3.5 w-3.5 text-indigo-500" />
              {language === 'fa' ? 'پروفایل کاربری' : 'User Profile'}
            </h3>
            
            <div className="space-y-2">
              <label className="block text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                {t.name}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl px-4 py-3 text-white text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 outline-none transition-all font-mono"
              />
            </div>
          </div>

          {/* Section 2: Currency Settings */}
          <div className="space-y-4 pt-4">
            <h3 className="text-xs font-mono uppercase tracking-widest text-neutral-400 border-b border-white/[0.04] pb-2 flex items-center gap-2">
              <Coins className="h-3.5 w-3.5 text-indigo-500" />
              {language === 'fa' ? 'واحد پول سفارشی' : 'Global Currency Symbol'}
            </h3>
            
            <div className="space-y-2">
              <label className="block text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                {language === 'fa' ? 'نماد یا کلمه پول (مثال: $, T, تومان, ریال)' : 'Currency Indicator (e.g., $, T, €, تومان)'}
              </label>
              <input
                type="text"
                required
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl px-4 py-3 text-white text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 outline-none transition-all font-mono"
                placeholder="$"
              />
              <p className="text-[10px] text-neutral-500 leading-relaxed">
                {language === 'fa' 
                  ? '* این مقدار در تمامی داشبوردها، درآمدها، هزینه‌ها و نمودارها اعمال خواهد شد.'
                  : '* This string will instantly prepend or append to all balance and transaction numbers.'}
              </p>
            </div>
          </div>

          {/* Section 3: Dual Calendar Settings */}
          <div className="space-y-4 pt-4">
            <h3 className="text-xs font-mono uppercase tracking-widest text-neutral-400 border-b border-white/[0.04] pb-2 flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-indigo-500" />
              {language === 'fa' ? 'تقویم پیش‌فرض سیستم' : 'Active Calendar Engine'}
            </h3>

            <div className="space-y-3">
              <label className="block text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                {language === 'fa' ? 'انتخاب سیستم تاریخ بین‌المللی یا شمسی' : 'Choose Local/International Calendar standard'}
              </label>

              {/* Segmented control */}
              <div className="grid grid-cols-2 bg-neutral-950 p-1 rounded-xl border border-white/[0.04]">
                <button
                  type="button"
                  onClick={() => setCalendarType('Gregorian')}
                  className={`py-2.5 text-xs font-mono uppercase tracking-widest rounded-lg transition-all ${
                    calendarType === 'Gregorian'
                      ? 'bg-indigo-500 text-white font-bold shadow-md shadow-indigo-500/15'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Gregorian (Miladi)
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarType('Jalali')}
                  className={`py-2.5 text-xs font-mono uppercase tracking-widest rounded-lg transition-all ${
                    calendarType === 'Jalali'
                      ? 'bg-indigo-500 text-white font-bold shadow-md shadow-indigo-500/15'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Jalali (Shamsi)
                </button>
              </div>

              <p className="text-[10px] text-neutral-500 leading-relaxed">
                {language === 'fa'
                  ? '* انتخاب تقویم شمسی تمامی تاریخ‌ها، نمودارها، ماه‌ها و جداول را به خورشیدی تبدیل می‌کند در حالی که پایگاه داده به صورت UTC کار می‌کند.'
                  : '* Activating the Jalali system renders all charts, date-pickers, lists, and metrics in Solar Hijri format while SQLite continues saving in standard UTC.'}
              </p>
            </div>
          </div>

        </div>

        {/* Save button */}
        <div className="pt-4 border-t border-white/[0.04] flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white text-xs font-mono uppercase tracking-widest font-bold rounded-xl transition-all shadow-lg shadow-indigo-500/20 flex items-center gap-1.5"
          >
            {saving ? '...' : (language === 'fa' ? 'ذخیره تنظیمات' : 'Save Configurations')}
          </button>
        </div>

      </form>

    </div>
  );
};
