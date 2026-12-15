/**
 * Audio replay test (issue #27).
 *
 * Plays one buffer on two source nodes in a row. Each node must call
 * onended, and the second node must start after the first one ends.
 * Uses SDL's dummy audio driver unless SDL_AUDIO_DRIVER is already set.
 */

import { describe, it, expect } from "bun:test";
import { spawn } from "bun";
import { existsSync } from "fs";
import { join } from "path";

const MYSTRAL_BIN = join(import.meta.dir, "../../build/mystral");
const FIXTURE = join(import.meta.dir, "fixtures/audio-replay.js");

describe("Audio replay", () => {
  it("fires onended for each source and plays the buffer again", async () => {
    if (!existsSync(MYSTRAL_BIN)) {
      console.log("Skipping: mystral binary not found");
      return;
    }

    const proc = spawn({
      cmd: [
        MYSTRAL_BIN,
        "run",
        FIXTURE,
        "--headless",
      ],
      env: { ...process.env, SDL_AUDIO_DRIVER: process.env.SDL_AUDIO_DRIVER ?? "dummy" },
      stdout: "pipe",
      stderr: "pipe",
    });

    const stdout = await new Response(proc.stdout).text();
    const exitCode = await proc.exited;

    expect(stdout).toContain("AUDIO_ENDED 1");
    expect(stdout).toContain("AUDIO_ENDED 2");
    expect(stdout).toContain("AUDIO_REPLAY_OK");
    // macOS exits via SIGKILL (137) due to the SDL3 CoreAudio shutdown workaround in main.cpp.
    if (process.platform !== "darwin") {
      expect(exitCode).toBe(0);
    }
  }, 30000);
});
