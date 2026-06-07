import { clsx } from "clsx";
import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function Button({ className, variant = "primary", ...props }: ButtonProps) {
  return (
    <button
      className={clsx(
        "inline-flex h-10 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
        variant === "primary" && "bg-brand text-white hover:bg-[#1d635b]",
        variant === "secondary" && "border border-[#d8d2c4] bg-white text-ink hover:bg-[#f0ece3]",
        variant === "ghost" && "text-ink hover:bg-[#ebe6da]",
        className
      )}
      {...props}
    />
  );
}

