import { useId, type ReactNode } from "react";

export type FieldProps = {
  label?: string;
  description?: string;
  error?: string;
};
interface FieldLayoutProps extends FieldProps {
  id?: string;
  describedBy?: string;
  children: (props: {
    id: string;
    "aria-describedby"?: string;
    "aria-invalid"?: true;
  }) => ReactNode;
}
export function Field({
  id,
  describedBy,
  label,
  description,
  error,
  children,
}: FieldLayoutProps) {
  const generatedId = useId();
  const controlId = id || generatedId;
  const ids = [
    describedBy,
    description && controlId + "-description",
    error && controlId + "-error",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="sj-field">
      {label && (
        <label className="sj-field__label" htmlFor={controlId}>
          {label}
        </label>
      )}
      {children({
        id: controlId,
        "aria-describedby": ids || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {description && (
        <span id={controlId + "-description"} className="sj-field__description">
          {description}
        </span>
      )}
      {error && (
        <span id={controlId + "-error"} className="sj-field__error">
          {error}
        </span>
      )}
    </div>
  );
}
