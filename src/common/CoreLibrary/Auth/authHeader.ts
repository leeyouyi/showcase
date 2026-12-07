import { authUtil } from "./authUtil";

/** Access Token 只放在記憶體，不寫 localStorage */
export const authHeader = (): string | null => (authUtil.token ? `Bearer ${authUtil.token}` : null);
