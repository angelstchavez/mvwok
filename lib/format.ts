const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

/** 12000 -> "$ 12.000" */
export const formatCOP = (value: number) => cop.format(value);

/**
 * Fecha local en formato YYYY-MM-DD.
 * Evita `toISOString()`, que usa UTC y en Colombia (UTC-5) devuelve el día
 * siguiente después de las 7:00 p. m.
 */
export function todayISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** "2026-12-20" -> "domingo, 20 de diciembre" */
export function formatLongDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(y, m - 1, d));
}
