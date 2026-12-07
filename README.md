# Lumen PM 專案工時管理平台（作品集 Demo）

> 從專案規劃、WBS 拆解、週工時填報到簽核追蹤的企業內部系統前端。
> **改編自我在前公司參與開發的專案管理系統**：保留我負責的前端架構與共用元件設計，業務流程、畫面、品牌與資料全部重新設計並虛構。

**線上 Demo：** https://leeyouyi.github.io/showcase/
**Demo 帳號：** `demo` / `demo1234`（登入頁已預先填好）

不需要後端：所有 API 由瀏覽器內的模擬後端處理，資料存在分頁的 sessionStorage，關閉分頁即恢復初始狀態。

![首頁待辦事項](docs/home.png)

## 功能

| 模組   | 頁面         | 重點                                                                                                       |
| ------ | ------------ | ---------------------------------------------------------------------------------------------------------- |
| 首頁   | 待辦事項     | 待我簽核（核准／退回需填原因）、等待他人處理、追蹤監控（逾期與 10 日內到期的里程碑、問題單、需求單）       |
| 工時   | 工時填報     | 週工時表格（`useFieldArray`）、專案與工作項目連動下拉、每日合計檢核、一鍵補滿 8 小時、複製上週、暫存／送出 |
|        | 工時審核     | 依狀態篩選、展開每日明細、非 40 小時提示、勾選批次核准                                                     |
|        | 工時統計     | 月份 × 成員／專案／工作階段分析、填報率、每日工時趨勢                                                      |
| 專案   | 專案查詢     | 條件查詢、後端分頁與排序、匯出 CSV                                                                         |
|        | 專案規劃     | 成員維護、樹狀 WBS（自動編號、父項目彙總工時與進度）、風險與機會（5×5 風險矩陣）                           |
|        | WBS 進度     | 進度表（滑桿更新、批次儲存、應達進度標線、逾期標示）、甘特圖                                               |
|        | 專案儀表板   | 計畫 vs 實際工時（含累計曲線）、各階段進度、成員工時分布、風險矩陣、里程碑                                 |
| 作品集 | 共用元件展示 | 表單、表格、對話框、頁籤的可操作範例與程式碼                                                               |
|        | 關於這個專案 | 設計重點、架構分層、技術、操作指引、重置 Demo 資料                                                         |

| 追蹤監控                          | 工時審核                          |
| --------------------------------- | --------------------------------- |
| ![追蹤監控](docs/home-alerts.png) | ![工時審核](docs/task-review.png) |
| **專案規劃（WBS）**               | **WBS 甘特圖**                    |
| ![WBS](docs/planning-wbs.png)     | ![甘特圖](docs/wbs-gantt.png)     |
| **專案儀表板**                    | **工時填報**                      |
| ![儀表板](docs/dashboard.png)     | ![工時填報](docs/task-fill.png)   |

手機版（表格自動轉為卡片、漢堡選單）：

![手機版](docs/mobile.png)

## 技術

React 18、TypeScript、Vite、React Router 6（HashRouter）、react-hook-form、Redux Toolkit、Axios、Recharts、gantt-task-react、Bootstrap 5 + 自訂 SCSS、Bootstrap Icons、GitHub Actions。
所有套件皆為 MIT 授權；原系統使用的商業 UI 元件已全部換成自己實作的元件。

## 架構

```
src/
├─ api/                  每個後端服務一個模組（baseService + apiClient）
├─ models/               型別；寫入類 API 統一回傳 ExecuteResult
├─ common/
│  ├─ CoreLibrary/
│  │  ├─ httpClient.ts   攔截器：Token、Loading 計數、401 換發後重送、日期轉換
│  │  ├─ Auth/           authUtil（登入狀態、checksso、換發佇列）、PrivateRoute
│  │  ├─ Layouts/        MasterLayout、頁面標題 Context、目前專案 Context
│  │  └─ BaseUI/         函式呼叫式對話框（Alert / Confirm / Prompt / Page）、Loading
│  ├─ UILibrary/         GridForm、DataGrid、GridPager、GridTabs、TitleBar、Menu、TopNav…
│  └─ ReactHookForm/     FormInput、FormSelect、FormDatePicker…（control / name / rules）
├─ mock/                 瀏覽器內的模擬後端
├─ pages/                頁面
├─ Router/               路由（依頁面切割程式碼）
├─ store/                Redux（全站 Loading 計數）
└─ styles/               SCSS 主題
```

### 設計重點

- **Token 換發與請求重送**：Access Token 只放記憶體、Refresh Token 走 HttpOnly Cookie；多個請求同時 401 時只有第一個去換發，其餘等待後自動重送。
- **設定式的表單與表格**：`GridForm` 用陣列描述欄位、`DataGrid` 用欄位設定描述表格，PC 多欄／手機單欄或卡片自動切換；`DataGrid` 同時支援前端與後端分頁。
- **統一回應格式**：頁面只要 `AlertDialog(data)` 就能依 `ExecuteResult.Success` 顯示成功或錯誤訊息；業務驗證錯誤與系統錯誤分開處理。
- **全站 Loading 計數**：攔截器增減 Redux 計數器，同時多個請求只顯示一個 Loading。
- **目前專案 Context**：上方列切換專案，規劃、WBS 進度、儀表板跟著切換。
- **API 驅動的選單**：選單結構由後端回傳，分成清單與分組兩種子選單。

### 模擬後端怎麼運作

`src/mock/adapter.ts` 是一個 Axios adapter，在 `httpClient` 建立時掛上（`VITE_USE_MOCK=true`）：

1. 解析請求的 method、路徑、query 與 body，交給 `handlers.ts` 的路由表（`on("POST", "/Plan/SaveWbs", handler)`）。
2. handler 讀寫 `db.ts` 的假資料庫；業務驗證失敗丟 `WarningError` → 回傳 `Success=false`；未登入丟 `UnauthorizedError` → HTTP 401，走原本攔截器的換發流程。
3. 非 GET 請求後把資料寫回 sessionStorage；回應延遲約 250ms 模擬網路。

頁面與 `api/` 模組完全不知道後端是模擬的；把 `VITE_USE_MOCK` 改成 `false` 並設定 `VITE_API_URL`，就會改打真正的後端。
假資料以「今天」為基準產生，所以逾期、到期提醒永遠是最新的。

## 本機執行

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # 輸出到 dist/
npm run lint
```

## 部署到 GitHub Pages

1. 建立 **public** repo（免費方案的 private repo 不能用 Pages），推送到 `main`。
2. repo 的 **Settings → Pages → Source** 選 **GitHub Actions**。
3. 推送後 `.github/workflows/deploy.yml` 會自動 lint、build、部署，網址是 `https://<帳號>.github.io/<repo>/`。
4. 把本 README 與 `src/config.ts` 的 `SOURCE_URL` 改成自己的網址。

`vite.config.ts` 設定 `base: "./"`、路由使用 HashRouter，所以放在任何子路徑都能正常運作、重新整理不會 404。

## 聲明

本專案所有公司、客戶、專案、人員與數據均為虛構，若與真實名稱相同純屬巧合。

# showcase
