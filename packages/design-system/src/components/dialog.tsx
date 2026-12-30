"use client";

import {
  useLayoutEffect,
  useId,
  useRef,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { cx } from "./cx.js";

export interface DialogProps extends Omit<
  ComponentPropsWithRef<"dialog">,
  "title"
> {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

/** Open with showModal() so the browser manages focus, Escape and the backdrop. */
export function Dialog({
  title,
  description,
  actions,
  children,
  className,
  ...props
}: DialogProps) {
  const id = useId();
  return (
    <dialog
      className={cx("sj-dialog", className)}
      aria-labelledby={
        title && !props["aria-label"] ? id + "-title" : undefined
      }
      aria-describedby={description ? id + "-description" : undefined}
      {...props}
    >
      {title || description ? (
        <header className="sj-dialog__header">
          {title ? (
            <h2 className="sj-dialog__title" id={id + "-title"}>
              {title}
            </h2>
          ) : null}
          {description ? (
            <p className="sj-dialog__description" id={id + "-description"}>
              {description}
            </p>
          ) : null}
        </header>
      ) : null}
      {children != null && <div className="sj-dialog__body">{children}</div>}
      {actions ? (
        <footer className="sj-dialog__actions">{actions}</footer>
      ) : null}
    </dialog>
  );
}

/** A mounted full-window view. The native top layer handles focus and restores the trigger on close. */
export function FullscreenDialog({
  label,
  onDismiss,
  children,
  className,
  ...props
}: Omit<
  ComponentPropsWithRef<"dialog">,
  "ref" | "open" | "onCancel" | "aria-label"
> & {
  label: string;
  onDismiss: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (
        trigger instanceof HTMLElement &&
        trigger.isConnected &&
        trigger !== document.body &&
        document.activeElement !== trigger
      ) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={cx("sj-fullscreen", className)}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onDismiss();
      }}
      {...props}
    >
      {children}
    </dialog>
  );
}
