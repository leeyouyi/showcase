import { useCallback, useEffect, useState } from "react";
import { planApi } from "@/api/PlanApi";
import { usePageTitle } from "@/common/CoreLibrary/Layouts/usePageTitle";
import { useProject } from "@/common/CoreLibrary/Layouts/ProjectContext";
import { GridTabs } from "@/common/UILibrary/Layout";
import { MemberItem, RiskItem, WbsItem } from "@/models/ProjectModels";
import ProjectHeader, { canEdit } from "../components/ProjectHeader";
import NoProject from "../components/NoProject";
import MembersTab from "./MembersTab";
import WbsTab from "./WbsTab";
import RisksTab from "./RisksTab";

type TabKey = "member" | "wbs" | "risk";

/** 專案規劃：成員、WBS、風險與機會。切換右上角專案時自動重新載入 */
const Planning = () => {
  usePageTitle("專案規劃");
  const { project, reload: reloadProjects } = useProject();
  const [tab, setTab] = useState<TabKey>("wbs");
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [wbs, setWbs] = useState<WbsItem[]>([]);
  const [risks, setRisks] = useState<RiskItem[]>([]);
  const sn = project?.Project_SN ?? 0;

  const loadMembers = useCallback(async () => setMembers((await planApi.getMembers(sn)).data), [sn]);
  const loadWbs = useCallback(async () => {
    setWbs((await planApi.getWbs(sn)).data);
    reloadProjects(); // 進度會影響專案整體進度
  }, [sn, reloadProjects]);
  const loadRisks = useCallback(async () => setRisks((await planApi.getRisks(sn)).data), [sn]);

  useEffect(() => {
    if (!sn) return;
    Promise.all([planApi.getMembers(sn), planApi.getWbs(sn), planApi.getRisks(sn)]).then(([m, w, r]) => {
      setMembers(m.data);
      setWbs(w.data);
      setRisks(r.data);
    });
  }, [sn]);

  if (!project) return <NoProject />;
  const editable = canEdit(project);
  return (
    <>
      <ProjectHeader project={project} />
      {!editable && (
        <div className="alert alert-warning py-2">
          <i className="bi bi-eye me-2" />
          {project.State === "已結案" ? "專案已結案，" : `你不是本專案的 PM（PM：${project.PM_User_Name}），`}只能檢視。
        </div>
      )}
      <GridTabs<TabKey>
        items={[
          { key: "member", text: "成員", count: members.filter((m) => m.Is_Valid).length, icon: "bi-people" },
          { key: "wbs", text: "WBS", count: wbs.filter((w) => w.Parent_Work_SN !== 0).length, icon: "bi-diagram-3" },
          { key: "risk", text: "風險與機會", count: risks.filter((r) => r.State !== "已關閉").length, icon: "bi-shield-exclamation" },
        ]}
        active={tab}
        onChange={setTab}
      >
        {tab === "member" && <MembersTab project={project} members={members} editable={editable} reload={loadMembers} />}
        {tab === "wbs" && <WbsTab project={project} wbs={wbs} members={members} editable={editable} reload={loadWbs} />}
        {tab === "risk" && <RisksTab project={project} risks={risks} members={members} editable={editable} reload={loadRisks} />}
      </GridTabs>
    </>
  );
};
export default Planning;
