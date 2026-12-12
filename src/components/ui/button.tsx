import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import type { ButtonHTMLAttributes } from "react"
import { cn } from "../../lib/utils"

const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-45 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-brand text-foreground-inverse shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] hover:bg-brand-hover",
        secondary:
          "border border-border bg-surface text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] hover:border-border-strong hover:bg-surface-hover",
        ghost: "text-foreground-subtle hover:bg-surface hover:text-foreground",
        outline:
          "border border-border bg-transparent text-foreground-subtle hover:border-border-strong hover:bg-surface hover:text-foreground",
        danger: "bg-destructive text-white hover:bg-destructive/90",
        "danger-ghost":
          "text-destructive hover:bg-destructive-soft hover:text-destructive",
        link: "h-auto rounded-none p-0 text-accent underline-offset-4 hover:underline",
      },
      size: {
        xs: "h-6 px-2 text-ui-xs",
        sm: "h-7 px-2.5 text-ui-sm",
        md: "h-8 px-3 text-ui-base",
        lg: "h-9 px-4 text-ui-base",
        icon: "size-8",
        "icon-sm": "size-7",
        "icon-xs": "size-6",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "md",
    },
  },
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export function Button({ className, variant, size, asChild, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button"
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
