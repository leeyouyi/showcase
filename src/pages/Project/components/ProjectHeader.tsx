import { ReactNode } from "react";
import { authUtil } from "@/common/CoreLibrary/Auth/authUtil";
import { formatDate } from "@/common/CoreLibrary/utils";
import { Progress, StateBadge } from "@/common/UILibrary/Layout";
import { ProjectItem } from "@/models/ProjectModels";

/** 專案頁共用的頂部資訊卡 */
const ProjectHeader = ({ project, children }: { project: ProjectItem; children?: ReactNode }) => {
  const today = new Date();
  const span = +project.End_Date - +project.Start_Date;
  const plan = Math.round(Math.min(1, Math.max(0, (+today - +project.Start_Date) / span)) * 100);
  return (
    <section className="project-header">
      <div className="project-header-main">
        <div className="project-code">{project.Project_Code}</div>
        <h2>
          {project.Project_Name} <StateBadge state={project.State} />
        </h2>
        <div className="project-meta">
          <span>
            <i className="bi bi-building" />
            {project.Client_Name}
          </span>
          <span>
            <i className="bi bi-tag" />
            {project.Service_Type}
          </span>
          <span>
            <i className="bi bi-person-badge" />
            PM {project.PM_User_Name}
          </span>
          <span>
            <i className="bi bi-calendar-range" />
            {formatDate(project.Start_Date)} – {formatDate(project.End_Date)}
          </span>
        </div>
      </div>
      <div className="project-header-side">
        <div className="small text-muted mb-1">整體進度（直線為時程應達到的進度）</div>
        <Progress value={project.Progress_PCT} plan={project.State === "執行中" ? plan : undefined} />
        {children}
      </div>
    </section>
  );
};
export default ProjectHeader;

/** 目前使用者是否為此專案 PM（只有 PM 可以編輯規劃） */
export const canEdit = (p: ProjectItem | null) => !!p && p.PM_User_SN === authUtil.authUser.User.User_SN && p.State !== "已結案";
