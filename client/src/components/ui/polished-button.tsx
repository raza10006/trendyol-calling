import React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export const PolishedButton = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", children, ...props }, ref) => {
    const baseClasses = "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:shadow-ring";
    
    const variantClasses = {
      primary: "bg-brand text-white hover:bg-brand-hover hover:-translate-y-0.5 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
      secondary: "bg-brand-soft text-brand hover:bg-blue-50 hover:-translate-y-0.5 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
      outline: "border border-border bg-bg text-text-primary hover:bg-bg-subtle hover:-translate-y-0.5 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
      ghost: "text-text-secondary hover:bg-bg-subtle hover:text-text-primary focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
    };
    
    const sizeClasses = {
      sm: "px-3 py-1.5 text-sm",
      md: "px-4 py-2 text-sm",
      lg: "px-5 py-3 text-base"
    };

    return (
      <button
        className={cn(
          baseClasses,
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        ref={ref}
        {...props}
      >
        {children}
      </button>
    );
  }
);

PolishedButton.displayName = "PolishedButton";