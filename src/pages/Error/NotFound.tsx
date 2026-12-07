import { Link } from "react-router-dom";
import { usePageTitle } from "@/common/CoreLibrary/Layouts/usePageTitle";
import { Empty } from "@/common/UILibrary/Layout";

const NotFound = () => {
  usePageTitle("找不到頁面");
  return (
    <div className="text-center">
      <Empty icon="bi-signpost-split" text="這個頁面不存在，可能已移除或網址有誤。" />
      <Link to="/" className="btn btn-primary">
        回到待辦事項
      </Link>
    </div>
  );
};
export default NotFound;
