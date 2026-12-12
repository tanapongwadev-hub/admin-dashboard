"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, LineChart, Users, Package, ShoppingCart, Settings, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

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
      <Button
        type="button"
        variant="ghost"
        aria-label="ค้นหาหรือไปยังเมนู"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="size-11 shrink-0 justify-center gap-2 rounded-md p-0 text-sm font-normal text-muted-foreground hover:bg-accent sm:h-9 sm:w-full sm:justify-start sm:border sm:border-input sm:bg-surface sm:px-3 pointer-coarse:min-h-11"
      >
        <Search className="size-4" />
        <span className="hidden min-w-0 flex-1 truncate text-left sm:block">ค้นหาหรือไปยัง...</span>
        <kbd className="hidden shrink-0 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[13px] text-muted-foreground md:block">
          ⌘K
        </kbd>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen} title="เมนูคำสั่งทั่วไป">
        <CommandInput placeholder="พิมพ์คำสั่งหรือค้นหา..." />
        <CommandList>
          <CommandEmpty>ไม่พบผลลัพธ์</CommandEmpty>

          <CommandGroup heading="นำทาง">
            <CommandItem onSelect={() => go("/dashboard")}>
              <LayoutGrid />
              ภาพรวม
            </CommandItem>
            <CommandItem onSelect={() => go("/reports/analytics")}>
              <LineChart />
              การวิเคราะห์
            </CommandItem>
            <CommandItem onSelect={() => go("/system/users")}>
              <Users />
              ผู้ใช้งาน
            </CommandItem>
            <CommandItem onSelect={() => go("/engineering/products")}>
              <Package />
              สินค้า
            </CommandItem>
            <CommandItem onSelect={() => go("/orders")}>
              <ShoppingCart />
              คำสั่งซื้อ
            </CommandItem>
            <CommandItem onSelect={() => go("/system/settings")}>
              <Settings />
              ตั้งค่า
            </CommandItem>
          </CommandGroup>

          <CommandGroup heading="การดำเนินการ">
            <CommandItem onSelect={() => go("/system/users?new=1")}>
              <Plus />
              เพิ่มผู้ใช้งาน
            </CommandItem>
            <CommandItem onSelect={() => go("/engineering/products?new=1")}>
              <Plus />
              เพิ่มสินค้า
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
