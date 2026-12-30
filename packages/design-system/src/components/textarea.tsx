"use client";

import type { ComponentPropsWithRef } from "react";
import { cx } from "./cx.js";
import { Field, type FieldProps } from "./field.js";

export type TextareaProps = ComponentPropsWithRef<"textarea"> & FieldProps;

export function Textarea({
  id,
  label,
  description,
  error,
  className,
  "aria-describedby": describedBy,
  ...props
}: TextareaProps) {
  return (
    <Field
      id={id}
      label={label}
      description={description}
      error={error}
      describedBy={describedBy}
    >
      {(field) => (
        <textarea
          {...field}
          className={cx("sj-textarea", className)}
          {...props}
        />
      )}
    </Field>
  );
}
