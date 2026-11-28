"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { MasterDataResourceConfig, BaseMasterEntity } from "@/lib/master-data/types";

// Generic search + active/inactive/all filter bar, shared by every
// simple-master resource — see AGENTS.md § Master-data generic CRUD page.
// Byte-identical in behavior to the per-resource `*-filters.tsx` files it
// replaces (debounced search, URL-driven state); only the search input's
// `id`/label text are resource-specific, derived from `resource.entityLabel`.

const statusOptions = [
  { value: "all", label: "ทั้งหมด" },
  { value: "active", label: "ใช้งาน" },
  { value: "inactive", label: "ไม่ใช้งาน" },
] as const;

export function GenericMasterDataFilters<TEntity extends BaseMasterEntity>({
  resource,
}: {
  resource: MasterDataResourceConfig<TEntity>;
}) {
  const { navigate } = useUrlNavigation();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = React.useState(searchParams.get("search") ?? "");
  const status = searchParams.get("status") ?? "all";

  function updateParams(next: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    }
    params.delete("page");
    navigate(`${pathname}?${params.toString()}`);
  }

  React.useEffect(() => {
    const timeout = setTimeout(() => {
      if (search !== (searchParams.get("search") ?? "")) {
        updateParams({ search: search || null });
      }
    }, 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const searchId = `${resource.key}-search`;

  return (
    <div className="flex min-w-0 flex-col gap-3 sm:flex-1 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative w-full min-w-0 sm:w-48 sm:max-w-xs sm:flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
        <label htmlFor={searchId} className="sr-only">
          ค้นหา{resource.entityLabel}ด้วยรหัสหรือชื่อ
        </label>
        <Input
          id={searchId}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ค้นหารหัสหรือชื่อ..."
          className="pl-9"
        />
      </div>
      <div
        role="group"
        aria-label="กรองตามสถานะ"
        className="flex flex-wrap items-center gap-1 self-start rounded-lg border border-border bg-surface p-1"
      >
        {statusOptions.map((option) => (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant="ghost"
            aria-pressed={status === option.value}
            onClick={() => updateParams({ status: option.value === "all" ? null : option.value })}
            className={cn(
              "px-3",
              status === option.value && "bg-primary-soft text-primary hover:bg-primary-soft hover:text-primary"
            )}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
