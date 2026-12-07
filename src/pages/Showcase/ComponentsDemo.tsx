import { ReactNode, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { usePageTitle } from "@/common/CoreLibrary/Layouts/usePageTitle";
import { AlertDialog, ConfirmDialog, DialogType, PageDialog } from "@/common/CoreLibrary/BaseUI/Dialogs";
import { PromptDialog } from "@/common/CoreLibrary/BaseUI/Dialogs/PromptDialog";
import { FormCheckbox, FormDatePicker, FormInput, FormRadioGroup, FormSelect, FormTextArea } from "@/common/ReactHookForm";
import DataGrid, { GridColumn } from "@/common/UILibrary/DataGrid";
import { GridForm, requiredSign } from "@/common/UILibrary/GridForm";
import { BtnArea, GridTable, GridTabs, Progress, StatCard, StateBadge, TitleBar } from "@/common/UILibrary/Layout";
import { ExecuteResult } from "@/models/CoreModel/ExecuteResult";

/** 範例區塊：上面是實際元件，下面可展開程式碼 */
const Demo = ({ id, title, desc, code, children }: { id: string; title: string; desc: string; code: string; children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <section className="demo-block" id={id}>
      <TitleBar iconName="bi-puzzle" text={title}>
        <button className="btn btn-sm btn-outline-secondary" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          <i className="bi bi-code-slash me-1" />
          {open ? "隱藏程式碼" : "看程式碼"}
        </button>
      </TitleBar>
      <p className="text-muted">{desc}</p>
      <div className="demo-live">{children}</div>
      {open && (
        <pre className="demo-code">
          <code>{code.trim()}</code>
        </pre>
      )}
    </section>
  );
};

// ---------- 1. 表單 ----------
interface SampleForm {
  Name: string;
  Email: string;
  Team: string;
  Start: string;
  Hours: number | "";
  Mode: string;
  Remote: boolean;
  Note: string;
}
const FormDemo = () => {
  const { control, handleSubmit, reset } = useForm<SampleForm>({
    defaultValues: { Name: "", Email: "", Team: "", Start: "", Hours: "", Mode: "全職", Remote: false, Note: "" },
  });
  const onSubmit = (v: SampleForm) =>
    AlertDialog({
      type: DialogType.TYPE_SUCCESS,
      title: "驗證通過",
      message: <pre className="mb-0 small">{JSON.stringify(v, null, 2)}</pre>,
    });
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <GridForm
        mGrids={[
          { t: requiredSign("姓名"), child: <FormInput control={control} name="Name" rules={{ required: "請輸入姓名" }} /> },
          {
            t: requiredSign("Email"),
            child: <FormInput control={control} name="Email" type="email" rules={{ required: "請輸入 Email", pattern: { value: /^\S+@\S+\.\S+$/, message: "Email 格式不正確" } }} />,
          },
          {
            t: requiredSign("團隊"),
            child: <FormSelect control={control} name="Team" placeholder="請選擇" options={["產品設計", "前端開發", "後端開發"].map((t) => ({ text: t, value: t }))} rules={{ required: "請選擇團隊" }} />,
          },
          { t: requiredSign("到職日"), child: <FormDatePicker control={control} name="Start" rules={{ required: "請選擇日期" }} /> },
          {
            t: "每週工時",
            child: <FormInput control={control} name="Hours" type="number" placeholder="1 ~ 60" rules={{ min: { value: 1, message: "至少 1 小時" }, max: { value: 60, message: "最多 60 小時" } }} />,
          },
          {
            t: "雇用方式",
            child: (
              <FormRadioGroup
                control={control}
                name="Mode"
                options={[
                  { text: "全職", value: "全職" },
                  { text: "兼職", value: "兼職" },
                ]}
              />
            ),
          },
          { t: "工作型態", child: <FormCheckbox control={control} name="Remote" label="可遠端" /> },
          { t: "備註", colspan: 3, child: <FormTextArea control={control} name="Note" rows={2} /> },
        ]}
      />
      <BtnArea>
        <button type="button" className="btn btn-outline-secondary" onClick={() => reset()}>
          清除
        </button>
        <button className="btn btn-primary">送出（試試看不填）</button>
      </BtnArea>
    </form>
  );
};

// ---------- 2. 表格 ----------
interface Row {
  Id: number;
  Name: string;
  Team: string;
  Progress: number;
  State: string;
  Due: Date;
}
const teams = ["設計", "前端", "後端", "測試"];
const tasks = ["登入頁改版", "訂單列表", "會員中心", "通知設定", "報表匯出", "權限管理", "付款流程", "首頁儀表板"];
const sampleRows: Row[] = Array.from({ length: 26 }, (_, i) => ({
  Id: i + 1,
  Name: `${tasks[i % tasks.length]} #${i + 1}`,
  Team: teams[i % 4],
  Progress: (i * 37) % 101,
  State: ["執行中", "規劃中", "已結案", "暫停"][i % 4],
  Due: new Date(2026, i % 12, (i % 27) + 1),
}));
const TableDemo = () => {
  const [selected, setSelected] = useState<unknown[]>([]);
  const columns: GridColumn<Row>[] = useMemo(
    () => [
      { field: "Id", title: "#", width: 60 },
      { field: "Name", title: "工作" },
      { field: "Team", title: "團隊", width: 80 },
      { field: "Progress", title: "進度", width: 160, cell: (r) => <Progress value={r.Progress} size="sm" /> },
      { field: "State", title: "狀態", width: 90, align: "center", cell: (r) => <StateBadge state={r.State} /> },
      { field: "Due", title: "到期日", width: 110 },
    ],
    []
  );
  return (
    <>
      <p className="small mb-2">
        已勾選：{selected.length ? selected.join(", ") : "無"}
        {selected.length > 0 && (
          <button className="btn btn-link btn-sm" onClick={() => setSelected([])}>
            清除
          </button>
        )}
      </p>
      <GridTable>
        <DataGrid
          data={sampleRows}
          columns={columns}
          dataItemKey="Id"
          selectable
          selectedKeys={selected}
          onSelectionChange={setSelected}
          detail={(r) => <div className="small">這裡可以放任何明細內容，例如「{r.Name}」的子工作或歷程。</div>}
          pageSizes={[5, 10, 20]}
        />
      </GridTable>
    </>
  );
};

// ---------- 3. 對話框 ----------
const DialogDemo = () => {
  const success: ExecuteResult = { Success: true, Message: "已存檔", Code: "", Data: null, DataList: [] };
  const failed: ExecuteResult = { Success: false, Message: "預計完成日不可早於預計開始日", Code: "EVALID", Data: null, DataList: [] };
  return (
    <div className="d-flex flex-wrap gap-2">
      <button className="btn btn-success" onClick={() => AlertDialog(success)}>
        成功訊息（ExecuteResult）
      </button>
      <button className="btn btn-danger" onClick={() => AlertDialog(failed)}>
        錯誤訊息（ExecuteResult）
      </button>
      <button className="btn btn-warning" onClick={() => ConfirmDialog({ message: "確定要刪除這筆資料嗎？", onConfirm: () => AlertDialog({ type: DialogType.TYPE_SUCCESS, message: "已刪除（示範）" }) })}>
        確認對話框
      </button>
      <button
        className="btn btn-outline-primary"
        onClick={async () => {
          const r = await PromptDialog({ title: "退回表單", label: "退回原因" });
          if (r) AlertDialog({ message: `你輸入了：${r}` });
        }}
      >
        輸入對話框（Promise）
      </button>
      <button
        className="btn btn-outline-primary"
        onClick={() =>
          PageDialog({
            title: "頁面對話框",
            body: (close) => (
              <>
                <p>任何元件都可以放進來，例如專案規劃的編輯表單。</p>
                <BtnArea>
                  <button className="btn btn-primary" onClick={close}>
                    關閉
                  </button>
                </BtnArea>
              </>
            ),
          })
        }
      >
        頁面對話框
      </button>
    </div>
  );
};

// ---------- 4. 頁籤與資訊卡 ----------
const TabsDemo = () => {
  const [tab, setTab] = useState<"a" | "b" | "c">("a");
  return (
    <GridTabs<"a" | "b" | "c">
      items={[
        { key: "a", text: "數據卡", count: 4, icon: "bi-grid" },
        { key: "b", text: "進度條", count: 3, icon: "bi-bar-chart" },
        { key: "c", text: "狀態標籤", icon: "bi-tags" },
      ]}
      active={tab}
      onChange={setTab}
    >
      {tab === "a" && (
        <div className="stat-row">
          <StatCard icon="bi-inbox" label="待辦" value={5} tone="primary" />
          <StatCard icon="bi-exclamation-octagon" label="逾期" value={2} tone="danger" />
          <StatCard icon="bi-check2-circle" label="已完成" value={18} tone="success" />
          <StatCard icon="bi-clock" label="本週工時" value="32 h" sub="還差 8 小時" tone="warning" />
        </div>
      )}
      {tab === "b" && (
        <div className="d-grid gap-3" style={{ maxWidth: 420 }}>
          <Progress value={35} />
          <Progress value={42} plan={70} />
          <Progress value={100} />
          <p className="small text-muted mb-0">第二條有「應達進度」標線，落後超過 10% 會變成警示色。</p>
        </div>
      )}
      {tab === "c" && (
        <div className="d-flex flex-wrap gap-2">
          {["執行中", "規劃中", "暫停", "已結案", "待審核", "已核准", "退回", "風險", "機會"].map((s) => (
            <StateBadge key={s} state={s} />
          ))}
        </div>
      )}
    </GridTabs>
  );
};

const ComponentsDemo = () => {
  usePageTitle("共用元件展示");
  const sections = [
    ["form", "表單：GridForm + react-hook-form"],
    ["table", "表格：DataGrid + GridPager"],
    ["dialog", "對話框：函式呼叫"],
    ["tabs", "頁籤與資訊元件"],
  ];
  return (
    <div className="components-page">
      <nav className="demo-toc" aria-label="本頁目錄">
        {sections.map(([id, t]) => (
          <a key={id} href={`#/showcase/components`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); }}>
            {t}
          </a>
        ))}
      </nav>
      <p className="lead">這些元件就是系統裡每一頁實際在用的元件，以下是可以直接操作的範例。</p>

      <Demo
        id="form"
        title="表單：GridForm + react-hook-form"
        desc="用陣列描述「標題 + 輸入元件」，PC 版自動排成多欄、手機版變單欄。輸入元件包裝了 react-hook-form 的 Controller，錯誤訊息統一顯示。"
        code={`
<GridForm
  mGrids={[
    { t: requiredSign("姓名"), child: <FormInput control={control} name="Name" rules={{ required: "請輸入姓名" }} /> },
    { t: "團隊", child: <FormSelect control={control} name="Team" options={teamOptions} /> },
    { t: "備註", colspan: 3, child: <FormTextArea control={control} name="Note" /> },
  ]}
/>`}
      >
        <FormDemo />
      </Demo>

      <Demo
        id="table"
        title="表格：DataGrid + GridPager"
        desc="欄位設定、點標題排序、分頁、勾選、展開明細。只傳 data 時在前端分頁；傳入 total 與 onPageChange 就改成後端分頁（專案查詢頁就是這樣用）。手機版自動變成卡片。"
        code={`
<DataGrid
  data={rows}
  columns={[
    { field: "Name", title: "工作" },
    { field: "Progress", title: "進度", cell: (r) => <Progress value={r.Progress} /> },
    { field: "Due", title: "到期日" },          // Date 自動格式化
  ]}
  dataItemKey="Id"
  selectable selectedKeys={selected} onSelectionChange={setSelected}
  detail={(r) => <Detail row={r} />}
/>

// 後端分頁
<DataGrid data={result.Data} total={result.Total} skip={page.skip} take={page.take}
  onPageChange={setPage} sort={sort} onSortChange={setSort} ... />`}
      >
        <TableDemo />
      </Demo>

      <Demo
        id="dialog"
        title="對話框：函式呼叫"
        desc="不用在每頁放 Modal 元件和 show 狀態，直接呼叫函式。AlertDialog 可以直接丟入 API 回傳的 ExecuteResult，依 Success 自動決定樣式；PromptDialog 回傳 Promise。"
        code={`
const { data } = await planApi.saveWbs(model);
AlertDialog(data);                       // 成功 / 失敗樣式自動判斷

ConfirmDialog({ message: "確定刪除？", onConfirm: () => del(id) });

const reason = await PromptDialog({ title: "退回", label: "退回原因" });
if (reason) await workflowApi.reject({ Flow_SN, Note: reason });`}
      >
        <DialogDemo />
      </Demo>

      <Demo
        id="tabs"
        title="頁籤與資訊元件"
        desc="首頁、專案規劃用的頁籤（含數量徽章），以及數據卡、進度條、狀態標籤。"
        code={`
<GridTabs items={[{ key: "todo", text: "待辦事項", count: todo.length }]} active={tab} onChange={setTab}>
  {tab === "todo" && <DataGrid ... />}
</GridTabs>
<Progress value={42} plan={70} />`}
      >
        <TabsDemo />
      </Demo>
    </div>
  );
};
export default ComponentsDemo;
