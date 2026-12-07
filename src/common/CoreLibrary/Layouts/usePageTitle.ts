import { useEffect, useState } from "react";
import { APP_NAME } from "@/config";
import { useLayout } from "./LayoutContext";

/** 頁面標題：同步到版面標題列與瀏覽器分頁標題 */
export const usePageTitle = (title: string) => {
  const [pageTitle, setPageTitle] = useState(title);
  const { layout, setLayout } = useLayout();
  useEffect(() => setPageTitle(title), [title]);
  useEffect(() => {
    if (layout.Page.Title !== pageTitle) setLayout({ ...layout, Page: { Title: pageTitle } });
    document.title = `${pageTitle} - ${APP_NAME}`;
  }, [pageTitle, layout, setLayout]);
  return { pageTitle, setPageTitle };
};
