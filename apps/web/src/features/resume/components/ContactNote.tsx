"use client";

import { StickyNote } from "./StickyNote";
import "./contact-note.css";

const focusEmail = (link: HTMLAnchorElement | null) =>
  link?.focus({ preventScroll: true });

export function ContactNote({ email }: { email: string }) {
  return (
    <StickyNote
      className="contact-note"
      radius="1rem"
      revealLabel="뜯어내보세요!"
      revealedContent={
        <a
          ref={focusEmail}
          href={`mailto:${email}`}
          className="contact-note__email"
        >
          <span className="contact-note__address">{email}</span>
          <span aria-hidden="true">↗</span>
        </a>
      }
    >
      <span aria-hidden="true" className="contact-note__label">
        Contact
      </span>
    </StickyNote>
  );
}
