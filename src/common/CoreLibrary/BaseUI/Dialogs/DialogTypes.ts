import { ReactNode } from "react";

export enum DialogType {
  TYPE_PRIMARY = "primary",
  TYPE_SUCCESS = "success",
  TYPE_WARNING = "warning",
  TYPE_DANGER = "danger",
}

export const DefaultTypeProps: Record<DialogType, { title: string; icon: string }> = {
  [DialogType.TYPE_PRIMARY]: { title: "系統訊息", icon: "bi-info-circle" },
  [DialogType.TYPE_SUCCESS]: { title: "作業完成", icon: "bi-check-circle" },
  [DialogType.TYPE_WARNING]: { title: "請確認", icon: "bi-exclamation-triangle" },
  [DialogType.TYPE_DANGER]: { title: "發生錯誤", icon: "bi-x-circle" },
};

export interface BaseDialogProps {
  type?: DialogType;
  title?: string;
  size?: "sm" | "lg" | "xl";
  onClose?: () => void;
}
export interface AlertDialogProps extends BaseDialogProps {
  message?: ReactNode;
  buttonText?: string;
}
export interface ConfirmDialogProps extends BaseDialogProps {
  message?: ReactNode;
  confirmText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
}
export interface PageDialogProps extends BaseDialogProps {
  body: ReactNode | ((close: () => void) => ReactNode);
  footer?: boolean;
}
