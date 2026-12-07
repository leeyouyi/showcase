import { apiClient } from "@/common/CoreLibrary/httpClient";
import { ExecuteResult, PageQuery, PageResult } from "@/models/CoreModel/ExecuteResult";
import { ProjectDashboard, ProjectItem, ProjectQueryFilter, UserOption } from "@/models/ProjectModels";

const baseService = "Project";
export const projectApi = {
  getOwnProjectList: () => apiClient.post<ProjectItem[]>(`${baseService}/GetOwnProjectList`, {}),
  query: (q: PageQuery<ProjectQueryFilter>) => apiClient.post<PageResult<ProjectItem>>(`${baseService}/Query`, q),
  get: (sn: number) => apiClient.get<ProjectItem>(`${baseService}/Get/${sn}`),
  save: (model: Partial<ProjectItem>) => apiClient.post<ExecuteResult<number>>(`${baseService}/Save`, model),
  getDashboard: (sn: number) => apiClient.get<ProjectDashboard>(`${baseService}/GetDashboard/${sn}`),
  getUserOptions: () => apiClient.get<UserOption[]>(`${baseService}/GetUserOptions`),
};
