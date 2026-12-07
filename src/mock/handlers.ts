/**
 * Mock API 路由表：on(method, path, handler)
 * - 路徑可含 :param；具體路徑要註冊在 :param 路徑之前
 * - handler 丟 WarningError → 回傳 Success=false；丟 UnauthorizedError → HTTP 401
 */
import { AlertGroup, AlertItem, ToDoItem } from "@/models/WorkFlowModels";
import { ProjectItem, ProjectQueryFilter, WbsItem } from "@/models/ProjectModels";
import { PageQuery } from "@/models/CoreModel/ExecuteResult";
import { ReviewItem, TaskRecord, WeekRow } from "@/models/TaskModels";
import { sortBy, addDays, formatDate } from "@/common/CoreLibrary/utils";
import { ADMIN_SN, db, DEMO_USER_SN, menu, resetDb, userName, WbsRow, ProjectRow, SheetRow, TaskRow, FlowRow } from "./db";
import { day, diffDays, fail, isWorkday, iso, nextSN, ok, today, UnauthorizedError, WarningError, ymd } from "./utils";

export interface MockRequest {
  method: string;
  path: string;
  params: Record<string, string>;
  query: Record<string, string>;
  body: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  token: string | null;
}
type Handler = (req: MockRequest) => unknown;
interface Route {
  method: string;
  re: RegExp;
  keys: string[];
  handler: Handler;
  auth: boolean;
}
const routes: Route[] = [];
const on = (method: string, path: string, handler: Handler, auth = true) => {
  const keys: string[] = [];
  const re = new RegExp(
    "^" +
      path.replace(/:(\w+)/g, (_, k) => {
        keys.push(k);
        return "([^/]+)";
      }) +
      "/?$",
    "i"
  );
  routes.push({ method: method.toUpperCase(), re, keys, handler, auth });
};

export const findRoute = (method: string, path: string) => {
  for (const r of routes) {
    if (r.method !== method.toUpperCase()) continue;
    const m = path.match(r.re);
    if (m) return { route: r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return null;
};

/** 檢查 Access Token */
export const checkAuth = (token: string | null): void => {
  const s = db().session;
  if (!s || !token || token !== `Bearer ${s.token}`) throw new UnauthorizedError();
};

// ---------------- 共用計算 ----------------
/**
 * 工時明細只產生最近 8 週；更早期間視為「已匯入的歷史工時」：
 * 依工作項目在該期間的計畫工時 × 固定係數推算，讓儀表板的計畫與實際一致
 */
const historyStart = () => {
  const t = today();
  return addDays(t, -((t.getDay() + 6) % 7) - 56);
};
const historicalByMonth = (w: WbsRow): Record<string, number> => {
  const out: Record<string, number> = {};
  if (w.Is_Milestone || w.Parent_Work_SN === 0 || !w.Work_Hours) return out;
  const s = day(w.Estimate_Start_Date);
  const e = day(w.Estimate_End_Date);
  const h = historyStart();
  if (s >= h) return out;
  const total = Math.max(1, diffDays(e, s) + 1);
  const factor = 0.9 + (w.Work_SN % 5) * 0.05;
  for (let d = new Date(s); d <= e && d < h; d = addDays(d, 1)) {
    const k = formatDate(d, "yyyy/MM");
    out[k] = (out[k] ?? 0) + (w.Work_Hours / total) * factor;
  }
  return out;
};
const historicalHours = (w: WbsRow) => Math.round(Object.values(historicalByMonth(w)).reduce((a, b) => a + b, 0));

const me = () => db().users.find((u) => u.User_SN === DEMO_USER_SN)!;

const useHoursOfWork = (workSN: number) => {
  const w = db().wbs.find((x) => x.Work_SN === workSN);
  return (w ? historicalHours(w) : 0) + db().tasks.filter((t) => t.Work_SN === workSN && sheetOf(t)?.State !== "退回").reduce((a, t) => a + t.Work_Hour, 0);
};
const sheetOf = (t: TaskRow) => db().sheets.find((s) => s.Sheet_SN === t.Sheet_SN);

/** WBS 回傳前：補上負責人姓名、實際工時，並把子項目彙總到父項目 */
const wbsOf = (projectSN: number): WbsItem[] => {
  const rows = db().wbs.filter((w) => w.Project_SN === projectSN);
  const items = rows.map((w) => ({ ...w, Contact_User_Name: userName(w.Contact_User_SN), Use_Hours: useHoursOfWork(w.Work_SN) })) as unknown as (WbsItem & { Estimate_Start_Date: string; Estimate_End_Date: string })[];
  for (const parent of items.filter((w) => w.Parent_Work_SN === 0 && projectSN !== ADMIN_SN)) {
    const children = items.filter((c) => c.Parent_Work_SN === parent.Work_SN);
    if (!children.length) continue;
    const hours = children.reduce((a, c) => a + c.Work_Hours, 0);
    parent.Work_Hours = hours;
    parent.Use_Hours = children.reduce((a, c) => a + c.Use_Hours, 0);
    const weighted = children.filter((c) => !c.Is_Milestone);
    const wsum = weighted.reduce((a, c) => a + c.Work_Hours, 0);
    parent.Progress_PCT = wsum ? Math.round(weighted.reduce((a, c) => a + c.Progress_PCT * c.Work_Hours, 0) / wsum) : 0;
    const starts = children.map((c) => c.Estimate_Start_Date as unknown as string).sort();
    const ends = children.map((c) => c.Estimate_End_Date as unknown as string).sort();
    (parent as unknown as WbsRow).Estimate_Start_Date = starts[0];
    (parent as unknown as WbsRow).Estimate_End_Date = ends[ends.length - 1];
  }
  return items.sort((a, b) => compareWbsId(a.Work_ID, b.Work_ID));
};
export const compareWbsId = (a: string, b: string) => {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? -1) - (y[i] ?? -1);
    if (d) return d;
  }
  return 0;
};

/** 專案回傳前：補上 PM 姓名、預算工時、實際工時、整體進度 */
const projectOut = (p: ProjectRow): ProjectItem => {
  const leaves = db().wbs.filter((w) => w.Project_SN === p.Project_SN && w.Parent_Work_SN !== 0 && !w.Is_Milestone);
  const budget = leaves.reduce((a, w) => a + w.Work_Hours, 0);
  const progress =
    p.State === "已結案"
      ? 100
      : budget
        ? Math.round(leaves.reduce((a, w) => a + w.Progress_PCT * w.Work_Hours, 0) / budget)
        : p.State === "規劃中"
          ? 0
          : Math.min(100, Math.max(0, Math.round((diffDays(today(), day(p.Start_Date)) / Math.max(1, diffDays(day(p.End_Date), day(p.Start_Date)))) * 100)));
  const used =
    db().tasks.filter((t) => t.Project_SN === p.Project_SN).reduce((a, t) => a + t.Work_Hour, 0) +
    db().wbs.filter((w) => w.Project_SN === p.Project_SN).reduce((a, w) => a + historicalHours(w), 0);
  const otherBudget = Math.max(200, Math.round(diffDays(day(p.End_Date), day(p.Start_Date)) * 4.5));
  return {
    ...(p as unknown as ProjectItem),
    PM_User_Name: userName(p.PM_User_SN),
    Budget_Hours: budget || otherBudget,
    Use_Hours: used || Math.round(((budget || otherBudget) * progress) / 100),
    Progress_PCT: progress,
  };
};

const projectOf = (sn: number) => {
  const p = db().projects.find((x) => x.Project_SN === sn);
  if (!p) throw new WarningError("找不到專案資料");
  return p;
};

/** 只有 PM 或專案成員可以修改專案規劃 */
const assertCanEdit = (projectSN: number) => {
  const p = projectOf(projectSN);
  if (p.PM_User_SN !== DEMO_USER_SN) throw new WarningError("只有本專案的專案經理可以修改規劃內容");
  if (p.State === "已結案") throw new WarningError("已結案專案不可修改");
};

const taskOut = (t: TaskRow): TaskRecord => {
  const p = db().projects.find((x) => x.Project_SN === t.Project_SN);
  const w = db().wbs.find((x) => x.Work_SN === t.Work_SN);
  const s = sheetOf(t);
  return {
    ...(t as unknown as TaskRecord),
    User_Name: userName(t.User_SN),
    Project_Code: p?.Project_Code ?? "",
    Project_Name: p?.Project_Name ?? "",
    Work_Name: w ? `${p?.Project_SN === ADMIN_SN ? "" : w.Work_ID + " "}${w.Work_Name}` : "",
    State: s?.State ?? "草稿",
    Review_Note: s?.Review_Note ?? "",
  };
};

const reviewOut = (s: SheetRow): ReviewItem => {
  const details = db().tasks.filter((t) => t.Sheet_SN === s.Sheet_SN);
  const u = db().users.find((x) => x.User_SN === s.User_SN);
  return {
    Sheet_SN: s.Sheet_SN,
    User_SN: s.User_SN,
    User_Name: u?.User_Name ?? "",
    Dept_Name: u?.Dept_Name ?? "",
    Week_Start: s.Week_Start as unknown as Date,
    Total_Hours: details.reduce((a, t) => a + t.Work_Hour, 0),
    Submit_Date: s.Submit_Date as unknown as Date,
    State: s.State,
    Details: details.map(taskOut).sort((a, b) => String(a.Execute_Date).localeCompare(String(b.Execute_Date))),
  };
};

// ---------------- 登入 ----------------
const authData = () => {
  const u = me();
  return {
    User: { User_SN: u.User_SN, User_ID: u.User_ID, User_Name: u.User_Name, Title: u.Title, Email: u.Email },
    RoleList: [
      { Role_ID: "PM", Role_Name: "專案經理" },
      { Role_ID: "Reviewer", Role_Name: "工時審核者" },
    ],
    Organ: { Org_Name: "流明數位工作室", Dept: { Dept_SN: 1, Dept_Name: u.Dept_Name } },
    Token: db().session!.token,
    RefreshToken: "httponly-cookie",
    ExpSecs: 15 * 60,
  };
};

on(
  "POST",
  "/Auth/login",
  (req) => {
    const { Account, Password } = req.body ?? {};
    if (Account !== "demo" || Password !== "demo1234") throw new WarningError("帳號或密碼錯誤（Demo 帳號：demo / demo1234）");
    db().session = { token: Math.random().toString(36).slice(2), User_SN: DEMO_USER_SN };
    return ok("登入成功", authData());
  },
  false
);
// 模擬 HttpOnly Cookie：session 還在就換發新的 Access Token
on(
  "POST",
  "/Auth/refresh",
  () => {
    const s = db().session;
    if (!s) return fail("請重新登入", "ETR001");
    s.token = Math.random().toString(36).slice(2);
    return ok("", authData());
  },
  false
);
on(
  "POST",
  "/Auth/logout",
  () => {
    db().session = null;
    return ok("已登出");
  },
  false
);

on("POST", "/Demo/Reset", () => {
  resetDb();
  return ok("Demo 資料已重置");
});
on("GET", "/UI/GetMenu", () => menu);

// ---------------- 待辦 ----------------
const flowOut = (f: FlowRow): ToDoItem => ({
  Flow_SN: f.Flow_SN,
  Flow_Kind: f.Flow_Kind,
  Flow_No: f.Flow_No,
  Node_Name: f.Node_Name,
  Subject: f.Subject,
  Project_SN: f.Project_SN,
  Project_Name: db().projects.find((p) => p.Project_SN === f.Project_SN)?.Project_Name ?? "",
  Apply_User_Name: userName(f.Apply_User_SN),
  Apply_Date: f.Apply_Date as unknown as Date,
  ToDo_User_Name: userName(f.ToDo_User_SN),
  Wait_Days: diffDays(today(), day(f.Apply_Date)),
});
/** 待審核的週工時單也會出現在待辦（Flow_SN 加上 100000 區分） */
const SHEET_FLOW = 100000;

on("GET", "/WorkFlow/GetToDoList", () => {
  const flows = db().flows.filter((f) => f.ToDo_User_SN === DEMO_USER_SN && f.State === "待處理").map(flowOut);
  const sheets = db()
    .sheets.filter((s) => s.State === "待審核")
    .map((s): ToDoItem => {
      const r = reviewOut(s);
      return {
        Flow_SN: SHEET_FLOW + s.Sheet_SN,
        Flow_Kind: "工時審核",
        Flow_No: `TS-${ymd(s.Week_Start).replace(/-/g, "")}-${String(s.User_SN).padStart(2, "0")}`,
        Node_Name: "主管審核",
        Subject: `${r.User_Name} ${formatDate(day(s.Week_Start), "MM/dd")} 週工時，共 ${r.Total_Hours} 小時`,
        Project_SN: 0,
        Project_Name: [...new Set(r.Details.map((d) => d.Project_Name))].slice(0, 2).join("、"),
        Apply_User_Name: r.User_Name,
        Apply_Date: s.Submit_Date as unknown as Date,
        ToDo_User_Name: me().User_Name,
        Wait_Days: diffDays(today(), day(s.Submit_Date)),
      };
    });
  return [...flows, ...sheets].sort((a, b) => b.Wait_Days - a.Wait_Days);
});
on("GET", "/WorkFlow/GetWaitingList", () =>
  db()
    .flows.filter((f) => f.Apply_User_SN === DEMO_USER_SN && f.State === "待處理")
    .map(flowOut)
);

const flowAction = (approve: boolean) => (req: MockRequest) => {
  const sn = Number(req.body?.Flow_SN);
  if (!approve && !String(req.body?.Note ?? "").trim()) throw new WarningError("退回時請填寫原因");
  if (sn > SHEET_FLOW) {
    const s = db().sheets.find((x) => x.Sheet_SN === sn - SHEET_FLOW);
    if (!s || s.State !== "待審核") throw new WarningError("此工時單已被處理");
    s.State = approve ? "已核准" : "退回";
    s.Review_Note = approve ? "" : req.body.Note;
    return ok(approve ? "已核准" : "已退回");
  }
  const f = db().flows.find((x) => x.Flow_SN === sn);
  if (!f || f.State !== "待處理") throw new WarningError("此表單已被處理");
  if (f.ToDo_User_SN !== DEMO_USER_SN) throw new WarningError("您不是目前的簽核人員");
  f.State = approve ? "已核准" : "已退回";
  if (approve && f.Flow_Kind === "專案成立") {
    const p = db().projects.find((x) => x.Project_SN === f.Project_SN);
    if (p && p.State === "規劃中") p.State = "執行中";
  }
  return ok(approve ? "已核准" : "已退回");
};
on("POST", "/WorkFlow/Approve", flowAction(true));
on("POST", "/WorkFlow/Reject", flowAction(false));

/** 追蹤監控：自己擔任 PM 的專案中，逾期或 10 日內到期的里程碑、問題單、需求單 */
on("GET", "/WorkFlow/GetProjectAlertList", () => {
  const T = today();
  const own = db().projects.filter((p) => p.PM_User_SN === DEMO_USER_SN && p.State !== "已結案");
  const ownSN = new Set(own.map((p) => p.Project_SN));
  type Raw = Omit<AlertItem, "Date_Msg"> & { type: AlertGroup["Alert_Type"] };
  const raw: Raw[] = [];
  const pOf = (sn: number) => own.find((p) => p.Project_SN === sn)!;
  db()
    .wbs.filter((w) => ownSN.has(w.Project_SN) && (w.Is_Milestone || w.Parent_Work_SN !== 0) && w.Progress_PCT < 100)
    .forEach((w) =>
      raw.push({
        type: "里程碑",
        Alert_SN: w.Work_SN,
        Project_SN: w.Project_SN,
        Project_Code: pOf(w.Project_SN).Project_Code,
        Project_Name: pOf(w.Project_SN).Project_Name,
        Title: `${w.Work_ID} ${w.Work_Name}${w.Is_Milestone ? "（里程碑）" : `（進度 ${w.Progress_PCT}%）`}`,
        Owner_User_Name: userName(w.Contact_User_SN),
        Due_Date: w.Estimate_End_Date as unknown as Date,
      })
    );
  db()
    .issues.filter((i) => ownSN.has(i.Project_SN) && !i.Closed)
    .forEach((i) =>
      raw.push({
        type: i.Issue_Type,
        Alert_SN: i.Issue_SN,
        Project_SN: i.Project_SN,
        Project_Code: pOf(i.Project_SN).Project_Code,
        Project_Name: pOf(i.Project_SN).Project_Name,
        Title: i.Title,
        Owner_User_Name: userName(i.Owner_User_SN),
        Due_Date: i.Due_Date as unknown as Date,
      })
    );
  const types: AlertGroup["Alert_Type"][] = ["里程碑", "問題單", "需求單"];
  return types.map((type): AlertGroup => {
    const bucket = (overdue: boolean) =>
      raw
        .filter((r) => r.type === type)
        .map((r) => ({ r, d: diffDays(day(r.Due_Date as unknown as string), T) }))
        .filter(({ d }) => (overdue ? d < 0 : d >= 0 && d <= 10))
        .sort((a, b) => a.d - b.d)
        .map(({ r, d }): AlertItem => {
          const rest: Omit<Raw, "type"> & { type?: string } = { ...r };
          delete rest.type;
          return { ...rest, Date_Msg: d < 0 ? `已逾期 ${-d} 天` : d === 0 ? "今天到期" : `剩餘 ${d} 天` };
        });
    const overdue = bucket(true);
    const soon = bucket(false);
    return {
      Alert_Type: type,
      Details: [
        { DataTimeState: "逾期", Count: overdue.length, Details: overdue },
        { DataTimeState: "近 10 日到期", Count: soon.length, Details: soon },
      ],
    };
  });
});

// ---------------- 專案 ----------------
on("POST", "/Project/GetOwnProjectList", () =>
  db()
    .projects.filter(
      (p) => p.Project_SN !== ADMIN_SN && (p.PM_User_SN === DEMO_USER_SN || db().members.some((m) => m.Project_SN === p.Project_SN && m.User_SN === DEMO_USER_SN))
    )
    .map(projectOut)
    .sort((a, b) => a.Project_SN - b.Project_SN)
);

on("POST", "/Project/Query", (req) => {
  const q = req.body as PageQuery<ProjectQueryFilter>;
  const f = q.filter ?? {};
  let rows = db()
    .projects.filter((p) => p.Project_SN !== ADMIN_SN)
    .map(projectOut);
  if (f.Keyword) {
    const k = f.Keyword.trim().toLowerCase();
    rows = rows.filter((p) => [p.Project_Code, p.Project_Name, p.Client_Name].some((v) => v.toLowerCase().includes(k)));
  }
  if (f.State) rows = rows.filter((p) => p.State === f.State);
  if (f.Service_Type) rows = rows.filter((p) => p.Service_Type === f.Service_Type);
  if (f.PM_User_SN) rows = rows.filter((p) => p.PM_User_SN === Number(f.PM_User_SN));
  if (f.Start_Date) rows = rows.filter((p) => ymd(p.End_Date as unknown as string) >= f.Start_Date!);
  if (f.End_Date) rows = rows.filter((p) => ymd(p.Start_Date as unknown as string) <= f.End_Date!);
  const s = q.sort?.[0];
  rows = s ? sortBy(rows, s.field, s.dir) : sortBy(rows, "Start_Date", "desc");
  return { Total: rows.length, Data: rows.slice(q.skip, q.skip + q.take) };
});

on("GET", "/Project/GetUserOptions", () =>
  db()
    .users.filter((u) => u.Role !== "Manager")
    .map((u) => ({ User_SN: u.User_SN, User_Name: u.User_Name, Dept_Name: u.Dept_Name }))
);
on("GET", "/Project/Get/:sn", (req) => projectOut(projectOf(Number(req.params.sn))));

on("GET", "/Project/GetDashboard/:sn", (req) => {
  const p = projectOut(projectOf(Number(req.params.sn)));
  const wbs = wbsOf(p.Project_SN);
  const leaves = wbs.filter((w) => w.Parent_Work_SN !== 0 && !w.Is_Milestone);
  const tasks = db().tasks.filter((t) => t.Project_SN === p.Project_SN);
  // 每月計畫工時：依各工作項目的期間平均分攤
  const months: string[] = [];
  const start = day(p.Start_Date as unknown as string);
  const end = day(p.End_Date as unknown as string);
  for (let d = new Date(start.getFullYear(), start.getMonth(), 1); d <= end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) months.push(formatDate(d, "yyyy/MM"));
  const plan: Record<string, number> = Object.fromEntries(months.map((m) => [m, 0]));
  for (const w of leaves) {
    const s = day(w.Estimate_Start_Date as unknown as string);
    const e = day(w.Estimate_End_Date as unknown as string);
    const days = Math.max(1, diffDays(e, s) + 1);
    for (let d = new Date(s); d <= e; d = addDays(d, 1)) {
      const k = formatDate(d, "yyyy/MM");
      if (k in plan) plan[k] += w.Work_Hours / days;
    }
  }
  const actual: Record<string, number> = {};
  const byMember: Record<string, number> = {};
  db()
    .wbs.filter((w) => w.Project_SN === p.Project_SN)
    .forEach((w) => {
      const hist = historicalByMonth(w);
      Object.entries(hist).forEach(([k, v]) => (actual[k] = (actual[k] ?? 0) + v));
      const sum = Object.values(hist).reduce((a, b) => a + b, 0);
      if (sum) byMember[userName(w.Contact_User_SN)] = (byMember[userName(w.Contact_User_SN)] ?? 0) + sum;
    });
  tasks.forEach((t) => {
    const k = formatDate(day(t.Execute_Date), "yyyy/MM");
    actual[k] = (actual[k] ?? 0) + t.Work_Hour;
  });
  const thisMonth = formatDate(today(), "yyyy/MM");
  tasks.forEach((t) => {
    const n = userName(t.User_SN);
    byMember[n] = (byMember[n] ?? 0) + t.Work_Hour;
  });
  const T = today();
  const phases = wbs.filter((w) => w.Parent_Work_SN === 0);
  const matrix: Record<string, number> = {};
  db()
    .risks.filter((r) => r.Project_SN === p.Project_SN && r.State !== "已關閉" && r.Risk_Type === "風險")
    .forEach((r) => {
      const k = `${r.Probability}-${r.Impact}`;
      matrix[k] = (matrix[k] ?? 0) + 1;
    });
  return {
    Project: p,
    HoursByMonth: months.map((m) => ({ Month: m, Plan: Math.round(plan[m]), Actual: m <= thisMonth ? Math.round(actual[m] ?? 0) : 0 })),
    HoursByMember: Object.entries(byMember)
      .map(([User_Name, Hours]) => ({ User_Name, Hours: Math.round(Hours) }))
      .sort((a, b) => b.Hours - a.Hours),
    PhaseProgress: phases.map((ph) => {
      const s = day(ph.Estimate_Start_Date as unknown as string);
      const e = day(ph.Estimate_End_Date as unknown as string);
      const planPct = T <= s ? 0 : T >= e ? 100 : Math.round((diffDays(T, s) / Math.max(1, diffDays(e, s))) * 100);
      return { Work_Name: ph.Work_Name, Progress_PCT: ph.Progress_PCT, Plan_PCT: planPct };
    }),
    RiskMatrix: Object.entries(matrix).map(([k, Count]) => {
      const [Probability, Impact] = k.split("-").map(Number);
      return { Probability, Impact, Count };
    }),
    Milestones: wbs.filter((w) => w.Is_Milestone).map((w) => ({ Work_Name: w.Work_Name, Date: w.Estimate_End_Date, Done: w.Progress_PCT >= 100 })),
  };
});

// ---------------- 專案規劃：成員 ----------------
on("GET", "/Plan/GetMembers/:sn", (req) =>
  db()
    .members.filter((m) => m.Project_SN === Number(req.params.sn))
    .map((m) => {
      const u = db().users.find((x) => x.User_SN === m.User_SN);
      return { ...m, User_Name: u?.User_Name ?? "", Dept_Name: u?.Dept_Name ?? "" };
    })
);
on("POST", "/Plan/SaveMember", (req) => {
  const b = req.body;
  assertCanEdit(Number(b.Project_SN));
  if (!b.User_SN) throw new WarningError("請選擇成員");
  if (!(b.Allocation_PCT >= 1 && b.Allocation_PCT <= 100)) throw new WarningError("投入比例需介於 1% 到 100%");
  const list = db().members;
  const dup = list.find((m) => m.Project_SN === Number(b.Project_SN) && m.User_SN === Number(b.User_SN) && m.Member_SN !== Number(b.Member_SN));
  if (dup) throw new WarningError(`${userName(Number(b.User_SN))} 已經是專案成員`);
  const row = {
    Member_SN: b.Member_SN || nextSN(list as never, "Member_SN"),
    Project_SN: Number(b.Project_SN),
    User_SN: Number(b.User_SN),
    Member_Type: b.Member_Type,
    Role_Name: b.Role_Name,
    Allocation_PCT: Number(b.Allocation_PCT),
    Join_Date: b.Join_Date ? iso(day(String(b.Join_Date))) : iso(today()),
    Is_Valid: b.Is_Valid !== false,
  };
  const idx = list.findIndex((m) => m.Member_SN === row.Member_SN);
  if (idx >= 0) list[idx] = row;
  else list.push(row);
  return ok();
});
on("DELETE", "/Plan/DeleteMember/:sn", (req) => {
  const list = db().members;
  const m = list.find((x) => x.Member_SN === Number(req.params.sn));
  if (!m) throw new WarningError("找不到成員資料");
  assertCanEdit(m.Project_SN);
  if (db().projects.find((p) => p.Project_SN === m.Project_SN)?.PM_User_SN === m.User_SN) throw new WarningError("不可移除專案經理");
  list.splice(list.indexOf(m), 1);
  return ok("已刪除");
});

// ---------------- 專案規劃：WBS ----------------
on("GET", "/Plan/GetWbs/:sn", (req) => wbsOf(Number(req.params.sn)));
on("POST", "/Plan/SaveWbs", (req) => {
  const b = req.body;
  assertCanEdit(Number(b.Project_SN));
  const list = db().wbs;
  if (!String(b.Work_Name ?? "").trim()) throw new WarningError("請輸入工作名稱");
  const s = ymd(String(b.Estimate_Start_Date));
  const e = ymd(String(b.Estimate_End_Date));
  if (e < s) throw new WarningError("預計完成日不可早於預計開始日");
  const parentSN = Number(b.Parent_Work_SN) || 0;
  let workId = b.Work_ID as string;
  if (!b.Work_SN) {
    // 新增：自動編號，例如父項目 3 底下已有 3.1~3.3，新項目就是 3.4
    const siblings = list.filter((w) => w.Project_SN === Number(b.Project_SN) && w.Parent_Work_SN === parentSN);
    const parent = list.find((w) => w.Work_SN === parentSN);
    const max = siblings.reduce((m, w) => Math.max(m, Number(w.Work_ID.split(".").pop())), 0);
    workId = parent ? `${parent.Work_ID}.${max + 1}` : String(max + 1);
  }
  const row: WbsRow = {
    Work_SN: b.Work_SN || nextSN(list as never, "Work_SN"),
    Project_SN: Number(b.Project_SN),
    Parent_Work_SN: parentSN,
    Work_ID: workId,
    Work_Name: String(b.Work_Name).trim(),
    Contact_User_SN: Number(b.Contact_User_SN),
    Estimate_Start_Date: iso(day(s)),
    Estimate_End_Date: iso(day(b.Is_Milestone ? s : e)),
    Work_Hours: b.Is_Milestone ? 0 : Number(b.Work_Hours) || 0,
    Progress_PCT: Number(b.Progress_PCT) || 0,
    Is_Milestone: !!b.Is_Milestone,
    Description: b.Description ?? "",
  };
  const idx = list.findIndex((w) => w.Work_SN === row.Work_SN);
  if (idx >= 0) list[idx] = row;
  else list.push(row);
  return ok(`已存檔（${row.Work_ID} ${row.Work_Name}）`);
});
on("DELETE", "/Plan/DeleteWbs/:sn", (req) => {
  const list = db().wbs;
  const w = list.find((x) => x.Work_SN === Number(req.params.sn));
  if (!w) throw new WarningError("找不到工作項目");
  assertCanEdit(w.Project_SN);
  if (list.some((x) => x.Parent_Work_SN === w.Work_SN)) throw new WarningError("請先刪除底下的子項目");
  if (db().tasks.some((t) => t.Work_SN === w.Work_SN)) throw new WarningError("已有工時記錄的工作項目不可刪除");
  list.splice(list.indexOf(w), 1);
  return ok("已刪除");
});
on("POST", "/Plan/UpdateProgress", (req) => {
  const items = req.body as { Work_SN: number; Progress_PCT: number }[];
  if (!items?.length) throw new WarningError("沒有需要更新的項目");
  const first = db().wbs.find((w) => w.Work_SN === items[0].Work_SN);
  if (!first) throw new WarningError("找不到工作項目");
  assertCanEdit(first.Project_SN);
  for (const it of items) {
    if (!(it.Progress_PCT >= 0 && it.Progress_PCT <= 100)) throw new WarningError("進度需介於 0 到 100");
    const w = db().wbs.find((x) => x.Work_SN === it.Work_SN);
    if (w) w.Progress_PCT = Math.round(it.Progress_PCT);
  }
  return ok(`已更新 ${items.length} 個工作項目的進度`);
});

// ---------------- 專案規劃：風險 ----------------
on("GET", "/Plan/GetRisks/:sn", (req) => db().risks.filter((r) => r.Project_SN === Number(req.params.sn)));
on("POST", "/Plan/SaveRisk", (req) => {
  const b = req.body;
  assertCanEdit(Number(b.Project_SN));
  if (!String(b.Title ?? "").trim()) throw new WarningError("請輸入標題");
  const list = db().risks;
  const row = {
    Risk_SN: b.Risk_SN || nextSN(list as never, "Risk_SN"),
    Project_SN: Number(b.Project_SN),
    Risk_Type: b.Risk_Type,
    Title: String(b.Title).trim(),
    Probability: Number(b.Probability),
    Impact: Number(b.Impact),
    Owner_User_Name: b.Owner_User_Name || me().User_Name,
    Response: b.Response ?? "",
    State: b.State ?? "監控中",
    Create_Date: b.Create_Date ? iso(day(String(b.Create_Date))) : iso(today()),
  };
  const idx = list.findIndex((r) => r.Risk_SN === row.Risk_SN);
  if (idx >= 0) list[idx] = row;
  else list.push(row);
  return ok();
});

// ---------------- 工時 ----------------
on("GET", "/Task/GetWorkOptions", () => {
  const mine = db().projects.filter(
    (p) => p.Project_SN === ADMIN_SN || (p.State === "執行中" && db().members.some((m) => m.Project_SN === p.Project_SN && m.User_SN === DEMO_USER_SN))
  );
  return mine.map((p) => ({
    Project_SN: p.Project_SN,
    Project_Code: p.Project_Code,
    Project_Name: p.Project_Name,
    Works: db()
      .wbs.filter((w) => w.Project_SN === p.Project_SN && !w.Is_Milestone && (p.Project_SN === ADMIN_SN || w.Parent_Work_SN !== 0))
      .sort((a, b) => compareWbsId(a.Work_ID, b.Work_ID))
      .map((w) => ({ Work_SN: w.Work_SN, Work_ID: w.Work_ID, Work_Name: w.Work_Name })),
  }));
});

const sheetFor = (weekStart: string) => db().sheets.find((s) => s.User_SN === DEMO_USER_SN && ymd(s.Week_Start) === weekStart);

on("GET", "/Task/GetWeekSheet", (req) => {
  const ws = req.query.weekStart;
  const sheet = sheetFor(ws);
  const rows: WeekRow[] = [];
  if (sheet) {
    for (const t of db().tasks.filter((x) => x.Sheet_SN === sheet.Sheet_SN)) {
      let row = rows.find((r) => r.Work_SN === t.Work_SN);
      if (!row) {
        row = { Project_SN: t.Project_SN, Work_SN: t.Work_SN, Hours: [0, 0, 0, 0, 0, 0, 0], Description: t.Description };
        rows.push(row);
      }
      const idx = diffDays(day(t.Execute_Date), day(ws));
      if (idx >= 0 && idx < 7) row.Hours[idx] += t.Work_Hour;
    }
  }
  return { Week_Start: iso(day(ws)), State: sheet?.State ?? "未填報", Rows: rows, Review_Note: sheet?.Review_Note ?? "" };
});

on("POST", "/Task/SaveWeekSheet", (req) => {
  const b = req.body as { Week_Start: string; Rows: WeekRow[]; Submit: boolean };
  const ws = ymd(String(b.Week_Start));
  const weekStartDate = day(ws);
  if (weekStartDate > today()) throw new WarningError("不可填報未來週的工時");
  let sheet = sheetFor(ws);
  if (sheet && (sheet.State === "待審核" || sheet.State === "已核准")) throw new WarningError(`本週工時${sheet.State === "已核准" ? "已核准" : "審核中"}，不可修改`);
  const rows = (b.Rows ?? []).filter((r) => r.Work_SN && r.Hours.some((h) => Number(h) > 0));
  for (const r of rows) if (r.Hours.some((h) => Number(h) < 0 || Number(h) > 12)) throw new WarningError("單日單項工時需介於 0 到 12 小時");
  const daily = [0, 1, 2, 3, 4, 5, 6].map((i) => rows.reduce((a, r) => a + (Number(r.Hours[i]) || 0), 0));
  const overIdx = daily.findIndex((h) => h > 12);
  if (overIdx >= 0) throw new WarningError(`${formatDate(addDays(weekStartDate, overIdx), "MM/dd")} 合計 ${daily[overIdx]} 小時，單日不可超過 12 小時`);
  if (new Set(rows.map((r) => r.Work_SN)).size !== rows.length) throw new WarningError("同一個工作項目只能填一列");
  if (b.Submit) {
    const missing = [0, 1, 2, 3, 4]
      .map((i) => addDays(weekStartDate, i))
      .filter((d) => d < today() && isWorkday(d))
      .filter((d) => daily[diffDays(d, weekStartDate)] < 8);
    if (missing.length) throw new WarningError(`以下工作日未滿 8 小時：${missing.map((d) => formatDate(d, "MM/dd")).join("、")}`);
  }
  if (!sheet) {
    sheet = { Sheet_SN: nextSN(db().sheets as never, "Sheet_SN"), User_SN: DEMO_USER_SN, Week_Start: iso(weekStartDate), State: "草稿", Review_Note: "", Submit_Date: iso(today()) };
    db().sheets.push(sheet);
  }
  const sheetSN = sheet.Sheet_SN;
  db().tasks = db().tasks.filter((t) => t.Sheet_SN !== sheetSN);
  let taskSN = nextSN(db().tasks as never, "Task_SN");
  for (const r of rows)
    r.Hours.forEach((h, i) => {
      if (Number(h) > 0)
        db().tasks.push({
          Task_SN: taskSN++,
          Sheet_SN: sheetSN,
          User_SN: DEMO_USER_SN,
          Project_SN: Number(r.Project_SN),
          Work_SN: Number(r.Work_SN),
          Execute_Date: iso(addDays(weekStartDate, i)),
          Work_Hour: Number(h),
          Description: r.Description ?? "",
        });
    });
  sheet.State = b.Submit ? "待審核" : "草稿";
  sheet.Submit_Date = iso(new Date());
  if (b.Submit) sheet.Review_Note = "";
  return ok(b.Submit ? "已送出審核" : "已暫存");
});

on("GET", "/Task/GetReviewList", (req) => {
  const state = req.query.state || "待審核";
  return db()
    .sheets.filter((s) => s.User_SN !== DEMO_USER_SN && (state === "全部" || s.State === state))
    .sort((a, b) => b.Week_Start.localeCompare(a.Week_Start) || a.User_SN - b.User_SN)
    .slice(0, 80)
    .map(reviewOut);
});
on("POST", "/Task/Approve", (req) => {
  const sns: number[] = req.body?.Sheet_SNs ?? [];
  if (!sns.length) throw new WarningError("請勾選要核准的工時單");
  let n = 0;
  for (const sn of sns) {
    const s = db().sheets.find((x) => x.Sheet_SN === sn);
    if (s?.State === "待審核") {
      s.State = "已核准";
      n++;
    }
  }
  return ok(`已核准 ${n} 張工時單`);
});
on("POST", "/Task/Reject", (req) => {
  const s = db().sheets.find((x) => x.Sheet_SN === Number(req.body?.Sheet_SN));
  if (!s || s.State !== "待審核") throw new WarningError("此工時單已被處理");
  if (!String(req.body?.Note ?? "").trim()) throw new WarningError("退回時請填寫原因");
  s.State = "退回";
  s.Review_Note = req.body.Note;
  return ok("已退回");
});

on("GET", "/Task/GetOverview", (req) => {
  const month = req.query.month; // yyyy-MM
  const dim = req.query.dimension || "member";
  const userSN = Number(req.query.userSN) || 0;
  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const last = new Date(y, m, 0);
  let tasks = db().tasks.filter((t) => ymd(t.Execute_Date).startsWith(month));
  if (userSN) tasks = tasks.filter((t) => t.User_SN === userSN);
  const people = userSN ? 1 : new Set(db().sheets.map((s) => s.User_SN)).size;
  let workdays = 0;
  for (let d = new Date(first); d <= last && d < today(); d = addDays(d, 1)) if (isWorkday(d)) workdays++;
  const total = tasks.reduce((a, t) => a + t.Work_Hour, 0);
  const standard = workdays * 8 * people;
  const group: Record<string, number> = {};
  const phaseOf = (t: TaskRow) => {
    if (t.Project_SN === ADMIN_SN) return "內部行政";
    const w = db().wbs.find((x) => x.Work_SN === t.Work_SN);
    const parent = db().wbs.find((x) => x.Work_SN === w?.Parent_Work_SN);
    return parent?.Work_Name ?? w?.Work_Name ?? "其他";
  };
  for (const t of tasks) {
    const k = dim === "project" ? db().projects.find((p) => p.Project_SN === t.Project_SN)?.Project_Name ?? "" : dim === "type" ? phaseOf(t) : userName(t.User_SN);
    group[k] = (group[k] ?? 0) + t.Work_Hour;
  }
  const byDay: Record<string, number> = {};
  for (const t of tasks) {
    const k = formatDate(day(t.Execute_Date), "MM/dd");
    byDay[k] = (byDay[k] ?? 0) + t.Work_Hour;
  }
  return {
    Month: month,
    Total_Hours: total,
    Standard_Hours: standard,
    Fill_Rate: standard ? Math.round((total / standard) * 1000) / 10 : 0,
    ByDimension: Object.entries(group)
      .map(([Name, Hours]) => ({ Name, Hours }))
      .sort((a, b) => b.Hours - a.Hours),
    ByDay: Object.entries(byDay)
      .map(([Date, Hours]) => ({ Date, Hours }))
      .sort((a, b) => a.Date.localeCompare(b.Date)),
    Records: tasks
      .map(taskOut)
      .sort((a, b) => String(b.Execute_Date).localeCompare(String(a.Execute_Date)) || a.User_Name.localeCompare(b.User_Name, "zh-Hant")),
  };
});
