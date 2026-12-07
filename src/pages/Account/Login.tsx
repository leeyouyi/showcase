import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { authApi } from "@/api/CoreApi/authApi";
import { authUtil } from "@/common/CoreLibrary/Auth/authUtil";
import { FormInput } from "@/common/ReactHookForm";
import Logo from "@/common/UILibrary/Logo";
import { APP_FULL_NAME, APP_NAME, DEMO_ACCOUNT } from "@/config";
import { LoginModel } from "@/models/CoreModel/AuthUserObj";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit } = useForm<LoginModel>({
    defaultValues: { Account: DEMO_ACCOUNT.account, Password: DEMO_ACCOUNT.password },
  });

  useEffect(() => {
    document.title = `登入 - ${APP_NAME}`;
    // 已登入（或 Cookie 還有效）就直接進系統
    authUtil.checksso().then((ok) => ok && navigate(from, { replace: true }));
  }, [from, navigate]);

  const onSubmit = async (model: LoginModel) => {
    setBusy(true);
    setError("");
    try {
      const { data } = await authApi.login(model);
      if (!data.Success) return setError(data.Message);
      authUtil.authenticate(data);
      navigate(from, { replace: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-intro">
        <Logo size={56} />
        <h1>{APP_FULL_NAME}</h1>
        <p>從專案規劃、WBS 拆解、工時填報到簽核追蹤，一個畫面掌握專案健康度。</p>
        <ul>
          <li>
            <i className="bi bi-check-circle" />
            首頁彙整待辦簽核與逾期提醒
          </li>
          <li>
            <i className="bi bi-check-circle" />
            週工時填報、主管批次審核與統計圖表
          </li>
          <li>
            <i className="bi bi-check-circle" />
            樹狀 WBS 維護、進度回報與甘特圖
          </li>
        </ul>
        <small>作品集 Demo：資料皆為虛構，存在瀏覽器分頁中，不會送到任何伺服器。</small>
      </div>
      <form className="login-card" onSubmit={handleSubmit(onSubmit)} noValidate>
        <h2>登入</h2>
        <div className="alert alert-info py-2 small">
          <i className="bi bi-person-badge me-1" />
          Demo 帳號已預先填好：<strong>{DEMO_ACCOUNT.account}</strong> / <strong>{DEMO_ACCOUNT.password}</strong>
        </div>
        <div className="mb-3">
          <label htmlFor="Account" className="form-label">
            帳號
          </label>
          <FormInput control={control} name="Account" autoComplete="username" rules={{ required: "請輸入帳號" }} />
        </div>
        <div className="mb-3">
          <label htmlFor="Password" className="form-label">
            密碼
          </label>
          <FormInput control={control} name="Password" type="password" autoComplete="current-password" rules={{ required: "請輸入密碼" }} />
        </div>
        {error && (
          <div className="alert alert-danger py-2 small" role="alert">
            {error}
          </div>
        )}
        <button className="btn btn-primary w-100" disabled={busy}>
          {busy ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-box-arrow-in-right me-2" />}
          登入
        </button>
      </form>
    </div>
  );
};
export default Login;
