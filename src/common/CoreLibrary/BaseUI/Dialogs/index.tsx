import { ExecuteResult } from "@/models/CoreModel/ExecuteResult";
import { Modal, mountDialog } from "./Modal";
import { AlertDialogProps, ConfirmDialogProps, DefaultTypeProps, DialogType, PageDialogProps } from "./DialogTypes";

export * from "./DialogTypes";
export { Modal } from "./Modal";

const Title = ({ type, title }: { type: DialogType; title?: string }) => (
  <>
    <i className={`bi ${DefaultTypeProps[type].icon} me-2`} />
    {title ?? DefaultTypeProps[type].title}
  </>
);

/**
 * 訊息對話框：可直接丟入 API 回傳的 ExecuteResult，
 * 依 Success 自動決定成功或錯誤樣式
 */
export function AlertDialog(props: AlertDialogProps): void;
export function AlertDialog(props: ExecuteResult): void;
export function AlertDialog(props: AlertDialogProps | ExecuteResult): void {
  const p: AlertDialogProps =
    "Success" in props
      ? { type: props.Success ? DialogType.TYPE_SUCCESS : DialogType.TYPE_DANGER, message: props.Message, onClose: props.onClose }
      : props;
  const type = p.type ?? DialogType.TYPE_PRIMARY;
  mountDialog((close) => {
    const hide = () => {
      close();
      p.onClose?.();
    };
    return (
      <Modal title={<Title type={type} title={p.title} />} headerClass={`dialog-${type}`} size={p.size ?? "sm"} onHide={hide}
        footer={<button className={`btn btn-${type === DialogType.TYPE_DANGER ? "danger" : "primary"}`} onClick={hide} autoFocus>{p.buttonText ?? "確定"}</button>}>
        <div className="dialog-message">{p.message}</div>
      </Modal>
    );
  });
}

/** 確認對話框：按「確定」才執行 onConfirm */
export function ConfirmDialog(props: ConfirmDialogProps): void {
  const type = props.type ?? DialogType.TYPE_WARNING;
  mountDialog((close) => {
    const cancel = () => {
      close();
      props.onCancel?.();
    };
    const confirm = () => {
      close();
      props.onConfirm?.();
    };
    return (
      <Modal title={<Title type={type} title={props.title} />} headerClass={`dialog-${type}`} size={props.size ?? "sm"} onHide={cancel}
        footer={<>
          <button className="btn btn-outline-secondary" onClick={cancel}>取消</button>
          <button className={`btn btn-${type === DialogType.TYPE_DANGER ? "danger" : "primary"}`} onClick={confirm} autoFocus>{props.confirmText ?? "確定"}</button>
        </>}>
        <div className="dialog-message">{props.message}</div>
      </Modal>
    );
  });
}

/** 頁面對話框：把任意元件放進對話框（例如編輯表單），body 可拿到 close 自行關閉 */
export function PageDialog(props: PageDialogProps): () => void {
  return mountDialog((close) => {
    const hide = () => {
      close();
      props.onClose?.();
    };
    return (
      <Modal title={props.title ?? ""} size={props.size ?? "lg"} onHide={hide}>
        {typeof props.body === "function" ? props.body(hide) : props.body}
      </Modal>
    );
  });
}
