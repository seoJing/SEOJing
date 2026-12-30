"use client";

import type { ComponentPropsWithRef } from "react";
import { cx } from "./cx.js";
import { Field, type FieldProps } from "./field.js";
export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}
export type SelectProps = ComponentPropsWithRef<"select"> &
  FieldProps & { options?: SelectOption[] };

export function Select({
  options,
  children,
  id,
  label,
  description,
  error,
  className,
  "aria-describedby": describedBy,
  ...props
}: SelectProps) {
  return (
    <Field
      id={id}
      label={label}
      description={description}
      error={error}
      describedBy={describedBy}
    >
      {(field) => (
        <select {...field} className={cx("sj-select", className)} {...props}>
          {options?.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
          {children}
        </select>
      )}
    </Field>
  );
}
