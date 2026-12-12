"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { FilterChip } from "@/components/ui/filter-chip";
import { SearchInput } from "@/components/ui/search-input";

export function SearchExample() {
  const [search, setSearch] = React.useState("");

  return (
    <div className="flex w-full flex-col gap-3">
      <SearchInput
        id="library-search-example"
        value={search}
        onChange={setSearch}
        placeholder="ค้นหาวัสดุ..."
        srLabel="ค้นหารหัสหรือชื่อวัสดุ"
        className="w-full sm:w-80"
      />
      {search && (
        <div className="flex flex-wrap items-center gap-2">
          <FilterChip label={`ค้นหา: "${search}"`} onRemove={() => setSearch("")} />
          <Button type="button" variant="ghost" size="sm" onClick={() => setSearch("")}>
            ล้างตัวกรองทั้งหมด
          </Button>
        </div>
      )}
    </div>
  );
}
