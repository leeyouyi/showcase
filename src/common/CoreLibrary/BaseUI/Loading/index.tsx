import { useSelector } from "react-redux";
import { RootState } from "@/store";

/** 全站 Loading：只要還有 API 請求未完成就顯示 */
const Loading = () => {
  const count = useSelector((s: RootState) => s.loading.value);
  if (count <= 0) return null;
  return (
    <div className="app-loading" role="status" aria-live="polite">
      <div className="app-loading-box">
        <span className="spinner-border text-primary" />
        <span>資料讀取中…</span>
      </div>
    </div>
  );
};
export default Loading;
