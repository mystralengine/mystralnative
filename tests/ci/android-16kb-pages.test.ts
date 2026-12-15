/**
 * Android 16 KB page-size test.
 *
 * Android 15+ devices can run with 16 KB memory pages. There, a library whose
 * LOAD segments are 4 KB aligned does not load, and an APK that stores a
 * library uncompressed at a 4 KB offset does not install. Google Play
 * requires 16 KB support for apps that target Android 15+.
 *
 * Needs an Android build (cd android && ./gradlew assembleDebug); skips without one.
 */

import { describe, it, expect } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "fs";
import { join } from "path";

const ROOT = join(import.meta.dir, "../..");
const PAGE = 16384;
const LIBS = join(ROOT, "android/app/build/intermediates/stripped_native_libs/debug/out/lib");
const APK = join(ROOT, "android/app/build/outputs/apk/debug/app-debug.apk");

/** p_align of every PT_LOAD segment in a 64-bit little-endian ELF file. */
function loadAlignments(file: Buffer): bigint[] {
  if (file.readUInt32BE(0) !== 0x7f454c46 || file[4] !== 2) throw new Error("not an ELF64 file");
  const phoff = Number(file.readBigUInt64LE(0x20));
  const phentsize = file.readUInt16LE(0x36);
  const phnum = file.readUInt16LE(0x38);
  const aligns: bigint[] = [];
  for (let i = 0; i < phnum; i++) {
    const header = phoff + i * phentsize;
    if (file.readUInt32LE(header) === 1) aligns.push(file.readBigUInt64LE(header + 0x30));
  }
  return aligns;
}

/** Each .so entry in a zip: its compression method and where its data starts. */
function zipLibraries(zip: Buffer): { name: string; method: number; dataOffset: number }[] {
  const eocd = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error("no zip end-of-central-directory record");
  let entry = zip.readUInt32LE(eocd + 16);
  const count = zip.readUInt16LE(eocd + 10);
  const libs = [];
  for (let i = 0; i < count; i++) {
    const nameLength = zip.readUInt16LE(entry + 28);
    const name = zip.toString("utf8", entry + 46, entry + 46 + nameLength);
    const local = zip.readUInt32LE(entry + 42);
    const dataOffset = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    if (name.endsWith(".so")) libs.push({ name, method: zip.readUInt16LE(entry + 10), dataOffset });
    entry += 46 + nameLength + zip.readUInt16LE(entry + 30) + zip.readUInt16LE(entry + 32);
  }
  return libs;
}

describe("Android 16 KB pages", () => {
  it("aligns every LOAD segment of the native libraries to 16 KB", () => {
    if (!existsSync(LIBS)) {
      console.log("Skipping: no Android build");
      return;
    }
    const libraries = readdirSync(LIBS).flatMap((abi) =>
      readdirSync(join(LIBS, abi)).map((name) => join(LIBS, abi, name)));
    expect(libraries.length).toBeGreaterThan(0);
    for (const library of libraries) {
      const aligns = loadAlignments(readFileSync(library));
      expect(aligns.length).toBeGreaterThan(0);
      for (const align of aligns) expect({ library, align: Number(align) % PAGE }).toEqual({ library, align: 0 });
    }
  });

  it("packages each library compressed or 16 KB aligned in the APK", () => {
    if (!existsSync(APK)) {
      console.log("Skipping: no Android APK");
      return;
    }
    const libraries = zipLibraries(readFileSync(APK));
    expect(libraries.length).toBeGreaterThan(0);
    for (const { name, method, dataOffset } of libraries) {
      // Method 8 (deflate) is extracted at install; method 0 (stored) is mapped in place.
      const ok = method === 8 || dataOffset % PAGE === 0;
      expect({ name, ok }).toEqual({ name, ok: true });
    }
  });
});
