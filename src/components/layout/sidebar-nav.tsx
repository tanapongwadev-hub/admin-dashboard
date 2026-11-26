"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveMenuIcons, type ResolvedMenuNode } from "@/lib/menu-icons";
import { menuHref } from "@/lib/nav";
import type { MenuNode } from "@/lib/api/auth";

function isActiveHref(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === "/dashboard" : pathname === href || pathname.startsWith(href + "/");
}

// The single most specific menu node for the current route: the longest
// matching href wins, and on a tie (e.g. a child that reuses its parent path)
// the node the user just clicked (preferId) wins, otherwise the shallower/
// earlier one. Prevents a parent and its child both
// rendering as "active" (e.g. /products and /products/process-orders).
function findActiveId(menus: ResolvedMenuNode[], pathname: string, preferId: string | null): string | null {
  let best: { id: string; len: number } | null = null;
  function walk(nodes: ResolvedMenuNode[]) {
    for (const node of nodes) {
      if (node.menuType !== "BUTTON" && node.path) {
        const href = menuHref(node.path);
        if (
          isActiveHref(pathname, href) &&
          (!best || href.length > best.len || (href.length === best.len && node.id === preferId))
        ) {
          best = { id: node.id, len: href.length };
        }
      }
      walk(node.children);
    }
  }
  walk(menus);
  return (best as { id: string } | null)?.id ?? null;
}

// Ids of every node whose subtree contains the current route — used to
// auto-expand the path to whatever page is active. Pure/derived, computed
// fresh each render rather than stored in state.
function activeChainIds(menus: ResolvedMenuNode[], pathname: string): Set<string> {
  const chain = new Set<string>();
  function walk(nodes: ResolvedMenuNode[]): boolean {
    let hit = false;
    for (const node of nodes) {
      const ownMatch = node.path ? isActiveHref(pathname, menuHref(node.path)) : false;
      const childMatch = walk(node.children);
      if (ownMatch || childMatch) {
        chain.add(node.id);
        hit = true;
      }
    }
    return hit;
  }
  walk(menus);
  return chain;
}

// Shared row chrome for every nav row (static link, tree link, tree button)
// so the three can't drift. Borderless by design: the old look put a border
// box + a bordered icon tile on every single row, which made a 20-item menu
// read as 20 competing cards. State is carried by a 3px left accent bar +
// subtle bg tint instead of a full primary fill, which was visually loud
// for a 20-item menu and felt out of step with the rest of the design
// system (cards, dialogs, tables all use border + bg-surface-2):
//   active leaf  → bg-primary-soft tint + text-primary + 3px primary accent
//                   bar on the left edge (the one unmistakable row)
//   open parent  → bg-surface-2 fill + full-strength text
//   idle         → transparent + secondary text + bg-surface-2 on hover
const rowBase =
  "group relative flex w-full min-w-0 items-center rounded-lg text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function rowTone(active: boolean, emphasized = false) {
  if (active) return "bg-primary-soft text-primary font-semibold";
  if (emphasized) return "bg-surface-2 text-fg";
  return "text-fg-secondary hover:bg-surface-2 hover:text-fg";
}

function iconTone(active: boolean, emphasized = false) {
  if (active) return "text-primary";
  if (emphasized) return "text-fg";
  return "text-fg-muted group-hover:text-fg-secondary";
}

// 3px left accent bar marks the active row. Same shape for top-level and
// nested — the previous design only added it for nested (so the indent
// guide rail had a clear active node), but the new bg-primary-soft tint
// alone isn't loud enough to be unmistakable, so every active row gets
// the accent bar regardless of depth.
const activeAccentBar =
  "absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary";

function MenuTreeItem({
  node,
  depth,
  collapsed,
  activeId,
  onSelect,
  autoOpenIds,
  overrides,
  onToggle,
  onNavigate,
}: {
  node: ResolvedMenuNode;
  depth: number;
  collapsed?: boolean;
  activeId: string | null;
  onSelect: (id: string) => void;
  autoOpenIds: Set<string>;
  overrides: Record<string, boolean>;
  onToggle: (id: string, wasOpen: boolean) => void;
  onNavigate?: () => void;
}) {
  if (node.menuType === "BUTTON") return null;

  const Icon = node.Icon;
  const href = node.path ? menuHref(node.path) : undefined;
  const hasChildren = node.children.some((child) => child.menuType !== "BUTTON");
  const isOpen = overrides[node.id] ?? autoOpenIds.has(node.id);
  // A parent's own page (e.g. คลังวัสดุ → /materials) is reached through a
  // "ภาพรวม" child row, so the parent row itself is never the active link.
  const ownPageActive = node.id === activeId;
  const active = ownPageActive && !hasChildren;
  // Expanded sidebar: a row with children toggles from anywhere on the row.
  const togglesOnly = hasChildren && !collapsed;
  const topLevel = depth === 0;
  const emphasized = active || (topLevel && hasChildren && isOpen);

  // Shared inner content of the row, whether it renders as a link or a
  // toggle button. Top level keeps its icon; nested levels drop it (the
  // indent + guide rail already says "child of the row above") and rely on
  // an active accent bar instead of a bullet dot.
  const rowInner = (
    <>
      {topLevel ? (
        <Icon className={cn("size-[18px] shrink-0 transition-colors", iconTone(active, emphasized))} strokeWidth={1.75} />
      ) : null}
      {!collapsed && <span className="min-w-0 flex-1 truncate text-left">{node.name}</span>}
      {togglesOnly && (
        <ChevronRight
          className={cn("mr-1 size-3.5 shrink-0 text-fg-muted transition-transform duration-200 group-hover:text-fg", isOpen && "rotate-90")}
          aria-hidden="true"
        />
      )}
    </>
  );

  const rowClasses = cn(
    "flex min-w-0 flex-1 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    collapsed ? "h-9 justify-center px-0" : topLevel ? "min-h-9 gap-3 py-1.5 pl-2.5 pr-1" : "min-h-8 gap-2 py-1 pl-2.5 pr-1"
  );

  return (
    <div className="min-w-0">
      <div className={cn(rowBase, rowTone(active, emphasized), !collapsed && "pr-0.5")}>
        {/* 3px accent bar on the left edge — same shape for top-level and
            nested rows. The previous design only added it for nested items
            (to anchor the indent guide rail), but with the new bg-primary-soft
            tint a left bar on every active row is the unmistakable cue. */}
        {active && <span className={activeAccentBar} aria-hidden="true" />}
        {href && !togglesOnly ? (
          <Link
            href={href}
            onClick={() => {
              onSelect(node.id);
              onNavigate?.();
            }}
            aria-label={collapsed ? node.name : undefined}
            // Full name on hover: expanded rows truncate at the fixed width.
            title={node.name}
            aria-current={active ? "page" : undefined}
            className={rowClasses}
          >
            {rowInner}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => onToggle(node.id, isOpen)}
            aria-expanded={hasChildren ? isOpen : undefined}
            aria-label={collapsed ? node.name : undefined}
            title={node.name}
            className={rowClasses}
          >
            {rowInner}
          </button>
        )}
      </div>
      {hasChildren && !collapsed && isOpen && (
        <div className="relative ml-[1.55rem] mt-0.5 flex flex-col gap-0.5 border-l border-border pl-3">
          {/* The parent's own page, now that the parent row only toggles. */}
          {href && (
            <div className={cn(rowBase, rowTone(ownPageActive), "pr-0.5")}>
              {ownPageActive && <span className={activeAccentBar} aria-hidden="true" />}
              <Link
                href={href}
                onClick={() => {
                  onSelect(node.id);
                  onNavigate?.();
                }}
                title={`ภาพรวม ${node.name}`}
                aria-current={ownPageActive ? "page" : undefined}
                className="flex min-h-8 min-w-0 flex-1 items-center gap-2 py-1 pl-2.5 pr-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="min-w-0 flex-1 truncate text-left">ภาพรวม</span>
              </Link>
            </div>
          )}
          {node.children.map((child) => (
            <MenuTreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              collapsed={collapsed}
              activeId={activeId}
              onSelect={onSelect}
              autoOpenIds={autoOpenIds}
              overrides={overrides}
              onToggle={onToggle}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const EMPTY_OVERRIDES: Record<string, boolean> = {};

const OVERVIEW_PATHS = new Set(["/dashboard", "/menu-hub", "/scan"]);

function sectionOf(node: ResolvedMenuNode): "overview" | "work" | "help" {
  const path = node.path ? menuHref(node.path) : "";
  if (OVERVIEW_PATHS.has(path)) return "overview";
  if (path === "/manuals" || path.startsWith("/manuals/")) return "help";
  return "work";
}

export function SidebarNav({
  collapsed,
  onNavigate,
  menus,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
  menus: MenuNode[];
}) {
  const pathname = usePathname();
  const resolved = React.useMemo(() => resolveMenuIcons(menus), [menus]);
  // Last clicked row — only breaks ties between rows that share one href
  // (e.g. a child menu that points at its parent path).
  const [clickedId, setClickedId] = React.useState<string | null>(null);
  const activeId = React.useMemo(() => findActiveId(resolved, pathname, clickedId), [resolved, pathname, clickedId]);
  const autoOpenIds = React.useMemo(() => activeChainIds(resolved, pathname), [resolved, pathname]);
  // Only tracks nodes the user has manually clicked open/closed. Auto-expand for
  // the active route is derived fresh each render (see autoOpenIds). Overrides
  // belong to the route they were made on: after navigating, they are ignored so
  // every menu that is not on the active chain folds back up.
  const [overrideState, setOverrideState] = React.useState<{ path: string; map: Record<string, boolean> }>({ path: pathname, map: {} });
  const overrides = overrideState.path === pathname ? overrideState.map : EMPTY_OVERRIDES;

  const items = resolved.filter((m) => m.menuType !== "BUTTON");

  function toggle(id: string, wasOpen: boolean) {
    setOverrideState((prev) => {
      const base = prev.path === pathname ? prev.map : {};
      const next = { ...base, [id]: !wasOpen };
      // Accordion: opening a top-level menu folds the other top-level menus that are not active.
      if (!wasOpen && items.some((m) => m.id === id)) {
        for (const m of items) if (m.id !== id && !autoOpenIds.has(m.id)) next[m.id] = false;
      }
      return { path: pathname, map: next };
    });
  }

  // Three visual groups, decided by the menu's path so no backend change is
  // needed; any new top-level menu lands in "งาน".
  const groups = [
    { id: "overview", label: "ภาพรวม", items: items.filter((m) => sectionOf(m) === "overview") },
    { id: "work", label: "งาน", items: items.filter((m) => sectionOf(m) === "work") },
    { id: "help", label: "ช่วยเหลือ", items: items.filter((m) => sectionOf(m) === "help") },
  ].filter((group) => group.items.length > 0);

  const renderItem = (item: ResolvedMenuNode) => (
    <MenuTreeItem
      key={item.id}
      node={item}
      depth={0}
      collapsed={collapsed}
      activeId={activeId}
      onSelect={setClickedId}
      autoOpenIds={autoOpenIds}
      overrides={overrides}
      onToggle={toggle}
      onNavigate={onNavigate}
    />
  );

  return (
    <nav aria-label="เมนูหลัก" className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-2.5 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {items.length === 0 && !collapsed && (
        <p className="px-2.5 py-1 text-xs text-fg-muted">ไม่มีรายการเมนูสำหรับสิทธิ์การใช้งานของคุณ</p>
      )}
      {groups.map((group) => (
        <section
          key={group.id}
          aria-label={group.label}
          // Help stays at the bottom of the sidebar when there is room.
          className={cn("flex flex-col gap-0.5", group.id === "help" && "mt-auto")}
        >
          {collapsed ? (
            group !== groups[0] && <span className="mx-3 mb-2 h-px bg-border" aria-hidden="true" />
          ) : (
            <p className="mb-1.5 px-2.5 text-xs font-medium text-fg-muted" aria-hidden="true">{group.label}</p>
          )}
          {group.items.map(renderItem)}
        </section>
      ))}
    </nav>
  );
}
