const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** ₹18,000 → "₹18k" for compact display. */
export function formatInrCompact(value: number): string {
  if (value >= 1000 && value % 1000 === 0) return `₹${value / 1000}k`;
  return inr.format(value);
}

export function formatBudgetRange(min: number, max: number): string {
  return `${formatInrCompact(min)} – ${formatInrCompact(max)}`;
}
