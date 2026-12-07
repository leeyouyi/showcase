import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { workflowApi } from "@/api/WorkFlowApi";
import { taskApi } from "@/api/TaskApi";
import { usePageTitle } from "@/common/CoreLibrary/Layouts/usePageTitle";
import { useProject } from "@/common/CoreLibrary/Layouts/ProjectContext";
import { AlertDialog, ConfirmDialog } from "@/common/CoreLibrary/BaseUI/Dialogs";
import { PromptDialog } from "@/common/CoreLibrary/BaseUI/Dialogs/PromptDialog";
import { formatDate, startOfWeek } from "@/common/CoreLibrary/utils";
import DataGrid, { GridColumn } from "@/common/UILibrary/DataGrid";
import { Empty, GridTabs, StatCard } from "@/common/UILibrary/Layout";
import { notifyTodoChanged } from "@/common/UILibrary/TopNav";
import { AlertGroup, ToDoItem } from "@/models/WorkFlowModels";
import { authUtil } from "@/common/CoreLibrary/Auth/authUtil";

type TabKey = "todo" | "wait" | "alert";
const kindIcon: Record<string, string> = {
  工時審核: "bi-clock-history",
  專案成立: "bi-flag",
  "WBS 變更": "bi-diagram-3",
  成員異動: "bi-people",
};

const Home = () => {
  usePageTitle("待辦事項");
  const navigate = useNavigate();
  const { projects, setProjectSN } = useProject();
  const [tab, setTab] = useState<TabKey>("todo");
  const [todo, setTodo] = useState<ToDoItem[]>([]);
  const [wait, setWait] = useState<ToDoItem[]>([]);
  const [alerts, setAlerts] = useState<AlertGroup[]>([]);
  const [weekHours, setWeekHours] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const [a, b, c, d] = await Promise.all([
      workflowApi.getToDoList(),
      workflowApi.getWaitingList(),
      workflowApi.getProjectAlertList(),
      taskApi.getWeekSheet(formatDate(startOfWeek(new Date()), "yyyy-MM-dd")),
    ]);
    setTodo(a.data);
    setWait(b.data);
    setAlerts(c.data);
    setWeekHours(d.data.Rows.reduce((s, r) => s + r.Hours.reduce((x, y) => x + y, 0), 0));
    setLoaded(true);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const overdue = useMemo(() => alerts.reduce((s, g) => s + g.Details[0].Count, 0), [alerts]);
  const alertTotal = useMemo(() => alerts.reduce((s, g) => s + g.Details.reduce((x, d) => x + d.Count, 0), 0), [alerts]);

  const afterAction = (res: Awaited<ReturnType<typeof workflowApi.approve>>["data"]) => {
    AlertDialog(res);
    if (res.Success) {
      load();
      notifyTodoChanged();
    }
  };
  const approve = (row: ToDoItem) =>
    ConfirmDialog({
      title: "確認核准",
      message: `確定核准「${row.Subject}」？`,
      confirmText: "核准",
      onConfirm: async () => afterAction((await workflowApi.approve({ Flow_SN: row.Flow_SN })).data),
    });
  const reject = async (row: ToDoItem) => {
    const note = await PromptDialog({ title: `退回：${row.Flow_No}`, label: "退回原因", placeholder: "例如：請補上客戶確認信", confirmText: "退回" });
    if (note) afterAction((await workflowApi.reject({ Flow_SN: row.Flow_SN, Note: note })).data);
  };

  const todoColumns: GridColumn<ToDoItem>[] = [
    {
      field: "Flow_Kind",
      title: "類型",
      width: 120,
      cell: (r) => (
        <span className="kind-tag">
          <i className={`bi ${kindIcon[r.Flow_Kind]}`} />
          {r.Flow_Kind}
        </span>
      ),
    },
    {
      field: "Subject",
      title: "主旨",
      cell: (r) => (
        <div>
          <div className="fw-semibold">{r.Subject}</div>
          <div className="text-muted small">
            {r.Flow_No}・{r.Project_Name}
          </div>
        </div>
      ),
    },
    { field: "Node_Name", title: "關卡", width: 120, hideOnMobile: true },
    { field: "Apply_User_Name", title: "申請人", width: 100 },
    { field: "Apply_Date", title: "申請日", width: 110 },
    {
      field: "Wait_Days",
      title: "已等待",
      width: 90,
      align: "center",
      cell: (r) => <span className={r.Wait_Days >= 3 ? "text-danger fw-semibold" : ""}>{r.Wait_Days} 天</span>,
    },
    {
      title: "處理",
      width: 190,
      align: "center",
      cell: (r) =>
        r.Flow_Kind === "工時審核" ? (
          <button className="btn btn-sm btn-outline-primary" onClick={() => navigate("/task/review")}>
            <i className="bi bi-box-arrow-up-right me-1" />
            前往審核
          </button>
        ) : (
          <div className="d-inline-flex gap-1">
            <button className="btn btn-sm btn-success" onClick={() => approve(r)}>
              <i className="bi bi-check-lg me-1" />
              核准
            </button>
            <button className="btn btn-sm btn-outline-danger" onClick={() => reject(r)}>
              退回
            </button>
          </div>
        ),
    },
  ];
  const waitColumns: GridColumn<ToDoItem>[] = [
    todoColumns[0],
    todoColumns[1],
    { field: "Node_Name", title: "目前關卡", width: 130 },
    { field: "ToDo_User_Name", title: "處理人", width: 100 },
    { field: "Apply_Date", title: "送出日", width: 110 },
    todoColumns[5],
  ];

  const goProject = (sn: number) => {
    setProjectSN(sn);
    navigate("/project/wbs-progress");
  };

  return (
    <>
      <section className="welcome">
        <div>
          <h2>
            {authUtil.authUser.User.User_Name}，{new Date().getHours() < 12 ? "早安" : new Date().getHours() < 18 ? "午安" : "晚安"}
          </h2>
          <p className="text-muted mb-0">今天是 {formatDate(new Date(), "yyyy/MM/dd")}，以下是需要你處理的事項。</p>
        </div>
        <div className="stat-row">
          <StatCard icon="bi-inbox" label="待我簽核" value={todo.length} tone="primary" />
          <StatCard icon="bi-exclamation-octagon" label="逾期項目" value={overdue} tone={overdue ? "danger" : "success"} />
          <StatCard icon="bi-folder2-open" label="參與中專案" value={projects.filter((p) => p.State === "執行中").length} tone="info" />
          <StatCard
            icon="bi-clock"
            label="本週已填工時"
            value={weekHours === null ? "—" : `${weekHours} h`}
            sub={
              <a href="#/task/fill" className="small">
                前往填報 <i className="bi bi-arrow-right" />
              </a>
            }
            tone="warning"
          />
        </div>
      </section>

      <GridTabs<TabKey>
        items={[
          { key: "todo", text: "待辦事項", count: todo.length, icon: "bi-inbox" },
          { key: "wait", text: "等待他人處理", count: wait.length, icon: "bi-hourglass-split" },
          { key: "alert", text: "追蹤監控", count: alertTotal, icon: "bi-binoculars" },
        ]}
        active={tab}
        onChange={setTab}
      >
        {tab === "todo" && <DataGrid data={todo} columns={todoColumns} dataItemKey="Flow_SN" emptyText={loaded ? "太好了，目前沒有待辦事項" : "讀取中…"} />}
        {tab === "wait" && <DataGrid data={wait} columns={waitColumns} dataItemKey="Flow_SN" emptyText="目前沒有等待他人處理的表單" />}
        {tab === "alert" && (
          <div className="alert-board">
            {alerts.map((g) => (
              <AlertCard key={g.Alert_Type} group={g} onProject={goProject} />
            ))}
            {!alerts.length && <Empty text="沒有需要追蹤的項目" />}
          </div>
        )}
      </GridTabs>
    </>
  );
};

const alertIcon: Record<string, string> = { 里程碑: "bi-flag", 問題單: "bi-bug", 需求單: "bi-lightbulb", 風險: "bi-shield-exclamation" };

const AlertCard = ({ group, onProject }: { group: AlertGroup; onProject: (sn: number) => void }) => {
  const [idx, setIdx] = useState(group.Details[0].Count ? 0 : 1);
  const d = group.Details[idx];
  return (
    <div className="alert-card">
      <div className="alert-card-head">
        <h3>
          <i className={`bi ${alertIcon[group.Alert_Type]}`} />
          {group.Alert_Type}
        </h3>
        <div className="btn-group btn-group-sm" role="group">
          {group.Details.map((x, i) => (
            <button key={x.DataTimeState} className={`btn ${i === idx ? (i === 0 ? "btn-danger" : "btn-warning") : "btn-outline-secondary"}`} onClick={() => setIdx(i)}>
              {x.DataTimeState} {x.Count}
            </button>
          ))}
        </div>
      </div>
      {d.Details.length === 0 ? (
        <p className="text-muted small mb-0 py-3 text-center">沒有{d.DataTimeState}的{group.Alert_Type}</p>
      ) : (
        <ul className="alert-list">
          {d.Details.map((a) => (
            <li key={a.Alert_SN}>
              <div className="flex-grow-1">
                <div className="fw-semibold">{a.Title}</div>
                <div className="small text-muted">
                  <button className="btn btn-link btn-sm p-0 align-baseline" onClick={() => onProject(a.Project_SN)}>
                    {a.Project_Code} {a.Project_Name}
                  </button>
                  ・負責人 {a.Owner_User_Name}・到期 {formatDate(a.Due_Date)}
                </div>
              </div>
              <span className={`date-msg ${idx === 0 ? "text-danger" : "text-warning-emphasis"}`}>{a.Date_Msg}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Home;
