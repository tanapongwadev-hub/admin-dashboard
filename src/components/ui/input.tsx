import * as React from "react";
import { cn } from "@/lib/utils";
import { fieldStyles, singleLineFieldStyles } from "@/components/ui/field-styles";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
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
  },
);
Input.displayName = "Input";

export { Input };
