"use client";

import { useRef, useState } from "react";
import { Button, type ButtonProps } from "./button.js";

export function CopyButton({
  value,
  children = "복사",
  ...props
}: Omit<ButtonProps, "onClick" | "value" | "type"> & { value: string }) {
  const [result, setResult] = useState<{ value: string; copied: boolean }>();
  const last = useRef(0);
  async function copy() {
    const request = ++last.current;
    let copied = false;
    try {
      await navigator.clipboard.writeText(value);
      copied = true;
    } catch {
      /* Show the selectable text if clipboard permissions are unavailable. */
    }
    if (request === last.current) setResult({ value, copied });
  }
  const done = result?.value === value;
  return (
    <span className="sj-copy">
      <Button size="sm" type="button" {...props} onClick={copy}>
        {children}
      </Button>
      <span role="status">
        {done && (result.copied ? "복사했어요" : "직접 복사해 주세요")}
      </span>
      {done && !result.copied && (
        <textarea
          readOnly
          rows={value.includes("\n") ? 3 : 1}
          aria-label="복사할 텍스트"
          value={value}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </span>
  );
}
