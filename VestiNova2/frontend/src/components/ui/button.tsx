import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium tracking-wide transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0" +
  " hover-elevate active-elevate-2",
  {
    variants: {
      variant: {
        default:
          "no-default-hover-elevate no-default-active-elevate relative z-0 overflow-hidden border border-white/20 bg-gradient-to-br from-[#E4C88A] via-[#D6B36A] to-[#A67C52] text-[#0D0D0F] shadow-[0_4px_24px_-6px_hsla(43,59%,42%,0.4)] transition-[transform,box-shadow,filter] duration-300 hover:shadow-[0_14px_44px_-8px_hsla(43,59%,48%,0.48)] hover:brightness-[1.04] active:scale-[0.99] dark:border-white/12 dark:shadow-[0_6px_36px_-10px_hsla(43,59%,35%,0.55)] dark:hover:shadow-[0_18px_52px_-12px_hsla(43,59%,52%,0.42)] btn-shimmer-hover",
        destructive:
          "bg-destructive text-destructive-foreground border border-destructive-border",
        outline:
          "border border-border/80 bg-background/45 backdrop-blur-md shadow-none hover:bg-background/70 hover:border-[hsl(43_59%_52%/0.32)] active:shadow-none dark:bg-card/35 dark:hover:bg-card/55",
        secondary: "border bg-secondary text-secondary-foreground border border-secondary-border ",
        ghost: "border border-transparent",
      },
      // Heights are set as "min" heights, because sometimes Ai will place large amount of content
      // inside buttons. With a min-height they will look appropriate with small amounts of content,
      // but will expand to fit large amounts of content.
      size: {
        default: "min-h-10 px-5 py-2",
        sm: "min-h-9 rounded-lg px-3.5 text-xs",
        lg: "min-h-11 rounded-xl px-8",
        icon: "h-10 w-10 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  },
)
Button.displayName = "Button"

export { Button, buttonVariants }
