/**
 * 瀏覽器內的假資料庫（全部虛構）
 * - 首次載入時產生 seed，日期以「今天」為基準
 * - 寫入後存到 sessionStorage，重新整理不會消失；關閉分頁或按「重置 Demo 資料」即回到初始狀態
 */
import { MenuItem, SubMenuType } from "@/models/CoreModel/MenuModels";
import { MemberItem, ProjectItem, RiskItem, WbsItem } from "@/models/ProjectModels";
import { day, isWorkday, iso, rel, seeded, Stored, today } from "./utils";

// ---------------- 型別 ----------------
export interface UserRow {
  User_SN: number;
  User_ID: string;
  User_Name: string;
  Title: string;
  Dept_Name: string;
  Email: string;
  Role: "PM" | "Designer" | "FE" | "BE" | "QA" | "Architect" | "DevOps" | "Consultant" | "Manager";
}
export type ProjectRow = Omit<Stored<ProjectItem>, "Progress_PCT" | "Use_Hours" | "Budget_Hours" | "PM_User_Name">;
export type MemberRow = Omit<Stored<MemberItem>, "User_Name" | "Dept_Name">;
export type WbsRow = Omit<Stored<WbsItem>, "Contact_User_Name" | "Use_Hours">;
export type RiskRow = Stored<RiskItem>;
export interface IssueRow {
  Issue_SN: number;
  Project_SN: number;
  Issue_Type: "問題單" | "需求單";
  Title: string;
  Owner_User_SN: number;
  Due_Date: string;
  Closed: boolean;
}
export interface SheetRow {
  Sheet_SN: number;
  User_SN: number;
  Week_Start: string;
  State: "草稿" | "待審核" | "已核准" | "退回";
  Review_Note: string;
  Submit_Date: string;
}
export interface TaskRow {
  Task_SN: number;
  Sheet_SN: number;
  User_SN: number;
  Project_SN: number;
  Work_SN: number;
  Execute_Date: string;
  Work_Hour: number;
  Description: string;
}
export interface FlowRow {
  Flow_SN: number;
  Flow_Kind: "專案成立" | "WBS 變更" | "成員異動";
  Flow_No: string;
  Node_Name: string;
  Subject: string;
  Project_SN: number;
  Apply_User_SN: number;
  Apply_Date: string;
  ToDo_User_SN: number;
  State: "待處理" | "已核准" | "已退回";
}
export interface Db {
  version: number;
  seedDate: string;
  users: UserRow[];
  projects: ProjectRow[];
  members: MemberRow[];
  wbs: WbsRow[];
  risks: RiskRow[];
  issues: IssueRow[];
  sheets: SheetRow[];
  tasks: TaskRow[];
  flows: FlowRow[];
  session: { token: string; User_SN: number } | null;
}

// ---------------- 選單 ----------------
const leaf = (Text: string, Url: string, Icon: string): MenuItem => ({ Text, Url, Icon, SubMenu: { Type: SubMenuType.None, Items: [] } });
export const menu: MenuItem[] = [
  leaf("待辦事項", "/", "bi-inbox"),
  {
    Text: "工時作業",
    Url: "#task",
    Icon: "bi-clock-history",
    SubMenu: {
      Type: SubMenuType.List,
      Items: [
        leaf("工時填報", "/task/fill", "bi-pencil-square"),
        leaf("工時審核", "/task/review", "bi-check2-square"),
        leaf("工時統計", "/task/overview", "bi-bar-chart"),
      ],
    },
  },
  {
    Text: "專案管理",
    Url: "#project",
    Icon: "bi-kanban",
    SubMenu: {
      Type: SubMenuType.Group,
      Items: [
        {
          Text: "專案",
          Url: "#",
          SubMenu: {
            Type: SubMenuType.List,
            Items: [leaf("專案查詢", "/project/query", "bi-search"), leaf("專案儀表板", "/project/dashboard", "bi-speedometer2")],
          },
        },
        {
          Text: "規劃與執行",
          Url: "#",
          SubMenu: {
            Type: SubMenuType.List,
            Items: [leaf("專案規劃", "/project/planning", "bi-diagram-3"), leaf("WBS 進度", "/project/wbs-progress", "bi-bar-chart-steps")],
          },
        },
      ],
    },
  },
  {
    Text: "作品集說明",
    Url: "#showcase",
    Icon: "bi-stars",
    SubMenu: {
      Type: SubMenuType.List,
      Items: [leaf("共用元件展示", "/showcase/components", "bi-grid-1x2"), leaf("關於這個專案", "/showcase/about", "bi-info-circle")],
    },
  },
];

// ---------------- Seed ----------------
const DB_VERSION = 4;
const KEY = "lumen.mockdb";
export const DEMO_USER_SN = 1;

const users: UserRow[] = [
  { User_SN: 1, User_ID: "demo", User_Name: "林予安", Title: "資深專案經理", Dept_Name: "專案管理部", Email: "demo@lumen.example", Role: "PM" },
  { User_SN: 2, User_ID: "brian", User_Name: "陳柏宇", Title: "前端工程師", Dept_Name: "前端開發部", Email: "brian@lumen.example", Role: "FE" },
  { User_SN: 3, User_ID: "sihan", User_Name: "王思涵", Title: "UI/UX 設計師", Dept_Name: "產品設計部", Email: "sihan@lumen.example", Role: "Designer" },
  { User_SN: 4, User_ID: "jason", User_Name: "張家豪", Title: "後端工程師", Dept_Name: "後端開發部", Email: "jason@lumen.example", Role: "BE" },
  { User_SN: 5, User_ID: "chloe", User_Name: "李芷晴", Title: "測試工程師", Dept_Name: "品質保證部", Email: "chloe@lumen.example", Role: "QA" },
  { User_SN: 6, User_ID: "kevin", User_Name: "黃冠廷", Title: "後端工程師", Dept_Name: "後端開發部", Email: "kevin@lumen.example", Role: "BE" },
  { User_SN: 7, User_ID: "penny", User_Name: "吳品妤", Title: "前端工程師", Dept_Name: "前端開發部", Email: "penny@lumen.example", Role: "FE" },
  { User_SN: 8, User_ID: "ethan", User_Name: "周承恩", Title: "系統架構師", Dept_Name: "後端開發部", Email: "ethan@lumen.example", Role: "Architect" },
  { User_SN: 9, User_ID: "yaju", User_Name: "鄭雅筑", Title: "視覺設計師", Dept_Name: "產品設計部", Email: "yaju@lumen.example", Role: "Designer" },
  { User_SN: 10, User_ID: "howard", User_Name: "許書豪", Title: "DevOps 工程師", Dept_Name: "後端開發部", Email: "howard@lumen.example", Role: "DevOps" },
  { User_SN: 11, User_ID: "ivy", User_Name: "蔡宜蓁", Title: "專案經理", Dept_Name: "專案管理部", Email: "ivy@lumen.example", Role: "PM" },
  { User_SN: 12, User_ID: "ming", User_Name: "謝明哲", Title: "資安顧問", Dept_Name: "外部顧問", Email: "ming@partner.example", Role: "Consultant" },
  { User_SN: 13, User_ID: "victor", User_Name: "高振宇", Title: "營運長", Dept_Name: "經營管理部", Email: "victor@lumen.example", Role: "Manager" },
];

/** 主要專案（有完整 WBS、成員、工時）：[名稱, 客戶, 類型, PM, 開始(天), 結束(天), 狀態] */
const richProjects: [string, string, string, number, number, number, ProjectItem["State"]][] = [
  ["會員 App 改版", "晨光咖啡連鎖", "App 開發", 1, -120, 60, "執行中"],
  ["線上書店電商平台", "綠蔭書屋", "網站開發", 1, -70, 110, "執行中"],
  ["課程預約系統", "極光健身俱樂部", "系統整合", 1, -150, 20, "執行中"],
  ["產銷履歷平台", "青禾有機農場", "網站開發", 1, -90, 90, "執行中"],
  ["車隊調度儀表板", "海灣物流", "資料視覺化", 1, -10, 170, "規劃中"],
  ["訂房官網重建", "星野旅宿", "網站開發", 11, -260, -40, "已結案"],
  ["掛號與病歷系統", "銀杏動物醫院", "系統整合", 11, -200, 30, "暫停"],
  ["營運後台", "微風共享單車", "系統整合", 11, 5, 200, "規劃中"],
];
/** 其他專案（只出現在查詢清單） */
const otherProjects: [string, string, string, number, number, number, ProjectItem["State"]][] = [
  ["品牌形象官網", "藍鯨文創", "網站開發", 11, -330, -200, "已結案"],
  ["門市 POS 整合", "晨光咖啡連鎖", "系統整合", 11, -300, -120, "已結案"],
  ["會員點數中台", "綠蔭書屋", "系統整合", 1, -280, -150, "已結案"],
  ["線上課程平台", "極光健身俱樂部", "網站開發", 11, -60, 150, "執行中"],
  ["倉儲盤點 App", "海灣物流", "App 開發", 11, -45, 120, "執行中"],
  ["營養師諮詢預約", "青禾有機農場", "App 開發", 1, 20, 160, "規劃中"],
  ["客服聊天機器人", "星野旅宿", "AI 應用", 11, -30, 90, "執行中"],
  ["寵物健康紀錄 App", "銀杏動物醫院", "App 開發", 11, -365, -220, "已結案"],
  ["騎乘數據分析", "微風共享單車", "資料視覺化", 1, -100, 40, "執行中"],
  ["年度維運合約", "藍鯨文創", "維運服務", 11, -150, 215, "執行中"],
  ["電子報系統", "綠蔭書屋", "網站開發", 11, -240, -170, "已結案"],
  ["展演票務系統", "藍鯨文創", "系統整合", 11, -20, 180, "規劃中"],
];

/** WBS 範本：[編號, 名稱, 起始比例, 結束比例, 預估工時, 負責角色, 里程碑] */
const wbsTemplate: [string, string, number, number, number, UserRow["Role"], boolean][] = [
  ["1", "需求分析", 0, 0.15, 0, "PM", false],
  ["1.1", "需求訪談", 0, 0.08, 40, "PM", false],
  ["1.2", "需求規格書撰寫", 0.06, 0.14, 60, "PM", false],
  ["1.3", "需求確認", 0.15, 0.15, 0, "PM", true],
  ["2", "系統設計", 0.12, 0.32, 0, "Architect", false],
  ["2.1", "UI/UX 設計", 0.12, 0.28, 120, "Designer", false],
  ["2.2", "系統架構設計", 0.14, 0.26, 60, "Architect", false],
  ["2.3", "設計審查", 0.32, 0.32, 0, "PM", true],
  ["3", "開發實作", 0.3, 0.75, 0, "FE", false],
  ["3.1", "前端開發", 0.3, 0.74, 320, "FE", false],
  ["3.2", "後端 API 開發", 0.3, 0.7, 300, "BE", false],
  ["3.3", "第三方服務串接", 0.48, 0.72, 80, "BE", false],
  ["4", "測試驗收", 0.7, 0.92, 0, "QA", false],
  ["4.1", "整合測試", 0.7, 0.86, 100, "QA", false],
  ["4.2", "使用者驗收測試", 0.92, 0.92, 0, "PM", true],
  ["5", "上線維運", 0.9, 1, 0, "DevOps", false],
  ["5.1", "正式上線", 0.93, 0.93, 0, "DevOps", true],
  ["5.2", "上線後支援", 0.93, 1, 40, "BE", false],
];

/** 每個主要專案的團隊：角色 → 使用者 */
const teams: Partial<Record<UserRow["Role"], number>>[] = [
  { PM: 1, Designer: 3, FE: 2, BE: 4, QA: 5, Architect: 8, DevOps: 10 },
  { PM: 1, Designer: 9, FE: 7, BE: 6, QA: 5, Architect: 8, DevOps: 10 },
  { PM: 1, Designer: 3, FE: 2, BE: 6, QA: 5, Architect: 8, DevOps: 10 },
  { PM: 1, Designer: 9, FE: 7, BE: 4, QA: 5, Architect: 8, DevOps: 10 },
  { PM: 1, Designer: 3, FE: 7, BE: 4, QA: 5, Architect: 8, DevOps: 10 },
  { PM: 11, Designer: 9, FE: 2, BE: 6, QA: 5, Architect: 8, DevOps: 10 },
  { PM: 11, Designer: 3, FE: 7, BE: 4, QA: 5, Architect: 8, DevOps: 10 },
  { PM: 11, Designer: 9, FE: 2, BE: 6, QA: 5, Architect: 8, DevOps: 10 },
];
const roleName: Record<UserRow["Role"], string> = {
  PM: "專案經理",
  Designer: "設計師",
  FE: "前端工程師",
  BE: "後端工程師",
  QA: "測試工程師",
  Architect: "系統架構師",
  DevOps: "維運工程師",
  Consultant: "資安顧問",
  Manager: "專案贊助人",
};

const ADMIN_PROJECT_SN = 99;

function seed(): Db {
  const rnd = seeded(20261207);
  const T = today();
  const projects: ProjectRow[] = [];
  const members: MemberRow[] = [];
  const wbs: WbsRow[] = [];
  const risks: RiskRow[] = [];
  const issues: IssueRow[] = [];

  const addProject = (p: (typeof richProjects)[number], sn: number) => {
    const [name, client, type, pm, s, e, state] = p;
    projects.push({
      Project_SN: sn,
      Project_Code: `LM-${String(sn).padStart(3, "0")}`,
      Project_Name: `${client} ${name}`,
      Client_Name: client,
      Service_Type: type,
      PM_User_SN: pm,
      Dept_Name: "專案管理部",
      Start_Date: rel(s),
      End_Date: rel(e),
      State: state,
      Description: `為${client}規劃並建置${name}，涵蓋需求訪談、設計、開發、測試到上線後支援。`,
    });
  };
  richProjects.forEach((p, i) => addProject(p, i + 1));
  otherProjects.forEach((p, i) => addProject(p, i + 21));
  projects.push({
    Project_SN: ADMIN_PROJECT_SN,
    Project_Code: "LM-ADM",
    Project_Name: "內部行政作業",
    Client_Name: "流明數位工作室",
    Service_Type: "內部作業",
    PM_User_SN: 13,
    Dept_Name: "經營管理部",
    Start_Date: rel(-365),
    End_Date: rel(365),
    State: "執行中",
    Description: "部門會議、教育訓練與行政作業工時歸屬。",
  });

  // ---- WBS、成員、風險 ----
  let workSN = 1;
  let memberSN = 1;
  let riskSN = 1;
  richProjects.forEach((p, idx) => {
    const sn = idx + 1;
    const [, , , , s, e, state] = p;
    const team = teams[idx];
    const span = e - s;
    const parentOf: Record<string, number> = {};
    for (const [id, name, fs, fe, hours, role, milestone] of wbsTemplate) {
      const startOff = s + Math.round(span * fs);
      const endOff = s + Math.round(span * fe);
      let progress = 0;
      if (state === "已結案") progress = 100;
      else if (endOff < 0) progress = 100;
      else if (startOff < 0 && !milestone) progress = Math.min(95, Math.round((-startOff / Math.max(1, endOff - startOff)) * 100 * (0.75 + rnd() * 0.3)));
      if (state === "暫停" && progress < 100) progress = Math.round(progress * 0.6);
      const parentId = id.includes(".") ? id.split(".")[0] : "";
      const row: WbsRow = {
        Work_SN: workSN,
        Project_SN: sn,
        Parent_Work_SN: parentId ? parentOf[parentId] : 0,
        Work_ID: id,
        Work_Name: name,
        Contact_User_SN: team[role] ?? team.PM ?? 1,
        Estimate_Start_Date: rel(startOff),
        Estimate_End_Date: rel(endOff),
        Work_Hours: hours,
        Progress_PCT: progress,
        Is_Milestone: milestone,
        Description: milestone ? "里程碑：需取得客戶書面確認" : "",
      };
      if (!parentId) parentOf[id] = workSN;
      wbs.push(row);
      workSN++;
    }
    // 讓第一個專案有一個逾期未完成的工作與里程碑，示範追蹤監控
    if (sn === 1) {
      const t = wbs.find((w) => w.Project_SN === 1 && w.Work_ID === "3.3");
      if (t) {
        t.Estimate_End_Date = rel(-6);
        t.Progress_PCT = 70;
      }
      const m = wbs.find((w) => w.Project_SN === 1 && w.Work_ID === "2.3");
      if (m) m.Progress_PCT = 0;
    }

    // 成員
    const seen = new Set<number>();
    Object.entries(team).forEach(([role, u]) => {
      if (!u || seen.has(u)) return;
      seen.add(u);
      members.push({
        Member_SN: memberSN++,
        Project_SN: sn,
        User_SN: u,
        Member_Type: "內部成員",
        Role_Name: roleName[role as UserRow["Role"]],
        Allocation_PCT: role === "PM" ? 30 : [50, 60, 80, 100][Math.floor(rnd() * 4)],
        Join_Date: rel(s),
        Is_Valid: true,
      });
    });
    if (idx % 2 === 0) {
      members.push({
        Member_SN: memberSN++,
        Project_SN: sn,
        User_SN: 12,
        Member_Type: "外部顧問",
        Role_Name: roleName.Consultant,
        Allocation_PCT: 20,
        Join_Date: rel(s + Math.round(span * 0.6)),
        Is_Valid: true,
      });
    }
    members.push({
      Member_SN: memberSN++,
      Project_SN: sn,
      User_SN: 13,
      Member_Type: "內部成員",
      Role_Name: roleName.Manager,
      Allocation_PCT: 5,
      Join_Date: rel(s),
      Is_Valid: true,
    });

    // 風險與機會
    const riskPool: [RiskItem["Risk_Type"], string, number, number, string][] = [
      ["風險", "第三方金流 API 規格變動", 3, 4, "與供應商約定規格凍結日，並預留轉接層"],
      ["風險", "客戶需求窗口異動", 2, 4, "每週會議紀錄請客戶簽核，降低交接落差"],
      ["風險", "關鍵前端人力請長假", 2, 3, "安排交叉 code review，確保至少兩人熟悉核心模組"],
      ["風險", "上線日與客戶旺季重疊", 4, 5, "與客戶協調灰度上線，旺季期間凍結變更"],
      ["機會", "沿用共用元件庫縮短開發時程", 4, 3, "優先盤點可重用元件，預估節省 10% 前端工時"],
      ["機會", "客戶有意追加數據分析模組", 3, 4, "準備追加報價與時程評估"],
    ];
    const count = 3 + (idx % 3);
    for (let k = 0; k < count; k++) {
      const [type, title, pr, im, resp] = riskPool[(idx + k) % riskPool.length];
      risks.push({
        Risk_SN: riskSN++,
        Project_SN: sn,
        Risk_Type: type,
        Title: title,
        Probability: pr,
        Impact: im,
        Owner_User_Name: users.find((u) => u.User_SN === (k % 2 ? team.PM : team.Architect))?.User_Name ?? "",
        Response: resp,
        State: state === "已結案" ? "已關閉" : k === 0 ? "處理中" : "監控中",
        Create_Date: rel(s + 10 + k * 12),
      });
    }
  });
  // 內部行政 WBS
  [
    ["1", "部門會議"],
    ["2", "教育訓練"],
    ["3", "行政作業"],
  ].forEach(([id, name]) =>
    wbs.push({
      Work_SN: workSN++,
      Project_SN: ADMIN_PROJECT_SN,
      Parent_Work_SN: 0,
      Work_ID: id,
      Work_Name: name,
      Contact_User_SN: 13,
      Estimate_Start_Date: rel(-365),
      Estimate_End_Date: rel(365),
      Work_Hours: 0,
      Progress_PCT: 0,
      Is_Milestone: false,
      Description: "",
    })
  );

  // 問題單／需求單
  const issueSeed: [number, IssueRow["Issue_Type"], string, number, number][] = [
    [1, "問題單", "iOS 推播在背景狀態無法開啟指定頁面", 2, -3],
    [1, "需求單", "會員等級頁面新增點數到期提醒", 3, 6],
    [2, "問題單", "購物車在 Safari 無法套用折扣碼", 7, -1],
    [2, "需求單", "書籍詳情頁加入試閱 PDF", 6, 9],
    [3, "問題單", "課程候補名單通知重複發送", 6, 2],
    [4, "需求單", "產銷履歷 QR Code 改用短網址", 4, 12],
    [3, "需求單", "教練班表匯出 Excel", 2, -8],
  ];
  issueSeed.forEach(([p, type, title, owner, due], i) =>
    issues.push({ Issue_SN: i + 1, Project_SN: p, Issue_Type: type, Title: title, Owner_User_SN: owner, Due_Date: rel(due), Closed: false })
  );

  // ---- 工時：過去 8 週 + 本週 ----
  const sheets: SheetRow[] = [];
  const tasks: TaskRow[] = [];
  const monday = (() => {
    const d = new Date(T);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  })();
  const workers = users.filter((u) => u.User_SN <= 11);
  const descPool: Record<string, string[]> = {
    需求: ["與客戶確認流程細節", "整理需求訪談紀錄", "更新需求規格書"],
    設計: ["繪製會員中心 Wireframe", "調整設計稿互動細節", "撰寫架構設計文件"],
    開發: ["實作列表頁查詢與分頁", "串接訂單 API", "重構共用表單元件", "修正 code review 意見"],
    測試: ["撰寫測試案例", "執行回歸測試", "追蹤缺陷修正狀況"],
    上線: ["準備上線檢核表", "監控上線後錯誤日誌"],
    行政: ["部門週會", "參加前端技術分享", "整理週報"],
  };
  const descFor = (name: string, i: number) => {
    const k = /需求/.test(name) ? "需求" : /設計|架構|審查/.test(name) ? "設計" : /開發|串接/.test(name) ? "開發" : /測試|驗收/.test(name) ? "測試" : /上線|支援/.test(name) ? "上線" : "行政";
    return descPool[k][i % descPool[k].length];
  };
  let sheetSN = 1;
  let taskSN = 1;
  for (let w = -8; w <= 0; w++) {
    const ws = new Date(monday);
    ws.setDate(ws.getDate() + w * 7);
    for (const u of workers) {
      // 本週只有 Demo 使用者有草稿
      if (w === 0 && u.User_SN !== DEMO_USER_SN) continue;
      let state: SheetRow["State"] = "已核准";
      let note = "";
      if (w === 0) state = "草稿";
      if (w === -1 && [2, 3, 4, 5, 7].includes(u.User_SN)) state = "待審核";
      if (w === -1 && u.User_SN === 6) {
        state = "退回";
        note = "週三的「第三方服務串接」時數請拆分到對應專案";
      }
      const sheet: SheetRow = {
        Sheet_SN: sheetSN++,
        User_SN: u.User_SN,
        Week_Start: iso(ws),
        State: state,
        Review_Note: note,
        Submit_Date: iso(new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + 4, 18)),
      };
      sheets.push(sheet);
      for (let d = 0; d < 5; d++) {
        const date = new Date(ws);
        date.setDate(date.getDate() + d);
        if (!isWorkday(date) || date >= T) continue;
        // 找出這天該使用者負責、正在進行的工作
        const active = wbs.filter(
          (x) =>
            x.Contact_User_SN === u.User_SN &&
            x.Work_Hours > 0 &&
            x.Project_SN !== ADMIN_PROJECT_SN &&
            projects.find((p) => p.Project_SN === x.Project_SN)?.State !== "暫停" &&
            day(x.Estimate_Start_Date) <= date &&
            day(x.Estimate_End_Date) >= date
        );
        const slots: { work: WbsRow; h: number }[] = [];
        const admin = wbs.filter((x) => x.Project_SN === ADMIN_PROJECT_SN);
        if (d === 0) slots.push({ work: admin[0], h: 1 });
        // 偶爾加班或請半天假，讓統計與審核有變化
        const roll = rnd();
        const dayTotal = roll < 0.07 ? 10 : roll < 0.11 ? 4 : 8;
        let remain = dayTotal - slots.reduce((a, b) => a + b.h, 0);
        const picks = active.sort(() => rnd() - 0.5).slice(0, 2);
        picks.forEach((work, i) => {
          const h = i === picks.length - 1 ? remain : Math.max(2, Math.round(remain * (0.4 + rnd() * 0.3)));
          slots.push({ work, h });
          remain -= h;
        });
        if (remain > 0) slots.push({ work: admin[d % 2 ? 1 : 2], h: remain });
        slots.forEach(({ work, h }, i) =>
          tasks.push({
            Task_SN: taskSN++,
            Sheet_SN: sheet.Sheet_SN,
            User_SN: u.User_SN,
            Project_SN: work.Project_SN,
            Work_SN: work.Work_SN,
            Execute_Date: iso(date),
            Work_Hour: h,
            Description: descFor(work.Work_Name, taskSN + i),
          })
        );
      }
    }
  }

  // ---- 簽核流程 ----
  const flows: FlowRow[] = [
    { Flow_SN: 1, Flow_Kind: "WBS 變更", Flow_No: "WF-2026-0412", Node_Name: "專案經理審核", Subject: "新增「會員點數兌換」工作項目（預估 48 小時）", Project_SN: 1, Apply_User_SN: 2, Apply_Date: rel(-2), ToDo_User_SN: 1, State: "待處理" },
    { Flow_SN: 2, Flow_Kind: "成員異動", Flow_No: "WF-2026-0415", Node_Name: "專案經理審核", Subject: "新增外部顧問：謝明哲（資安弱點掃描）", Project_SN: 2, Apply_User_SN: 8, Apply_Date: rel(-1), ToDo_User_SN: 1, State: "待處理" },
    { Flow_SN: 3, Flow_Kind: "專案成立", Flow_No: "WF-2026-0418", Node_Name: "協同 PM 會簽", Subject: "微風共享單車 營運後台 專案成立申請", Project_SN: 8, Apply_User_SN: 11, Apply_Date: rel(-4), ToDo_User_SN: 1, State: "待處理" },
    { Flow_SN: 4, Flow_Kind: "專案成立", Flow_No: "WF-2026-0401", Node_Name: "營運長核准", Subject: "海灣物流 車隊調度儀表板 專案成立申請", Project_SN: 5, Apply_User_SN: 1, Apply_Date: rel(-6), ToDo_User_SN: 13, State: "待處理" },
    { Flow_SN: 5, Flow_Kind: "WBS 變更", Flow_No: "WF-2026-0409", Node_Name: "營運長核准", Subject: "「使用者驗收測試」時程延後 5 個工作天", Project_SN: 3, Apply_User_SN: 1, Apply_Date: rel(-3), ToDo_User_SN: 13, State: "待處理" },
  ];

  return {
    version: DB_VERSION,
    seedDate: iso(T),
    users,
    projects,
    members,
    wbs,
    risks,
    issues,
    sheets,
    tasks,
    flows,
    session: null,
  };
}

// ---------------- 存取 ----------------
let cache: Db | null = null;

export const db = (): Db => {
  if (cache) return cache;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Db;
      // 版本不同或跨日就重新產生，避免日期過舊
      if (parsed.version === DB_VERSION && parsed.seedDate === iso(today())) cache = parsed;
    }
  } catch {
    /* sessionStorage 不可用時只存在記憶體 */
  }
  if (!cache) {
    cache = seed();
    persist();
  }
  return cache;
};

export const persist = (): void => {
  try {
    if (cache) sessionStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* ignore */
  }
};

/** 重置 Demo 資料（保留登入狀態） */
export const resetDb = (): void => {
  const session = cache?.session ?? null;
  cache = seed();
  cache.session = session;
  persist();
};

export const userName = (sn: number): string => db().users.find((u) => u.User_SN === sn)?.User_Name ?? "";
export const ADMIN_SN = ADMIN_PROJECT_SN;
