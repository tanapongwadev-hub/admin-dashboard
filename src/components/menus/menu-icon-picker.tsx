"use client";

import * as React from "react";
import { ChevronDown, Circle, Search, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { MENU_ICON_ENTRIES, menuIcon } from "@/lib/menu-icons";

function IconGlyph({ Icon, className }: { Icon: LucideIcon; className?: string }) {
  return <Icon className={className} />;
}

export function MenuIconPicker({
  id,
  value,
  onChange,
  disabled,
  ariaInvalid,
  ariaDescribedBy,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setSearch("");
  }

  function choose(nextValue: string) {
    onChange(nextValue);
    handleOpenChange(false);
  }

  const query = search.trim().toLowerCase();
  const filtered = query
    ? MENU_ICON_ENTRIES.filter(({ name }) => name.includes(query))
    : MENU_ICON_ENTRIES;
  const SelectedIcon = React.useMemo(() => menuIcon(value || null), [value]);

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-invalid={ariaInvalid || undefined}
          aria-describedby={ariaDescribedBy}
          className={cn(
            "h-9 w-full justify-start gap-2 bg-surface px-3 font-normal text-foreground hover:bg-surface",
            ariaInvalid ? "border-destructive" : "border-input",
          )}
        >
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted">
            <IconGlyph Icon={SelectedIcon} className="size-4 text-fg-secondary" />
          </span>
          <span className={cn("flex-1 truncate text-left", !value && "text-muted-foreground")}>
            {value || "เลือกไอคอน"}
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={4}
        className="flex max-h-80 w-[min(22rem,90vw)] flex-col overflow-hidden p-0"
      >
        <div className="shrink-0 border-b border-border p-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="ค้นหาไอคอน เช่น box, truck..."
              aria-label="ค้นหาไอคอน"
              className="h-8 bg-muted pl-8 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1 overflow-y-auto p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Button
            type="button"
            variant="ghost"
            onClick={() => choose("")}
            title="ไม่มีไอคอน"
            className={cn(
              "flex h-auto flex-col items-center gap-1 rounded-md p-2 text-center",
              !value && "bg-primary-soft text-primary hover:bg-primary-soft hover:text-primary",
            )}
          >
            <Circle className={cn("size-4", !value ? "text-primary" : "text-muted-foreground")} />
            <span className="w-full truncate text-xs leading-none text-muted-foreground">ไม่มี</span>
          </Button>

          {filtered.map(({ name, Icon }) => {
            const isSelected = name === value;
            return (
              <Button
                key={name}
                type="button"
                variant="ghost"
                onClick={() => choose(name)}
                title={name}
                className={cn(
                  "flex h-auto flex-col items-center gap-1 rounded-md p-2 text-center",
                  isSelected && "bg-primary-soft text-primary hover:bg-primary-soft hover:text-primary",
                )}
              >
                <Icon className={cn("size-4", isSelected ? "text-primary" : "text-fg-secondary")} />
                <span className="w-full truncate text-xs leading-none text-muted-foreground">{name}</span>
              </Button>
            );
          })}

          {filtered.length === 0 && (
            <p className="col-span-5 py-4 text-center text-xs text-muted-foreground">ไม่พบไอคอนที่ตรงกัน</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
