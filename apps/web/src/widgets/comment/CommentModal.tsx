"use client";

import { useEffect, useRef } from "react";
import { Dialog, IconAction } from "@app/design-system";
import { IoClose } from "react-icons/io5";
import { GiscusComment } from "./GiscusComment";

export function CommentModal({
  open,
  onClose,
  slug,
}: {
  open: boolean;
  onClose: () => void;
  slug: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);
  if (!open) return null;
  function dismiss() {
    ref.current?.close();
    onClose();
  }
  return (
    <Dialog
      ref={ref}
      title="댓글"
      className="journal-comments"
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <IconAction label="닫기" onClick={dismiss}>
        <IoClose />
      </IconAction>
      <GiscusComment key={slug} slug={slug} />
    </Dialog>
  );
}
