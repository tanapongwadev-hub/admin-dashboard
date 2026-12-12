"use client";

import * as React from "react";
import { DataTableFooter } from "@/components/ui/data-table";

const totalItems = 68;
const pageSize = 20;

export function FooterExample() {
  const [page, setPage] = React.useState(1);
  const totalPages = Math.ceil(totalItems / pageSize);

  return (
    <DataTableFooter
      page={page}
      totalPages={totalPages}
      totalItems={totalItems}
      shownCount={page < totalPages ? pageSize : totalItems - pageSize * (totalPages - 1)}
      onPageChange={setPage}
      borderTop={false}
      className="w-full rounded-lg border border-border"
    />
  );
}
