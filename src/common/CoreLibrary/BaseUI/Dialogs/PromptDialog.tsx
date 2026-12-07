import { useState } from "react";
import { mountDialog, Modal } from "./Modal";

/** 輸入原因的對話框（例如退回），回傳輸入內容；取消回傳 null */
export const PromptDialog = (opts: { title: string; label: string; placeholder?: string; confirmText?: string; required?: boolean }): Promise<string | null> =>
  new Promise((resolve) => {
    const Body = ({ close }: { close: () => void }) => {
      const [text, setText] = useState("");
      const [touched, setTouched] = useState(false);
      const invalid = opts.required !== false && !text.trim();
      const done = (v: string | null) => {
        close();
        resolve(v);
      };
      return (
        <Modal
          title={opts.title}
          size="sm"
          onHide={() => done(null)}
          footer={
            <>
              <button className="btn btn-outline-secondary" onClick={() => done(null)}>
                取消
              </button>
              <button
                className="btn btn-danger"
                onClick={() => {
                  setTouched(true);
                  if (!invalid) done(text.trim());
                }}
              >
                {opts.confirmText ?? "確定"}
              </button>
            </>
          }
        >
          <label className="form-label" htmlFor="prompt-text">
            {opts.label}
          </label>
          <textarea id="prompt-text" className={`form-control ${touched && invalid ? "is-invalid" : ""}`} rows={3} autoFocus placeholder={opts.placeholder} value={text} onChange={(e) => setText(e.target.value)} />
          {touched && invalid && <div className="invalid-feedback">請填寫{opts.label}</div>}
        </Modal>
      );
    };
    mountDialog((close) => <Body close={close} />);
  });
