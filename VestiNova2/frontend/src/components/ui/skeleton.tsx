import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl bg-muted/80",
        className
      )}
      {...props}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-[hsl(var(--brand-gold)/0.2)] to-transparent dark:via-[hsl(var(--brand-gold)/0.12)]"
      />
    </div>
  )
}

export { Skeleton }
