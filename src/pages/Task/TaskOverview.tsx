import { useEffect, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { taskApi } from "@/api/TaskApi";
import { authUtil } from "@/common/CoreLibrary/Auth/authUtil";
import { usePageTitle } from "@/common/CoreLibrary/Layouts/usePageTitle";
import { formatDate } from "@/common/CoreLibrary/utils";
import DataGrid, { GridColumn } from "@/common/UILibrary/DataGrid";
import { GridForm } from "@/common/UILibrary/GridForm";
import { GridTable, StatCard, StateBadge, TitleBar } from "@/common/UILibrary/Layout";
import { OverviewDimension, TaskOverview as Overview, TaskRecord } from "@/models/TaskModels";
import { chartColors } from "@/styles/chartColors";

const dims: { key: OverviewDimension; text: string }[] = [
  { key: "member", text: "依成員" },
  { key: "project", text: "依專案" },
  { key: "type", text: "依工作階段" },
];

const TaskOverview = () => {
  usePageTitle("工時統計");
  // 月初資料還少，預設看上個月
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return formatDate(d.getDate() <= 10 ? new Date(d.getFullYear(), d.getMonth() - 1, 1) : d, "yyyy-MM");
  });
  const [scope, setScope] = useState<"dept" | "me">("dept");
  const [dim, setDim] = useState<OverviewDimension>("member");
  const [data, setData] = useState<Overview | null>(null);

  useEffect(() => {
    taskApi.getOverview(month, scope === "me" && dim === "member" ? "project" : dim, scope === "me" ? authUtil.authUser.User.User_SN : undefined).then(({ data }) => setData(data));
  }, [month, scope, dim]);

  const effectiveDim = scope === "me" && dim === "member" ? "project" : dim;
  const columns: GridColumn<TaskRecord>[] = [
    { field: "Execute_Date", title: "日期", width: 100 },
    { field: "User_Name", title: "成員", width: 90 },
    { field: "Project_Name", title: "專案", cell: (r) => <span title={r.Project_Code}>{r.Project_Name}</span> },
    { field: "Work_Name", title: "工作項目" },
    { field: "Work_Hour", title: "時數", align: "right", width: 70 },
    { field: "Description", title: "說明", hideOnMobile: true },
    { field: "State", title: "狀態", align: "center", width: 90, cell: (r) => <StateBadge state={r.State} /> },
  ];
  const barHeight = Math.max(220, (data?.ByDimension.length ?? 0) * 34);

  return (
    <>
      <GridForm
        className="mb-3"
        gridCols={["12%", "21%", "12%", "21%", "12%", "22%"]}
        mGrids={[
          {
            t: "統計月份",
            child: <input type="month" className="form-control" value={month} max={formatDate(new Date(), "yyyy-MM")} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="統計月份" />,
          },
          {
            t: "範圍",
            child: (
              <select className="form-select" value={scope} onChange={(e) => setScope(e.target.value as "dept" | "me")} aria-label="範圍">
                <option value="dept">全部成員</option>
                <option value="me">只看我自己</option>
              </select>
            ),
          },
          {
            t: "分析維度",
            child: (
              <div className="btn-group w-100" role="group">
                {dims.map((d) => (
                  <button key={d.key} className={`btn btn-sm ${effectiveDim === d.key ? "btn-primary" : "btn-outline-primary"}`} disabled={scope === "me" && d.key === "member"} onClick={() => setDim(d.key)}>
                    {d.text}
                  </button>
                ))}
              </div>
            ),
          },
        ]}
      />

      {data && (
        <>
          <div className="stat-row mb-3">
            <StatCard icon="bi-clock" label="已填工時" value={`${data.Total_Hours} h`} tone="primary" />
            <StatCard icon="bi-calendar-week" label="應填工時" value={`${data.Standard_Hours} h`} sub="至今日為止的工作日 × 8 小時" tone="info" />
            <StatCard icon="bi-percent" label="填報率" value={`${data.Fill_Rate}%`} tone={data.Fill_Rate >= 95 ? "success" : data.Fill_Rate >= 80 ? "warning" : "danger"} />
            <StatCard icon="bi-list-check" label="工時筆數" value={data.Records.length} tone="warning" />
          </div>

          <div className="chart-grid">
            <section className="chart-card">
              <TitleBar iconName="bi-bar-chart" text={dims.find((d) => d.key === effectiveDim)!.text.replace("依", "") + "工時分布"} />
              {data.ByDimension.length ? (
                <ResponsiveContainer width="100%" height={barHeight}>
                  <BarChart data={data.ByDimension} layout="vertical" margin={{ left: 8, right: 24 }}>
                    <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                    <XAxis type="number" unit="h" />
                    <YAxis type="category" dataKey="Name" width={effectiveDim === "project" ? 170 : 90} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v: number) => [`${v} 小時`, "工時"]} />
                    <Bar dataKey="Hours" radius={[0, 6, 6, 0]} maxBarSize={22}>
                      {data.ByDimension.map((_, i) => (
                        <Cell key={i} fill={chartColors[i % chartColors.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-muted text-center py-5">這個月份沒有工時資料</p>
              )}
            </section>
            <section className="chart-card">
              <TitleBar iconName="bi-graph-up" text="每日工時" />
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={data.ByDay} margin={{ left: -10, right: 16 }}>
                  <defs>
                    <linearGradient id="dayFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chartColors[0]} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={chartColors[0]} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="Date" tick={{ fontSize: 12 }} />
                  <YAxis unit="h" />
                  <Tooltip formatter={(v: number) => [`${v} 小時`, "工時"]} />
                  {scope === "me" && <ReferenceLine y={8} stroke="#94a3b8" strokeDasharray="4 4" label={{ value: "8h", position: "right", fontSize: 11 }} />}
                  <Area type="monotone" dataKey="Hours" stroke={chartColors[0]} strokeWidth={2} fill="url(#dayFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </section>
          </div>

          <TitleBar iconName="bi-table" text={`工時明細（${data.Records.length} 筆）`} />
          <GridTable>
            <DataGrid data={data.Records} columns={columns} dataItemKey="Task_SN" pageSizes={[10, 20, 50]} />
          </GridTable>
        </>
      )}
    </>
  );
};
export default TaskOverview;
