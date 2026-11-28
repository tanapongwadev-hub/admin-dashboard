"use client";

import * as React from "react";
import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { LayoutGrid, LineChart, Users, Package, ShoppingCart, Settings, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function CommandPalette() {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  function go(href: string) {
    router.push(href);
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        aria-label="ค้นหาหรือไปยังเมนู"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-md text-sm text-fg-muted transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:w-full sm:justify-start sm:border sm:border-border-strong sm:bg-surface sm:px-3 pointer-coarse:min-h-11"
      >
        <Search className="h-4 w-4" />
        <span className="hidden min-w-0 flex-1 truncate text-left sm:block">ค้นหาหรือไปยัง...</span>
        <kbd className="hidden shrink-0 rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[13px] text-fg-muted md:block">⌘K</kbd>
      </button>

      <Command.Dialog
        open={open}
        onOpenChange={setOpen}
        label="เมนูคำสั่งทั่วไป"
        overlayClassName="fixed inset-0 z-[100] bg-black/50 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        contentClassName="fixed left-1/2 top-4 z-[100] flex max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-lg -translate-x-1/2 flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-2xl sm:top-[15%] sm:max-h-[75dvh] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
      >
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search className="h-4 w-4 text-fg-muted" />
          <Command.Input
            placeholder="พิมพ์คำสั่งหรือค้นหา..."
            className="h-12 w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-muted"
          />
        </div>
        <Command.List className="min-h-0 max-h-80 overflow-y-auto overscroll-contain p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Command.Empty className="py-6 text-center text-sm text-fg-muted">ไม่พบผลลัพธ์</Command.Empty>

          <Command.Group heading="นำทาง" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-fg-muted">
            <Item icon={LayoutGrid} onSelect={() => go("/dashboard")}>ภาพรวม</Item>
            <Item icon={LineChart} onSelect={() => go("/reports/analytics")}>การวิเคราะห์</Item>
            <Item icon={Users} onSelect={() => go("/system/users")}>ผู้ใช้งาน</Item>
            <Item icon={Package} onSelect={() => go("/engineering/products")}>สินค้า</Item>
            <Item icon={ShoppingCart} onSelect={() => go("/orders")}>คำสั่งซื้อ</Item>
            <Item icon={Settings} onSelect={() => go("/system/settings")}>ตั้งค่า</Item>
          </Command.Group>

          <Command.Group heading="การดำเนินการ" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-fg-muted">
            <Item icon={Plus} onSelect={() => go("/system/users?new=1")}>เพิ่มผู้ใช้งาน</Item>
            <Item icon={Plus} onSelect={() => go("/engineering/products?new=1")}>เพิ่มสินค้า</Item>
          </Command.Group>
        </Command.List>
      </Command.Dialog>
    </>
  );
}

function Item({
  icon: Icon,
  children,
  onSelect,
}: {
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      onSelect={onSelect}
      className={cn(
        "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-fg-secondary",
        "data-[selected=true]:bg-surface-2 data-[selected=true]:text-fg"
      )}
    >
      <Icon className="h-4 w-4" />
      {children}
    </Command.Item>
  );
}
