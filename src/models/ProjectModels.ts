export type ProjectState = "規劃中" | "執行中" | "暫停" | "已結案";

export interface ProjectItem {
  Project_SN: number;
  Project_Code: string;
  Project_Name: string;
  Client_Name: string;
  Service_Type: string;
  PM_User_SN: number;
  PM_User_Name: string;
  Dept_Name: string;
  Start_Date: Date;
  End_Date: Date;
  State: ProjectState;
  Progress_PCT: number;
  Budget_Hours: number;
  Use_Hours: number;
  Description: string;
}

export interface ProjectQueryFilter {
  Keyword?: string;
  State?: string;
  Service_Type?: string;
  PM_User_SN?: number;
  Start_Date?: string;
  End_Date?: string;
}

export interface MemberItem {
  Member_SN: number;
  Project_SN: number;
  User_SN: number;
  User_Name: string;
  Dept_Name: string;
  Member_Type: "內部成員" | "外部顧問";
  Role_Name: string;
  Allocation_PCT: number;
  Join_Date: Date;
  Is_Valid: boolean;
}

export interface WbsItem {
  Work_SN: number;
  Project_SN: number;
  Parent_Work_SN: number;
  Work_ID: string;
  Work_Name: string;
  Contact_User_SN: number;
  Contact_User_Name: string;
  Estimate_Start_Date: Date;
  Estimate_End_Date: Date;
  Work_Hours: number;
  Use_Hours: number;
  Progress_PCT: number;
  Is_Milestone: boolean;
  Description: string;
}

export interface RiskItem {
  Risk_SN: number;
  Project_SN: number;
  Risk_Type: "風險" | "機會";
  Title: string;
  Probability: number;
  Impact: number;
  Owner_User_Name: string;
  Response: string;
  State: "監控中" | "處理中" | "已關閉";
  Create_Date: Date;
}

export interface ProjectDashboard {
  Project: ProjectItem;
  HoursByMonth: { Month: string; Plan: number; Actual: number }[];
  HoursByMember: { User_Name: string; Hours: number }[];
  PhaseProgress: { Work_Name: string; Progress_PCT: number; Plan_PCT: number }[];
  RiskMatrix: { Probability: number; Impact: number; Count: number }[];
  Milestones: { Work_Name: string; Date: Date; Done: boolean }[];
}

export interface UserOption {
  User_SN: number;
  User_Name: string;
  Dept_Name: string;
}
