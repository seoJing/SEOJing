import type { ComponentProps } from "react";
import { RollText } from "../RollText/index.js";

type Props = Omit<ComponentProps<"button">, "children"> &
  Pick<ComponentProps<typeof RollText>, "children" | "hover">;

export function RollButton({
  children,
  hover,
  className = "",
  type = "button",
  ...props
}: Props) {
  return (
    <button {...props} type={type} className={`group ${className}`}>
      <RollText hover={hover}>{children}</RollText>
    </button>
  );
}
