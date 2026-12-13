import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
// shadcn/ui-style Button on Radix Slot (asChild). MIT, see THIRD_PARTY.md.
// Размеры и цвета — из UI-кита «Ракурс»: высота 52 (button/height), радиус 12 (button/radius).
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-control px-4 text-body font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        default: "bg-primary text-on-primary hover:bg-primary-hover",
        outline: "border border-line-control bg-control text-ink hover:bg-elevated",
        ghost: "text-ink hover:bg-control",
        destructive: "border border-danger bg-transparent text-danger hover:bg-control",
      },
      size: { default: "min-h-13", sm: "min-h-11 px-3", lg: "min-h-13 px-6" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);
export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}
export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
