/**
 * Axios adapter：把請求交給瀏覽器內的 mock handlers，不發出任何網路請求
 * 頁面與 API 模組完全不用改，只在 httpClient 建立時掛上這個 adapter
 */
import { AxiosAdapter, AxiosError, AxiosHeaders, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { persist } from "./db";
import { checkAuth, findRoute, MockRequest } from "./handlers";
import { fail, UnauthorizedError, WarningError } from "./utils";

const LATENCY = 250;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const parseBody = (data: unknown): unknown => {
  if (data == null || data === "") return {};
  if (typeof data === "string") {
    try {
      return JSON.parse(data);
    } catch {
      return data;
    }
  }
  if (data instanceof FormData) return Object.fromEntries(data.entries());
  return data;
};

export const mockAdapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
  await sleep(LATENCY);
  const url = new URL(config.url ?? "", "http://mock.local/" + (config.baseURL ?? "").replace(/^\//, ""));
  // baseURL 例如 /api/，路徑取 /api 之後的部分
  const base = new URL(config.baseURL ?? "/", "http://mock.local/").pathname.replace(/\/$/, "");
  const path = url.pathname.slice(base.length) || "/";
  const method = (config.method ?? "get").toUpperCase();
  const query: Record<string, string> = {};
  url.searchParams.forEach((v, k) => (query[k] = v));
  Object.entries((config.params as Record<string, unknown>) ?? {}).forEach(([k, v]) => v != null && (query[k] = String(v)));

  const respond = (status: number, data: unknown): AxiosResponse => ({
    data: JSON.parse(JSON.stringify(data)), // 深拷貝，避免頁面修改到 mock 資料庫
    status,
    statusText: status === 200 ? "OK" : status === 401 ? "Unauthorized" : "Error",
    headers: new AxiosHeaders({ "content-type": "application/json" }),
    config,
    request: { responseURL: url.toString() },
  });

  const found = findRoute(method, path);
  if (!found) {
    const res = respond(404, { Message: `Mock API 不存在：${method} ${path}` });
    throw new AxiosError(res.data.Message, "ERR_BAD_REQUEST", config, null, res);
  }
  const req: MockRequest = {
    method,
    path,
    params: found.params,
    query,
    body: parseBody(config.data),
    token: (config.headers?.Authorization as string) ?? null,
  };
  try {
    if (found.route.auth) checkAuth(req.token);
    const data = found.route.handler(req);
    if (method !== "GET") persist();
    if (import.meta.env.DEV) console.debug(`[mock] ${method} ${path}`, req.body, data);
    return respond(200, data);
  } catch (e) {
    if (e instanceof WarningError) return respond(200, fail(e.message));
    if (e instanceof UnauthorizedError) {
      const res = respond(401, { Message: "未登入或登入逾時" });
      throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, null, res);
    }
    console.error(e);
    const res = respond(500, { Message: "Mock 後端發生錯誤：" + (e as Error).message });
    throw new AxiosError(res.data.Message, "ERR_BAD_RESPONSE", config, null, res);
  }
};
