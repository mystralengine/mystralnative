// Reports adapter/device features and creates a BC1 texture when the
// device says it supports texture-compression-bc.
async function main() {
  const adapter = await navigator.gpu.requestAdapter();
  const device = await adapter.requestDevice({
    requiredFeatures: [...adapter.features],
  });

  const listed = [...device.features];
  const consistent =
    listed.length === device.features.size &&
    listed.every((name) => device.features.has(name)) &&
    !device.features.has("not-a-feature");
  console.log("FEATURES " + listed.join(","));
  console.log("FEATURES_CONSISTENT " + consistent);

  if (device.features.has("texture-compression-bc")) {
    const texture = device.createTexture({
      size: [4, 4, 1],
      format: "bc1-rgba-unorm",
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    device.queue.writeTexture(
      { texture },
      new Uint8Array(8),
      { bytesPerRow: 8, rowsPerImage: 1 },
      [4, 4, 1],
    );
    console.log("BC_TEXTURE_FORMAT " + texture.format);
  }

  setTimeout(() => process.exit(0), 200);
}
main().catch((error) => {
  console.log("FEATURES_ERROR " + error);
  process.exit(1);
});
