import "server-only";

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { componentEntries } from "./catalog";

export interface ComponentSource {
  path: string;
  code: string | null;
}

export interface ComponentDetail {
  sources: ComponentSource[];
  /** null when the source tree cannot be read on this server */
  usedIn: number | null;
}

// The library shows the files as they are on disk, so the code a developer
// copies is the code that renders the preview. Needs src/ next to the server.
const srcRoot = () => path.join(/*turbopackIgnore: true*/ process.cwd(), "src");

async function readSource(relativePath: string): Promise<ComponentSource> {
  try {
    return { path: relativePath, code: await readFile(path.join(srcRoot(), relativePath), "utf8") };
  } catch {
    return { path: relativePath, code: null };
  }
}

async function readUsageSources(): Promise<string[] | null> {
  try {
    const roots = ["app", "components"];
    const files = await Promise.all(
      roots.map(async (root) => {
        const names = await readdir(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ srcRoot(), root), { recursive: true });
        return names
          .map((name) => `${root}/${name.replaceAll("\\", "/")}`)
          .filter(
            (name) =>
              name.endsWith(".tsx") && !name.endsWith(".test.tsx") && !name.startsWith("components/component-library/"),
          );
      }),
    );
    return Promise.all(files.flat().map((name) => readFile(path.join(srcRoot(), name), "utf8")));
  } catch {
    return null;
  }
}

export async function loadComponentDetails(): Promise<Record<string, ComponentDetail>> {
  const usageSources = await readUsageSources();
  const details = await Promise.all(
    componentEntries.map(async (entry) => {
      const tag = entry.usageTag ? new RegExp(`<${entry.usageTag}(?=[\\s/>])`) : null;
      const detail: ComponentDetail = {
        sources: await Promise.all(entry.sources.map(readSource)),
        usedIn: tag && usageSources ? usageSources.filter((source) => tag.test(source)).length : null,
      };
      return [entry.id, detail] as const;
    }),
  );
  return Object.fromEntries(details);
}
