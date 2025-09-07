import { format, formatDistanceToNow, parseISO, isValid } from "date-fns";

export function parseMaybeDate(v?: string | null): Date | null {
  if (!v) return null;
  // Try ISO first
  const d = parseISO(v);
  if (isValid(d)) return d;
  // Last resort: native Date
  const d2 = new Date(v);
  return isValid(d2) ? d2 : null;
}

export function fmtWhen(v?: string | null): string {
  const d = parseMaybeDate(v);
  return d ? format(d, "PP p") : "—";
}

export function ago(v?: string | null): string {
  const d = parseMaybeDate(v);
  return d ? `${formatDistanceToNow(d, { addSuffix: true })}` : "—";
}