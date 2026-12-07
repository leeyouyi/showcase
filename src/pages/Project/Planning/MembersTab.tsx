import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { planApi } from "@/api/PlanApi";
import { projectApi } from "@/api/ProjectApi";
import { AlertDialog, ConfirmDialog, PageDialog } from "@/common/CoreLibrary/BaseUI/Dialogs";
import { formatDate } from "@/common/CoreLibrary/utils";
import { FormCheckbox, FormDatePicker, FormInput, FormRadioGroup, FormSelect } from "@/common/ReactHookForm";
import DataGrid, { GridColumn } from "@/common/UILibrary/DataGrid";
import { GridForm, requiredSign } from "@/common/UILibrary/GridForm";
import { BtnArea, StateBadge, TitleBar } from "@/common/UILibrary/Layout";
import { MemberItem, ProjectItem, UserOption } from "@/models/ProjectModels";

const roles = ["專案經理", "設計師", "前端工程師", "後端工程師", "測試工程師", "系統架構師", "維運工程師", "資安顧問", "專案贊助人"];

interface FormModel {
  Member_SN: number;
  User_SN: number | "";
  Member_Type: MemberItem["Member_Type"];
  Role_Name: string;
  Allocation_PCT: number | "";
  Join_Date: string;
  Is_Valid: boolean;
}

const MemberForm = ({ project, item, close, saved }: { project: ProjectItem; item?: MemberItem; close: () => void; saved: () => void }) => {
  const [users, setUsers] = useState<UserOption[]>([]);
  useEffect(() => {
    projectApi.getUserOptions().then(({ data }) => setUsers(data));
  }, []);
  const { control, handleSubmit, reset, getValues } = useForm<FormModel>({
    defaultValues: {
      Member_SN: item?.Member_SN ?? 0,
      User_SN: item?.User_SN ?? "",
      Member_Type: item?.Member_Type ?? "內部成員",
      Role_Name: item?.Role_Name ?? "前端工程師",
      Allocation_PCT: item?.Allocation_PCT ?? 50,
      Join_Date: formatDate(item?.Join_Date ?? new Date(), "yyyy-MM-dd"),
      Is_Valid: item?.Is_Valid ?? true,
    },
  });
  // 選項載入後重設一次，讓編輯模式的下拉選單顯示原本的值
  useEffect(() => {
    if (users.length) reset(getValues());
  }, [users, reset, getValues]);
  const onSubmit = async (f: FormModel) => {
    const { data } = await planApi.saveMember({ ...f, Project_SN: project.Project_SN, User_SN: Number(f.User_SN), Allocation_PCT: Number(f.Allocation_PCT), Join_Date: f.Join_Date as unknown as Date });
    AlertDialog(data);
    if (data.Success) {
      close();
      saved();
    }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <GridForm
        gridCols={["25%", "75%"]}
        mGrids={[
          {
            t: requiredSign("成員"),
            child: <FormSelect control={control} name="User_SN" placeholder="請選擇" disabled={!!item} options={users.map((u) => ({ text: `${u.User_Name}（${u.Dept_Name}）`, value: u.User_SN }))} rules={{ required: "請選擇成員" }} />,
          },
          {
            t: "成員類別",
            child: (
              <FormRadioGroup
                control={control}
                name="Member_Type"
                options={[
                  { text: "內部成員", value: "內部成員" },
                  { text: "外部顧問", value: "外部顧問" },
                ]}
              />
            ),
          },
          { t: requiredSign("專案角色"), child: <FormSelect control={control} name="Role_Name" options={roles.map((r) => ({ text: r, value: r }))} rules={{ required: "請選擇角色" }} /> },
          {
            t: requiredSign("投入比例"),
            child: (
              <div className="input-group has-validation">
                <FormInput
                  control={control}
                  name="Allocation_PCT"
                  type="number"
                  min={1}
                  max={100}
                  rules={{ required: "請輸入投入比例", min: { value: 1, message: "最少 1%" }, max: { value: 100, message: "最多 100%" } }}
                />
                <span className="input-group-text">%</span>
              </div>
            ),
          },
          { t: "加入日期", child: <FormDatePicker control={control} name="Join_Date" /> },
          { t: "狀態", child: <FormCheckbox control={control} name="Is_Valid" label="在專案中" /> },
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

const MembersTab = ({ project, members, editable, reload }: { project: ProjectItem; members: MemberItem[]; editable: boolean; reload: () => void }) => {
  const [showLeft, setShowLeft] = useState(false);

  const edit = (item?: MemberItem) =>
    PageDialog({ title: item ? `編輯成員：${item.User_Name}` : "新增成員", size: "lg", body: (close) => <MemberForm project={project} item={item} close={close} saved={reload} /> });
  const del = (m: MemberItem) =>
    ConfirmDialog({
      message: `確定要把 ${m.User_Name} 移出專案？`,
      confirmText: "移除",
      onConfirm: async () => {
        const { data } = await planApi.deleteMember(m.Member_SN);
        AlertDialog(data);
        if (data.Success) reload();
      },
    });

  const columns: GridColumn<MemberItem>[] = [
    {
      field: "User_Name",
      title: "姓名",
      cell: (m) => (
        <div className="d-flex align-items-center gap-2">
          <span className="avatar sm">{m.User_Name.slice(-2)}</span>
          <div>
            <div className="fw-semibold">{m.User_Name}</div>
            <div className="small text-muted">{m.Dept_Name}</div>
          </div>
        </div>
      ),
    },
    { field: "Role_Name", title: "專案角色" },
    { field: "Member_Type", title: "類別", cell: (m) => <span className={`state-badge tone-${m.Member_Type === "外部顧問" ? "warning" : "info"}`}>{m.Member_Type}</span> },
    {
      field: "Allocation_PCT",
      title: "投入比例",
      align: "right",
      cell: (m) => (
        <div className="allocation">
          <div className="allocation-bar" style={{ width: `${m.Allocation_PCT}%` }} />
          <span>{m.Allocation_PCT}%</span>
        </div>
      ),
    },
    { field: "Join_Date", title: "加入日期", hideOnMobile: true },
    { field: "Is_Valid", title: "狀態", align: "center", cell: (m) => <StateBadge state={m.Is_Valid ? "執行中" : "已結案"} /> },
  ];
  if (editable)
    columns.push({
      title: "",
      width: 100,
      align: "center",
      cell: (m) => (
        <>
          <button className="btn btn-sm btn-link" onClick={() => edit(m)} aria-label="編輯">
            <i className="bi bi-pencil" />
          </button>
          <button className="btn btn-sm btn-link text-danger" onClick={() => del(m)} aria-label="移除">
            <i className="bi bi-person-dash" />
          </button>
        </>
      ),
    });

  const list = showLeft ? members : members.filter((m) => m.Is_Valid);
  return (
    <>
      <TitleBar iconName="bi-people" text="專案成員">
        <div className="form-check form-switch mb-0 me-2">
          <input className="form-check-input" type="checkbox" id="show-left" checked={showLeft} onChange={(e) => setShowLeft(e.target.checked)} />
          <label className="form-check-label small" htmlFor="show-left">
            顯示已離開成員
          </label>
        </div>
        {editable && (
          <button className="btn btn-sm btn-primary" onClick={() => edit()}>
            <i className="bi bi-person-plus me-1" />
            新增成員
          </button>
        )}
      </TitleBar>
      <DataGrid data={list} columns={columns} dataItemKey="Member_SN" pageable={false} />
    </>
  );
};
export default MembersTab;
