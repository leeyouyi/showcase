import { HTMLAttributes, ReactNode } from "react";

/** 表格外框（原 GridTable）：內凹卡片樣式，可水平捲動 */
export const GridTable = ({ children, className = "", ...other }: HTMLAttributes<HTMLDivElement>) => (
  <div className={`grid-table ${className}`} {...other}>
    {children}
  </div>
);

/** 置中按鈕區 */
export const BtnArea = ({ children, className = "", ...other }: HTMLAttributes<HTMLDivElement>) => (
  <div className={`btn-area ${className}`} {...other}>
    {children}
  </div>
);

interface TitleBarProps {
  iconName?: string;
  text: string;
  children?: ReactNode;
  className?: string;
}
/** 區塊標題：左側圖示 + 文字，右側放按鈕 */
export const TitleBar = ({ iconName, text, children, className = "" }: TitleBarProps) => (
  <div className={`title-bar ${className}`}>
    <h2 className="title-bar-text">
      {iconName && <i className={`bi ${iconName}`} />}
      <span>{text}</span>
    </h2>
    {children && <div className="title-bar-actions">{children}</div>}
  </div>
);

export interface TabItem<K extends string = string> {
  key: K;
  text: string;
  count?: number;
  icon?: string;
}
interface GridTabsProps<K extends string> {
  items: TabItem<K>[];
  active: K;
  onChange: (key: K) => void;
  children?: ReactNode;
  className?: string;
}
/** 分頁籤（含數量徽章），內容放在 children */
export function GridTabs<K extends string>({ items, active, onChange, children, className = "" }: GridTabsProps<K>) {
  return (
    <div className={`grid-tabs ${className}`}>
      <div className="grid-tabs-nav" role="tablist">
        {items.map((t) => (
          <button key={t.key} role="tab" aria-selected={t.key === active} className={`grid-tabs-item ${t.key === active ? "active" : ""}`} onClick={() => onChange(t.key)}>
            {t.icon && <i className={`bi ${t.icon}`} />}
            <span>{t.text}</span>
            {t.count !== undefined && <span className="badge">{t.count}</span>}
          </button>
        ))}
      </div>
      <div className="grid-tabs-body" role="tabpanel">
        {children}
      </div>
    </div>
  );
}

/** 進度條 */
export const Progress = ({ value, plan, size = "md" }: { value: number; plan?: number; size?: "sm" | "md" }) => {
  const behind = plan !== undefined && value < plan - 10;
  return (
    <div className={`progress-cell ${size}`} title={plan !== undefined ? `實際 ${value}% ／ 預計 ${plan}%` : `${value}%`}>
      <div className="progress" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <div className={`progress-bar ${value >= 100 ? "bg-success" : behind ? "bg-warning" : ""}`} style={{ width: `${value}%` }} />
        {plan !== undefined && <div className="progress-plan" style={{ left: `${plan}%` }} />}
      </div>
      <span className="progress-text">{value}%</span>
    </div>
  );
};

/** 數據卡 */
export const StatCard = ({ icon, label, value, sub, tone = "primary" }: { icon: string; label: string; value: ReactNode; sub?: ReactNode; tone?: "primary" | "success" | "warning" | "danger" | "info" }) => (
  <div className={`stat-card tone-${tone}`}>
    <div className="stat-card-icon">
      <i className={`bi ${icon}`} />
    </div>
    <div>
      <div className="stat-card-label">{label}</div>
      <div className="stat-card-value">{value}</div>
      {sub && <div className="stat-card-sub">{sub}</div>}
    </div>
  </div>
);

/** 狀態標籤 */
const stateTone: Record<string, string> = {
  執行中: "primary",
  規劃中: "info",
  暫停: "warning",
  已結案: "secondary",
  草稿: "secondary",
  未填報: "light",
  待審核: "warning",
  已核准: "success",
  退回: "danger",
  監控中: "info",
  處理中: "warning",
  已關閉: "secondary",
  風險: "danger",
  機會: "success",
};
export const StateBadge = ({ state }: { state: string }) => <span className={`state-badge tone-${stateTone[state] ?? "secondary"}`}>{state}</span>;

/** 空狀態 */
export const Empty = ({ text, icon = "bi-inbox" }: { text: string; icon?: string }) => (
  <div className="empty-state">
    <i className={`bi ${icon}`} />
    <p>{text}</p>
  </div>
);
