import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium transition-colors [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-border bg-secondary text-secondary-foreground",
        destructive: "border-transparent bg-danger-soft text-danger-fg",
        neutral: "bg-surface-2 text-fg-secondary border-border",
        primary: "bg-primary-soft text-primary border-transparent",
        success: "bg-success-soft text-success-fg border-transparent",
        warning: "bg-warning-soft text-warning-fg border-transparent",
        danger: "bg-danger-soft text-danger-fg border-transparent",
        info: "bg-info-soft text-info-fg border-transparent",
        outline: "bg-transparent text-fg-secondary border-border-strong",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
  asChild?: boolean;
}

function Badge({ className, variant, dot, asChild = false, children, ...props }: BadgeProps) {
  const Comp = asChild ? Slot : "span";
  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </Comp>
  );
}

export { Badge, badgeVariants };
