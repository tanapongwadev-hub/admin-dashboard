import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { createInterface } from "node:readline";
import { setTimeout as delay } from "node:timers/promises";

const port = 3000;
const origin = `http://127.0.0.1:${port}`;
const windows = process.platform === "win32";
const children = [];
const shutdown = new AbortController();

function stop(exitCode) {
  if (shutdown.signal.aborted) return;
  shutdown.abort();
  process.exitCode = exitCode;
  for (const child of children.reverse()) {
    if (!child.pid || child.exitCode !== null || child.signalCode !== null) continue;
    if (windows) {
      spawnSync("taskkill.exe", ["/pid", String(child.pid), "/t", "/f"], {
        stdio: "ignore",
        windowsHide: true,
      });
    } else {
      try {
        process.kill(-child.pid, "SIGTERM");
      } catch (error) {
        if (error.code !== "ESRCH") throw error;
      }
    }
  }
}

function start(label, command, args, options) {
  const child = spawn(command, args, { detached: !windows, ...options });
  children.push(child);
  child.once("error", (error) => {
    console.error(`${label}: ${error.message}`);
    stop(1);
  });
  child.once("exit", (code, signal) => {
    if (shutdown.signal.aborted) return;
    console.error(`${label} stopped (${code ?? signal}).`);
    stop(code || 1);
  });
  return child;
}

async function waitForLogin(baseUrl) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    shutdown.signal.throwIfAborted();
    try {
      const signal = AbortSignal.any([shutdown.signal, AbortSignal.timeout(5_000)]);
      const response = await fetch(`${baseUrl}/login`, { signal });
      await response.body?.cancel();
      if (response.ok && new URL(response.url).pathname === "/login") return;
    } catch {
      shutdown.signal.throwIfAborted();
    }
    await delay(750, undefined, { signal: shutdown.signal });
  }
  throw new Error(`Timed out waiting for ${baseUrl}/login.`);
}

process.on("SIGINT", () => stop(130));
process.on("SIGTERM", () => stop(143));

try {
  const portCheck = createServer();
  portCheck.listen(port);
  await once(portCheck, "listening");
  await new Promise((resolve) => portCheck.close(resolve));
  shutdown.signal.throwIfAborted();

  // Use pnpm's normal dev script so its predev hook still runs.
  const devArgs = ["run", "dev", "--port", String(port)];
  // Windows installs pnpm as a command shim, which needs cmd.exe.
  const devCommand = windows ? `pnpm ${devArgs.join(" ")}` : "pnpm";
  start("Next.js", devCommand, windows ? [] : devArgs, { shell: windows, stdio: "inherit" });
  await waitForLogin(origin);
  shutdown.signal.throwIfAborted();

  const tunnel = start("Cloudflare Tunnel", "cloudflared", [
    "tunnel", "--url", origin, "--no-autoupdate",
  ], { stdio: ["ignore", "pipe", "pipe"] });
  let publicUrl;
  for (const stream of [tunnel.stdout, tunnel.stderr]) {
    createInterface({ input: stream }).on("line", (line) => {
      console.log(line);
      const url = line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/i)?.[0];
      if (!url || publicUrl || shutdown.signal.aborted) return;
      publicUrl = url;
      void waitForLogin(url).then(() => {
        console.log(`\nDashboard ready: ${url}/login\nPress Ctrl+C to stop both services.\n`);
      }).catch((error) => {
        if (!shutdown.signal.aborted) {
          console.error(error.message);
          stop(1);
        }
      });
    });
  }
  void delay(60_000, undefined, { signal: shutdown.signal, ref: false }).then(() => {
    if (!publicUrl) {
      console.error("Cloudflare did not provide a Quick Tunnel URL.");
      stop(1);
    }
  }).catch(() => {});
} catch (error) {
  if (!shutdown.signal.aborted) {
    console.error(error.code === "EADDRINUSE" ? `Port ${port} is already in use.` : error.message);
    stop(1);
  }
}
