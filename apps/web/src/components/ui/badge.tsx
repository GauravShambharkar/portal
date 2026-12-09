import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-white/30",
  {
    variants: {
      variant: {
        default:
          "bg-white/[0.08] text-white/85 shadow-[0_0_0_1px_rgba(255,255,255,0.14)]",
        secondary:
          "bg-white/[0.05] text-white/75 shadow-[0_0_0_1px_rgba(255,255,255,0.1)]",
        destructive:
          "bg-red-600/20 text-red-300 shadow-[0_0_0_1px_rgba(248,113,113,0.3)]",
        outline:
          "text-white shadow-[0_0_0_1px_rgba(255,255,255,0.18)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
