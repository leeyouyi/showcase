import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { uiApi } from "@/api/CoreApi/uiApi";
import { MenuItem, SubMenuType } from "@/models/CoreModel/MenuModels";

/** 所有可點擊的頁面網址（用來判斷目前所在的選單） */
const urlsOf = (m: MenuItem): string[] => (m.SubMenu.Items.length ? m.SubMenu.Items.flatMap(urlsOf) : [m.Url]);

/**
 * 主選單：選單結構由 API 回傳
 * - Type=List：下拉清單；Type=Group：分組的大型下拉選單
 * - 手機版收合成漢堡選單
 */
const Menu = () => {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    uiApi.getMenu().then(({ data }) => setItems(data));
  }, []);
  useEffect(() => {
    setOpen(null);
    setMobileOpen(false);
  }, [pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const isActive = (m: MenuItem) => urlsOf(m).some((u) => (u === "/" ? pathname === "/" : pathname.startsWith(u)));

  const renderLink = (m: MenuItem) => (
    <Link key={m.Url} to={m.Url} className={`menu-link ${isActive(m) ? "active" : ""}`}>
      {m.Icon && <i className={`bi ${m.Icon}`} />}
      {m.Text}
    </Link>
  );

  return (
    <nav className="main-menu" ref={ref} aria-label="主選單">
      <button className="menu-toggle btn btn-link" aria-label="開啟選單" aria-expanded={mobileOpen} onClick={() => setMobileOpen((v) => !v)}>
        <i className={`bi ${mobileOpen ? "bi-x-lg" : "bi-list"}`} />
      </button>
      <ul className={`menu-root ${mobileOpen ? "show" : ""}`}>
        {items.map((m) =>
          m.SubMenu.Type === SubMenuType.None ? (
            <li key={m.Text} className="menu-item">
              {renderLink(m)}
            </li>
          ) : (
            <li key={m.Text} className={`menu-item has-sub ${open === m.Text ? "open" : ""}`}>
              <button className={`menu-link ${isActive(m) ? "active" : ""}`} aria-expanded={open === m.Text} onClick={() => setOpen((o) => (o === m.Text ? null : m.Text))}>
                {m.Icon && <i className={`bi ${m.Icon}`} />}
                {m.Text}
                <i className="bi bi-chevron-down caret" />
              </button>
              <div className={`menu-dropdown ${m.SubMenu.Type === SubMenuType.Group ? "mega" : ""}`}>
                {m.SubMenu.Type === SubMenuType.Group
                  ? m.SubMenu.Items.map((g) => (
                      <div className="menu-group" key={g.Text}>
                        <div className="menu-group-title">{g.Text}</div>
                        {g.SubMenu.Items.map(renderLink)}
                      </div>
                    ))
                  : m.SubMenu.Items.map(renderLink)}
              </div>
            </li>
          )
        )}
      </ul>
    </nav>
  );
};
export default Menu;
