import { lazy, ReactNode, Suspense } from "react";
import { createHashRouter, RouterProvider } from "react-router-dom";
import PrivateRoute from "@/common/CoreLibrary/Auth/PrivateRoute";
import MasterLayout from "@/common/CoreLibrary/Layouts/MasterLayout";
import Login from "@/pages/Account/Login";

// 頁面依路由切割程式碼，進到該頁才下載
const Home = lazy(() => import("@/pages/Home"));
const TaskFill = lazy(() => import("@/pages/Task/TaskFill"));
const TaskReview = lazy(() => import("@/pages/Task/TaskReview"));
const TaskOverview = lazy(() => import("@/pages/Task/TaskOverview"));
const ProjectQuery = lazy(() => import("@/pages/Project/ProjectQuery"));
const Planning = lazy(() => import("@/pages/Project/Planning"));
const WbsProgress = lazy(() => import("@/pages/Project/WbsProgress"));
const Dashboard = lazy(() => import("@/pages/Project/Dashboard"));
const ComponentsDemo = lazy(() => import("@/pages/Showcase/ComponentsDemo"));
const About = lazy(() => import("@/pages/Showcase/About"));
const NotFound = lazy(() => import("@/pages/Error/NotFound"));

const page = (el: ReactNode) => <Suspense fallback={<div className="page-loading"><span className="spinner-border text-primary" /></div>}>{el}</Suspense>;

// GitHub Pages 沒有伺服器端路由，用 HashRouter（#/task/fill）避免重新整理 404
const router = createHashRouter([
  { path: "/login", element: <Login /> },
  {
    path: "/",
    element: (
      <PrivateRoute>
        <MasterLayout />
      </PrivateRoute>
    ),
    children: [
      { index: true, element: page(<Home />) },
      { path: "task/fill", element: page(<TaskFill />) },
      { path: "task/review", element: page(<TaskReview />) },
      { path: "task/overview", element: page(<TaskOverview />) },
      { path: "project/query", element: page(<ProjectQuery />) },
      { path: "project/planning", element: page(<Planning />) },
      { path: "project/wbs-progress", element: page(<WbsProgress />) },
      { path: "project/dashboard", element: page(<Dashboard />) },
      { path: "showcase/components", element: page(<ComponentsDemo />) },
      { path: "showcase/about", element: page(<About />) },
      { path: "*", element: page(<NotFound />) },
    ],
  },
]);

const AppRouter = () => <RouterProvider router={router} />;
export default AppRouter;
