import { cn } from "@app/utils";
import {
  FILE_ICON_MAP,
  FILE_ICON_COLORS,
  DefaultFileIcon,
  EXPLORER_TEXT_SIZES,
  EXPLORER_ICON_SIZES,
  EXPLORER_ITEM_PADDINGS,
  EXPLORER_ITEM_GAPS,
} from "./file-explorer.constants";
import type { FileItemProps } from "./file-explorer.types";

export function FileItem({
  file,
  size = "md",
  isHighLighting = false,
}: FileItemProps) {
  const iconKey = file.kind === "article" ? "article" : file.extension;
  const IconComponent = FILE_ICON_MAP[iconKey] ?? DefaultFileIcon;
  const iconColor = FILE_ICON_COLORS[iconKey] ?? "text-gray-400";
  return (
    <a
      href={file.href}
      aria-current={isHighLighting ? "page" : undefined}
      className={cn(
        "flex w-full items-center",
        "border-b border-gray-200 dark:border-gray-800",
        isHighLighting &&
          "border-l-4 border-l-(--sj-color-primary) bg-(--sj-color-paper-raised)",
        "hover:bg-gray-100 dark:hover:bg-gray-800/50",
        "cursor-pointer transition-colors",
        EXPLORER_TEXT_SIZES[size],
        EXPLORER_ITEM_PADDINGS[size],
        EXPLORER_ITEM_GAPS[size],
      )}
    >
      <IconComponent
        aria-hidden="true"
        data-file-kind={file.kind}
        className={cn("shrink-0", iconColor, EXPLORER_ICON_SIZES[size])}
      />
      <span
        className={cn(
          "flex-1 text-left font-sans truncate",
          isHighLighting
            ? "text-(--sj-color-primary) font-semibold"
            : file.visited
              ? "text-(--sj-color-ink-muted)"
              : "text-gray-800 dark:text-gray-200",
        )}
      >
        {file.name}
      </span>
      {isHighLighting && (
        <span
          aria-hidden="true"
          className="shrink-0 text-xs font-semibold text-(--sj-color-primary)"
        >
          현재 글
        </span>
      )}
      {file.size && (
        <span className="shrink-0 text-right text-xs text-(--sj-color-ink-muted) min-w-12">
          {file.size}
        </span>
      )}
    </a>
  );
}
