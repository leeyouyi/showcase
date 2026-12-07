import { apiClient } from "@/common/CoreLibrary/httpClient";
import { ExecuteResult } from "@/models/CoreModel/ExecuteResult";
import { MemberItem, RiskItem, WbsItem } from "@/models/ProjectModels";

const baseService = "Plan";
export const planApi = {
  getMembers: (projectSN: number) => apiClient.get<MemberItem[]>(`${baseService}/GetMembers/${projectSN}`),
  saveMember: (model: Partial<MemberItem>) => apiClient.post<ExecuteResult>(`${baseService}/SaveMember`, model),
  deleteMember: (memberSN: number) => apiClient.delete<ExecuteResult>(`${baseService}/DeleteMember/${memberSN}`),
  getWbs: (projectSN: number) => apiClient.get<WbsItem[]>(`${baseService}/GetWbs/${projectSN}`),
  saveWbs: (model: Partial<WbsItem>) => apiClient.post<ExecuteResult>(`${baseService}/SaveWbs`, model),
  deleteWbs: (workSN: number) => apiClient.delete<ExecuteResult>(`${baseService}/DeleteWbs/${workSN}`),
  updateProgress: (items: { Work_SN: number; Progress_PCT: number }[]) =>
    apiClient.post<ExecuteResult>(`${baseService}/UpdateProgress`, items),
  getRisks: (projectSN: number) => apiClient.get<RiskItem[]>(`${baseService}/GetRisks/${projectSN}`),
  saveRisk: (model: Partial<RiskItem>) => apiClient.post<ExecuteResult>(`${baseService}/SaveRisk`, model),
};
