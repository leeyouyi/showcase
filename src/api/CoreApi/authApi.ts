import { apiClient } from "@/common/CoreLibrary/httpClient";
import { ExecuteResult } from "@/models/CoreModel/ExecuteResult";
import { AuthUserTokenObj, LoginModel } from "@/models/CoreModel/AuthUserObj";

const baseService = "Auth";

export const authApi = {
  login: (model: LoginModel) => apiClient.post<ExecuteResult<AuthUserTokenObj>>(`${baseService}/login`, model),
  refresh: () => apiClient.post<ExecuteResult<AuthUserTokenObj>>(`${baseService}/refresh`, {}),
  logout: () => apiClient.post<ExecuteResult>(`${baseService}/logout`, {}),
};
