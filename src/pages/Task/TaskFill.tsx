import { useCallback, useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { taskApi } from "@/api/TaskApi";
import { usePageTitle } from "@/common/CoreLibrary/Layouts/usePageTitle";
import { AlertDialog, ConfirmDialog } from "@/common/CoreLibrary/BaseUI/Dialogs";
import { addDays, formatDate, startOfWeek, weekdayText } from "@/common/CoreLibrary/utils";
import { BtnArea, GridTable, StateBadge, TitleBar } from "@/common/UILibrary/Layout";
import { notifyTodoChanged } from "@/common/UILibrary/TopNav";
import { WeekRow, WeekSheet, WorkOption } from "@/models/TaskModels";

interface FormModel {
  Rows: (Omit<WeekRow, "Hours"> & { Hours: (number | "")[] })[];
}
const emptyRow = (): FormModel["Rows"][number] => ({ Project_SN: 0, Work_SN: 0, Hours: [0, 0, 0, 0, 0, 0, 0], Description: "" });
const toNum = (v: number | "" | undefined) => Number(v) || 0;

const TaskFill = () => {
  usePageTitle("工時填報");
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [sheet, setSheet] = useState<WeekSheet | null>(null);
  const [options, setOptions] = useState<WorkOption[]>([]);
  const { control, register, reset, handleSubmit, setValue, getValues, formState } = useForm<FormModel>({ defaultValues: { Rows: [] } });
  const { fields, append, remove } = useFieldArray({ control, name: "Rows" });
  const rows = useWatch({ control, name: "Rows" });

  const today = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const readOnly = sheet?.State === "待審核" || sheet?.State === "已核准";
  const isFutureWeek = weekStart > today;

  const load = useCallback(async () => {
    const { data } = await taskApi.getWeekSheet(formatDate(weekStart, "yyyy-MM-dd"));
    setSheet(data);
    reset({ Rows: data.Rows.length ? data.Rows : [emptyRow()] });
  }, [weekStart, reset]);
  useEffect(() => {
    taskApi.getWorkOptions().then(({ data }) => setOptions(data));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const daily = days.map((_, i) => (rows ?? []).reduce((s, r) => s + toNum(r?.Hours?.[i]), 0));
  const weekTotal = daily.reduce((a, b) => a + b, 0);
  const dayState = (d: Date, h: number) => {
    if (h > 12) return "over";
    const workday = d.getDay() !== 0 && d.getDay() !== 6;
    if (workday && d < today && h < 8) return "short";
    if (workday && h >= 8) return "full";
    return "";
  };

  const save = (submit: boolean) =>
    handleSubmit(async (form) => {
      const payload: WeekSheet = {
        Week_Start: weekStart,
        State: sheet?.State ?? "未填報",
        Review_Note: "",
        Rows: form.Rows.map((r) => ({ ...r, Project_SN: Number(r.Project_SN), Work_SN: Number(r.Work_SN), Hours: r.Hours.map(toNum) })),
      };
      const run = async () => {
        const { data } = await taskApi.saveWeekSheet(payload, submit);
        AlertDialog(data);
        if (data.Success) {
          load();
          notifyTodoChanged();
        }
      };
      if (submit) ConfirmDialog({ message: `確定送出 ${formatDate(weekStart, "MM/dd")} 這週的工時（共 ${weekTotal} 小時）？送出後需等主管審核，無法再修改。`, confirmText: "送出", onConfirm: run });
      else run();
    })();

  const copyLastWeek = async () => {
    const { data } = await taskApi.getWeekSheet(formatDate(addDays(weekStart, -7), "yyyy-MM-dd"));
    if (!data.Rows.length) return AlertDialog({ message: "上週沒有工時資料可以複製" });
    ConfirmDialog({
      message: `要用上週的 ${data.Rows.length} 個工作項目取代目前內容嗎？（只複製項目與說明，時數歸零）`,
      onConfirm: () => reset({ Rows: data.Rows.map((r) => ({ ...r, Hours: [0, 0, 0, 0, 0, 0, 0] })) }),
    });
  };

  const fillEight = (rowIdx: number) => {
    // 把每個工作日剩餘的時數補到這一列，補滿 8 小時
    const cur = getValues("Rows");
    days.forEach((d, i) => {
      if (d.getDay() === 0 || d.getDay() === 6 || d > today) return;
      const others = cur.reduce((s, r, ri) => (ri === rowIdx ? s : s + toNum(r.Hours[i])), 0);
      setValue(`Rows.${rowIdx}.Hours.${i}`, Math.max(0, 8 - others), { shouldDirty: true });
    });
  };

  return (
    <>
      <div className="week-bar">
        <div className="btn-group">
          <button className="btn btn-outline-primary" onClick={() => setWeekStart((w) => addDays(w, -7))} aria-label="上一週">
            <i className="bi bi-chevron-left" />
          </button>
          <button className="btn btn-outline-primary" onClick={() => setWeekStart(startOfWeek(new Date()))}>
            本週
          </button>
          <button className="btn btn-outline-primary" onClick={() => setWeekStart((w) => addDays(w, 7))} aria-label="下一週">
            <i className="bi bi-chevron-right" />
          </button>
        </div>
        <div className="week-range">
          {formatDate(days[0])} – {formatDate(days[6], "MM/dd")}
        </div>
        {sheet && <StateBadge state={sheet.State} />}
        <div className="ms-auto text-muted small">
          本週合計 <strong className="fs-5 text-body">{weekTotal}</strong> 小時
        </div>
      </div>

      {sheet?.State === "退回" && (
        <div className="alert alert-danger d-flex gap-2">
          <i className="bi bi-arrow-return-left" />
          <div>
            <strong>主管退回：</strong>
            {sheet.Review_Note || "請修正後重新送出"}
          </div>
        </div>
      )}
      {readOnly && (
        <div className="alert alert-info py-2">
          <i className="bi bi-lock me-2" />
          這週工時{sheet?.State === "已核准" ? "已核准" : "正在審核中"}，只能檢視。
        </div>
      )}

      <TitleBar iconName="bi-pencil-square" text="週工時明細">
        {!readOnly && !isFutureWeek && (
          <>
            <button className="btn btn-sm btn-outline-secondary" onClick={copyLastWeek}>
              <i className="bi bi-copy me-1" />
              複製上週項目
            </button>
            <button className="btn btn-sm btn-primary" onClick={() => append(emptyRow())}>
              <i className="bi bi-plus-lg me-1" />
              新增一列
            </button>
          </>
        )}
      </TitleBar>

      <GridTable>
        <div className="data-grid-scroll">
          <table className="table timesheet align-middle mb-0">
            <thead>
              <tr>
                <th style={{ minWidth: 200 }}>專案</th>
                <th style={{ minWidth: 190 }}>工作項目</th>
                {days.map((d, i) => (
                  <th key={i} className={`text-center day-col ${d.getDay() % 6 === 0 ? "weekend" : ""} ${+d === +today ? "today" : ""}`}>
                    <div>{weekdayText[d.getDay()]}</div>
                    <small>{formatDate(d, "MM/dd")}</small>
                  </th>
                ))}
                <th className="text-center">小計</th>
                <th style={{ minWidth: 180 }}>工作說明</th>
                {!readOnly && <th />}
              </tr>
            </thead>
            <tbody>
              {fields.map((f, ri) => {
                const projectSN = Number(rows?.[ri]?.Project_SN);
                const works = options.find((o) => o.Project_SN === projectSN)?.Works ?? [];
                const sub = (rows?.[ri]?.Hours ?? []).reduce<number>((s, h) => s + toNum(h), 0);
                const err = formState.errors.Rows?.[ri];
                return (
                  <tr key={f.id}>
                    <td>
                      <select
                        className={`form-select form-select-sm ${err?.Project_SN ? "is-invalid" : ""}`}
                        disabled={readOnly}
                        aria-label={`第 ${ri + 1} 列專案`}
                        {...register(`Rows.${ri}.Project_SN`, {
                          validate: (v) => Number(v) > 0 || "請選擇專案",
                          onChange: () => setValue(`Rows.${ri}.Work_SN`, 0),
                        })}
                      >
                        <option value={0}>請選擇</option>
                        {options.map((o) => (
                          <option key={o.Project_SN} value={o.Project_SN}>
                            {o.Project_Code} {o.Project_Name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className={`form-select form-select-sm ${err?.Work_SN ? "is-invalid" : ""}`}
                        disabled={readOnly || !projectSN}
                        aria-label={`第 ${ri + 1} 列工作項目`}
                        {...register(`Rows.${ri}.Work_SN`, { validate: (v) => Number(v) > 0 || "請選擇工作項目" })}
                      >
                        <option value={0}>{projectSN ? "請選擇" : "先選專案"}</option>
                        {works.map((w) => (
                          <option key={w.Work_SN} value={w.Work_SN}>
                            {w.Work_ID} {w.Work_Name}
                          </option>
                        ))}
                      </select>
                    </td>
                    {days.map((d, di) => (
                      <td key={di} className={`day-col ${d.getDay() % 6 === 0 ? "weekend" : ""}`}>
                        <input
                          type="number"
                          min={0}
                          max={12}
                          step={0.5}
                          className="form-control form-control-sm hour-input"
                          disabled={readOnly || d > today}
                          aria-label={`${formatDate(d, "MM/dd")} 時數`}
                          {...register(`Rows.${ri}.Hours.${di}`, { valueAsNumber: true })}
                        />
                      </td>
                    ))}
                    <td className="text-center fw-semibold">{sub}</td>
                    <td>
                      <input className="form-control form-control-sm" disabled={readOnly} placeholder="做了什麼？" aria-label={`第 ${ri + 1} 列說明`} {...register(`Rows.${ri}.Description`)} />
                    </td>
                    {!readOnly && (
                      <td className="text-nowrap">
                        <button className="btn btn-sm btn-link" title="補滿每天 8 小時" onClick={() => fillEight(ri)}>
                          <i className="bi bi-magic" />
                        </button>
                        <button className="btn btn-sm btn-link text-danger" title="刪除這列" onClick={() => remove(ri)} disabled={fields.length === 1}>
                          <i className="bi bi-trash" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <th colSpan={2} className="text-end">
                  每日合計
                </th>
                {days.map((d, i) => (
                  <th key={i} className={`text-center day-total ${dayState(d, daily[i])}`}>
                    {daily[i]}
                  </th>
                ))}
                <th className="text-center">{weekTotal}</th>
                <th colSpan={readOnly ? 1 : 2} className="small text-muted fw-normal">
                  <span className="legend full" /> 滿 8 小時 <span className="legend short ms-2" /> 未滿 <span className="legend over ms-2" /> 超過 12 小時
                </th>
              </tr>
            </tfoot>
          </table>
        </div>
      </GridTable>
      {Object.keys(formState.errors).length > 0 && <div className="text-danger small mb-2">有欄位尚未選擇，請檢查標紅的專案或工作項目。</div>}

      {!readOnly && !isFutureWeek && (
        <BtnArea>
          <button className="btn btn-outline-primary" onClick={() => save(false)}>
            <i className="bi bi-save me-1" />
            暫存
          </button>
          <button className="btn btn-primary" onClick={() => save(true)}>
            <i className="bi bi-send me-1" />
            送出審核
          </button>
        </BtnArea>
      )}
      {isFutureWeek && <p className="text-muted text-center">未來的週次還不能填報。</p>}
    </>
  );
};
export default TaskFill;
