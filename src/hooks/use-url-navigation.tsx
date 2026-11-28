"use client";

// Pending feedback for URL-driven list pages (filters, tabs, paging, sort).
//
// Those controls change the query string with router.push, and the page waits
// for the server to render the new data. Run inside a transition, the push
// keeps the transition pending until the new render arrives, so the dashboard
// shell can show a progress bar and dim tables (see MainContent in
// dashboard-shell.tsx and the `group-data-pending/main` styles in ui/table.tsx).
// One transition is shared by the whole shell, so a filter bar and a table in
// different components report the same pending state.
//
// Two contexts on purpose: components that only navigate read the start
// function, which never changes, so they do not re-render when the pending
// flag flips (a large table re-rendering would delay the feedback itself).
// Only components that show the pending state read the flag.

import * as React from "react";
import { useRouter } from "next/navigation";

const StartNavigationContext = React.createContext<React.TransitionStartFunction | null>(null);
const NavigationPendingContext = React.createContext(false);

export function NavigationPendingProvider({ children }: { children: React.ReactNode }) {
  const [isPending, startTransition] = React.useTransition();
  return (
    <StartNavigationContext.Provider value={startTransition}>
      <NavigationPendingContext.Provider value={isPending}>{children}</NavigationPendingContext.Provider>
    </StartNavigationContext.Provider>
  );
}

/** True while a navigation started with useUrlNavigation is waiting for the server. */
export function useNavigationPending(): boolean {
  return React.useContext(NavigationPendingContext);
}

export interface UrlNavigateOptions {
  /** Replace the current history entry instead of adding one. */
  replace?: boolean;
  /** Same as router.push's scroll option; omitted keeps Next's default. */
  scroll?: boolean;
}

/**
 * Use instead of router.push/replace for query-string changes on a list page.
 * Outside the dashboard shell (e.g. tests) it falls back to a local transition.
 */
export function useUrlNavigation() {
  const router = useRouter();
  const shared = React.useContext(StartNavigationContext);
  const [, startLocal] = React.useTransition();
  const startTransition = shared ?? startLocal;

  const navigate = React.useCallback(
    (href: string, options: UrlNavigateOptions = {}) => {
      const navOptions = options.scroll === undefined ? undefined : { scroll: options.scroll };
      startTransition(() => {
        if (options.replace) router.replace(href, navOptions);
        else router.push(href, navOptions);
      });
    },
    [router, startTransition],
  );

  return { navigate };
}
