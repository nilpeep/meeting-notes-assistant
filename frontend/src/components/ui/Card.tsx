import React from "react";
import clsx from "clsx";

interface CardProps {
  className?: string;
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ className, children }) => {
  return (
    <div
      className={clsx(
        "rounded-2xl border border-border-light bg-surface-light/80 p-6 shadow-sm backdrop-blur-sm dark:border-border-dark dark:bg-surface-dark/80",
        className
      )}
    >
      {children}
    </div>
  );
};
