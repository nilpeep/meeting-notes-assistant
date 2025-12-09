import React from "react";
import clsx from "clsx";

type Variant = "solid" | "outline" | "ghost";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  className,
  variant = "solid",
  ...props
}) => {
  const base =
    "inline-flex items-center justify-center rounded-2xl border px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background-light dark:focus:ring-offset-background-dark";

  const variants: Record<Variant, string> = {
    solid:
      "border-transparent bg-black text-white hover:bg-neutral-900 dark:bg-white dark:text-black dark:hover:bg-neutral-100",
    outline:
      "border-border-light text-text-light hover:bg-neutral-100 dark:border-border-dark dark:text-text-dark dark:hover:bg-neutral-900",
    ghost:
      "border-transparent bg-transparent hover:bg-neutral-100 dark:hover:bg-neutral-900 text-text-light dark:text-text-dark",
  };

  return (
    <button className={clsx(base, variants[variant], className)} {...props}>
      {children}
    </button>
  );
};
