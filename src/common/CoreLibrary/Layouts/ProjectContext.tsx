import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { projectApi } from "@/api/ProjectApi";
import { ProjectItem } from "@/models/ProjectModels";

/**
 * 目前選取的專案：上方列切換專案後，所有專案頁面（規劃、WBS、儀表板）跟著切換。
 * 選擇會記在 sessionStorage，重新整理後保留。
 */
interface ProjectContextObj {
  projects: ProjectItem[];
  project: ProjectItem | null;
  setProjectSN: (sn: number) => void;
  reload: () => Promise<void>;
}
const ProjectContext = createContext<ProjectContextObj>({
  projects: [],
  project: null,
  setProjectSN: () => undefined,
  reload: async () => undefined,
});
const KEY = "lumen.project";

export const ProjectProvider = ({ children }: { children: ReactNode }) => {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [sn, setSn] = useState<number>(() => Number(sessionStorage.getItem(KEY)) || 0);

  const reload = useCallback(async () => {
    const { data } = await projectApi.getOwnProjectList();
    setProjects(data);
    setSn((cur) => (data.some((p) => p.Project_SN === cur) ? cur : data[0]?.Project_SN ?? 0));
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);

  const setProjectSN = useCallback((v: number) => {
    sessionStorage.setItem(KEY, String(v));
    setSn(v);
  }, []);

  const value = useMemo(
    () => ({ projects, project: projects.find((p) => p.Project_SN === sn) ?? null, setProjectSN, reload }),
    [projects, sn, setProjectSN, reload]
  );
  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
};
export const useProject = () => useContext(ProjectContext);
