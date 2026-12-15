/**
 * timestamp-query test.
 *
 * Writes timestamps around a render pass and a compute pass, resolves them
 * and reads them back. Dawn quantizes timestamps, so equal values are fine;
 * an unwritten query resolves to 0.
 */

import { describe, it, expect } from "bun:test";
import { spawn } from "bun";
import { existsSync } from "fs";
import { join } from "path";

const MYSTRAL_BIN = join(import.meta.dir, "../../build/mystral");
const FIXTURE = join(import.meta.dir, "fixtures/timestamp-query.js");

describe("timestamp-query", () => {
  it("writes, resolves and reads back pass timestamps", async () => {
    if (!existsSync(MYSTRAL_BIN)) {
      console.log("Skipping: mystral binary not found");
      return;
    }

    const proc = spawn({
      cmd: [MYSTRAL_BIN, "run", FIXTURE, "--headless"],
      stdout: "pipe",
      stderr: "pipe",
    });

    const stdout = await new Response(proc.stdout).text();
    const stderr = await new Response(proc.stderr).text();
    const exitCode = await proc.exited;

    if (stdout.includes("TIMESTAMP_FEATURE false")) {
      console.log("Skipping: this GPU does not support timestamp-query");
      return;
    }
    expect(stdout).toContain("TIMESTAMP_FEATURE true");
    expect(stdout).toContain("TIMESTAMPS_ORDERED true");
    expect(stderr).not.toContain("Device error");
    // macOS exits via SIGKILL (137) due to the SDL3 CoreAudio shutdown workaround in main.cpp.
    if (process.platform !== "darwin") {
      expect(exitCode).toBe(0);
    }
  }, 30000);
});
