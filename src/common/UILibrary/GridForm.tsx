import { CSSProperties, Fragment, ReactNode } from "react";
import { useRwd } from "./Rwd";

/** 標題加上紅色必填星號 */
export const requiredSign = (text = "", needMark = true) => (
  <>
    {needMark && <span className="text-danger me-1">*</span>}
    {text}
  </>
);

export interface ImGrid {
  /** 欄位標題；false 表示這格不顯示標題 */
  t?: ReactNode | false;
  child?: ReactNode;
  /** 輸入區占幾欄（PC 版） */
  colspan?: number;
  show?: boolean;
}
interface GridFormProps {
  mGrids: ImGrid[];
  /** PC 版欄寬，預設「標題 15% / 內容 35%」兩組 */
  gridCols?: string[];
  className?: string;
  titleStyle?: CSSProperties;
}

/**
 * 查詢條件、維護表單共用的「標題 + 輸入」格線
 * 用陣列描述欄位，PC 版多欄、手機版自動變單欄
 */
export const GridForm = ({ mGrids, gridCols = ["15%", "35%", "15%", "35%"], className = "", titleStyle }: GridFormProps) => {
  const device = useRwd();
  const cols = device === "PC" ? gridCols.join(" ") : "1fr";
  return (
    <div className={`grid-form ${className}`} style={{ gridTemplateColumns: cols }}>
      {mGrids
        .filter((g) => g.show !== false)
        .map((g, i) => (
          <Fragment key={i}>
            {g.t !== false && (
              <div className="grid-form-title" style={titleStyle}>
                {g.t}
              </div>
            )}
            {g.child !== undefined && (
              <div className="grid-form-input" style={device === "PC" && g.colspan ? { gridColumn: `span ${g.colspan}` } : undefined}>
                {g.child}
              </div>
            )}
          </Fragment>
        ))}
    </div>
  );
};
