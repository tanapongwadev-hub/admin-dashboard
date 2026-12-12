// Generates src/app/legacy-color-fallbacks.css.
//
// Tailwind 4 renders opacity colors (bg-primary/10, border-warning/40, ...)
// with color-mix(), which Chrome/Edge before 111 cannot read. On those
// browsers (the last versions for Windows 7 are Chrome/Edge 109) Tailwind's
// own fallback paints the token at full opacity, so soft tints turn into
// solid colors. This script scans src/ for every opacity color class in use
// and writes rgb(... / alpha) rules that only apply when color-mix() is not
// supported. Modern browsers ignore the file.
//
// Run after adding or changing an opacity color class:
//   node scripts/gen-legacy-color-fallbacks.mjs
// (also runs automatically before `pnpm dev` and `pnpm build`).

import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SRC = join(ROOT, "src");
const GLOBALS = join(SRC, "app", "globals.css");
const OUT = join(SRC, "app", "legacy-color-fallbacks.css");

const PROPERTIES = {
  bg: ["background-color"],
  text: ["color"],
  border: ["border-color"],
  "border-t": ["border-top-color"],
  "border-r": ["border-right-color"],
  "border-b": ["border-bottom-color"],
  "border-l": ["border-left-color"],
  "border-x": ["border-left-color", "border-right-color"],
  "border-y": ["border-top-color", "border-bottom-color"],
  ring: ["--tw-ring-color"],
  shadow: ["--tw-shadow-color"],
  from: ["--tw-gradient-from"],
  via: ["--tw-gradient-via"],
  to: ["--tw-gradient-to"],
  outline: ["outline-color"],
  fill: ["fill"],
  stroke: ["stroke"],
  decoration: ["text-decoration-color"],
  caret: ["caret-color"],
  accent: ["accent-color"],
};

// Tailwind's own palette colors used with an opacity modifier.
const LITERAL_COLORS = {
  white: { rgb: "255 255 255", alpha: 1 },
  black: { rgb: "0 0 0", alpha: 1 },
};

// Variant -> how it changes the selector. Unknown variants are reported and skipped.
const VARIANTS = {
  hover: { suffix: ":hover" },
  "focus-visible": { suffix: ":focus-visible" },
  focus: { suffix: ":focus" },
  "focus-within": { suffix: ":focus-within" },
  active: { suffix: ":active" },
  disabled: { suffix: ":disabled" },
  "aria-invalid": { suffix: '[aria-invalid="true"]' },
  "group-hover": { prefix: ".group:hover " },
  "group-focus-visible": { prefix: ".group:focus-visible " },
  "peer-focus-visible": { prefix: ".peer:focus-visible ~ " },
};

const CLASS_PATTERN = new RegExp(
  String.raw`(?<![\w/-])((?:[a-z-]+:)*)(${Object.keys(PROPERTIES)
    .sort((a, b) => b.length - a.length)
    .join("|")})-([a-z]+(?:-[a-z0-9]+)*)\/(\d+)(?![\w/.[-])`,
  "g",
);

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else if (/\.(tsx?|jsx?|mdx?)$/.test(name) && !/\.test\.tsx?$/.test(name)) files.push(path);
  }
  return files;
}

function readBlock(css, selector) {
  const start = css.search(new RegExp(String.raw`(^|\n)${selector.replace(".", "\\.")}\s*\{`));
  if (start === -1) return {};
  const open = css.indexOf("{", start);
  const close = css.indexOf("}", open);
  const vars = {};
  for (const match of css.slice(open + 1, close).matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    vars[match[1]] = match[2].trim();
  }
  return vars;
}

function parseColor(value, scope, root, seen = new Set()) {
  const ref = value.match(/^var\(--([\w-]+)\)$/);
  if (ref) {
    if (seen.has(ref[1])) return null;
    seen.add(ref[1]);
    const next = scope[ref[1]] ?? root[ref[1]];
    return next ? parseColor(next, scope, root, seen) : null;
  }
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    const channels = [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16));
    return { rgb: channels.join(" "), alpha: 1 };
  }
  const rgba = value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/);
  if (rgba) return { rgb: `${rgba[1]} ${rgba[2]} ${rgba[3]}`, alpha: rgba[4] ? Number(rgba[4]) : 1 };
  return null;
}

function escapeClass(name) {
  return name.replace(/[:/.[\]!]/g, (c) => `\\${c}`);
}

const globals = readFileSync(GLOBALS, "utf8");
const rootVars = readBlock(globals, ":root");
const navyVars = readBlock(globals, ".on-navy");

const classes = new Map();
for (const file of walk(SRC)) {
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(CLASS_PATTERN)) {
    const [full, variantText, utility, token, opacity] = match;
    if (!classes.has(full)) {
      classes.set(full, {
        variants: variantText.split(":").filter(Boolean),
        utility,
        token,
        opacity: Number(opacity) / 100,
        file: relative(ROOT, file),
      });
    }
  }
}

const tokens = new Map();
const warnings = [];
const rules = [];

for (const [name, entry] of [...classes].sort(([a], [b]) => a.localeCompare(b))) {
  let selector = `.${escapeClass(name)}`;
  let prefix = "";
  let skip = false;
  for (const variant of entry.variants) {
    const rule = VARIANTS[variant];
    if (!rule) {
      warnings.push(`unknown variant "${variant}" in ${name} (${entry.file})`);
      skip = true;
      break;
    }
    if (rule.suffix) selector += rule.suffix;
    if (rule.prefix) prefix = rule.prefix + prefix;
  }
  if (skip) continue;

  let color;
  if (LITERAL_COLORS[entry.token]) {
    const literal = LITERAL_COLORS[entry.token];
    color = `rgb(${literal.rgb} / ${entry.opacity})`;
  } else {
    const rootColor = rootVars[entry.token] && parseColor(rootVars[entry.token], rootVars, rootVars);
    if (!rootColor) {
      warnings.push(`no color token "--${entry.token}" for ${name} (${entry.file})`);
      continue;
    }
    const navyColor = navyVars[entry.token] ? parseColor(navyVars[entry.token], navyVars, rootVars) : null;
    tokens.set(entry.token, { root: rootColor, navy: navyColor });
    const hasAlpha = rootColor.alpha !== 1 || (navyColor && navyColor.alpha !== 1);
    const alpha = hasAlpha
      ? `calc(var(--legacy-a-${entry.token}) * ${entry.opacity})`
      : `${entry.opacity}`;
    color = `rgb(var(--legacy-rgb-${entry.token}) / ${alpha})`;
  }

  const declarations = PROPERTIES[entry.utility].map((property) => `${property}: ${color};`).join(" ");
  rules.push(`    ${prefix}${selector} { ${declarations} }`);
}

function varLines(pick) {
  const lines = [];
  for (const [token, value] of [...tokens].sort(([a], [b]) => a.localeCompare(b))) {
    const color = pick(value);
    if (!color) continue;
    lines.push(`    --legacy-rgb-${token}: ${color.rgb};`);
    const hasAlpha = value.root.alpha !== 1 || (value.navy && value.navy.alpha !== 1);
    if (hasAlpha) lines.push(`    --legacy-a-${token}: ${color.alpha};`);
  }
  return lines;
}

const navyLines = varLines((value) => value.navy);
const supports = "@supports not (color: color-mix(in lab, red, red))";
const output = [
  "/* GENERATED by scripts/gen-legacy-color-fallbacks.mjs. Do not edit by hand. */",
  "/* Opacity colors for browsers without color-mix() (Chrome/Edge < 111, e.g. on Windows 7). */",
  `${supports} {`,
  "  :root {",
  ...varLines((value) => value.root),
  "  }",
  ...(navyLines.length ? ["  .on-navy {", ...navyLines, "  }"] : []),
  "}",
  "",
  "@layer utilities {",
  `  ${supports} {`,
  ...rules,
  "  }",
  "}",
  "",
].join("\n");

writeFileSync(OUT, output);
console.log(`legacy color fallbacks: ${rules.length} classes, ${tokens.size} tokens -> ${relative(ROOT, OUT)}`);
for (const warning of warnings) console.warn(`  warning: ${warning}`);
