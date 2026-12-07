import { Link, useNavigate } from "react-router-dom";
import { uiApi } from "@/api/CoreApi/uiApi";
import { usePageTitle } from "@/common/CoreLibrary/Layouts/usePageTitle";
import { useProject } from "@/common/CoreLibrary/Layouts/ProjectContext";
import { AlertDialog, ConfirmDialog } from "@/common/CoreLibrary/BaseUI/Dialogs";
import { StatCard, TitleBar } from "@/common/UILibrary/Layout";
import { notifyTodoChanged } from "@/common/UILibrary/TopNav";
import { APP_FULL_NAME, SOURCE_URL } from "@/config";

const layers: { name: string; path: string; desc: string }[] = [
  { name: "pages", path: "src/pages", desc: "頁面：只負責畫面組合與流程，資料一律透過 api 模組取得" },
  { name: "UILibrary", path: "src/common/UILibrary", desc: "共用 UI：GridForm、DataGrid、GridPager、GridTabs、TitleBar、Menu、TopNav" },
  { name: "ReactHookForm", path: "src/common/ReactHookForm", desc: "表單元件：包裝 Controller，統一 control / name / rules 介面與錯誤顯示" },
  { name: "CoreLibrary", path: "src/common/CoreLibrary", desc: "核心：httpClient 攔截器、authUtil 登入狀態、Layout Context、函式呼叫式對話框" },
  { name: "api / models", path: "src/api、src/models", desc: "每個後端服務一個 api 模組，型別集中在 models，回傳統一為 ExecuteResult" },
  { name: "mock", path: "src/mock", desc: "瀏覽器內的模擬後端（Axios adapter），讓 Demo 不需要伺服器" },
];

const highlights: { icon: string; title: string; body: string }[] = [
  {
    icon: "bi-shield-lock",
    title: "Token 換發與請求重送",
    body: "Access Token 只放記憶體，Refresh Token 走 HttpOnly Cookie。多個請求同時遇到 401 時，只有第一個去換 Token，其餘等待後自動重送，使用者不會被踢回登入頁。",
  },
  {
    icon: "bi-ui-checks-grid",
    title: "設定式的表單與表格",
    body: "GridForm 用陣列描述欄位、DataGrid 用欄位設定描述表格，新頁面大多是組合設定而不是重寫版面；PC 多欄、手機單欄或卡片自動切換。",
  },
  {
    icon: "bi-chat-square-text",
    title: "統一的回應格式與訊息",
    body: "寫入類 API 一律回傳 ExecuteResult，頁面只要 AlertDialog(data) 就能依成功或失敗顯示對應訊息；業務驗證錯誤與系統錯誤（500）分開處理。",
  },
  {
    icon: "bi-hourglass",
    title: "全站 Loading 計數",
    body: "httpClient 攔截器在請求開始與結束時增減 Redux 計數器，同時有多個請求也只顯示一個 Loading，頁面不用各自管理 loading 狀態。",
  },
  {
    icon: "bi-folder-symlink",
    title: "目前專案 Context",
    body: "上方列切換專案後，規劃、WBS 進度、儀表板三個頁面跟著切換；選擇記在 sessionStorage，重新整理後保留。",
  },
  {
    icon: "bi-menu-button-wide",
    title: "API 驅動的選單",
    body: "選單結構由後端回傳，依權限決定能看到的功能；子選單分成清單與分組兩種呈現方式。",
  },
];

const tryList: { to: string; text: string }[] = [
  { to: "/", text: "在「待辦事項」核准一張 WBS 變更單，或把它退回並填寫原因" },
  { to: "/task/fill", text: "填這週工時：選專案與工作項目，按魔術棒自動補滿 8 小時，再送出審核" },
  { to: "/task/review", text: "展開成員的週工時明細，勾選多張後批次核准" },
  { to: "/project/planning", text: "在 WBS 新增一個工作項目，試試把完成日設得比開始日早" },
  { to: "/project/wbs-progress", text: "拖動進度滑桿後儲存，再切到甘特圖看看" },
  { to: "/project/dashboard", text: "看計畫與實際工時、各階段進度、風險矩陣" },
];

const About = () => {
  usePageTitle("關於這個專案");
  const navigate = useNavigate();
  const { reload } = useProject();
  const reset = () =>
    ConfirmDialog({
      message: "把所有 Demo 資料恢復成初始狀態？你做過的修改都會清除。",
      confirmText: "重置",
      onConfirm: async () => {
        const { data } = await uiApi.resetDemo();
        AlertDialog({ ...data, onClose: () => navigate("/") });
        reload();
        notifyTodoChanged();
      },
    });

  return (
    <div className="about-page">
      <section className="about-hero">
        <div>
          <span className="state-badge tone-warning mb-2">作品集 Demo</span>
          <h2>{APP_FULL_NAME}</h2>
          <p>
            這個專案改編自我在前公司參與開發的企業內部專案管理系統。為了公開展示，我保留了自己負責的前端架構與共用元件設計，
            <strong>業務流程、畫面、品牌與資料全部重新設計並虛構</strong>，也把原本使用的商業 UI 元件換成自己實作的開源版本。
          </p>
          <div className="d-flex flex-wrap gap-2">
            <a className="btn btn-primary" href={SOURCE_URL} target="_blank" rel="noreferrer">
              <i className="bi bi-github me-1" />
              原始碼
            </a>
            <Link className="btn btn-outline-primary" to="/showcase/components">
              <i className="bi bi-grid-1x2 me-1" />
              共用元件展示
            </Link>
            <button className="btn btn-outline-secondary" onClick={reset}>
              <i className="bi bi-arrow-counterclockwise me-1" />
              重置 Demo 資料
            </button>
          </div>
        </div>
      </section>

      <div className="stat-row my-4">
        <StatCard icon="bi-window-stack" label="業務頁面" value={8} sub="待辦、工時 3 頁、專案 4 頁" tone="primary" />
        <StatCard icon="bi-puzzle" label="共用元件" value="25+" sub="表單、表格、對話框、版面" tone="info" />
        <StatCard icon="bi-hdd-network" label="Mock API" value={31} sub="含驗證、權限與彙總計算" tone="warning" />
        <StatCard icon="bi-box-seam" label="執行環境" value="純前端" sub="GitHub Pages 靜態部署" tone="success" />
      </div>

      <TitleBar iconName="bi-lightbulb" text="設計重點" />
      <div className="highlight-grid">
        {highlights.map((h) => (
          <div className="highlight" key={h.title}>
            <i className={`bi ${h.icon}`} />
            <h3>{h.title}</h3>
            <p>{h.body}</p>
          </div>
        ))}
      </div>

      <TitleBar iconName="bi-layers" text="架構分層" />
      <div className="layer-stack">
        {layers.map((l) => (
          <div className="layer" key={l.name}>
            <div className="layer-name">
              {l.name}
              <code>{l.path}</code>
            </div>
            <div className="layer-desc">{l.desc}</div>
          </div>
        ))}
      </div>

      <TitleBar iconName="bi-cpu" text="使用技術" />
      <div className="tech-tags">
        {["React 18", "TypeScript", "Vite", "React Router 6", "react-hook-form", "Redux Toolkit", "Axios", "Recharts", "gantt-task-react", "Bootstrap 5", "SCSS", "GitHub Actions"].map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>

      <TitleBar iconName="bi-hand-index" text="試試看" />
      <ol className="try-list">
        {tryList.map((t) => (
          <li key={t.to}>
            <Link to={t.to}>{t.text}</Link>
          </li>
        ))}
      </ol>

      <p className="disclaimer">
        <i className="bi bi-info-circle me-1" />
        本網站所有公司、客戶、專案、人員與數據均為虛構，若與真實名稱相同純屬巧合。資料只保存在你的瀏覽器分頁（sessionStorage），關閉分頁即清除。
      </p>
    </div>
  );
};
export default About;
