"use client";

import type { ComponentPropsWithRef } from "react";
import { cx } from "./cx.js";
import { Field, type FieldProps } from "./field.js";

export type InputProps = ComponentPropsWithRef<"input"> & FieldProps;

export function Input({
  id,
  label,
  description,
  error,
  className,
  "aria-describedby": describedBy,
  ...props
}: InputProps) {
  return (
    <Field
      id={id}
      label={label}
      description={description}
      error={error}
      describedBy={describedBy}
    >
      {(field) => (
        <input {...field} className={cx("sj-input", className)} {...props} />
      )}
    </Field>
  );
}
