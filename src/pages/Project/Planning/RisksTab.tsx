import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { planApi } from "@/api/PlanApi";
import { AlertDialog, PageDialog } from "@/common/CoreLibrary/BaseUI/Dialogs";
import { FormRadioGroup, FormInput, FormSelect, FormTextArea } from "@/common/ReactHookForm";
import { GridForm, requiredSign } from "@/common/UILibrary/GridForm";
import { BtnArea, StateBadge, TitleBar, Empty } from "@/common/UILibrary/Layout";
import { MemberItem, ProjectItem, RiskItem } from "@/models/ProjectModels";

const levelText = ["", "很低", "低", "中", "高", "很高"];
const scoreTone = (s: number) => (s >= 15 ? "danger" : s >= 8 ? "warning" : "success");
const levels = [1, 2, 3, 4, 5].map((v) => ({ text: `${v} ${levelText[v]}`, value: v }));

const RiskForm = ({ project, item, members, close, saved }: { project: ProjectItem; item?: RiskItem; members: MemberItem[]; close: () => void; saved: () => void }) => {
  const { control, handleSubmit } = useForm<RiskItem>({
    defaultValues: item ?? { Risk_SN: 0, Risk_Type: "風險", Title: "", Probability: 3, Impact: 3, Owner_User_Name: project.PM_User_Name, Response: "", State: "監控中" },
  });
  const onSubmit = async (f: RiskItem) => {
    const { data } = await planApi.saveRisk({ ...f, Project_SN: project.Project_SN });
    AlertDialog(data);
    if (data.Success) {
      close();
      saved();
    }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <GridForm
        gridCols={["22%", "78%"]}
        mGrids={[
          {
            t: "類型",
            child: (
              <FormRadioGroup
                control={control}
                name="Risk_Type"
                options={[
                  { text: "風險（可能造成負面影響）", value: "風險" },
                  { text: "機會（可能帶來正面效益）", value: "機會" },
                ]}
              />
            ),
          },
          { t: requiredSign("標題"), child: <FormInput control={control} name="Title" rules={{ required: "請輸入標題" }} /> },
          {
            t: "發生機率／影響",
            child: (
              <div className="d-flex gap-2">
                <FormSelect control={control} name="Probability" options={levels} aria-label="發生機率" />
                <FormSelect control={control} name="Impact" options={levels} aria-label="影響程度" />
              </div>
            ),
          },
          { t: "負責人", child: <FormSelect control={control} name="Owner_User_Name" options={members.filter((m) => m.Is_Valid).map((m) => ({ text: m.User_Name, value: m.User_Name }))} /> },
          { t: "因應對策", child: <FormTextArea control={control} name="Response" rows={3} /> },
          { t: "狀態", child: <FormSelect control={control} name="State" options={["監控中", "處理中", "已關閉"].map((s) => ({ text: s, value: s }))} /> },
        ]}
      />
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

/** 5×5 風險矩陣：點格子篩選 */
export const RiskMatrix = ({ risks, selected, onSelect }: { risks: { Probability: number; Impact: number; Count?: number }[]; selected?: string; onSelect?: (k: string | undefined) => void }) => {
  const count = (p: number, i: number) => risks.filter((r) => r.Probability === p && r.Impact === i).reduce((s, r) => s + (r.Count ?? 1), 0);
  return (
    <div className="risk-matrix" role="grid" aria-label="風險矩陣">
      <div className="risk-matrix-y">發生機率 →</div>
      <div className="risk-matrix-grid">
        {[5, 4, 3, 2, 1].map((p) =>
          [1, 2, 3, 4, 5].map((i) => {
            const n = count(p, i);
            const k = `${p}-${i}`;
            return (
              <button key={k} className={`risk-cell tone-${scoreTone(p * i)} ${selected === k ? "selected" : ""}`} disabled={!onSelect || !n} onClick={() => onSelect?.(selected === k ? undefined : k)} title={`機率 ${p} × 影響 ${i} = ${p * i}`}>
                {n || ""}
              </button>
            );
          })
        )}
      </div>
      <div className="risk-matrix-x">影響程度 →</div>
    </div>
  );
};

const RisksTab = ({ project, risks, members, editable, reload }: { project: ProjectItem; risks: RiskItem[]; members: MemberItem[]; editable: boolean; reload: () => void }) => {
  const [cell, setCell] = useState<string>();
  const [showClosed, setShowClosed] = useState(false);
  const list = useMemo(
    () =>
      risks
        .filter((r) => showClosed || r.State !== "已關閉")
        .filter((r) => !cell || `${r.Probability}-${r.Impact}` === cell)
        .sort((a, b) => b.Probability * b.Impact - a.Probability * a.Impact),
    [risks, cell, showClosed]
  );
  const edit = (item?: RiskItem) => PageDialog({ title: item ? "編輯風險／機會" : "新增風險／機會", body: (close) => <RiskForm project={project} item={item} members={members} close={close} saved={reload} /> });

  return (
    <>
      <TitleBar iconName="bi-shield-exclamation" text="風險與機會">
        <div className="form-check form-switch mb-0 me-2">
          <input className="form-check-input" type="checkbox" id="show-closed" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} />
          <label className="form-check-label small" htmlFor="show-closed">
            顯示已關閉
          </label>
        </div>
        {editable && (
          <button className="btn btn-sm btn-primary" onClick={() => edit()}>
            <i className="bi bi-plus-lg me-1" />
            新增
          </button>
        )}
      </TitleBar>
      <div className="risk-layout">
        <div>
          <RiskMatrix risks={risks.filter((r) => r.State !== "已關閉" || showClosed)} selected={cell} onSelect={setCell} />
          <p className="small text-muted mt-2 mb-0">分數 = 機率 × 影響。點格子可以篩選右側清單。</p>
        </div>
        <div className="risk-list">
          {list.map((r) => (
            <div key={r.Risk_SN} className={`risk-item ${r.State === "已關閉" ? "closed" : ""}`}>
              <span className={`risk-score tone-${r.Risk_Type === "機會" ? "info" : scoreTone(r.Probability * r.Impact)}`}>{r.Probability * r.Impact}</span>
              <div className="flex-grow-1">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <StateBadge state={r.Risk_Type} />
                  <strong>{r.Title}</strong>
                  <StateBadge state={r.State} />
                </div>
                <div className="small text-muted mt-1">
                  機率 {levelText[r.Probability]}・影響 {levelText[r.Impact]}・負責人 {r.Owner_User_Name}
                </div>
                {r.Response && (
                  <div className="small mt-1">
                    <i className="bi bi-arrow-return-right me-1 text-muted" />
                    {r.Response}
                  </div>
                )}
              </div>
              {editable && (
                <button className="btn btn-sm btn-link" onClick={() => edit(r)} aria-label="編輯">
                  <i className="bi bi-pencil" />
                </button>
              )}
            </div>
          ))}
          {!list.length && <Empty text="沒有符合條件的項目" />}
        </div>
      </div>
    </>
  );
};
export default RisksTab;
