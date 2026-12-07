import { ReactNode, useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { authUtil } from "./authUtil";

/** 受保護頁面：先 checksso（用 Cookie 換回登入狀態），失敗才導到登入頁 */
const PrivateRoute = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const [state, setState] = useState<"checking" | "ok" | "denied">(authUtil.isAuthenticated ? "ok" : "checking");
  useEffect(() => {
    let alive = true;
    authUtil.checksso().then((ok) => alive && setState(ok ? "ok" : "denied"));
    return () => {
      alive = false;
    };
  }, [location.pathname]);
  if (state === "checking") return null;
  if (state === "denied") return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
};
export default PrivateRoute;
