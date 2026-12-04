import type { DateFormatPreference, NumberFormatPreference } from '../types/finance';

/**
 * Parse user input into a safe integer Rupiah amount.
 * Never uses floating-point arithmetic for money.
 */
export function parseSafeRupiah(input: string | number): number {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return 0;
    return Math.round(input);
  }
  const digits = input.replace(/[^0-9]/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isSafeInteger(parsed) ? parsed : 0;
}

/**
 * Centralized Indonesian Rupiah formatter: Rp1.000.000
 */
export function formatCurrency(
  amount: number,
  options?: {
    currency?: string;
    numberFormat?: NumberFormatPreference;
    hide?: boolean;
    compact?: boolean;
    showSign?: boolean;
  }
): string {
  if (options?.hide) {
    return 'Rp••••••';
  }

  const safeAmount = Math.round(Number.isFinite(amount) ? amount : 0);
  const absAmount = Math.abs(safeAmount);
  const locale = options?.numberFormat ?? 'id-ID';
  const prefix = options?.currency === 'USD' ? '$' : 'Rp';

  let formattedNumber: string;
  if (options?.compact && absAmount >= 1_000_000_000) {
    formattedNumber = `${(absAmount / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
  } else if (options?.compact && absAmount >= 1_000_000) {
    formattedNumber = `${(absAmount / 1_000_000).toFixed(1).replace('.', ',')}jt`;
  } else {
    formattedNumber = new Intl.NumberFormat(locale, {
      maximumFractionDigits: 0,
    }).format(absAmount);
  }

  const sign = safeAmount < 0 ? '-' : options?.showSign && safeAmount > 0 ? '+' : '';
  return `${sign}${prefix}${formattedNumber}`;
}

export function formatInputRupiah(value: string): string {
  const numeric = parseSafeRupiah(value);
  if (numeric === 0) return '';
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(numeric);
}

const MONTH_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

const MONTH_LONG_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function formatDate(dateStr: string, preference: DateFormatPreference = 'DD MMM YYYY'): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [year, month, day] = parts;
  const monthIdx = Number.parseInt(month, 10) - 1;

  if (preference === 'YYYY-MM-DD') {
    return `${year}-${month}-${day}`;
  }
  if (preference === 'DD/MM/YYYY') {
    return `${day}/${month}/${year}`;
  }
  const monthName = MONTH_SHORT_ID[monthIdx] ?? month;
  return `${Number.parseInt(day, 10)} ${monthName} ${year}`;
}

export function formatMonthYear(month: number, year: number): string {
  const name = MONTH_LONG_ID[month - 1] ?? String(month);
  return `${name} ${year}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addMonthsISO(dateStr: string, months: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setMonth(d.getMonth() + months);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function daysBetween(fromDateStr: string, toDateStr: string): number {
  const from = new Date(`${fromDateStr}T00:00:00`).getTime();
  const to = new Date(`${toDateStr}T00:00:00`).getTime();
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}
