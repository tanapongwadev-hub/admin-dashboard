import { CircleAlert } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

// The one place a field-level validation message is rendered: a <span> directly
// under the control. Pass `message` (renders nothing when empty) and give the
// control `aria-invalid` / `aria-describedby={id}` so screen readers link them.
export function FieldError({
  id,
  message,
  className,
  icon = false,
}: {
  id?: string;
  message?: string | null;
  className?: string;
  icon?: boolean;
}) {
  if (!message) return null;
  return (
    <span
      id={id}
      role="alert"
      className={cn(icon ? "flex items-center gap-1" : "block", "text-xs text-danger", className)}
    >
      {icon && <CircleAlert className="size-3.5 shrink-0" aria-hidden="true" />}
      {message}
    </span>
  );
}
