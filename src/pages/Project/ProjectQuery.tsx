import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { projectApi } from "@/api/ProjectApi";
import { usePageTitle } from "@/common/CoreLibrary/Layouts/usePageTitle";
import { useProject } from "@/common/CoreLibrary/Layouts/ProjectContext";
import { AlertDialog } from "@/common/CoreLibrary/BaseUI/Dialogs";
import { formatDate } from "@/common/CoreLibrary/utils";
import { FormDatePicker, FormInput, FormSelect } from "@/common/ReactHookForm";
import DataGrid, { GridColumn, SortDescriptor } from "@/common/UILibrary/DataGrid";
import { GridForm } from "@/common/UILibrary/GridForm";
import { BtnArea, GridTable, Progress, StateBadge, TitleBar } from "@/common/UILibrary/Layout";
import { ProjectItem, ProjectQueryFilter, UserOption } from "@/models/ProjectModels";

const stateOptions = ["規劃中", "執行中", "暫停", "已結案"].map((s) => ({ text: s, value: s }));
const typeOptions = ["App 開發", "網站開發", "系統整合", "資料視覺化", "AI 應用", "維運服務"].map((s) => ({ text: s, value: s }));
const emptyFilter: ProjectQueryFilter = { Keyword: "", State: "", Service_Type: "", PM_User_SN: undefined, Start_Date: "", End_Date: "" };

const ProjectQuery = () => {
  usePageTitle("專案查詢");
  const navigate = useNavigate();
  const { projects, setProjectSN } = useProject();
  const [users, setUsers] = useState<UserOption[]>([]);
  const [filter, setFilter] = useState<ProjectQueryFilter>(emptyFilter);
  const [page, setPage] = useState({ skip: 0, take: 10 });
  const [sort, setSort] = useState<SortDescriptor[]>([]);
  const [result, setResult] = useState<{ Total: number; Data: ProjectItem[] }>({ Total: 0, Data: [] });
  const { control, handleSubmit, reset, getValues } = useForm<ProjectQueryFilter>({ defaultValues: emptyFilter });

  useEffect(() => {
    projectApi.getUserOptions().then(({ data }) => setUsers(data));
  }, []);
  const query = useCallback(async () => {
    const { data } = await projectApi.query({ ...page, sort, filter });
    setResult(data);
  }, [page, sort, filter]);
  useEffect(() => {
    query();
  }, [query]);

  const onSearch = (f: ProjectQueryFilter) => {
    if (f.Start_Date && f.End_Date && f.End_Date < f.Start_Date) return AlertDialog({ message: "期間的結束日不可早於開始日" });
    setFilter({ ...f });
    setPage((p) => ({ ...p, skip: 0 }));
  };
  const onClear = () => {
    reset(emptyFilter);
    setFilter(emptyFilter);
    setPage((p) => ({ ...p, skip: 0 }));
  };

  /** 匯出目前查詢條件的全部結果（CSV，Excel 可直接開啟） */
  const exportCsv = async () => {
    const { data } = await projectApi.query({ skip: 0, take: 9999, sort, filter: getValues() });
    const head = ["專案代號", "專案名稱", "客戶", "服務類型", "PM", "開始日", "結束日", "進度(%)", "預算工時", "已用工時", "狀態"];
    const lines = data.Data.map((p) =>
      [p.Project_Code, p.Project_Name, p.Client_Name, p.Service_Type, p.PM_User_Name, formatDate(p.Start_Date), formatDate(p.End_Date), p.Progress_PCT, p.Budget_Hours, p.Use_Hours, p.State]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob(["﻿" + [head.join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `專案清單_${formatDate(new Date(), "yyyyMMdd")}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const open = (p: ProjectItem, path: string) => {
    if (!projects.some((x) => x.Project_SN === p.Project_SN))
      return AlertDialog({ message: `你不是「${p.Project_Name}」的成員，無法開啟專案規劃。可以試試 PM 為林予安的專案。` });
    setProjectSN(p.Project_SN);
    navigate(path);
  };

  const columns: GridColumn<ProjectItem>[] = [
    { field: "Project_Code", title: "代號", width: 90 },
    {
      field: "Project_Name",
      title: "專案名稱",
      cell: (p) => (
        <div>
          <button className="btn btn-link p-0 text-start fw-semibold" onClick={() => open(p, "/project/planning")}>
            {p.Project_Name}
          </button>
          <div className="small text-muted">{p.Service_Type}</div>
        </div>
      ),
    },
    { field: "PM_User_Name", title: "PM", width: 80 },
    { field: "Start_Date", title: "期間", width: 180, cell: (p) => `${formatDate(p.Start_Date)} – ${formatDate(p.End_Date, "yy/MM/dd")}` },
    { field: "Progress_PCT", title: "進度", width: 150, cell: (p) => <Progress value={p.Progress_PCT} size="sm" /> },
    {
      field: "Use_Hours",
      title: "工時（已用／預算）",
      width: 150,
      align: "right",
      hideOnMobile: true,
      cell: (p) => (
        <span className={p.Use_Hours > p.Budget_Hours ? "text-danger fw-semibold" : ""}>
          {p.Use_Hours.toLocaleString()} / {p.Budget_Hours.toLocaleString()}
        </span>
      ),
    },
    { field: "State", title: "狀態", width: 90, align: "center", cell: (p) => <StateBadge state={p.State} /> },
    {
      title: "",
      width: 60,
      align: "center",
      cell: (p) => (
        <button className="btn btn-sm btn-link" title="專案儀表板" aria-label="專案儀表板" onClick={() => open(p, "/project/dashboard")}>
          <i className="bi bi-speedometer2" />
        </button>
      ),
    },
  ];

  return (
    <>
      <TitleBar iconName="bi-funnel" text="查詢條件" />
      <form onSubmit={handleSubmit(onSearch)}>
        <GridForm
          mGrids={[
            { t: "關鍵字", child: <FormInput control={control} name="Keyword" placeholder="代號、專案名稱或客戶" /> },
            { t: "狀態", child: <FormSelect control={control} name="State" options={stateOptions} placeholder="全部" /> },
            { t: "服務類型", child: <FormSelect control={control} name="Service_Type" options={typeOptions} placeholder="全部" /> },
            {
              t: "專案經理",
              child: <FormSelect control={control} name="PM_User_SN" options={users.filter((u) => u.Dept_Name === "專案管理部").map((u) => ({ text: u.User_Name, value: u.User_SN }))} placeholder="全部" />,
            },
            {
              t: "專案期間",
              colspan: 3,
              child: (
                <div className="d-flex align-items-center gap-2 date-range">
                  <FormDatePicker control={control} name="Start_Date" aria-label="期間起" />
                  <span>~</span>
                  <FormDatePicker control={control} name="End_Date" aria-label="期間迄" />
                </div>
              ),
            },
          ]}
        />
        <BtnArea>
          <button type="button" className="btn btn-outline-secondary" onClick={onClear}>
            <i className="bi bi-eraser me-1" />
            清除
          </button>
          <button type="submit" className="btn btn-primary">
            <i className="bi bi-search me-1" />
            查詢
          </button>
        </BtnArea>
      </form>

      <TitleBar iconName="bi-list-ul" text={`查詢結果（${result.Total}）`}>
        <button className="btn btn-sm btn-outline-primary" onClick={exportCsv} disabled={!result.Total}>
          <i className="bi bi-download me-1" />
          匯出 CSV
        </button>
      </TitleBar>
      <GridTable>
        <DataGrid
          data={result.Data}
          columns={columns}
          dataItemKey="Project_SN"
          total={result.Total}
          skip={page.skip}
          take={page.take}
          sort={sort}
          onPageChange={setPage}
          onSortChange={(s) => {
            setSort(s);
            setPage((p) => ({ ...p, skip: 0 }));
          }}
          rowClassName={(p) => (p.State === "已結案" ? "text-muted" : "")}
        />
      </GridTable>
    </>
  );
};
export default ProjectQuery;
