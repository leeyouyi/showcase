/** 選單由 API 回傳，Type 決定子選單的呈現方式 */
export enum SubMenuType {
  None = 0,
  List = 1,
  Group = 2,
}
export interface MenuItem {
  Text: string;
  Url: string;
  Icon?: string;
  SubMenu: { Type: SubMenuType; Items: MenuItem[] };
}
