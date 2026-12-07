import { useCallback, useEffect, useState } from "react";
import { taskApi } from "@/api/TaskApi";
import { usePageTitle } from "@/common/CoreLibrary/Layouts/usePageTitle";
import { AlertDialog, ConfirmDialog } from "@/common/CoreLibrary/BaseUI/Dialogs";
import { PromptDialog } from "@/common/CoreLibrary/BaseUI/Dialogs/PromptDialog";
import { addDays, formatDate, weekdayText } from "@/common/CoreLibrary/utils";
import DataGrid, { GridColumn } from "@/common/UILibrary/DataGrid";
import { GridTable, StateBadge, TitleBar } from "@/common/UILibrary/Layout";
import { notifyTodoChanged } from "@/common/UILibrary/TopNav";
import { ReviewItem } from "@/models/TaskModels";
import { ExecuteResult } from "@/models/CoreModel/ExecuteResult";

const states = ["待審核", "退回", "已核准", "全部"] as const;

/** 展開列：把一週明細依日期分組 */
const ReviewDetail = ({ item }: { item: ReviewItem }) => {
  const byDay = Array.from({ length: 7 }, (_, i) => addDays(item.Week_Start, i)).map((d) => ({
    d,
    rows: item.Details.filter((t) => formatDate(t.Execute_Date) === formatDate(d)),
  }));
  return (
    <div className="review-detail">
      {byDay
        .filter((x) => x.rows.length)
        .map(({ d, rows }) => (
          <div key={+d} className="review-day">
            <div className="review-day-head">
              {formatDate(d, "MM/dd")}（{weekdayText[d.getDay()]}）
              <span className="ms-auto">{rows.reduce((s, r) => s + r.Work_Hour, 0)} h</span>
            </div>
            {rows.map((r) => (
              <div key={r.Task_SN} className="review-row">
                <span className="hours">{r.Work_Hour}h</span>
                <span className="text-truncate">
                  <strong>{r.Project_Code}</strong> {r.Work_Name}
                  <span className="text-muted">・{r.Description}</span>
                </span>
              </div>
            ))}
          </div>
        ))}
      {item.Details.length === 0 && <p className="text-muted mb-0">這週沒有明細。</p>}
    </div>
  );
};

const TaskReview = () => {
  usePageTitle("工時審核");
  const [state, setState] = useState<(typeof states)[number]>("待審核");
  const [list, setList] = useState<ReviewItem[]>([]);
  const [selected, setSelected] = useState<unknown[]>([]);

  const load = useCallback(async () => {
    const { data } = await taskApi.getReviewList(state);
    setList(data);
    setSelected([]);
  }, [state]);
  useEffect(() => {
    load();
  }, [load]);

  const done = (res: ExecuteResult) => {
    AlertDialog(res);
    if (res.Success) {
      load();
      notifyTodoChanged();
    }
  };
  const approve = (sns: number[]) =>
    ConfirmDialog({
      message: sns.length > 1 ? `確定核准勾選的 ${sns.length} 張工時單？` : "確定核准這張工時單？",
      confirmText: "核准",
      onConfirm: async () => done((await taskApi.approve(sns)).data),
    });
  const reject = async (item: ReviewItem) => {
    const note = await PromptDialog({ title: `退回 ${item.User_Name} 的工時`, label: "退回原因", placeholder: "例如：週三時數請拆分到對應專案", confirmText: "退回" });
    if (note) done((await taskApi.reject(item.Sheet_SN, note)).data);
  };

  const columns: GridColumn<ReviewItem>[] = [
    {
      field: "User_Name",
      title: "成員",
      cell: (r) => (
        <div className="d-flex align-items-center gap-2">
          <span className="avatar sm">{r.User_Name.slice(-2)}</span>
          <div>
            <div className="fw-semibold">{r.User_Name}</div>
            <div className="small text-muted">{r.Dept_Name}</div>
          </div>
        </div>
      ),
    },
    { field: "Week_Start", title: "週別", cell: (r) => `${formatDate(r.Week_Start)} – ${formatDate(addDays(r.Week_Start, 6), "MM/dd")}` },
    {
      field: "Total_Hours",
      title: "總工時",
      align: "center",
      cell: (r) => (
        <span className={r.Total_Hours < 40 ? "text-warning-emphasis fw-semibold" : r.Total_Hours > 40 ? "text-primary fw-semibold" : ""} title={r.Total_Hours < 40 ? "少於 40 小時" : r.Total_Hours > 40 ? "有加班" : ""}>
          {r.Total_Hours} h{r.Total_Hours !== 40 && <i className="bi bi-exclamation-circle ms-1" />}
        </span>
      ),
    },
    { field: "Submit_Date", title: "送出時間", format: "MM/dd HH:mm", hideOnMobile: true },
    { field: "State", title: "狀態", align: "center", cell: (r) => <StateBadge state={r.State} /> },
    {
      title: "處理",
      align: "center",
      width: 170,
      cell: (r) =>
        r.State === "待審核" ? (
          <div className="d-inline-flex gap-1">
            <button className="btn btn-sm btn-success" onClick={() => approve([r.Sheet_SN])}>
              核准
            </button>
            <button className="btn btn-sm btn-outline-danger" onClick={() => reject(r)}>
              退回
            </button>
          </div>
        ) : (
          <span className="small text-muted">{r.State === "退回" ? "待成員修正" : "—"}</span>
        ),
    },
  ];

  return (
    <>
      <div className="filter-pills" role="tablist">
        {states.map((s) => (
          <button key={s} role="tab" aria-selected={s === state} className={`btn btn-sm ${s === state ? "btn-primary" : "btn-outline-primary"}`} onClick={() => setState(s)}>
            {s}
          </button>
        ))}
      </div>
      <TitleBar iconName="bi-check2-square" text={`${state === "全部" ? "所有" : state}工時單（${list.length}）`}>
        {state === "待審核" && (
          <button className="btn btn-sm btn-success" disabled={!selected.length} onClick={() => approve(selected as number[])}>
            <i className="bi bi-check2-all me-1" />
            批次核准 {selected.length > 0 && `(${selected.length})`}
          </button>
        )}
      </TitleBar>
      <GridTable>
        <DataGrid
          data={list}
          columns={columns}
          dataItemKey="Sheet_SN"
          selectable={state === "待審核"}
          selectedKeys={selected}
          onSelectionChange={setSelected}
          detail={(r) => <ReviewDetail item={r} />}
          emptyText={state === "待審核" ? "沒有待審核的工時單" : "沒有資料"}
        />
      </GridTable>
      <p className="text-muted small">
        <i className="bi bi-lightbulb me-1" />
        點左側箭頭可展開每日明細；總工時不是 40 小時會標示提醒。
      </p>
    </>
  );
};
export default TaskReview;
