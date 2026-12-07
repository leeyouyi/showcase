import { useForm, useWatch } from "react-hook-form";
import { planApi } from "@/api/PlanApi";
import { AlertDialog, ConfirmDialog, PageDialog } from "@/common/CoreLibrary/BaseUI/Dialogs";
import { formatDate } from "@/common/CoreLibrary/utils";
import { FormCheckbox, FormDatePicker, FormInput, FormSelect, FormTextArea } from "@/common/ReactHookForm";
import { GridForm, requiredSign } from "@/common/UILibrary/GridForm";
import { BtnArea, Progress, TitleBar } from "@/common/UILibrary/Layout";
import { MemberItem, ProjectItem, WbsItem } from "@/models/ProjectModels";
import { durationDays, useWbsTree, WbsNode } from "../components/useWbsTree";

interface FormModel {
  Work_SN: number;
  Parent_Work_SN: number;
  Work_ID: string;
  Work_Name: string;
  Contact_User_SN: number | "";
  Estimate_Start_Date: string;
  Estimate_End_Date: string;
  Work_Hours: number | "";
  Progress_PCT: number;
  Is_Milestone: boolean;
  Description: string;
}

const WbsForm = ({ project, item, parent, members, close, saved }: { project: ProjectItem; item?: WbsItem; parent?: WbsItem; members: MemberItem[]; close: () => void; saved: () => void }) => {
  const isPhase = item ? item.Parent_Work_SN === 0 : !parent;
  const start = item?.Estimate_Start_Date ?? parent?.Estimate_Start_Date ?? project.Start_Date;
  const { control, handleSubmit } = useForm<FormModel>({
    defaultValues: {
      Work_SN: item?.Work_SN ?? 0,
      Parent_Work_SN: item?.Parent_Work_SN ?? parent?.Work_SN ?? 0,
      Work_ID: item?.Work_ID ?? "",
      Work_Name: item?.Work_Name ?? "",
      Contact_User_SN: item?.Contact_User_SN ?? project.PM_User_SN,
      Estimate_Start_Date: formatDate(start, "yyyy-MM-dd"),
      Estimate_End_Date: formatDate(item?.Estimate_End_Date ?? parent?.Estimate_End_Date ?? project.End_Date, "yyyy-MM-dd"),
      Work_Hours: item?.Work_Hours ?? 40,
      Progress_PCT: item?.Progress_PCT ?? 0,
      Is_Milestone: item?.Is_Milestone ?? false,
      Description: item?.Description ?? "",
    },
  });
  const milestone = useWatch({ control, name: "Is_Milestone" });
  const startDate = useWatch({ control, name: "Estimate_Start_Date" });

  const onSubmit = async (f: FormModel) => {
    const { data } = await planApi.saveWbs({
      ...f,
      Project_SN: project.Project_SN,
      Contact_User_SN: Number(f.Contact_User_SN),
      Work_Hours: isPhase ? 0 : Number(f.Work_Hours),
      Estimate_Start_Date: f.Estimate_Start_Date as unknown as Date,
      Estimate_End_Date: f.Estimate_End_Date as unknown as Date,
    });
    AlertDialog(data);
    if (data.Success) {
      close();
      saved();
    }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {parent && (
        <p className="text-muted small">
          <i className="bi bi-diagram-3 me-1" />
          新增在「{parent.Work_ID} {parent.Work_Name}」底下，編號會自動產生。
        </p>
      )}
      <GridForm
        gridCols={["22%", "78%"]}
        mGrids={[
          { t: requiredSign("工作名稱"), child: <FormInput control={control} name="Work_Name" maxLength={40} rules={{ required: "請輸入工作名稱", maxLength: { value: 40, message: "最多 40 字" } }} /> },
          {
            t: requiredSign("負責人"),
            child: (
              <FormSelect
                control={control}
                name="Contact_User_SN"
                placeholder="請選擇"
                options={members.filter((m) => m.Is_Valid).map((m) => ({ text: `${m.User_Name}（${m.Role_Name}）`, value: m.User_SN }))}
                rules={{ required: "請選擇負責人" }}
              />
            ),
          },
          { t: "類型", show: !isPhase, child: <FormCheckbox control={control} name="Is_Milestone" label="里程碑（只需一個日期，不計工時）" /> },
          {
            t: requiredSign(milestone ? "里程碑日期" : "預計期間"),
            child: (
              <div className="d-flex align-items-center gap-2 date-range">
                <FormDatePicker control={control} name="Estimate_Start_Date" rules={{ required: "請選擇日期" }} aria-label="預計開始" />
                {!milestone && (
                  <>
                    <span>~</span>
                    <FormDatePicker
                      control={control}
                      name="Estimate_End_Date"
                      min={startDate}
                      rules={{ required: "請選擇日期", validate: (v) => !startDate || v >= startDate || "完成日不可早於開始日" }}
                      aria-label="預計完成"
                    />
                  </>
                )}
              </div>
            ),
          },
          {
            t: requiredSign("預估工時"),
            show: !isPhase && !milestone,
            child: (
              <div className="input-group has-validation" style={{ maxWidth: 220 }}>
                <FormInput control={control} name="Work_Hours" type="number" min={1} rules={{ required: "請輸入預估工時", min: { value: 1, message: "至少 1 小時" } }} />
                <span className="input-group-text">小時</span>
              </div>
            ),
          },
          { t: "說明", child: <FormTextArea control={control} name="Description" rows={3} placeholder="交付內容、驗收標準…" /> },
        ]}
      />
      {isPhase && <p className="small text-muted mt-2">階段的工時、進度與期間由底下的工作項目自動彙總。</p>}
      <BtnArea>
        <button type="button" className="btn btn-outline-secondary" onClick={close}>
          取消
        </button>
        <button className="btn btn-primary">
          <i className="bi bi-save me-1" />
          存檔
        </button>
      </BtnArea>
    </form>
  );
};

const WbsTab = ({ project, wbs, members, editable, reload }: { project: ProjectItem; wbs: WbsItem[]; members: MemberItem[]; editable: boolean; reload: () => void }) => {
  const { visible, collapsed, toggle, expandAll, collapseAll } = useWbsTree(wbs);
  const totalHours = wbs.filter((w) => w.Parent_Work_SN === 0).reduce((s, w) => s + w.Work_Hours, 0);

  const edit = (item?: WbsItem, parent?: WbsItem) =>
    PageDialog({
      title: item ? `編輯 ${item.Work_ID} ${item.Work_Name}` : parent ? "新增工作項目" : "新增階段",
      size: "lg",
      body: (close) => <WbsForm project={project} item={item} parent={parent} members={members} close={close} saved={reload} />,
    });
  const del = (w: WbsNode) =>
    ConfirmDialog({
      message: `確定刪除「${w.Work_ID} ${w.Work_Name}」？`,
      confirmText: "刪除",
      onConfirm: async () => {
        const { data } = await planApi.deleteWbs(w.Work_SN);
        AlertDialog(data);
        if (data.Success) reload();
      },
    });

  return (
    <>
      <TitleBar iconName="bi-diagram-3" text={`工作分解結構（預估 ${totalHours.toLocaleString()} 小時）`}>
        <button className="btn btn-sm btn-outline-secondary" onClick={collapsed.length ? expandAll : collapseAll}>
          <i className={`bi ${collapsed.length ? "bi-arrows-expand" : "bi-arrows-collapse"} me-1`} />
          {collapsed.length ? "全部展開" : "全部收合"}
        </button>
        {editable && (
          <button className="btn btn-sm btn-primary" onClick={() => edit()}>
            <i className="bi bi-plus-lg me-1" />
            新增階段
          </button>
        )}
      </TitleBar>
      <div className="data-grid">
        <div className="data-grid-scroll">
          <table className="table wbs-table align-middle mb-0">
            <thead>
              <tr>
                <th style={{ minWidth: 280 }}>工作項目</th>
                <th>負責人</th>
                <th>預計期間</th>
                <th className="text-end">工期</th>
                <th className="text-end">預估工時</th>
                <th style={{ width: 160 }}>進度</th>
                {editable && <th style={{ width: 120 }} />}
              </tr>
            </thead>
            <tbody>
              {visible.map((w) => (
                <tr key={w.Work_SN} className={`depth-${w.depth} ${w.overdue ? "overdue" : ""}`}>
                  <td data-label="工作項目">
                    <div className="wbs-name" style={{ paddingLeft: w.depth * 22 }}>
                      {w.hasChildren ? (
                        <button className="btn btn-sm btn-link p-0 wbs-toggle" onClick={() => toggle(w.Work_SN)} aria-label={collapsed.includes(w.Work_SN) ? "展開" : "收合"}>
                          <i className={`bi ${collapsed.includes(w.Work_SN) ? "bi-caret-right-fill" : "bi-caret-down-fill"}`} />
                        </button>
                      ) : (
                        <span className="wbs-toggle" />
                      )}
                      {w.Is_Milestone && <i className="bi bi-diamond-fill text-warning" title="里程碑" />}
                      <span className="wbs-id">{w.Work_ID}</span>
                      <span className={w.depth === 0 ? "fw-semibold" : ""}>{w.Work_Name}</span>
                      {w.overdue && <span className="state-badge tone-danger ms-1">逾期</span>}
                    </div>
                  </td>
                  <td data-label="負責人">{w.Contact_User_Name}</td>
                  <td data-label="預計期間" className="text-nowrap">
                    {w.Is_Milestone ? formatDate(w.Estimate_End_Date) : `${formatDate(w.Estimate_Start_Date, "MM/dd")} – ${formatDate(w.Estimate_End_Date, "MM/dd")}`}
                  </td>
                  <td data-label="工期" className="text-end">
                    {w.Is_Milestone ? "—" : `${durationDays(w)} 天`}
                  </td>
                  <td data-label="預估工時" className="text-end">
                    {w.Is_Milestone ? "—" : `${w.Work_Hours} h`}
                  </td>
                  <td data-label="進度">{w.Is_Milestone ? w.Progress_PCT >= 100 ? <span className="text-success"><i className="bi bi-check-circle-fill me-1" />已達成</span> : <span className="text-muted">未達成</span> : <Progress value={w.Progress_PCT} size="sm" />}</td>
                  {editable && (
                    <td className="text-nowrap text-end">
                      {w.depth === 0 && (
                        <button className="btn btn-sm btn-link" title="新增子項目" aria-label="新增子項目" onClick={() => edit(undefined, w)}>
                          <i className="bi bi-plus-square" />
                        </button>
                      )}
                      <button className="btn btn-sm btn-link" title="編輯" aria-label="編輯" onClick={() => edit(w)}>
                        <i className="bi bi-pencil" />
                      </button>
                      <button className="btn btn-sm btn-link text-danger" title="刪除" aria-label="刪除" onClick={() => del(w)}>
                        <i className="bi bi-trash" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
export default WbsTab;
