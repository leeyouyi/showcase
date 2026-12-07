export interface PageChangeEvent {
  skip: number;
  take: number;
}
interface GridPagerProps {
  skip: number;
  take: number;
  total: number;
  pageSizes?: number[];
  onPageChange: (e: PageChangeEvent) => void;
}

/** 分頁列：沿用 skip/take 的分頁事件格式，可直接對接後端分頁 API */
const GridPager = ({ skip, take, total, pageSizes = [10, 20, 50], onPageChange }: GridPagerProps) => {
  const totalPages = Math.max(1, Math.ceil(total / take));
  const page = Math.floor(skip / take);
  const go = (p: number) => onPageChange({ skip: Math.min(Math.max(0, p), totalPages - 1) * take, take });
  return (
    <div className="grid-pager">
      <div className="btn-group btn-group-sm">
        <button className="btn btn-light" disabled={page === 0} onClick={() => go(0)} aria-label="第一頁">
          <i className="bi bi-chevron-double-left" />
        </button>
        <button className="btn btn-light" disabled={page === 0} onClick={() => go(page - 1)} aria-label="上一頁">
          <i className="bi bi-chevron-left" />
        </button>
      </div>
      <span className="grid-pager-info">
        第
        <select className="form-select form-select-sm" value={page} onChange={(e) => go(Number(e.target.value))} aria-label="頁碼">
          {Array.from({ length: totalPages }, (_, i) => (
            <option key={i} value={i}>
              {i + 1}
            </option>
          ))}
        </select>
        / {totalPages} 頁，每頁
        <select className="form-select form-select-sm" value={take} onChange={(e) => onPageChange({ skip: 0, take: Number(e.target.value) })} aria-label="每頁筆數">
          {pageSizes.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        筆，共 {total} 筆
      </span>
      <div className="btn-group btn-group-sm">
        <button className="btn btn-light" disabled={page >= totalPages - 1} onClick={() => go(page + 1)} aria-label="下一頁">
          <i className="bi bi-chevron-right" />
        </button>
        <button className="btn btn-light" disabled={page >= totalPages - 1} onClick={() => go(totalPages - 1)} aria-label="最後一頁">
          <i className="bi bi-chevron-double-right" />
        </button>
      </div>
    </div>
  );
};
export default GridPager;
