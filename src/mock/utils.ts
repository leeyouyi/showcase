import { ExecuteResult } from "@/models/CoreModel/ExecuteResult";
import { formatDate, parseDate } from "@/common/CoreLibrary/utils";

/** 資料庫內日期一律存成 yyyy-MM-ddTHH:mm:ss 字串，回到前端時由 httpClient 的 handleDates 轉回 Date */
export type Stored<T> = { [K in keyof T]: T[K] extends Date ? string : T[K] };

export const ok = <T = unknown>(Message = "已存檔", Data: T | null = null): ExecuteResult<T> => ({
  Success: true,
  Message,
  Code: "",
  Data,
  DataList: [],
});

export const fail = (Message: string, Code = "EVALID"): ExecuteResult => ({
  Success: false,
  Message,
  Code,
  Data: null,
  DataList: [],
});

/** 業務驗證錯誤：handler 丟出後回傳 Success=false 的 ExecuteResult（HTTP 200） */
export class WarningError extends Error {}

/** 需要登入：handler 丟出後回傳 HTTP 401 */
export class UnauthorizedError extends Error {}

export const iso = (d: Date): string => formatDate(d, "yyyy-MM-ddTHH:mm:ss");
export const day = (s: string): Date => parseDate(s);
export const ymd = (d: Date | string): string => formatDate(typeof d === "string" ? parseDate(d) : d, "yyyy-MM-dd");

/** 以「今天」為基準的相對日期，讓 Demo 資料永遠看起來是最新的 */
export const today = (): Date => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};
export const rel = (days: number): string => {
  const d = today();
  d.setDate(d.getDate() + days);
  return iso(d);
};
export const diffDays = (a: Date, b: Date): number => Math.round((a.getTime() - b.getTime()) / 86400000);

/** 是否為工作日（週一到週五） */
export const isWorkday = (d: Date): boolean => d.getDay() !== 0 && d.getDay() !== 6;

/** 固定種子亂數：每次重置都產生同一份資料 */
export const seeded = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
};

export const nextSN = (rows: Record<string, unknown>[], key: string): number =>
  rows.reduce((max, r) => Math.max(max, Number(r[key]) || 0), 0) + 1;
