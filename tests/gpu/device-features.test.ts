/**
 * Device feature test.
 *
 * adapter.features and device.features must report the features the device
 * really has, and a format behind a reported feature must work.
 */

import { describe, it, expect } from "bun:test";
import { spawn } from "bun";
import { existsSync } from "fs";
import { join } from "path";

const MYSTRAL_BIN = join(import.meta.dir, "../../build/mystral");
const FIXTURE = join(import.meta.dir, "fixtures/device-features.js");

describe("Device features", () => {
  it("reports real features and accepts a BC texture when BC is reported", async () => {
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
    await proc.exited;

    expect(stdout).toContain("FEATURES_CONSISTENT true");
    const features = (stdout.match(/FEATURES (.*)/)?.[1] ?? "").split(",");
    // Desktop GPUs (D3D, Vulkan, Metal on Mac) support BC compression.
    expect(features).toContain("texture-compression-bc");
    expect(stdout).toContain("BC_TEXTURE_FORMAT bc1-rgba-unorm");
    expect(stderr).not.toContain("Device error");
  }, 30000);
});
