import { IconAction } from "@app/design-system";
import type { IconButtonProps } from "./icon-button.types";

/** Backwards-compatible name for consumers of the UI package. */
export function IconButton({
  "aria-label": label,
  variant = "solid",
  ...props
}: IconButtonProps) {
  return <IconAction label={label} variant={variant} {...props} />;
}
