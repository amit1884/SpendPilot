const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function formatINR(value: number): string {
  const magnitude = Math.abs(value);
  const prefix = value < 0 ? "−₹" : "₹";
  if (magnitude >= 1e7) return prefix + (magnitude / 1e7).toFixed(2) + " Cr";
  if (magnitude >= 1e5) return prefix + (magnitude / 1e5).toFixed(1) + "L";
  return prefix + rupees.format(magnitude);
}

export function signedINR(value: number): string {
  return (value > 0 ? "+" : "") + formatINR(value);
}
