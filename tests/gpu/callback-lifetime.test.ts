import { describe, it, expect } from "bun:test";
import { spawn } from "bun";
import { existsSync } from "fs";
import { join } from "path";

const MYSTRAL_BIN = join(import.meta.dir, "../../build/mystral");
const FIXTURE = join(import.meta.dir, "fixtures/callback-lifetime.js");

describe("Native callback lifetime", () => {
  it.skipIf(!existsSync(MYSTRAL_BIN))("retains buffer callbacks across animation frames", async () => {
    const proc = spawn({
      cmd: [MYSTRAL_BIN, "run", FIXTURE, "--headless"],
      stdout: "pipe",
      stderr: "pipe",
    });
    const timeout = setTimeout(() => proc.kill(), 25000);
    try {
      const [stdout, stderr] = await Promise.all([
        new Response(proc.stdout).text(),
        new Response(proc.stderr).text(),
      ]);
      await proc.exited;
      expect(stdout).not.toContain("FIXTURE_ERROR");
      expect(stdout).toContain("CALLBACK_LIFETIME_PASS 20");
      expect(stderr).not.toContain("bad_function_call");
      expect(stderr).not.toContain("Device error");
    } finally {
      clearTimeout(timeout);
      proc.kill();
    }
  }, 30000);
});
