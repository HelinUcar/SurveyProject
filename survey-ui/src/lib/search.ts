// ı ve i aynı sayılır: büyük harfle yazılan e-posta da (IREM@…) bulunsun
const lower = (s: string) => s.toLocaleLowerCase("tr-TR").replaceAll("ı", "i");

/** Arama metni verilen metinlerden birinde geçiyor mu? Boş arama her şeyle eşleşir. */
export function matches(query: string, ...texts: Array<string | null | undefined>) {
  const q = lower(query.trim());
  return !q || texts.some((t) => lower(t ?? "").includes(q));
}
