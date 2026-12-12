"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Check, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTableLineTabs } from "@/components/ui/data-table";
import { PageTitle } from "@/components/ui/page-title";
import { SearchInput } from "@/components/ui/search-input";
import {
  componentCategories,
  componentEntries,
  type ComponentCategory,
  type ComponentEntry,
} from "@/lib/component-library/catalog";
import type { ComponentDetail } from "@/lib/component-library/source";
import { cn } from "@/lib/utils";
import { BadgeExample } from "./examples/badge-example";
import { ButtonExample } from "./examples/button-example";
import { ConfirmDialogExample } from "./examples/confirm-dialog-example";
import { CrudPageExample } from "./examples/crud-page-example";
import { FilterDrawerExample } from "./examples/filter-drawer-example";
import { FooterExample } from "./examples/footer-example";
import { PageTitleExample } from "./examples/page-title-example";
import { RowActionsExample } from "./examples/row-actions-example";
import { ScanInputExample } from "./examples/scan-input-example";
import { SearchExample } from "./examples/search-example";
import { StatusFilterExample } from "./examples/status-filter-example";
import { TableExample } from "./examples/table-example";
import { ViewToggleExample } from "./examples/view-toggle-example";
import { CheckboxExample } from "./examples/checkbox-example";
import { DateExample } from "./examples/date-example";
import { DateRangeExample } from "./examples/date-range-example";
import { DateTimeExample } from "./examples/date-time-example";
import { FieldStatesExample } from "./examples/field-states-example";
import { FormFieldExample } from "./examples/form-field-example";
import { InputExample } from "./examples/input-example";
import { InputUnitExample } from "./examples/input-unit-example";
import { RadioExample } from "./examples/radio-example";
import { SelectExample } from "./examples/select-example";
import { SwitchExample } from "./examples/switch-example";
import { TextareaExample } from "./examples/textarea-example";

const previews: Record<string, React.ComponentType> = {
  table: TableExample,
  footer: FooterExample,
  search: SearchExample,
  status: StatusFilterExample,
  drawer: FilterDrawerExample,
  view: ViewToggleExample,
  button: ButtonExample,
  badge: BadgeExample,
  "row-actions": RowActionsExample,
  confirm: ConfirmDialogExample,
  scan: ScanInputExample,
  "page-title": PageTitleExample,
  "crud-page": CrudPageExample,
  checkbox: CheckboxExample,
  date: DateExample,
  "date-range": DateRangeExample,
  datetime: DateTimeExample,
  "field-states": FieldStatesExample,
  "form-field": FormFieldExample,
  input: InputExample,
  "input-unit": InputUnitExample,
  radio: RadioExample,
  select: SelectExample,
  "switch": SwitchExample,
  textarea: TextareaExample,
};

type CategoryTab = ComponentCategory | "all";

function inCategory(entry: ComponentEntry, category: CategoryTab) {
  return category === "all" || entry.category === category;
}

const tabs = (["all", ...Object.keys(componentCategories)] as CategoryTab[]).map((value) => ({
  value,
  label: value === "all" ? "ทั้งหมด" : componentCategories[value],
  count: componentEntries.filter((entry) => inCategory(entry, value)).length,
}));

// navigator.clipboard is missing on plain-http LAN addresses.
async function copyText(text: string) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const copied = document.execCommand("copy");
  area.remove();
  return copied;
}

function CodeBlock({ path, code }: { path: string; code: string | null }) {
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle");

  async function handleCopy() {
    if (code === null) return;
    const copied = await copyText(code).catch(() => false);
    setState(copied ? "copied" : "failed");
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <div className="overflow-hidden rounded-lg bg-navy-dark text-primary-fg">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary-fg/15 py-2 pl-4 pr-2">
        <span className="min-w-0 break-all font-mono text-xs text-primary-fg/70">src/{path}</span>
        <Button type="button" variant="secondary" size="sm" onClick={handleCopy} disabled={code === null}>
          {state === "copied" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {state === "copied" ? "คัดลอกแล้ว" : state === "failed" ? "คัดลอกไม่สำเร็จ" : "คัดลอกโค้ด"}
        </Button>
      </div>
      <pre
        tabIndex={0}
        aria-label={`โค้ดจาก ${path}`}
        className="max-h-96 overflow-auto p-4 font-mono text-[13px] leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        {code ?? "อ่านไฟล์โค้ดบนเซิร์ฟเวอร์นี้ไม่ได้ เปิดไฟล์ตามที่อยู่ด้านบนในโปรเจกต์แทน"}
      </pre>
    </div>
  );
}

export function ComponentLibrary({ details }: { details: Record<string, ComponentDetail> }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const [category, setCategory] = React.useState<CategoryTab>("all");
  const [search, setSearch] = React.useState("");

  const selected = componentEntries.find((entry) => entry.id === params.get("item")) ?? componentEntries[0];
  const detail = details[selected.id];
  const Preview = previews[selected.id];

  const query = search.trim().toLowerCase();
  const visible = componentEntries.filter(
    (entry) =>
      inCategory(entry, category) &&
      (!query || `${entry.title} ${entry.name} ${entry.when}`.toLowerCase().includes(query)),
  );

  function select(id: string) {
    const next = new URLSearchParams(params.toString());
    next.set("item", id);
    window.history.replaceState(null, "", `${pathname}?${next}`);
  }

  function changeCategory(next: CategoryTab) {
    setCategory(next);
    if (inCategory(selected, next)) return;
    const first = componentEntries.find((entry) => inCategory(entry, next));
    if (first) select(first.id);
  }

  return (
    <Card className="min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <PageTitle>คลังคอมโพเนนต์</PageTitle>
          <p className="text-sm text-fg-muted">
            หาเครื่องมือกลาง ลองใช้ แล้วคัดลอกโค้ดไปวาง · ข้อมูลในตัวอย่างเป็นข้อมูลสมมติ
          </p>
        </div>
        <SearchInput
          id="component-library-search"
          value={search}
          onChange={setSearch}
          placeholder="ค้นหา เช่น ตัวกรอง ยืนยัน สแกน"
          srLabel="ค้นหาคอมโพเนนต์"
          className="w-full sm:w-72"
        />
      </div>
      <DataTableLineTabs tabs={tabs} value={category} onValueChange={changeCategory} ariaLabel="หมวดหมู่คอมโพเนนต์" />

      <div className="grid border-t border-border lg:grid-cols-[17rem_minmax(0,1fr)]">
        <nav
          aria-label="รายการคอมโพเนนต์"
          className="scroll-cue-y max-h-72 overflow-y-auto border-b border-border p-2 [scrollbar-width:none] lg:max-h-none lg:border-b-0 lg:border-r [&::-webkit-scrollbar]:hidden"
        >
          {visible.map((entry) => (
            <Button
              key={entry.id}
              type="button"
              variant="ghost"
              onClick={() => select(entry.id)}
              aria-current={entry.id === selected.id ? "true" : undefined}
              className={cn(
                "h-auto w-full flex-col items-start gap-0 px-3 py-2 text-left pointer-coarse:h-auto",
                entry.id === selected.id && "bg-primary-soft hover:bg-primary-soft",
              )}
            >
              <span className="text-sm font-semibold text-fg">{entry.title}</span>
              <span className="whitespace-normal font-mono text-xs font-normal text-fg-muted">{entry.name}</span>
            </Button>
          ))}
          {visible.length === 0 && (
            <p className="p-3 text-sm text-fg-muted">
              ไม่พบคอมโพเนนต์ที่ค้นหา ลองคำอื่น หรือเลือกหมวด &quot;ทั้งหมด&quot;
            </p>
          )}
        </nav>

        <section key={selected.id} aria-label={selected.title} className="min-w-0 space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-fg">{selected.title}</h2>
              <p className="break-all font-mono text-xs text-fg-muted">src/{selected.file}</p>
            </div>
            {detail.usedIn !== null && <Badge variant="neutral">ใช้ใน {detail.usedIn} ไฟล์</Badge>}
          </div>
          <p className="max-w-prose text-sm text-fg">
            <span className="font-semibold">ใช้เมื่อ</span> {selected.when}
          </p>

          <div>
            <h3 className="mb-1.5 text-xs font-semibold text-fg-muted">ลองใช้</h3>
            <div className="flex min-h-56 flex-col items-start justify-center rounded-lg border border-border bg-bg p-4 sm:p-6">
              <Preview />
            </div>
          </div>

          {detail.sources.map((source) => (
            <CodeBlock key={source.path} path={source.path} code={source.code} />
          ))}

          <div>
            <h3 className="mb-1.5 text-xs font-semibold text-fg-muted">กฎของโปรเจกต์</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-fg">
              {selected.rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </Card>
  );
}
