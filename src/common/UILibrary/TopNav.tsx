import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { workflowApi } from "@/api/WorkFlowApi";
import { authUtil } from "@/common/CoreLibrary/Auth/authUtil";
import { useProject } from "@/common/CoreLibrary/Layouts/ProjectContext";
import { ConfirmDialog } from "@/common/CoreLibrary/BaseUI/Dialogs";

export const TODO_CHANGED = "lumen:todo-changed";
/** 待辦數量有變動時呼叫，讓上方列的徽章重新計算 */
export const notifyTodoChanged = () => window.dispatchEvent(new Event(TODO_CHANGED));

/** 上方列：目前專案切換、待辦數、使用者資訊與登出 */
const TopNav = () => {
  const { projects, project, setProjectSN } = useProject();
  const [todo, setTodo] = useState(0);
  const [userOpen, setUserOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const user = authUtil.authUser;

  useEffect(() => {
    const load = () => workflowApi.getToDoList().then(({ data }) => setTodo(data.length));
    load();
    window.addEventListener(TODO_CHANGED, load);
    return () => window.removeEventListener(TODO_CHANGED, load);
  }, []);
  useEffect(() => setUserOpen(false), [pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setUserOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const logout = () =>
    ConfirmDialog({
      message: "確定要登出嗎？",
      onConfirm: async () => {
        await authUtil.signout();
        navigate("/login");
      },
    });

  return (
    <div className="top-nav">
      <label className="project-picker" title="目前專案：專案規劃、WBS 進度、儀表板會跟著切換">
        <i className="bi bi-folder2-open" />
        <select className="form-select form-select-sm" value={project?.Project_SN ?? ""} onChange={(e) => setProjectSN(Number(e.target.value))} aria-label="目前專案">
          {projects.map((p) => (
            <option key={p.Project_SN} value={p.Project_SN}>
              {p.Project_Code} {p.Project_Name}
            </option>
          ))}
        </select>
      </label>
      <Link to="/" className="top-nav-btn" title="待辦事項" aria-label={`待辦事項 ${todo} 筆`}>
        <i className="bi bi-bell" />
        {todo > 0 && <span className="top-nav-badge">{todo}</span>}
      </Link>
      <Link to="/showcase/about" className="top-nav-btn about-link" title="關於這個專案">
        <i className="bi bi-info-circle" />
        <span className="d-none d-xl-inline">關於這個專案</span>
      </Link>
      <div className={`user-menu ${userOpen ? "open" : ""}`} ref={ref}>
        <button className="top-nav-btn" aria-expanded={userOpen} onClick={() => setUserOpen((v) => !v)}>
          <span className="avatar">{user.User.User_Name.slice(-2)}</span>
          <span className="d-none d-md-inline">{user.User.User_Name}</span>
          <i className="bi bi-chevron-down small" />
        </button>
        <div className="user-dropdown">
          <div className="user-dropdown-head">
            <span className="avatar lg">{user.User.User_Name.slice(-2)}</span>
            <div>
              <strong>{user.User.User_Name}</strong>
              <div className="text-muted small">
                {user.Organ.Dept.Dept_Name}・{user.User.Title}
              </div>
            </div>
          </div>
          <div className="user-dropdown-roles">
            {user.RoleList.map((r) => (
              <span key={r.Role_ID} className="state-badge tone-info">
                {r.Role_Name}
              </span>
            ))}
          </div>
          <button className="dropdown-item" onClick={logout}>
            <i className="bi bi-box-arrow-right me-2" />
            登出
          </button>
        </div>
      </div>
    </div>
  );
};
export default TopNav;
