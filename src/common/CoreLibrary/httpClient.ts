/* eslint-disable @typescript-eslint/no-explicit-any */
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { API_URL, USE_MOCK } from "@/config";
import store from "@/store";
import { decremented, incremented } from "@/store/features/loadingSlice";
import { mockAdapter } from "@/mock/adapter";
import { ExecuteResult } from "@/models/CoreModel/ExecuteResult";
import { authUtil } from "./Auth/authUtil";
import { authHeader } from "./Auth/authHeader";
import { AlertDialog, DialogType } from "./BaseUI/Dialogs";
import { formatDate, parseDate } from "./utils";

// axios 用 JSON.stringify 序列化，預設會把日期轉成 UTC；改成送本地時間字串
Date.prototype.toJSON = function () {
  return formatDate(this, "yyyy-MM-ddTHH:mm:ss");
};

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const apiClient = axios.create({
  baseURL: `${API_URL}/`,
  withCredentials: true, // Refresh Token 放在 HttpOnly Cookie
  // 純前端 Demo：請求交給瀏覽器內的 mock 後端處理
  ...(USE_MOCK && { adapter: mockAdapter }),
});

apiClient.interceptors.request.use(
  (config) => {
    store.dispatch(incremented());
    const token = authHeader();
    if (token) config.headers.Authorization = token;
    return config;
  },
  (error) => {
    store.dispatch(decremented());
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => {
    store.dispatch(decremented());
    handleDates(response.data);
    return response;
  },
  async (error: AxiosError<{ Message?: string }>) => {
    store.dispatch(decremented());
    const originalConfig = error.config as RetryConfig | undefined;
    const isTokenApi = /Auth\/(refresh|logout|login)/.test(originalConfig?.url ?? "");
    if (originalConfig && error.response && !isTokenApi) {
      // Access Token 過期：先換新 Token，再重送原本的請求
      if (error.response.status === 401 && !originalConfig._retry) {
        if (authUtil.isAuthenticated || authUtil.isWaitRefreshToken) {
          const result: ExecuteResult = await authUtil.refreshtoken();
          // 換發成功，或其他請求正在換發（EWAIT）時，重送一次
          if (result.Success || result.Code === "EWAIT") {
            originalConfig._retry = true;
            return apiClient(originalConfig);
          }
        }
        window.location.hash = "#/login";
      } else if (error.response.status >= 500) {
        AlertDialog({
          type: DialogType.TYPE_DANGER,
          message: error.response.data?.Message ?? error.message,
        });
      }
    }
    return Promise.reject(error);
  }
);

// 回應中的 ISO 日期字串自動轉成 Date
const isoDateFormat = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d*)?$/;
export function handleDates(body: any): void {
  if (body === null || body === undefined || typeof body !== "object") return;
  for (const key of Object.keys(body)) {
    const value = body[key];
    if (typeof value === "string" && isoDateFormat.test(value)) body[key] = parseDate(value);
    else if (typeof value === "object") handleDates(value);
  }
}

export { apiClient };
