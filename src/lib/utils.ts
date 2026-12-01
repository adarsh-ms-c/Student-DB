export function formatPercent(value: number | undefined | null) {
  if (value === undefined || value === null || Number.isNaN(Number(value))) return "-";
  return `${Number(value).toFixed(2)}%`;
}

export function formatDate(value: string | undefined | null) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString();
}

export function gradeTone(grade: string) {
  switch (grade) {
    case "A+":
    case "A":
      return "bg-emerald-100 text-emerald-800";
    case "B+":
    case "B":
      return "bg-sky-100 text-sky-800";
    case "C":
      return "bg-amber-100 text-amber-800";
    case "D":
      return "bg-orange-100 text-orange-800";
    default:
      return "bg-rose-100 text-rose-800";
  }
}

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function normalizeClassName(value: string | undefined | null) {
  return String(value || "").trim();
}
