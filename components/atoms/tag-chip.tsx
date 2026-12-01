import { tagColor } from "@/lib/labels";
import { cn } from "@/lib/utils";

export function TagChip({
  tag,
  className,
  children,
}: {
  tag: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-0.5 rounded-sm px-1.5 text-xs font-medium",
        tagColor(tag),
        className
      )}
    >
      {tag}
      {children}
    </span>
  );
}
