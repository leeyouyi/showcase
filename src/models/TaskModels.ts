export type TaskState = "草稿" | "待審核" | "已核准" | "退回";

export interface TaskRecord {
  Task_SN: number;
  User_SN: number;
  User_Name: string;
  Project_SN: number;
  Project_Code: string;
  Project_Name: string;
  Work_SN: number;
  Work_Name: string;
  Execute_Date: Date;
  Work_Hour: number;
  Description: string;
  State: TaskState;
  Review_Note: string;
}

/** 週工時填報：一列 = 一個工作項目，7 天的時數 */
export interface WeekRow {
  Project_SN: number;
  Work_SN: number;
  Hours: number[];
  Description: string;
}
export interface WeekSheet {
  Week_Start: Date;
  State: TaskState | "未填報";
  Rows: WeekRow[];
  Review_Note: string;
}

export interface WorkOption {
  Project_SN: number;
  Project_Code: string;
  Project_Name: string;
  Works: { Work_SN: number; Work_ID: string; Work_Name: string }[];
}

export interface ReviewItem {
  Sheet_SN: number;
  User_SN: number;
  User_Name: string;
  Dept_Name: string;
  Week_Start: Date;
  Total_Hours: number;
  Submit_Date: Date;
  State: TaskState;
  Details: TaskRecord[];
}

export type OverviewDimension = "member" | "project" | "type";
export interface TaskOverview {
  Month: string;
  Total_Hours: number;
  Standard_Hours: number;
  Fill_Rate: number;
  ByDimension: { Name: string; Hours: number }[];
  ByDay: { Date: string; Hours: number }[];
  Records: TaskRecord[];
}
