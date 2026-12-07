/** 日期格式化：支援 yyyy、MM、dd、HH、mm、ss */
export const formatDate = (value: Date | string | null | undefined, format = "yyyy/MM/dd"): string => {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return format
    .replace("yyyy", String(d.getFullYear()))
    .replace("MM", pad(d.getMonth() + 1))
    .replace("dd", pad(d.getDate()))
    .replace("HH", pad(d.getHours()))
    .replace("mm", pad(d.getMinutes()))
    .replace("ss", pad(d.getSeconds()));
};

/** 把 yyyy-MM-dd 或 ISO 字串轉成本地時間的 Date */
export const parseDate = (value: string): Date => {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2}))?/);
  if (!m) return new Date(value);
  const [, y, mo, d, h = "0", mi = "0", s = "0"] = m;
  return new Date(+y, +mo - 1, +d, +h, +mi, +s);
};

export const addDays = (date: Date, days: number): Date => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

/** 取得該週週一 */
export const startOfWeek = (date: Date): Date => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (d.getDay() + 6) % 7;
  return addDays(d, -day);
};

export const weekdayText = ["日", "一", "二", "三", "四", "五", "六"];

/** 數字千分位 */
export const toThousands = (n: number): string => n.toLocaleString("zh-TW");

/** 依欄位排序（DataGrid 用） */
export const sortBy = <T,>(rows: T[], field: keyof T | string, dir: "asc" | "desc"): T[] => {
  const k = field as keyof T;
  return [...rows].sort((a, b) => {
    const x = a[k] as unknown;
    const y = b[k] as unknown;
    const r =
      x instanceof Date && y instanceof Date
        ? x.getTime() - y.getTime()
        : typeof x === "number" && typeof y === "number"
          ? x - y
          : String(x ?? "").localeCompare(String(y ?? ""), "zh-Hant");
    return dir === "asc" ? r : -r;
  });
};
