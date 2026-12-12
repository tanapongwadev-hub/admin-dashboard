import * as React from "react";
import { cn } from "@/lib/utils";
import { fieldStyles, singleLineFieldStyles } from "@/components/ui/field-styles";

export interface InputProps extends React.ComponentProps<"input"> {
  /** Unit or short text shown inside the field's end, e.g. "ชิ้น". `className` then styles the wrapper. */
  suffix?: React.ReactNode;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, suffix, ...props }, ref) => {
    const suffixId = React.useId();

    if (!suffix) {
      return (
        <input
          type={type}
          ref={ref}
          data-slot="input"
          className={cn(
            fieldStyles,
            singleLineFieldStyles,
            "flex px-3 py-1",
            className,
          )}
          {...props}
        />
      );
    }

    const invalid = props["aria-invalid"] === true || props["aria-invalid"] === "true";
    const describedBy = [props["aria-describedby"], suffixId].filter(Boolean).join(" ");

    return (
      <div
        data-slot="input-group"
        className={cn(
          fieldStyles,
          singleLineFieldStyles,
          "flex items-center overflow-hidden focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/40",
          invalid && "border-destructive focus-within:border-destructive focus-within:ring-destructive/40",
          props.disabled && "cursor-not-allowed opacity-50",
          className,
        )}
      >
        <input
          type={type}
          ref={ref}
          data-slot="input"
          {...props}
          aria-describedby={describedBy}
          className="min-w-0 flex-1 self-stretch border-0 bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
        <span id={suffixId} className="flex shrink-0 items-center self-stretch border-l border-border px-3 text-sm text-fg-secondary">
          {suffix}
        </span>
      </div>
    );
  },
);
Input.displayName = "Input";

export { Input };
