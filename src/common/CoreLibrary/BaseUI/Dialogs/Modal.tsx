import { ReactNode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import store from "@/store";

interface ModalProps {
  title: ReactNode;
  headerClass?: string;
  size?: "sm" | "lg" | "xl";
  onHide: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

let openCount = 0;

/** 以 Bootstrap modal 樣式為基礎的對話框外框；多層對話框會依開啟順序疊加 */
export const Modal = ({ title, headerClass = "", size, onHide, children, footer }: ModalProps) => {
  const [show, setShow] = useState(false);
  const [layer] = useState(() => openCount++);
  useEffect(() => () => void openCount--, []);
  useEffect(() => {
    const t = requestAnimationFrame(() => setShow(true));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onHide();
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [onHide]);
  return (
    <>
      <div className={`modal-backdrop fade ${show ? "show" : ""}`} style={{ zIndex: 1050 + layer * 20 }} />
      <div className={`modal fade d-block ${show ? "show" : ""}`} style={{ zIndex: 1055 + layer * 20 }} role="dialog" aria-modal="true" onMouseDown={(e) => e.target === e.currentTarget && onHide()}>
        <div className={`modal-dialog modal-dialog-centered modal-dialog-scrollable ${size ? `modal-${size}` : ""}`}>
          <div className="modal-content">
            <div className={`modal-header ${headerClass}`}>
              <h5 className="modal-title">{title}</h5>
              <button type="button" className="btn-close" aria-label="關閉" onClick={onHide} />
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </div>
        </div>
      </div>
    </>
  );
};

/** 把元件掛到 body 上的獨立 root，關閉時卸載：讓對話框可以用函式呼叫 */
export const mountDialog = (render: (close: () => void) => ReactNode): (() => void) => {
  const el = document.createElement("div");
  document.body.appendChild(el);
  document.body.classList.add("modal-open");
  const root = createRoot(el);
  const close = () => {
    root.unmount();
    el.remove();
    if (!document.querySelector(".modal.show")) document.body.classList.remove("modal-open");
  };
  root.render(<Provider store={store}>{render(close)}</Provider>);
  return close;
};
