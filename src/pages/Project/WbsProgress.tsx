import { useCallback, useEffect, useMemo, useState } from "react";
import { Gantt, Task, ViewMode } from "gantt-task-react";
import "gantt-task-react/dist/index.css";
import { planApi } from "@/api/PlanApi";
import { authUtil } from "@/common/CoreLibrary/Auth/authUtil";
import { usePageTitle } from "@/common/CoreLibrary/Layouts/usePageTitle";
import { useProject } from "@/common/CoreLibrary/Layouts/ProjectContext";
import { AlertDialog, ConfirmDialog } from "@/common/CoreLibrary/BaseUI/Dialogs";
import { formatDate } from "@/common/CoreLibrary/utils";
import { BtnArea, Progress, TitleBar } from "@/common/UILibrary/Layout";
import { useRwd } from "@/common/UILibrary/Rwd";
import { WbsItem } from "@/models/ProjectModels";
import ProjectHeader, { canEdit } from "./components/ProjectHeader";
import NoProject from "./components/NoProject";
import { useWbsTree } from "./components/useWbsTree";

type View = "table" | "gantt";

/** 甘特圖左側清單：改成中文欄位與精簡日期 */
const GanttHeader = ({ headerHeight }: { headerHeight: number }) => (
  <div className="gantt-list-head" style={{ height: headerHeight }}>
    <div>工作項目</div>
    <div>期間</div>
  </div>
);
const GanttTable = ({ tasks, rowHeight, onExpanderClick }: { tasks: Task[]; rowHeight: number; onExpanderClick: (t: Task) => void }) => (
  <div className="gantt-list">
    {tasks.map((t) => (
      <div key={t.id} className={`gantt-list-row ${t.type === "project" ? "phase" : ""}`} style={{ height: rowHeight }}>
        <div className="gantt-list-name" title={t.name}>
          {t.type === "project" ? (
            <button className="btn btn-link btn-sm p-0" onClick={() => onExpanderClick(t)} aria-label="展開或收合">
              <i className={`bi ${t.hideChildren ? "bi-caret-right-fill" : "bi-caret-down-fill"}`} />
            </button>
          ) : (
            <span className="gantt-indent" />
          )}
          {t.type === "milestone" && <i className="bi bi-diamond-fill text-warning" />}
          <span className="text-truncate">{t.name}</span>
        </div>
        <div className="gantt-list-date">{t.type === "milestone" ? formatDate(t.start, "MM/dd") : `${formatDate(t.start, "MM/dd")}–${formatDate(t.end, "MM/dd")}`}</div>
      </div>
    ))}
  </div>
);
type Filter = "all" | "mine" | "overdue";

const WbsProgress = () => {
  usePageTitle("WBS 進度");
  const { project, reload: reloadProjects } = useProject();
  const device = useRwd();
  const [wbs, setWbs] = useState<WbsItem[]>([]);
  const [dirty, setDirty] = useState<Record<number, number>>({});
  const [view, setView] = useState<View>("table");
  const [filter, setFilter] = useState<Filter>("all");
  const [ganttMode, setGanttMode] = useState<ViewMode>(ViewMode.Week);
  const sn = project?.Project_SN ?? 0;
  const me = authUtil.authUser.User.User_SN;

  const load = useCallback(async () => {
    if (!sn) return;
    setWbs((await planApi.getWbs(sn)).data);
    setDirty({});
  }, [sn]);
  useEffect(() => {
    load();
  }, [load]);

  // 畫面上的進度 = 尚未存檔的修改 > 資料庫的值；父項目即時依子項目工時加權重算
  const merged = useMemo(() => {
    const items = wbs.map((w) => (w.Work_SN in dirty ? { ...w, Progress_PCT: dirty[w.Work_SN] } : w));
    return items.map((w) => {
      if (w.Parent_Work_SN !== 0) return w;
      const kids = items.filter((c) => c.Parent_Work_SN === w.Work_SN && !c.Is_Milestone);
      const h = kids.reduce((s, c) => s + c.Work_Hours, 0);
      return h ? { ...w, Progress_PCT: Math.round(kids.reduce((s, c) => s + c.Progress_PCT * c.Work_Hours, 0) / h) } : w;
    });
  }, [wbs, dirty]);
  const { nodes, visible, collapsed, toggle } = useWbsTree(merged);

  const rows = useMemo(() => {
    if (filter === "all") return visible;
    const match = (n: (typeof nodes)[number]) => (filter === "mine" ? n.Contact_User_SN === me : n.overdue);
    const keep = new Set<number>();
    nodes.filter((n) => n.Parent_Work_SN !== 0 && match(n)).forEach((n) => keep.add(n.Work_SN).add(n.Parent_Work_SN));
    return nodes.filter((n) => keep.has(n.Work_SN));
  }, [filter, visible, nodes, me]);

  if (!project) return <NoProject />;
  const editable = canEdit(project);
  const changed = Object.keys(dirty).length;
  const overdueCount = nodes.filter((n) => n.overdue && n.Parent_Work_SN !== 0).length;

  const setProgress = (sn: number, v: number) => {
    const orig = wbs.find((w) => w.Work_SN === sn)?.Progress_PCT;
    setDirty((d) => {
      const next = { ...d };
      if (v === orig) delete next[sn];
      else next[sn] = v;
      return next;
    });
  };
  const save = async () => {
    const { data } = await planApi.updateProgress(Object.entries(dirty).map(([k, v]) => ({ Work_SN: Number(k), Progress_PCT: v })));
    AlertDialog(data);
    if (data.Success) {
      await load();
      reloadProjects();
    }
  };
  const discard = () => ConfirmDialog({ message: `放棄 ${changed} 筆尚未存檔的進度修改？`, onConfirm: () => setDirty({}) });

  const tasks: Task[] = rows.map((n) => ({
    id: String(n.Work_SN),
    name: `${n.Work_ID} ${n.Work_Name}`,
    type: n.Is_Milestone ? "milestone" : n.Parent_Work_SN === 0 ? "project" : "task",
    start: n.Estimate_Start_Date,
    end: n.Is_Milestone ? n.Estimate_End_Date : new Date(+n.Estimate_End_Date + 86400000 - 1),
    progress: n.Progress_PCT,
    project: n.Parent_Work_SN ? String(n.Parent_Work_SN) : undefined,
    hideChildren: collapsed.includes(n.Work_SN),
    isDisabled: true,
    styles: n.overdue ? { progressColor: "#dc2626", backgroundColor: "#fca5a5", progressSelectedColor: "#b91c1c", backgroundSelectedColor: "#f87171" } : undefined,
  }));

  return (
    <>
      <ProjectHeader project={project} />
      <div className="toolbar">
        <div className="btn-group btn-group-sm" role="group" aria-label="檢視">
          <button className={`btn ${view === "table" ? "btn-primary" : "btn-outline-primary"}`} onClick={() => setView("table")}>
            <i className="bi bi-table me-1" />
            進度表
          </button>
          <button className={`btn ${view === "gantt" ? "btn-primary" : "btn-outline-primary"}`} onClick={() => setView("gantt")}>
            <i className="bi bi-bar-chart-steps me-1" />
            甘特圖
          </button>
        </div>
        <div className="btn-group btn-group-sm" role="group" aria-label="篩選">
          <button className={`btn ${filter === "all" ? "btn-secondary" : "btn-outline-secondary"}`} onClick={() => setFilter("all")}>
            全部
          </button>
          <button className={`btn ${filter === "mine" ? "btn-secondary" : "btn-outline-secondary"}`} onClick={() => setFilter("mine")}>
            我負責的
          </button>
          <button className={`btn ${filter === "overdue" ? "btn-danger" : "btn-outline-danger"}`} onClick={() => setFilter("overdue")}>
            逾期 {overdueCount}
          </button>
        </div>
        {view === "gantt" && (
          <div className="btn-group btn-group-sm ms-auto" role="group" aria-label="時間刻度">
            {[
              [ViewMode.Day, "日"],
              [ViewMode.Week, "週"],
              [ViewMode.Month, "月"],
            ].map(([m, t]) => (
              <button key={m} className={`btn ${ganttMode === m ? "btn-secondary" : "btn-outline-secondary"}`} onClick={() => setGanttMode(m as ViewMode)}>
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {view === "table" ? (
        <>
          <TitleBar iconName="bi-list-task" text="工作進度">
            {editable && <span className="small text-muted">拖動滑桿或輸入數字更新進度，最後按「儲存進度」</span>}
          </TitleBar>
          <div className="data-grid">
            <div className="data-grid-scroll">
              <table className="table wbs-table align-middle mb-0">
                <thead>
                  <tr>
                    <th style={{ minWidth: 260 }}>工作項目</th>
                    <th>負責人</th>
                    <th>預計完成</th>
                    <th className="text-end">工時（實際／預估）</th>
                    <th style={{ minWidth: 220 }}>進度（直線 = 應達進度）</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((n) => {
                    const leaf = n.Parent_Work_SN !== 0;
                    return (
                      <tr key={n.Work_SN} className={`depth-${n.depth} ${n.overdue ? "overdue" : ""} ${n.Work_SN in dirty ? "dirty" : ""}`}>
                        <td data-label="工作項目">
                          <div className="wbs-name" style={{ paddingLeft: n.depth * 22 }}>
                            {n.hasChildren && filter === "all" ? (
                              <button className="btn btn-sm btn-link p-0 wbs-toggle" onClick={() => toggle(n.Work_SN)} aria-label="展開或收合">
                                <i className={`bi ${collapsed.includes(n.Work_SN) ? "bi-caret-right-fill" : "bi-caret-down-fill"}`} />
                              </button>
                            ) : (
                              <span className="wbs-toggle" />
                            )}
                            {n.Is_Milestone && <i className="bi bi-diamond-fill text-warning" title="里程碑" />}
                            <span className="wbs-id">{n.Work_ID}</span>
                            <span className={leaf ? "" : "fw-semibold"}>{n.Work_Name}</span>
                            {n.overdue && <span className="state-badge tone-danger ms-1">逾期</span>}
                          </div>
                        </td>
                        <td data-label="負責人">{n.Contact_User_Name}</td>
                        <td data-label="預計完成" className={n.overdue ? "text-danger fw-semibold" : ""}>
                          {formatDate(n.Estimate_End_Date)}
                        </td>
                        <td data-label="工時" className="text-end">
                          {n.Is_Milestone ? "—" : (
                            <span className={n.Use_Hours > n.Work_Hours && n.Work_Hours > 0 ? "text-danger" : ""}>
                              {n.Use_Hours} / {n.Work_Hours} h
                            </span>
                          )}
                        </td>
                        <td data-label="進度">
                          {leaf && editable ? (
                            n.Is_Milestone ? (
                              <div className="form-check form-switch mb-0">
                                <input className="form-check-input" type="checkbox" id={`ms-${n.Work_SN}`} checked={n.Progress_PCT >= 100} onChange={(e) => setProgress(n.Work_SN, e.target.checked ? 100 : 0)} />
                                <label className="form-check-label small" htmlFor={`ms-${n.Work_SN}`}>
                                  {n.Progress_PCT >= 100 ? "已達成" : "未達成"}
                                </label>
                              </div>
                            ) : (
                              <div className="progress-edit">
                                <input type="range" className="form-range" min={0} max={100} step={5} value={n.Progress_PCT} onChange={(e) => setProgress(n.Work_SN, Number(e.target.value))} aria-label={`${n.Work_Name} 進度`} />
                                <input
                                  type="number"
                                  className="form-control form-control-sm"
                                  min={0}
                                  max={100}
                                  value={n.Progress_PCT}
                                  onChange={(e) => setProgress(n.Work_SN, Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                                  aria-label={`${n.Work_Name} 進度數值`}
                                />
                              </div>
                            )
                          ) : n.Is_Milestone ? (
                            n.Progress_PCT >= 100 ? <span className="text-success"><i className="bi bi-check-circle-fill me-1" />已達成</span> : <span className="text-muted">未達成</span>
                          ) : (
                            <Progress value={n.Progress_PCT} plan={n.planPct} size="sm" />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="gantt-wrap">
          {tasks.length ? (
            <Gantt
              tasks={tasks}
              viewMode={ganttMode}
              locale="zh-TW"
              listCellWidth={device === "PC" ? "260px" : ""}
              TaskListHeader={GanttHeader}
              TaskListTable={GanttTable}
              columnWidth={ganttMode === ViewMode.Month ? 120 : ganttMode === ViewMode.Week ? 90 : 46}
              rowHeight={38}
              barCornerRadius={4}
              todayColor="rgba(245, 158, 11, 0.15)"
              barProgressColor="#0f766e"
              barBackgroundColor="#99f6e4"
              projectProgressColor="#115e59"
              projectBackgroundColor="#5eead4"
              milestoneBackgroundColor="#f59e0b"
              onExpanderClick={(t) => toggle(Number(t.id))}
              viewDate={new Date(Date.now() - 28 * 86400000)}
              TooltipContent={({ task }) => (
                <div className="gantt-tooltip">
                  <strong>{task.name}</strong>
                  <div>
                    {formatDate(task.start)} – {formatDate(task.end)}
                  </div>
                  <div>進度 {task.progress}%</div>
                </div>
              )}
            />
          ) : (
            <p className="text-muted text-center py-5">沒有符合條件的工作項目</p>
          )}
        </div>
      )}

      {editable && changed > 0 && (
        <BtnArea className="sticky-actions">
          <span className="me-2 align-self-center">
            <i className="bi bi-pencil-square me-1" />
            已修改 {changed} 筆
          </span>
          <button className="btn btn-outline-secondary" onClick={discard}>
            放棄修改
          </button>
          <button className="btn btn-primary" onClick={save}>
            <i className="bi bi-save me-1" />
            儲存進度
          </button>
        </BtnArea>
      )}
    </>
  );
};
export default WbsProgress;
