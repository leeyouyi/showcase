export type FlowKind = "工時審核" | "專案成立" | "WBS 變更" | "成員異動";

/** 待辦／等待他人處理 */
export interface ToDoItem {
  Flow_SN: number;
  Flow_Kind: FlowKind;
  Flow_No: string;
  Node_Name: string;
  Subject: string;
  Project_SN: number;
  Project_Name: string;
  Apply_User_Name: string;
  Apply_Date: Date;
  ToDo_User_Name: string;
  Wait_Days: number;
}

/** 追蹤監控：依類別 → 時間狀態 → 明細分組 */
export interface AlertItem {
  Alert_SN: number;
  Project_SN: number;
  Project_Code: string;
  Project_Name: string;
  Title: string;
  Owner_User_Name: string;
  Due_Date: Date;
  Date_Msg: string;
}
export interface AlertGroup {
  Alert_Type: "里程碑" | "問題單" | "需求單" | "風險";
  Details: { DataTimeState: "逾期" | "近 10 日到期"; Count: number; Details: AlertItem[] }[];
}

export interface FlowActionModel {
  Flow_SN: number;
  Note?: string;
}
