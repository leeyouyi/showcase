import { useEffect, useState } from "react";

export type Device = "PC" | "tablet" | "mobile";
const detect = (): Device => (window.innerWidth > 768 ? "PC" : window.innerWidth > 576 ? "tablet" : "mobile");

/** 依視窗寬度回傳裝置類型，元件據此切換排版 */
export const useRwd = (): Device => {
  const [device, setDevice] = useState<Device>(detect);
  useEffect(() => {
    const onResize = () => setDevice(detect());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return device;
};
