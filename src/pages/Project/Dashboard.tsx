import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { projectApi } from "@/api/ProjectApi";
import { usePageTitle } from "@/common/CoreLibrary/Layouts/usePageTitle";
import { useProject } from "@/common/CoreLibrary/Layouts/ProjectContext";
import { formatDate } from "@/common/CoreLibrary/utils";
import { StatCard, TitleBar } from "@/common/UILibrary/Layout";
import { ProjectDashboard } from "@/models/ProjectModels";
import { chartColors } from "@/styles/chartColors";
import ProjectHeader from "./components/ProjectHeader";
import NoProject from "./components/NoProject";
import { RiskMatrix } from "./Planning/RisksTab";

const Dashboard = () => {
  usePageTitle("專案儀表板");
  const { project } = useProject();
  const [data, setData] = useState<ProjectDashboard | null>(null);
  const sn = project?.Project_SN ?? 0;

  useEffect(() => {
    if (sn) projectApi.getDashboard(sn).then(({ data }) => setData(data));
  }, [sn]);

  // 累計計畫 vs 累計實際（實際只算到本月）
  const cumulative = useMemo(() => {
    if (!data) return [];
    const thisMonth = formatDate(new Date(), "yyyy/MM");
    let p = 0;
    let a = 0;
    return data.HoursByMonth.map((m) => {
      p += m.Plan;
      a += m.Actual;
      return { ...m, PlanSum: p, ActualSum: m.Month <= thisMonth ? a : null };
    });
  }, [data]);

  if (!project) return <NoProject />;
  if (!data || data.Project.Project_SN !== sn) return null;
  const p = data.Project;
  const usage = p.Budget_Hours ? Math.round((p.Use_Hours / p.Budget_Hours) * 100) : 0;
  const days = Math.max(1, (+p.End_Date - +p.Start_Date) / 86400000);
  const timePct = Math.round(Math.min(1, Math.max(0, (Date.now() - +p.Start_Date) / 86400000 / days)) * 100);
  const openRisks = data.RiskMatrix.reduce((s, r) => s + r.Count, 0);
  const highRisks = data.RiskMatrix.filter((r) => r.Probability * r.Impact >= 15).reduce((s, r) => s + r.Count, 0);
  const next = data.Milestones.filter((m) => !m.Done).sort((a, b) => +a.Date - +b.Date)[0];
  const spi = timePct ? Math.round((p.Progress_PCT / timePct) * 100) / 100 : 1;

  return (
    <>
      <ProjectHeader project={p} />
      <div className="stat-row mb-3">
        <StatCard
          icon="bi-speedometer"
          label="進度／時程"
          value={`${p.Progress_PCT}% / ${timePct}%`}
          sub={p.State === "已結案" ? "專案已結案" : spi >= 0.95 ? "進度符合時程" : `進度落後（SPI ${spi}）`}
          tone={p.State === "已結案" || spi >= 0.95 ? "success" : spi >= 0.8 ? "warning" : "danger"}
        />
        <StatCard icon="bi-hourglass-split" label="工時使用率" value={`${usage}%`} sub={`${p.Use_Hours.toLocaleString()} / ${p.Budget_Hours.toLocaleString()} 小時`} tone={usage > p.Progress_PCT + 15 ? "danger" : "info"} />
        <StatCard icon="bi-shield-exclamation" label="開放中風險" value={openRisks} sub={highRisks ? `其中 ${highRisks} 項高風險` : "無高風險項目"} tone={highRisks ? "danger" : "success"} />
        <StatCard icon="bi-flag" label="下一個里程碑" value={next ? next.Work_Name : "全部達成"} sub={next ? formatDate(next.Date) : undefined} tone="warning" />
      </div>

      <div className="chart-grid">
        <section className="chart-card wide">
          <TitleBar iconName="bi-graph-up-arrow" text="工時：每月計畫 vs 實際，與累計曲線" />
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={cumulative} margin={{ left: 0, right: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="Month" tick={{ fontSize: 12 }} />
              <YAxis yAxisId="m" unit="h" tick={{ fontSize: 12 }} />
              <YAxis yAxisId="c" orientation="right" unit="h" tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar yAxisId="m" dataKey="Plan" name="計畫工時" fill="#cbd5e1" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Bar yAxisId="m" dataKey="Actual" name="實際工時" fill={chartColors[0]} radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Line yAxisId="c" dataKey="PlanSum" name="累計計畫" stroke="#94a3b8" strokeDasharray="5 4" dot={false} />
              <Line yAxisId="c" dataKey="ActualSum" name="累計實際" stroke={chartColors[1]} strokeWidth={2} dot={{ r: 3 }} connectNulls={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </section>

        <section className="chart-card">
          <TitleBar iconName="bi-bar-chart-steps" text="各階段進度（實際 vs 應達）" />
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.PhaseProgress} layout="vertical" margin={{ left: 8, right: 16 }}>
              <CartesianGrid horizontal={false} strokeDasharray="3 3" />
              <XAxis type="number" domain={[0, 100]} unit="%" />
              <YAxis type="category" dataKey="Work_Name" width={80} tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v: number) => `${v}%`} />
              <Legend />
              <Bar dataKey="Plan_PCT" name="應達" fill="#e2e8f0" radius={[0, 4, 4, 0]} maxBarSize={12} />
              <Bar dataKey="Progress_PCT" name="實際" fill={chartColors[0]} radius={[0, 4, 4, 0]} maxBarSize={12} />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="chart-card">
          <TitleBar iconName="bi-people" text="成員工時分布" />
          {data.HoursByMember.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={data.HoursByMember} dataKey="Hours" nameKey="User_Name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {data.HoursByMember.map((_, i) => (
                    <Cell key={i} fill={chartColors[i % chartColors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => `${v} 小時`} />
                <Legend layout="vertical" align="right" verticalAlign="middle" />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-muted text-center py-5">尚無工時記錄</p>
          )}
        </section>

        <section className="chart-card">
          <TitleBar iconName="bi-grid-3x3" text="風險矩陣（開放中的風險）" />
          <RiskMatrix risks={data.RiskMatrix} />
        </section>

        <section className="chart-card">
          <TitleBar iconName="bi-flag" text="里程碑" />
          <ol className="milestone-line">
            {data.Milestones.map((m) => {
              const late = !m.Done && +m.Date < Date.now();
              return (
                <li key={m.Work_Name} className={m.Done ? "done" : late ? "late" : ""}>
                  <span className="dot" />
                  <div>
                    <strong>{m.Work_Name}</strong>
                    <div className="small text-muted">
                      {formatDate(m.Date)}・{m.Done ? "已達成" : late ? "已逾期" : "未到期"}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </>
  );
};
export default Dashboard;
