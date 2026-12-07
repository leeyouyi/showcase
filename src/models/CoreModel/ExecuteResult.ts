/** 後端統一回傳格式：寫入類 API 一律回傳 ExecuteResult */
export class ExecuteResult<T = unknown> {
  Success = false;
  Message = "";
  Code = "";
  Data: T | null = null;
  DataList: unknown[] = [];
  onClose?: () => void;
}

/** 分頁查詢回傳格式 */
export interface PageResult<T> {
  Total: number;
  Data: T[];
}

/** 分頁查詢參數（skip/take 與原本 Grid 分頁事件一致） */
export interface PageQuery<F = Record<string, unknown>> {
  skip: number;
  take: number;
  sort?: { field: string; dir: "asc" | "desc" }[];
  filter?: F;
}
