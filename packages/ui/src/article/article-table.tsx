import { cn } from "@app/utils";
import type { ArticleTableProps } from "./article.types";

export function ArticleTable({
  className,
  children,
  ...props
}: ArticleTableProps) {
  return (
    <div
      className="article-table-scroll my-8 overflow-x-auto"
      tabIndex={0}
      role="region"
      aria-label="본문 표"
    >
      <table
        className={cn("min-w-full border-collapse text-sm", className)}
        {...props}
      >
        {children}
      </table>
    </div>
  );
}
