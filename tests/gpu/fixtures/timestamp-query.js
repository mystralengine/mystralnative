// Writes GPU timestamps around a render pass and a compute pass, resolves
// them into a buffer and reads them back.
async function main() {
  const adapter = await navigator.gpu.requestAdapter();
  const device = await adapter.requestDevice({ requiredFeatures: ["timestamp-query"] });
  console.log("TIMESTAMP_FEATURE " + device.features.has("timestamp-query"));
  if (!device.features.has("timestamp-query")) {
    process.exit(0);
    return;
  }

  const querySet = device.createQuerySet({ type: "timestamp", count: 4 });
  const resolve = device.createBuffer({
    size: 32,
    usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC,
  });
  const readback = device.createBuffer({
    size: 32,
    usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
  });
  const target = device.createTexture({
    size: [64, 64, 1],
    format: "rgba8unorm",
    usage: GPUTextureUsage.RENDER_ATTACHMENT,
  });

  const encoder = device.createCommandEncoder();
  const renderPass = encoder.beginRenderPass({
    colorAttachments: [{
      view: target.createView(),
      clearValue: { r: 0, g: 0, b: 0, a: 1 },
      loadOp: "clear",
      storeOp: "store",
    }],
    timestampWrites: { querySet, beginningOfPassWriteIndex: 0, endOfPassWriteIndex: 1 },
  });
  renderPass.end();
  const computePass = encoder.beginComputePass({
    timestampWrites: { querySet, beginningOfPassWriteIndex: 2, endOfPassWriteIndex: 3 },
  });
  computePass.end();
  encoder.resolveQuerySet(querySet, 0, 4, resolve, 0);
  encoder.copyBufferToBuffer(resolve, 0, readback, 0, 32);
  device.queue.submit([encoder.finish()]);

  await readback.mapAsync(GPUMapMode.READ);
  const t = new BigUint64Array(readback.getMappedRange().slice(0));
  readback.unmap();
  const ok = t[0] > 0n && t[1] >= t[0] && t[2] >= t[1] && t[3] >= t[2];
  console.log("TIMESTAMPS " + Array.from(t).join(","));
  console.log("TIMESTAMPS_ORDERED " + ok);
  querySet.destroy();
  setTimeout(() => process.exit(0), 100);
}
main().catch((error) => {
  console.log("TIMESTAMP_ERROR " + error);
  process.exit(1);
});
