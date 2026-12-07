import { apiClient } from "@/common/CoreLibrary/httpClient";
import { ExecuteResult } from "@/models/CoreModel/ExecuteResult";
import { OverviewDimension, ReviewItem, TaskOverview, WeekSheet, WorkOption } from "@/models/TaskModels";

const baseService = "Task";
export const taskApi = {
  getWorkOptions: () => apiClient.get<WorkOption[]>(`${baseService}/GetWorkOptions`),
  getWeekSheet: (weekStart: string) => apiClient.get<WeekSheet>(`${baseService}/GetWeekSheet`, { params: { weekStart } }),
  saveWeekSheet: (sheet: WeekSheet, submit: boolean) => apiClient.post<ExecuteResult>(`${baseService}/SaveWeekSheet`, { ...sheet, Submit: submit }),
  getReviewList: (state: string) => apiClient.get<ReviewItem[]>(`${baseService}/GetReviewList`, { params: { state } }),
  approve: (sheetSNs: number[]) => apiClient.post<ExecuteResult>(`${baseService}/Approve`, { Sheet_SNs: sheetSNs }),
  reject: (sheetSN: number, note: string) => apiClient.post<ExecuteResult>(`${baseService}/Reject`, { Sheet_SN: sheetSN, Note: note }),
  getOverview: (month: string, dimension: OverviewDimension, userSN?: number) =>
    apiClient.get<TaskOverview>(`${baseService}/GetOverview`, { params: { month, dimension, userSN } }),
};
