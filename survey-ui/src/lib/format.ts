const LOCALE = "tr-TR";

/**
 * API tarihleri UTC'dir ama sonunda "Z" olmadan gelir; tarayıcı bunları yerel saat sanmasın.
 * Yalnız gün verilirse (YYYY-MM-DD) yerel gün sayılır.
 */
export function parseDate(iso?: string | null) {
  if (!iso) return null;
  let text = iso;
  if (!text.includes("T")) text += "T00:00:00";
  else if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(text)) text += "Z";
  const d = new Date(text);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Sıralama ve karşılaştırma için */
export function timeOf(iso?: string | null) {
  return parseDate(iso)?.getTime() ?? 0;
}

/** 18 Ara 2026 */
export function formatDate(iso?: string | null) {
  return parseDate(iso)?.toLocaleDateString(LOCALE, { day: "numeric", month: "short", year: "numeric" }) ?? "–";
}

/** 18 Ara */
export function formatDay(iso?: string | null) {
  return parseDate(iso)?.toLocaleDateString(LOCALE, { day: "numeric", month: "short" }) ?? "–";
}

/** 18 Ara 2026 14:05 */
export function formatDateTime(iso?: string | null) {
  const d = parseDate(iso);
  if (!d) return "–";
  return `${formatDate(iso)} ${d.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" })}`;
}

/** 0–1 arası oranı 0–100 tam sayıya çevirir */
export function toPercent(ratio?: number | null) {
  const n = Number(ratio);
  return Number.isFinite(n) ? Math.round(Math.max(0, Math.min(1, n)) * 100) : 0;
}

/** Yerel saate göre YYYY-MM-DD */
export function dayKey(value: string | Date) {
  const d = typeof value === "string" ? parseDate(value) : value;
  if (!d) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Bugün dahil son n günün anahtarları, eskiden yeniye */
export function lastDays(n: number) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (n - 1 - i));
    return dayKey(d);
  });
}
