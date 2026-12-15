/**
 * Ogg Vorbis decode test.
 *
 * decodeAudioData must decode an Ogg Vorbis file (the format most web games
 * ship) into an AudioBuffer with the file's channels, rate and length.
 */

import { describe, it, expect } from "bun:test";
import { spawn } from "bun";
import { existsSync } from "fs";
import { join } from "path";

const ROOT = join(import.meta.dir, "../..");
const MYSTRAL_BIN = join(ROOT, "build/mystral");
const FIXTURE = join(import.meta.dir, "fixtures/audio-ogg.js");

describe("Ogg Vorbis decode", () => {
  it("decodes an .ogg file into an AudioBuffer", async () => {
    if (!existsSync(MYSTRAL_BIN)) {
      console.log("Skipping: mystral binary not found");
      return;
    }

    const proc = spawn({
      cmd: [MYSTRAL_BIN, "run", FIXTURE, "--headless"],
      cwd: ROOT,
      env: { ...process.env, SDL_AUDIO_DRIVER: process.env.SDL_AUDIO_DRIVER ?? "dummy" },
      stdout: "pipe",
      stderr: "pipe",
    });

    const stdout = await new Response(proc.stdout).text();
    const exitCode = await proc.exited;

    // tone.ogg: 0.5 s of a 440 Hz sine, stereo, 44100 Hz.
    expect(stdout).toContain("OGG_CHANNELS 2");
    expect(stdout).toContain("OGG_SAMPLE_RATE 44100");
    expect(stdout).toContain("OGG_LENGTH 22050");
    const peak = Number(stdout.match(/OGG_PEAK ([0-9.]+)/)?.[1] ?? 0);
    expect(peak).toBeGreaterThan(0.05);
    // macOS exits via SIGKILL (137) due to the SDL3 CoreAudio shutdown workaround in main.cpp.
    if (process.platform !== "darwin") {
      expect(exitCode).toBe(0);
    }
  }, 30000);
});
