/**
 * react-hook-form 包裝元件：沿用原系統包裝元件的介面（control / name / rules），
 * 底層換成原生表單元件 + Bootstrap 樣式，錯誤訊息統一顯示在欄位下方
 */
import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { Control, Controller, ControllerProps, FieldPath, FieldValues } from "react-hook-form";

interface BaseProps<K extends FieldValues> {
  control: Control<K>;
  name: FieldPath<K>;
  rules?: ControllerProps<K, FieldPath<K>>["rules"];
}
export interface SelectOption {
  text: string;
  value: string | number;
}

const Feedback = ({ message }: { message?: string }) => (message ? <div className="invalid-feedback d-block">{message}</div> : null);

export function FormInput<K extends FieldValues>({ control, name, rules, onChange, ...other }: BaseProps<K> & Omit<InputHTMLAttributes<HTMLInputElement>, "name">) {
  return (
    <Controller
      control={control}
      name={name}
      rules={rules}
      render={({ field, fieldState }) => (
        <>
          <input
            {...other}
            id={other.id ?? name}
            className={`form-control ${fieldState.error ? "is-invalid" : ""} ${other.className ?? ""}`}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            value={field.value ?? ""}
            aria-invalid={!!fieldState.error}
            onChange={(e) => {
              field.onChange(other.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value);
              onChange?.(e);
            }}
          />
          <Feedback message={fieldState.error?.message} />
        </>
      )}
    />
  );
}

/** 日期：值為 yyyy-MM-dd 字串 */
export function FormDatePicker<K extends FieldValues>(props: BaseProps<K> & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "type">) {
  return <FormInput {...props} type="date" />;
}

export function FormSelect<K extends FieldValues>({
  control,
  name,
  rules,
  options,
  placeholder,
  onChange,
  ...other
}: BaseProps<K> & { options: SelectOption[]; placeholder?: string } & Omit<SelectHTMLAttributes<HTMLSelectElement>, "name">) {
  return (
    <Controller
      control={control}
      name={name}
      rules={rules}
      render={({ field, fieldState }) => (
        <>
          <select
            {...other}
            id={other.id ?? name}
            className={`form-select ${fieldState.error ? "is-invalid" : ""} ${other.className ?? ""}`}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            value={field.value ?? ""}
            aria-invalid={!!fieldState.error}
            onChange={(e) => {
              const opt = options.find((o) => String(o.value) === e.target.value);
              field.onChange(opt ? opt.value : "");
              onChange?.(e);
            }}
          >
            {placeholder !== undefined && <option value="">{placeholder}</option>}
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.text}
              </option>
            ))}
          </select>
          <Feedback message={fieldState.error?.message} />
        </>
      )}
    />
  );
}

export function FormTextArea<K extends FieldValues>({ control, name, rules, ...other }: BaseProps<K> & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name">) {
  return (
    <Controller
      control={control}
      name={name}
      rules={rules}
      render={({ field, fieldState }) => (
        <>
          <textarea {...other} {...field} id={other.id ?? name} value={field.value ?? ""} className={`form-control ${fieldState.error ? "is-invalid" : ""}`} aria-invalid={!!fieldState.error} />
          <Feedback message={fieldState.error?.message} />
        </>
      )}
    />
  );
}

export function FormCheckbox<K extends FieldValues>({ control, name, label }: BaseProps<K> & { label: ReactNode }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className="form-check form-check-inline mb-0">
          <input className="form-check-input" type="checkbox" id={name} checked={!!field.value} onChange={(e) => field.onChange(e.target.checked)} />
          <label className="form-check-label" htmlFor={name}>
            {label}
          </label>
        </div>
      )}
    />
  );
}

/** 單選按鈕群組 */
export function FormRadioGroup<K extends FieldValues>({ control, name, options }: BaseProps<K> & { options: SelectOption[] }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className="d-flex flex-wrap gap-3">
          {options.map((o) => (
            <div className="form-check mb-0" key={o.value}>
              <input className="form-check-input" type="radio" id={`${name}-${o.value}`} checked={field.value === o.value} onChange={() => field.onChange(o.value)} />
              <label className="form-check-label" htmlFor={`${name}-${o.value}`}>
                {o.text}
              </label>
            </div>
          ))}
        </div>
      )}
    />
  );
}
