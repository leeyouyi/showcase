import { Fragment, ReactNode, useMemo, useState } from "react";
import { formatDate, sortBy } from "@/common/CoreLibrary/utils";
import GridPager, { PageChangeEvent } from "./GridPager";

export interface GridColumn<T> {
  field?: keyof T & string;
  title: ReactNode;
  width?: number | string;
  align?: "left" | "center" | "right";
  /** 日期欄位的格式，例如 yyyy/MM/dd */
  format?: string;
  sortable?: boolean;
  cell?: (row: T, index: number) => ReactNode;
  /** 手機卡片版不顯示 */
  hideOnMobile?: boolean;
}
export interface SortDescriptor {
  field: string;
  dir: "asc" | "desc";
}
interface DataGridProps<T> {
  data: T[];
  columns: GridColumn<T>[];
  dataItemKey: keyof T & string;
  /** 伺服器端分頁：給 total 並處理 onPageChange / onSortChange；不給則在前端分頁排序 */
  total?: number;
  skip?: number;
  take?: number;
  pageable?: boolean;
  pageSizes?: number[];
  sort?: SortDescriptor[];
  onPageChange?: (e: PageChangeEvent) => void;
  onSortChange?: (sort: SortDescriptor[]) => void;
  selectable?: boolean;
  selectedKeys?: unknown[];
  onSelectionChange?: (keys: unknown[]) => void;
  /** 展開列內容 */
  detail?: (row: T) => ReactNode;
  rowClassName?: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyText?: string;
  className?: string;
}

/**
 * 資料表格：取代原系統使用的商業表格元件
 * 支援排序、分頁（前端或後端）、勾選、展開明細；手機版自動改成卡片排版
 */
function DataGrid<T>(props: DataGridProps<T>) {
  const {
    data,
    columns,
    dataItemKey,
    pageable = true,
    pageSizes = [10, 20, 50],
    selectable,
    selectedKeys = [],
    onSelectionChange,
    detail,
    rowClassName,
    onRowClick,
    emptyText = "無相關資料",
    className = "",
  } = props;
  const server = props.total !== undefined;
  const [local, setLocal] = useState({ skip: 0, take: props.take ?? pageSizes[0], sort: [] as SortDescriptor[] });
  const [expanded, setExpanded] = useState<unknown[]>([]);
  const skip = server ? props.skip ?? 0 : local.skip;
  const take = server ? props.take ?? pageSizes[0] : local.take;
  const serverSort = props.sort;
  const sort = useMemo(() => (server ? serverSort : local.sort) ?? [], [server, serverSort, local.sort]);

  const view = useMemo(() => {
    if (server) return data;
    const sorted = sort[0] ? sortBy(data, sort[0].field, sort[0].dir) : data;
    return pageable ? sorted.slice(local.skip, local.skip + local.take) : sorted;
  }, [server, data, sort, pageable, local.skip, local.take]);
  const total = server ? props.total! : data.length;

  const toggleSort = (field: string) => {
    const cur = sort[0];
    const next: SortDescriptor[] = cur?.field !== field ? [{ field, dir: "asc" }] : cur.dir === "asc" ? [{ field, dir: "desc" }] : [];
    if (server) props.onSortChange?.(next);
    else setLocal((s) => ({ ...s, sort: next, skip: 0 }));
  };
  const pageChange = (e: PageChangeEvent) => (server ? props.onPageChange?.(e) : setLocal((s) => ({ ...s, ...e })));

  const keyOf = (row: T) => row[dataItemKey] as unknown;
  const allChecked = view.length > 0 && view.every((r) => selectedKeys.includes(keyOf(r)));
  const someChecked = view.some((r) => selectedKeys.includes(keyOf(r)));
  const toggleAll = () => {
    const keys = view.map(keyOf);
    onSelectionChange?.(allChecked ? selectedKeys.filter((k) => !keys.includes(k)) : [...new Set([...selectedKeys, ...keys])]);
  };
  const toggleRow = (k: unknown) => onSelectionChange?.(selectedKeys.includes(k) ? selectedKeys.filter((x) => x !== k) : [...selectedKeys, k]);

  const render = (c: GridColumn<T>, row: T, i: number): ReactNode => {
    if (c.cell) return c.cell(row, i);
    if (!c.field) return null;
    const v = row[c.field] as unknown;
    if (v instanceof Date) return formatDate(v, c.format ?? "yyyy/MM/dd");
    if (typeof v === "boolean") return v ? <i className="bi bi-check-lg text-success" /> : "";
    return v as ReactNode;
  };
  const colCount = columns.length + (selectable ? 1 : 0) + (detail ? 1 : 0);

  return (
    <div className={`data-grid ${className}`}>
      <div className="data-grid-scroll">
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              {detail && <th style={{ width: 40 }} />}
              {selectable && (
                <th style={{ width: 44 }} className="text-center">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    aria-label="全選"
                    checked={allChecked}
                    ref={(el) => el && (el.indeterminate = !allChecked && someChecked)}
                    onChange={toggleAll}
                  />
                </th>
              )}
              {columns.map((c, i) => {
                const sortable = c.sortable !== false && !!c.field;
                const s = c.field && sort[0]?.field === c.field ? sort[0].dir : null;
                return (
                  <th key={i} style={{ width: c.width, textAlign: c.align }} className={sortable ? "sortable" : ""} onClick={sortable ? () => toggleSort(c.field!) : undefined} aria-sort={s === "asc" ? "ascending" : s === "desc" ? "descending" : undefined}>
                    {c.title}
                    {sortable && <i className={`bi ms-1 sort-icon ${s === "asc" ? "bi-sort-up" : s === "desc" ? "bi-sort-down" : "bi-arrow-down-up"}`} />}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {view.length === 0 && (
              <tr className="empty-row">
                <td colSpan={colCount} className="text-center text-muted py-4">
                  <i className="bi bi-inbox me-2" />
                  {emptyText}
                </td>
              </tr>
            )}
            {view.map((row, i) => {
              const k = keyOf(row);
              const open = expanded.includes(k);
              return (
                <Fragment key={String(k)}>
                  <tr className={`${rowClassName?.(row) ?? ""} ${selectedKeys.includes(k) ? "table-active" : ""} ${onRowClick ? "clickable" : ""}`} onClick={onRowClick ? () => onRowClick(row) : undefined}>
                    {detail && (
                      <td className="text-center" data-label="">
                        <button
                          className="btn btn-sm btn-link p-0"
                          aria-label={open ? "收合" : "展開"}
                          aria-expanded={open}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpanded((x) => (open ? x.filter((y) => y !== k) : [...x, k]));
                          }}
                        >
                          <i className={`bi ${open ? "bi-chevron-down" : "bi-chevron-right"}`} />
                        </button>
                      </td>
                    )}
                    {selectable && (
                      <td className="text-center" data-label="">
                        <input type="checkbox" className="form-check-input" aria-label="勾選" checked={selectedKeys.includes(k)} onChange={() => toggleRow(k)} onClick={(e) => e.stopPropagation()} />
                      </td>
                    )}
                    {columns.map((c, ci) => (
                      <td key={ci} style={{ textAlign: c.align }} data-label={typeof c.title === "string" ? c.title : ""} className={c.hideOnMobile ? "hide-mobile" : ""}>
                        {render(c, row, skip + i)}
                      </td>
                    ))}
                  </tr>
                  {detail && open && (
                    <tr className="detail-row">
                      <td colSpan={colCount}>{detail(row)}</td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {pageable && total > 0 && <GridPager skip={skip} take={take} total={total} pageSizes={pageSizes} onPageChange={pageChange} />}
    </div>
  );
}
export default DataGrid;
