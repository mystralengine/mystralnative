/**
 * Error scope test.
 *
 * pushErrorScope/popErrorScope must report the real WebGPU errors raised
 * inside the scope, per the filter, instead of always resolving null.
 */

import { describe, it, expect } from "bun:test";
import { spawn } from "bun";
import { existsSync } from "fs";
import { join } from "path";

const MYSTRAL_BIN = join(import.meta.dir, "../../build/mystral");
const FIXTURE = join(import.meta.dir, "fixtures/error-scopes.js");

describe("Error scopes", () => {
  it("pops the validation error raised inside the scope", async () => {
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
    await proc.exited;

    expect(stdout).not.toContain("FIXTURE_ERROR");
    expect(stdout).toContain("CLEAN_SCOPE null");
    expect(stdout).toContain("INNER_SCOPE null");
    expect(stdout).toContain("OUTER_SCOPE GPUValidationError");
    expect(stdout).toContain("OUTER_IS_GPU_ERROR true");
    expect(stdout).toContain("OUTER_HAS_MESSAGE true");
    // A validation error does not match an out-of-memory scope.
    expect(stdout).toContain("OOM_SCOPE null");
    expect(stdout).toContain("EMPTY_POP_REJECTED true");
  }, 30000);
});
