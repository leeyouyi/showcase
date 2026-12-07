import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import store from "@/store";
import AppRouter from "@/Router";
import Loading from "@/common/CoreLibrary/BaseUI/Loading";
import "@/styles/app.scss";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Provider store={store}>
      <AppRouter />
      <Loading />
    </Provider>
  </React.StrictMode>
);
