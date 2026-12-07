import { apiClient } from "@/common/CoreLibrary/httpClient";
import { ExecuteResult } from "@/models/CoreModel/ExecuteResult";
import { AlertGroup, FlowActionModel, ToDoItem } from "@/models/WorkFlowModels";

const baseService = "WorkFlow";
export const workflowApi = {
  getToDoList: () => apiClient.get<ToDoItem[]>(`${baseService}/GetToDoList`),
  getWaitingList: () => apiClient.get<ToDoItem[]>(`${baseService}/GetWaitingList`),
  getProjectAlertList: () => apiClient.get<AlertGroup[]>(`${baseService}/GetProjectAlertList`),
  approve: (model: FlowActionModel) => apiClient.post<ExecuteResult>(`${baseService}/Approve`, model),
  reject: (model: FlowActionModel) => apiClient.post<ExecuteResult>(`${baseService}/Reject`, model),
};
