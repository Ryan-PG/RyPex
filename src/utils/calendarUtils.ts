// Dual-Calendar Engine (Gregorian/Jalali)
// High-fidelity algorithms for bidirectional conversion and localized display

const G_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const J_MONTH_NAMES_FA = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
];

const J_MONTH_NAMES_EN = [
  'Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar',
  'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'
];

export function toPersianDigits(strOrNum: string | number): string {
  const numStr = String(strOrNum);
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return numStr.replace(/[0-9]/g, (w) => persianDigits[parseInt(w, 10)]);
}

// Gregorian to Jalali
export function g2j(gy: number, gm: number, gd: number): [number, number, number] {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let gy2 = (gm > 2) ? (gy + 1) : gy;
  let days = 355666 + (365 * gy) + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g_d_m[gm - 1];
  let jy = -1595 + (33 * Math.floor(days / 12053));
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let jm = (days < 186) ? (1 + Math.floor(days / 31)) : (7 + Math.floor((days - 186) / 30));
  let jd = 1 + ((days < 186) ? (days % 31) : ((days - 186) % 30));
  return [jy, jm, jd];
}

// Jalali to Gregorian
export function j2g(jy: number, jm: number, jd: number): [number, number, number] {
  jy += 1595;
  let days = -355668 + (365 * jy) + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + jd + ((jm < 7) ? ((jm - 1) * 31) : (((jm - 7) * 30) + 186));
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    days--;
    gy += 100 * Math.floor(days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const sal_a = [0, 31, ((gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  for (let i = 1; i <= 12; i++) {
    if (gd <= sal_a[i]) {
      gm = i;
      break;
    }
    gd -= sal_a[i];
  }
  return [gy, gm, gd];
}

// Format date string (input: "YYYY-MM-DD")
export function formatDate(
  dateStr: string | undefined | null,
  calendarType: 'Gregorian' | 'Jalali',
  lang: 'en' | 'fa'
): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;

  const gy = parseInt(parts[0], 10);
  const gm = parseInt(parts[1], 10);
  const gd = parseInt(parts[2], 10);

  if (calendarType === 'Jalali') {
    const [jy, jm, jd] = g2j(gy, gm, gd);
    const mName = lang === 'fa' ? J_MONTH_NAMES_FA[jm - 1] : J_MONTH_NAMES_EN[jm - 1];
    
    if (lang === 'fa') {
      return toPersianDigits(`${jd} ${mName} ${jy}`);
    } else {
      return `${jd} ${mName} ${jy}`;
    }
  } else {
    // Gregorian formatting
    const mName = G_MONTH_NAMES[gm - 1].slice(0, 3);
    if (lang === 'fa') {
      return toPersianDigits(`${gd} ${mName} ${gy}`);
    } else {
      return `${mName} ${gd}, ${gy}`;
    }
  }
}

// Format month string (input: "YYYY-MM")
export function formatMonth(
  monthStr: string | undefined | null,
  calendarType: 'Gregorian' | 'Jalali',
  lang: 'en' | 'fa'
): string {
  if (!monthStr) return '';
  const parts = monthStr.split('-');
  if (parts.length !== 2) return monthStr;

  const gy = parseInt(parts[0], 10);
  const gm = parseInt(parts[1], 10);

  if (calendarType === 'Jalali') {
    // Find Jalali equivalent of first day of this month
    const [jy, jm] = g2j(gy, gm, 1);
    const mName = lang === 'fa' ? J_MONTH_NAMES_FA[jm - 1] : J_MONTH_NAMES_EN[jm - 1];
    
    if (lang === 'fa') {
      return toPersianDigits(`${mName} ${jy}`);
    } else {
      return `${mName} ${jy}`;
    }
  } else {
    const mName = G_MONTH_NAMES[gm - 1];
    if (lang === 'fa') {
      return toPersianDigits(`${mName} ${gy}`);
    } else {
      return `${mName} ${gy}`;
    }
  }
}

// Converts a standard YYYY-MM-DD to Jalali numeric string YYYY-MM-DD
export function gregorianToJalaliStr(gDateStr: string): string {
  if (!gDateStr) return '';
  const parts = gDateStr.split('-');
  if (parts.length !== 3) return gDateStr;
  const [jy, jm, jd] = g2j(parseInt(parts[0], 10), parseInt(parts[1], 10), parseInt(parts[2], 10));
  return `${jy}-${String(jm).padStart(2, '0')}-${String(jd).padStart(2, '0')}`;
}

// Converts a Jalali numeric string YYYY-MM-DD to standard Gregorian YYYY-MM-DD
export function jalaliToGregorianStr(jDateStr: string): string {
  if (!jDateStr) return '';
  const parts = jDateStr.split('-');
  if (parts.length !== 3) return jDateStr;
  const [gy, gm, gd] = j2g(parseInt(parts[0], 10), parseInt(parts[1], 10), parseInt(parts[2], 10));
  return `${gy}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
}
