import { useMemo, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { APP_NAME, COMPANY_NAME } from "@/config";
import Menu from "@/common/UILibrary/Menu";
import TopNav from "@/common/UILibrary/TopNav";
import Logo from "@/common/UILibrary/Logo";
import { LayoutContext, LayoutObj } from "./LayoutContext";
import { ProjectProvider } from "./ProjectContext";

/** 主版面：上方 Header（Logo、主選單、上方列）+ 頁面標題 + 內容 + 頁尾 */
const MasterLayout = () => {
  const [layout, setLayout] = useState<LayoutObj>({ Page: { Title: "" } });
  const ctx = useMemo(() => ({ layout, setLayout }), [layout]);
  return (
    <LayoutContext.Provider value={ctx}>
      <ProjectProvider>
        <div className="master-layout">
          <header className="app-header">
            <Link to="/" className="app-brand" aria-label={`${APP_NAME} 首頁`}>
              <Logo size={30} />
              <span>{APP_NAME}</span>
            </Link>
            <Menu />
            <TopNav />
          </header>
          <div className="demo-ribbon">
            <i className="bi bi-stars" />
            <span>
              作品集 Demo<span className="ribbon-long">：所有公司、專案、人員與數據皆為虛構，資料只存在你的瀏覽器分頁中。</span>
              <span className="ribbon-short">・資料皆為虛構</span>
            </span>
            <Link to="/showcase/about">了解這個專案</Link>
          </div>
          <main className="app-main">
            {layout.Page.Title && <h1 className="page-title">{layout.Page.Title}</h1>}
            <Outlet />
          </main>
          <footer className="app-footer">
            © 2026 {APP_NAME}・{COMPANY_NAME}。本網站為個人作品集展示用途。
          </footer>
        </div>
      </ProjectProvider>
    </LayoutContext.Provider>
  );
};
export default MasterLayout;
