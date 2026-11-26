"use client";

import * as React from "react";

// "list" was added 2026-09-05 for Materials PC's compact row view — see
// AGENTS.md § Materials PC. Pages that don't offer a list view should
// pass `modes={["table", "card"]}` to <ViewToggle /> so the third button
// is never rendered; the type widening here is safe because every existing
// call site is a `view === "table" ? <Table/> : <Card/>` ternary, and an
// unknown value would fall through to the card branch harmlessly.
export type ViewMode = "table" | "card" | "list";

// `storage` events only fire in *other* tabs, not the one that wrote the
// value — dispatch one manually so same-tab updates also notify subscribers.
// Phones: below Tailwind's `sm` breakpoint.
const PHONE_QUERY = "(max-width: 639px)";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  // Re-read when the viewport crosses the phone breakpoint (rotation, resize),
  // so a `phoneDefault` follows the screen until the user picks a view.
  const phone = window.matchMedia?.(PHONE_QUERY);
  phone?.addEventListener("change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    phone?.removeEventListener("change", callback);
  };
}

// Persists a table/card/list view preference to localStorage, namespaced
// by `key` so multiple lists (this page or others) don't collide — pass a
// stable per-list identifier, e.g. "materials-pc".
//
// Reads localStorage via useSyncExternalStore rather than useState+useEffect
// — the React-recommended way to read external mutable state without a
// setState-in-effect (which this project's lint config flags as an error;
// see the sidebar's activeChainIds for the same "derive, don't effect"
// principle applied elsewhere). The server snapshot is always
// `defaultValue`, so SSR/first-paint markup matches; React itself handles
// re-reading the real value after hydration, no manual effect needed.
//
// `phoneDefault`: the view to use on phones (< 640px) while the user has not
// picked one. A stored choice always wins, on every screen size.
export function useViewMode(key: string, defaultValue: ViewMode = "table", phoneDefault?: ViewMode) {
  const storageKey = `view-mode:${key}`;

  const getSnapshot = React.useCallback((): ViewMode => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored === "table" || stored === "card" || stored === "list") return stored;
      if (phoneDefault && window.matchMedia?.(PHONE_QUERY).matches) return phoneDefault;
      return defaultValue;
    } catch {
      return defaultValue;
    }
  }, [storageKey, defaultValue, phoneDefault]);

  const getServerSnapshot = React.useCallback((): ViewMode => defaultValue, [defaultValue]);

  const view = React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setView = React.useCallback(
    (next: ViewMode) => {
      try {
        window.localStorage.setItem(storageKey, next);
      } catch {
        // Preference just won't persist this session.
      }
      window.dispatchEvent(new StorageEvent("storage"));
    },
    [storageKey]
  );

  return [view, setView] as const;
}
