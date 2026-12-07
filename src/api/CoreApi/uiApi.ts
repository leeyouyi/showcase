import { apiClient } from "@/common/CoreLibrary/httpClient";
import { MenuItem } from "@/models/CoreModel/MenuModels";
import { ExecuteResult } from "@/models/CoreModel/ExecuteResult";

const baseService = "UI";
export const uiApi = {
  getMenu: () => apiClient.get<MenuItem[]>(`${baseService}/GetMenu`),
  resetDemo: () => apiClient.post<ExecuteResult>(`Demo/Reset`, {}),
};
