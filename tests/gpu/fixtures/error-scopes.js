// An invalid copy inside a validation scope must be reported by popErrorScope.
// A clean scope must pop null, and nested scopes must keep the error in the
// scope that was open when the copy ran.
async function main() {
  const adapter = await navigator.gpu.requestAdapter();
  const device = await adapter.requestDevice();
  const texture = device.createTexture({
    size: [1, 1, 1],
    format: "rgba8unorm",
    usage: GPUTextureUsage.COPY_SRC,
  });
  const sink = device.createBuffer({ size: 256, usage: GPUBufferUsage.COPY_DST });
  const badCopy = () => {
    const encoder = device.createCommandEncoder();
    // bytesPerRow must be a multiple of 256: this copy fails validation.
    encoder.copyTextureToBuffer({ texture }, { buffer: sink, bytesPerRow: 3 }, [1, 1, 1]);
    device.queue.submit([encoder.finish()]);
  };

  device.pushErrorScope("validation");
  const clean = await device.popErrorScope();
  console.log("CLEAN_SCOPE " + (clean === null ? "null" : clean.constructor.name));

  device.pushErrorScope("validation");
  badCopy();
  device.pushErrorScope("validation");
  const inner = await device.popErrorScope();
  const outer = await device.popErrorScope();
  console.log("INNER_SCOPE " + (inner === null ? "null" : inner.constructor.name));
  console.log("OUTER_SCOPE " + (outer === null ? "null" : outer.constructor.name));
  console.log("OUTER_IS_GPU_ERROR " + (typeof GPUError === "function" && outer instanceof GPUError));
  console.log("OUTER_HAS_MESSAGE " + (typeof outer?.message === "string" && outer.message.length > 0));

  device.pushErrorScope("out-of-memory");
  badCopy();
  const oom = await device.popErrorScope();
  console.log("OOM_SCOPE " + (oom === null ? "null" : oom.constructor.name));

  let emptyRejected = false;
  try {
    await device.popErrorScope();
  } catch (e) {
    emptyRejected = e.name === "OperationError";
  }
  console.log("EMPTY_POP_REJECTED " + emptyRejected);
  process.exit(0);
}

main().catch((error) => {
  console.log("FIXTURE_ERROR " + error);
  process.exit(1);
});
