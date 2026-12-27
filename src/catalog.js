export const palette = [
  "#0B3439",
  "#1C746A",
  "#B2DCC4",
  "#345B65",
  "#0E484A",
  "#E1C58D",
  "#36504C",
  "#29645D",
  "#D1AC69",
  "#A3CFC0",
  "#17363B",
  "#40716F",
  "#05333B",
  "#082D34",
  "#083A40",
  "#0B4145",
  "#142F36",
  "#196D65",
  "#235653",
  "#265D58",
  "#2B4656",
  "#2E4D5B",
  "#315460",
  "#334947",
  "#3A6365",
  "#3D6A6A",
  "#9DC1B6",
  "#A0C8BB",
  "#A9C7B5",
  "#ACCEBA",
  "#AFD5BF",
  "#CB9E5F",
  "#CEA564",
  "#D8B07E",
  "#DBB783",
  "#DEBE88",
];
export const clean = (s) =>
  String(s || "")
    .trim()
    .replace(/\s+/g, " ");
export const normalize = (s) =>
  clean(s)
    .toLowerCase()
    .normalize("NFC")
    .replace(/^د\.\s*/, "د. ")
    .replace(/[\u064b-\u065fـ]/g, "")
    .replace(/[إأآ]/g, "ا");
export function residents(names) {
  const seen = new Set();
  return names.map(clean).filter((n) => {
    const k = normalize(n);
    if (!n || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
export const authors = (l) => l.residents || [l.lecturer].filter(Boolean);
export const latest = (a, b) =>
  (b.presented || "").localeCompare(a.presented || "") ||
  (b.created || "").localeCompare(a.created || "");
export const matches = (l, q) =>
  normalize(q)
    .split(" ")
    .every((word) =>
      [l.titleAr, l.titleEn, ...authors(l)].some((x) =>
        normalize(x).includes(word),
      ),
    );
export function color(c) {
  const hex = c?.color;
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return palette[0];
  return hex;
}
export function ink(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#101716" : "#fff";
}
