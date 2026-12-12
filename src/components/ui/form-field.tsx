"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { FieldError } from "@/components/ui/field-error";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface FieldControlProps {
  id: string;
  "aria-required"?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

/**
 * One form field: label, required mark, control, then a hint or the error.
 * Pass the control as the child (Input, Textarea, SelectTrigger...). When the
 * control is nested, such as inside a Select, pass a function and spread the
 * props it receives onto the focusable element.
 */
export function FormField({
  label,
  required = false,
  hint,
  error,
  className,
  id: idProp,
  children,
}: {
  label: React.ReactNode;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string | null;
  className?: string;
  /** For a nested control whose id is used elsewhere */
  id?: string;
  children: React.ReactElement<{ id?: string }> | ((control: FieldControlProps) => React.ReactNode);
}) {
  const generatedId = React.useId();
  const id = idProp || (typeof children !== "function" && children.props.id) || generatedId;
  const messageId = error || hint ? `${id}-message` : undefined;
  const control: FieldControlProps = {
    id,
    "aria-required": required || undefined,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": messageId,
  };

  return (
    <div data-slot="form-field" className={cn("min-w-0 space-y-1.5", className)}>
      <Label htmlFor={id} className="block">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-danger">
            *
          </span>
        )}
      </Label>
      {typeof children === "function" ? children(control) : <Slot {...control}>{children}</Slot>}
      {error ? (
        <FieldError id={messageId} message={error} icon />
      ) : (
        hint && (
          <span id={messageId} className="block text-xs text-fg-muted">
            {hint}
          </span>
        )
      )}
    </div>
  );
}
