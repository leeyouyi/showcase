import { useMemo, useState } from "react";
import { WbsItem } from "@/models/ProjectModels";

export interface WbsNode extends WbsItem {
  depth: number;
  hasChildren: boolean;
  /** 是否逾期：預計完成日已過但進度未滿 */
  overdue: boolean;
  /** 依時程「今天應該完成」的進度 */
  planPct: number;
}

/** 把扁平的 WBS 清單轉成可收合的樹狀列表 */
export const useWbsTree = (items: WbsItem[]) => {
  const [collapsed, setCollapsed] = useState<number[]>([]);
  const nodes = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return items.map((w): WbsNode => {
      const s = +w.Estimate_Start_Date;
      const e = +w.Estimate_End_Date;
      const planPct = +today <= s ? 0 : +today >= e ? 100 : Math.round(((+today - s) / Math.max(1, e - s)) * 100);
      return {
        ...w,
        depth: w.Work_ID.split(".").length - 1,
        hasChildren: items.some((c) => c.Parent_Work_SN === w.Work_SN),
        overdue: e < +today && w.Progress_PCT < 100,
        planPct,
      };
    });
  }, [items]);
  const visible = useMemo(() => {
    const hidden = new Set<number>();
    for (const n of nodes) if (collapsed.includes(n.Parent_Work_SN) || hidden.has(n.Parent_Work_SN)) hidden.add(n.Work_SN);
    return nodes.filter((n) => !hidden.has(n.Work_SN));
  }, [nodes, collapsed]);
  const toggle = (sn: number) => setCollapsed((c) => (c.includes(sn) ? c.filter((x) => x !== sn) : [...c, sn]));
  const expandAll = () => setCollapsed([]);
  const collapseAll = () => setCollapsed(nodes.filter((n) => n.hasChildren).map((n) => n.Work_SN));
  return { nodes, visible, collapsed, toggle, expandAll, collapseAll };
};

/** 工期（日曆天） */
export const durationDays = (w: WbsItem) => Math.round((+w.Estimate_End_Date - +w.Estimate_Start_Date) / 86400000) + 1;
