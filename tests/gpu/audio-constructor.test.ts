/**
 * AudioContext constructor test (issue #26).
 *
 * `new AudioContext()` must work on every JS engine, because audio
 * libraries such as @pixi/sound create the context with `new`.
 */

import { describe, it, expect } from "bun:test";
import { spawn } from "bun";
import { existsSync } from "fs";
import { join } from "path";

const MYSTRAL_BIN = join(import.meta.dir, "../../build/mystral");
const FIXTURE = join(import.meta.dir, "fixtures/audio-constructor.js");

describe("AudioContext constructor", () => {
  it("works with new, Reflect.construct, a plain call and instanceof", async () => {
    if (!existsSync(MYSTRAL_BIN)) {
      console.log("Skipping: mystral binary not found");
      return;
    }

    const proc = spawn({
      cmd: [MYSTRAL_BIN, "run", FIXTURE, "--headless"],
      env: { ...process.env, SDL_AUDIO_DRIVER: process.env.SDL_AUDIO_DRIVER ?? "dummy" },
      stdout: "pipe",
      stderr: "pipe",
    });

    const stdout = await new Response(proc.stdout).text();
    await proc.exited;

    const line = stdout.split("\n").find((l) => l.includes("AUDIO_CTOR ")) ?? "";
    expect(line).toContain("new=ok");
    expect(line).toContain("construct=ok");
    expect(line).toContain("webkit=ok");
    expect(line).toContain("call=ok");
    expect(line).toContain("instanceof=ok");
  }, 30000);
});
