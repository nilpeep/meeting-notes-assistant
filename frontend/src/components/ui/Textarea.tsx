import React from "react";
import clsx from "clsx";

interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  className,
  ...props
}) => {
  return (
    <div className="space-y-1">
      {label && (
        <label className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
          {label}
        </label>
      )}
      <textarea
        className={clsx(
          "w-full rounded-2xl border border-border-light bg-surface-light px-3 py-2 text-sm text-text-light placeholder:text-neutral-400 outline-none transition-colors focus:border-neutral-600 dark:border-border-dark dark:bg-surface-dark dark:text-text-dark dark:placeholder:text-neutral-500 dark:focus:border-neutral-200",
          "min-h-[100px] resize-y",
          className
        )}
        {...props}
      />
    </div>
  );
};
