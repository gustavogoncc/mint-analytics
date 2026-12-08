import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#359F82] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-[#359F82] text-white hover:bg-[#28765F]",
        outline: "border border-[#DCE7E1] bg-white text-[#17231E] hover:bg-[#F7FAF8]",
        secondary: "bg-[#E8F4EF] text-[#28765F] hover:bg-[#d9eee5]",
        ghost: "text-[#536159] hover:bg-[#F1F6F3]",
      },
      size: {
        default: "min-h-9 px-3.5",
        sm: "min-h-8 px-3",
        icon: "size-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
