/**
 * Formatting helpers. Money is integer paise everywhere (contract convention).
 */

/** 45000 (paise) -> "₹450". Whole rupees unless there are paise. */
export function formatMoney(paise: number | null | undefined): string {
  if (paise == null) return '—';
  const rupees = paise / 100;
  const whole = Number.isInteger(rupees);
  return `₹${rupees.toLocaleString('en-IN', {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Price band -> "₹450–₹900" (or single side / dash). */
export function formatBand(min?: number | null, max?: number | null): string {
  if (min == null && max == null) return '—';
  if (min != null && max != null) return `${formatMoney(min)}–${formatMoney(max)}`;
  return formatMoney(min ?? max);
}

/** readyBy code -> human label. Custom ISO date falls through to a date. */
export function formatReadyBy(readyBy?: string): string {
  switch (readyBy) {
    case 'today':
      return 'Ready today';
    case '2_days':
      return 'In 2 days';
    case '3_4_days':
      return 'In 3–4 days';
    case undefined:
    case '':
      return '';
    default: {
      const d = new Date(readyBy);
      return Number.isNaN(d.getTime())
        ? readyBy
        : `By ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
    }
  }
}

/** Relative time from epoch millis: "just now", "5m ago", "2h ago", "3d ago". */
export function timeAgo(millis: number, now: number = Date.now()): string {
  const s = Math.max(0, Math.floor((now - millis) / 1000));
  if (s < 45) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

/** Distance in km -> "0.8 km" / "1.9 km". */
export function formatKm(km: number): string {
  return `${km.toFixed(1)} km`;
}

/** "Hero Splendor 2019" from a vehicle. */
export function formatVehicle(v: { make: string; model: string; year?: number }): string {
  return [v.make, v.model, v.year].filter(Boolean).join(' ');
}
