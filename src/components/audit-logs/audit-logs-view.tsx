"use client";

import { DataTableFilterDrawer, DataTableFooter, DataTableToolbar } from "@/components/ui/data-table";
import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUrlNavigation } from "@/hooks/use-url-navigation";
import { ScrollText, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FilterChip } from "@/components/ui/filter-chip";
import { SearchInput } from "@/components/ui/search-input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AuditLogListItem, PaginatedAuditLogs } from "@/lib/api/audit-logs";
import { getAuditOutcomePresentation } from "@/lib/audit-log-outcome";

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(date);
}

function actorName(actor: AuditLogListItem["actorUser"]) {
  if (!actor) return "ระบบ / ไม่ระบุผู้ใช้";
  const name = [actor.firstName, actor.lastName].filter(Boolean).join(" ");
  return name || actor.username;
}

function target(item: AuditLogListItem) {
  if (!item.targetType) return "—";
  return item.targetId ? `${item.targetType} #${item.targetId}` : item.targetType;
}

export function AuditLogsView({ auditLogs }: { auditLogs: PaginatedAuditLogs }) {
  const { navigate: goTo } = useUrlNavigation();
  const pathname = usePathname();
  const params = useSearchParams();
  const urlAction = params.get("action") ?? "";
  const urlUserId = params.get("userId") ?? "";

  function navigate(next: URLSearchParams) {
    goTo(`${pathname}${next.size ? `?${next}` : ""}`);
  }

  const [search, setSearch] = React.useState(urlAction);

  function update(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    next.delete("page");
    navigate(next);
  }

  React.useEffect(() => {
    if (search.trim() === urlAction) return;
    const timeout = setTimeout(() => update({ action: search.trim() || null }), 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function clearFilters() {
    setSearch("");
    update({ action: null, userId: null });
  }

  function goToPage(page: number) {
    const next = new URLSearchParams(params.toString());
    next.set("page", String(page));
    navigate(next);
  }

  const hasFilters = Boolean(urlAction || urlUserId);

  return (
    <div className="flex flex-col gap-4">
      <Card className="overflow-hidden">
        <CardContent className="flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <ScrollText className="size-5" />
            </span>
            <div>
              <p className="font-semibold text-fg">เหตุการณ์ล่าสุด</p>
              <p className="mt-0.5 text-sm text-fg-muted">
                แสดง {auditLogs.items.length.toLocaleString("th-TH")} จากทั้งหมด {auditLogs.meta.totalItems.toLocaleString("th-TH")} รายการ
              </p>
            </div>
          </div>
          <p className="max-w-lg text-sm text-fg-muted">
            หน้ารวมแสดงเฉพาะข้อมูลระบุตัวเหตุการณ์และผลลัพธ์ เพื่อไม่เปิดเผยข้อมูลการเปลี่ยนแปลงที่ละเอียดอ่อน
          </p>
        </CardContent>
      </Card>

      <DataTableToolbar
        borderTop={false}
        className="px-0 py-0"
        right={
          <DataTableFilterDrawer
            title="ตัวกรองบันทึกการใช้งาน"
            fields={[{ key: "userId", label: "รหัสผู้ใช้", type: "text", placeholder: "เช่น 42" }]}
            values={{ userId: urlUserId }}
            onApply={update}
          />
        }
        chips={
          hasFilters ? (
            <div className="flex flex-wrap items-center gap-2">
              {urlAction && (
                <FilterChip
                  label={`Action: ${urlAction}`}
                  onRemove={() => {
                    setSearch("");
                    update({ action: null });
                  }}
                />
              )}
              {urlUserId && <FilterChip label={`รหัสผู้ใช้: ${urlUserId}`} onRemove={() => update({ userId: null })} />}
              <Button type="button" variant="ghost" size="sm" onClick={clearFilters} className="h-7 gap-1 px-2 text-xs text-fg-muted">
                <X className="size-3.5" aria-hidden="true" /> ล้างตัวกรองทั้งหมด
              </Button>
            </div>
          ) : null
        }
      >
        <SearchInput
          id="audit-action"
          value={search}
          onChange={setSearch}
          placeholder="ค้นหา action เช่น AUTH_LOGIN"
          srLabel="ค้นหาด้วย Action"
          className="w-full sm:w-80"
        />
      </DataTableToolbar>

      {auditLogs.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-16 text-center">
          <p className="font-medium text-fg">ไม่พบบันทึกการใช้งาน</p>
          <p className="mt-1 text-sm text-fg-muted">
            {hasFilters ? "ลองล้างหรือปรับเงื่อนไขการกรอง" : "เหตุการณ์ที่บันทึกแล้วจะแสดงในหน้านี้"}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <Table reorderable>
            <TableHeader>
              <TableRow>
                <TableHead>เวลาเกิดเหตุการณ์</TableHead>
                <TableHead>เหตุการณ์</TableHead>
                <TableHead>ผู้ดำเนินการ</TableHead>
                <TableHead>เป้าหมาย</TableHead>
                <TableHead>ผลลัพธ์</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditLogs.items.map((item) => {
                const outcome = getAuditOutcomePresentation(item.outcome);
                return (
                <TableRow key={item.id}>
                  <TableCell className="whitespace-nowrap text-sm text-fg-secondary">
                    {formatTime(item.occurredAt)}
                  </TableCell>
                  <TableCell className="min-w-56">
                    <p className="font-mono text-xs font-medium text-fg">{item.eventName}</p>
                    <p className="mt-1 font-mono text-xs text-fg-muted">{item.action}</p>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm text-fg">{actorName(item.actorUser)}</p>
                    {item.actorUser?.username && (
                      <p className="mt-0.5 text-xs text-fg-muted">@{item.actorUser.username}</p>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-fg-secondary">{target(item)}</TableCell>
                  <TableCell>
                    <Badge variant={outcome.variant} dot>
                      {outcome.label}
                    </Badge>
                  </TableCell>
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {auditLogs.items.length > 0 && (
        <DataTableFooter
          page={auditLogs.meta.page}
          totalPages={auditLogs.meta.totalPages}
          totalItems={auditLogs.meta.totalItems}
          itemLabel="รายการ"
          onPageChange={goToPage}
          className="rounded-lg border border-border"
          borderTop={false}
        />
      )}
    </div>
  );
}
