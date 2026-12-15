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

  // Perform a minimal draw and compute dispatch: Metal (Apple Silicon TBDR)
  // may omit stage-boundary timestamp writes for empty passes.
  const renderModule = device.createShaderModule({
    code: `
      @vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
        var pos = array<vec2f, 3>(vec2f(0.0, 0.5), vec2f(-0.5, -0.5), vec2f(0.5, -0.5));
        return vec4f(pos[i], 0.0, 1.0);
      }
      @fragment fn fs() -> @location(0) vec4f {
        return vec4f(1.0, 0.0, 0.0, 1.0);
      }
    `,
  });
  const renderPipeline = device.createRenderPipeline({
    layout: "auto",
    vertex: { module: renderModule, entryPoint: "vs" },
    fragment: { module: renderModule, entryPoint: "fs", targets: [{ format: "rgba8unorm" }] },
  });

  const computeModule = device.createShaderModule({
    code: `
      @group(0) @binding(0) var<storage, read_write> out: array<u32>;
      @compute @workgroup_size(1) fn main() { out[0] = 42u; }
    `,
  });
  const computePipeline = device.createComputePipeline({
    layout: "auto",
    compute: { module: computeModule, entryPoint: "main" },
  });
  const outBuf = device.createBuffer({ size: 4, usage: GPUBufferUsage.STORAGE });
  const bindGroup = device.createBindGroup({
    layout: computePipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: outBuf } }],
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
  renderPass.setPipeline(renderPipeline);
  renderPass.draw(3);
  renderPass.end();
  const computePass = encoder.beginComputePass({
    timestampWrites: { querySet, beginningOfPassWriteIndex: 2, endOfPassWriteIndex: 3 },
  });
  computePass.setPipeline(computePipeline);
  computePass.setBindGroup(0, bindGroup);
  computePass.dispatchWorkgroups(1);
  computePass.end();
  encoder.resolveQuerySet(querySet, 0, 4, resolve, 0);
  encoder.copyBufferToBuffer(resolve, 0, readback, 0, 32);
  device.queue.submit([encoder.finish()]);

  await readback.mapAsync(GPUMapMode.READ);
  const t = new BigUint64Array(readback.getMappedRange().slice(0));
  readback.unmap();
  // Independent passes can execute concurrently on the GPU, so check each pass's
  // begin/end ordering independently.
  const ok = t[0] > 0n && t[1] >= t[0] && t[2] > 0n && t[3] >= t[2];
  console.log("TIMESTAMPS " + Array.from(t).join(","));
  console.log("TIMESTAMPS_ORDERED " + ok);
  querySet.destroy();
  setTimeout(() => process.exit(0), 100);
}
main().catch((error) => {
  console.log("TIMESTAMP_ERROR " + error);
  process.exit(1);
});
