/** 全站設定集中在這裡 */
export const APP_NAME = "Lumen PM";
export const APP_FULL_NAME = "Lumen PM 專案工時管理平台";
export const COMPANY_NAME = "流明數位工作室（虛構）";
export const API_URL = import.meta.env.VITE_API_URL ?? "/api";
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";
/** Demo 帳號：登入頁會預先填好 */
export const DEMO_ACCOUNT = { account: "demo", password: "demo1234" };
/** 作品集原始碼連結（請改成自己的 GitHub repo） */
export const SOURCE_URL = "https://github.com/your-account/lumen-pm-showcase";
