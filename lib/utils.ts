import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format INR amount as "₹85.5L" / "₹1.25Cr" etc. */
export function formatINR(amount: number | null | undefined): string {
  if (amount == null) return '—';
  if (amount >= 1_00_00_000) return `₹${(amount / 1_00_00_000).toFixed(2)}Cr`;
  if (amount >= 1_00_000) return `₹${(amount / 1_00_000).toFixed(1)}L`;
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatINRRange(min: number | null, max: number | null): string {
  if (min == null && max == null) return '—';
  if (min != null && max != null && min !== max) return `${formatINR(min)} – ${formatINR(max)}`;
  return formatINR(min ?? max);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

export const STATUS_COLORS: Record<string, string> = {
  not_called:         'bg-slate-100 text-slate-700',
  call_done:          'bg-emerald-100 text-emerald-700',
  call_not_received:  'bg-amber-100 text-amber-700',
  callback_scheduled: 'bg-blue-100 text-blue-700',
  visit_booked:       'bg-violet-100 text-violet-700',
  closed_won:         'bg-green-200 text-green-800',
  closed_lost:        'bg-rose-100 text-rose-700',
};
