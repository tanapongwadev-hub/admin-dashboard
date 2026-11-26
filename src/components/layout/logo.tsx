import Image from "next/image";
import Link from "next/link";

// CCI mark on a white tile (the same treatment as the login page) so it reads
// on the navy sidebar and on light pages alike; text colours come from tokens,
// which the sidebar's `.on-navy` scope flips.
export function Logo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5 rounded-md px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" aria-label="CPS · ไปหน้าภาพรวม">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white ring-1 ring-black/5">
        <Image src="/cci_logo.png" alt="" width={36} height={36} className="size-7 object-contain" />
      </span>
      {!collapsed && (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="text-base font-bold tracking-tight text-fg">CPS</span>
          <span className="truncate text-xs text-fg-muted">Chiewchan Production System</span>
        </span>
      )}
    </Link>
  );
}
