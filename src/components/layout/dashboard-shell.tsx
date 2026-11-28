"use client";

import * as React from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { AuthenticatedUser, CurrentDepartmentRole, MenuNode, MyDepartment } from "@/lib/api/auth";

export function DashboardShell({
  user,
  currentDepartmentRole,
  menus,
  departments = [],
  sessionEndsAt = null,
  children,
}: {
  user: AuthenticatedUser;
  currentDepartmentRole: CurrentDepartmentRole | null;
  menus: MenuNode[];
  departments?: MyDepartment[];
  sessionEndsAt?: number | null;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = React.useState(false);

  return (
    <TooltipProvider delayDuration={200}>
      <div id="dashboard-shell" className="flex h-dvh min-w-0 gap-2 overflow-hidden bg-bg p-1.5 sm:gap-3 sm:p-3 lg:gap-4 lg:p-4">
        {/* Keyboard users skip the ~20-item sidebar straight to the page. */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-fg"
        >
          ข้ามไปเนื้อหาหลัก
        </a>
        <Sidebar
          collapsed={collapsed}
          user={user}
          currentDepartmentRole={currentDepartmentRole}
          menus={menus}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:gap-3 lg:gap-4">
          <Topbar
            user={user}
            currentDepartmentRole={currentDepartmentRole}
            menus={menus}
            departments={departments}
            sessionEndsAt={sessionEndsAt}
            collapsed={collapsed}
            onToggleCollapsed={() => setCollapsed((v) => !v)}
          />
          <main id="main-content" tabIndex={-1} className="min-h-0 min-w-0 focus:outline-none flex-1 overflow-y-auto overscroll-y-contain rounded-xl border border-border bg-surface sm:[scrollbar-gutter:stable] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="w-full min-w-0 px-3 py-4 [overflow-wrap:break-word] sm:px-6 sm:py-6 lg:px-8">{children}</div>
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
