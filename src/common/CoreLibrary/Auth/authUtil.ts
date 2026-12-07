import { authApi } from "@/api/CoreApi/authApi";
import { ExecuteResult } from "@/models/CoreModel/ExecuteResult";
import { AuthUserObj, AuthUserTokenObj, emptyAuthUser } from "@/models/CoreModel/AuthUserObj";

/**
 * 登入狀態管理
 * - Access Token 放記憶體；Refresh Token 由後端放 HttpOnly Cookie
 * - 重新整理頁面時用 checksso() 透過 Cookie 換回登入狀態，不必重新登入
 * - 多個請求同時 401 時，只有第一個去換 Token，其他回傳 EWAIT 等待後重送
 */
export const authUtil = {
  isAuthenticated: false,
  isWaitRefreshToken: false,
  tokenExpireDate: new Date(),
  token: "",
  authUser: emptyAuthUser() as AuthUserObj,

  authenticate(data: ExecuteResult<AuthUserTokenObj>): void {
    if (data.Success && data.Data) {
      const { Token, ExpSecs, ...authUser } = data.Data;
      delete (authUser as Partial<AuthUserTokenObj>).RefreshToken;
      this.isAuthenticated = true;
      this.token = Token;
      this.authUser = authUser;
      const expDate = new Date();
      expDate.setSeconds(expDate.getSeconds() + ExpSecs);
      this.tokenExpireDate = expDate;
    } else {
      this.clear();
    }
  },

  async refreshtoken(): Promise<ExecuteResult> {
    const result = new ExecuteResult();
    if (this.isWaitRefreshToken) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      result.Code = "EWAIT";
      return result;
    }
    this.isWaitRefreshToken = true;
    try {
      const { data } = await authApi.refresh();
      if (data.Success) this.authenticate(data);
      else this.clear();
      return data;
    } catch {
      this.clear();
      return result;
    } finally {
      this.isWaitRefreshToken = false;
    }
  },

  /** 進入受保護頁面前檢查：Token 過期或尚未登入就嘗試用 Cookie 換發 */
  async checksso(): Promise<boolean> {
    if (this.isAuthenticated && this.tokenExpireDate < new Date()) this.clear();
    if (!this.isAuthenticated) await this.refreshtoken();
    return this.isAuthenticated;
  },

  async signout(): Promise<void> {
    try {
      await authApi.logout();
    } finally {
      this.clear();
    }
  },

  clear(): void {
    this.isAuthenticated = false;
    this.token = "";
    this.tokenExpireDate = new Date();
    this.authUser = emptyAuthUser();
  },

  hasRole(roleId: string): boolean {
    return this.authUser.RoleList.some((r) => r.Role_ID === roleId);
  },
};
