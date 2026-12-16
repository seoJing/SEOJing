import { StickyNote as PaperStickyNote } from "@app/design-system/motion";
import type { ComponentProps } from "react";
import { ui } from "@/features/resume/content/site";

export function StickyNote(props: ComponentProps<typeof PaperStickyNote>) {
  return (
    <PaperStickyNote
      cursor={ui.cursor.peel}
      hint={ui.stickyNote.hint}
      restickLabel={ui.stickyNote.restick}
      {...props}
    />
  );
}
