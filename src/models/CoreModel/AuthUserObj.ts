export interface UserObj {
  User_SN: number;
  User_ID: string;
  User_Name: string;
  Title: string;
  Email: string;
}
export interface RoleObj {
  Role_ID: string;
  Role_Name: string;
}
export interface DeptObj {
  Dept_SN: number;
  Dept_Name: string;
}
export interface OrganObj {
  Org_Name: string;
  Dept: DeptObj;
}
export interface AuthUserObj {
  User: UserObj;
  RoleList: RoleObj[];
  Organ: OrganObj;
}
export interface AuthUserTokenObj extends AuthUserObj {
  Token: string;
  RefreshToken: string;
  ExpSecs: number;
}

export const emptyAuthUser = (): AuthUserObj => ({
  User: { User_SN: 0, User_ID: "", User_Name: "", Title: "", Email: "" },
  RoleList: [],
  Organ: { Org_Name: "", Dept: { Dept_SN: 0, Dept_Name: "" } },
});

export interface LoginModel {
  Account: string;
  Password: string;
}
