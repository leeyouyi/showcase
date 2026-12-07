import { createContext, useContext } from "react";

export interface LayoutObj {
  Page: { Title: string };
}
export interface LayoutContextObj {
  layout: LayoutObj;
  setLayout: (layout: LayoutObj) => void;
}
export const LayoutContext = createContext<LayoutContextObj>({
  layout: { Page: { Title: "" } },
  setLayout: () => console.warn("no layout provider"),
});
export const useLayout = () => useContext(LayoutContext);
