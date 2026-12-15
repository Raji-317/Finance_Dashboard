import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, isValid, parseISO } from "date-fns";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function parseLocalDate(dateStr) {
  if (!dateStr) return null;
  const parsed = typeof dateStr === 'string' ? parseISO(dateStr) : new Date(dateStr);
  return isValid(parsed) ? parsed : null;
}

export function formatDateSafe(dateStr, pattern = 'yyyy-MM-dd') {
  const parsed = parseLocalDate(dateStr);
  return parsed ? format(parsed, pattern) : String(dateStr || '');
}
