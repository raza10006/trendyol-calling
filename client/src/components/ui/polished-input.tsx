import React from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const PolishedInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "w-full rounded-lg border border-border bg-bg-subtle px-3 py-2 text-text-primary placeholder:text-text-muted transition-colors duration-200 focus:border-brand focus:ring-0 focus:shadow-ring disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

PolishedInput.displayName = "PolishedInput";