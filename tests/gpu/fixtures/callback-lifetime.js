// Native buffer methods created during a frame must survive later frame cleanup.
// Retain both an ordinary method and a bound method across two frame boundaries.
async function main() {
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) throw new Error("No WebGPU adapter");
  const device = await adapter.requestDevice();
  let round = 0;
  let buffer;
  let read;
  const fail = (error) => {
    console.log("FIXTURE_ERROR " + error);
    process.exit(1);
  };
  function create() {
    try {
      buffer = device.createBuffer({
        size: 4,
        usage: GPUBufferUsage.COPY_SRC,
        mappedAtCreation: true,
      });
      read = buffer.getMappedRange.bind(buffer);
      new Uint32Array(read())[0] = 0x12345678 + round;
      requestAnimationFrame(() => requestAnimationFrame(check));
    } catch (error) { fail(error); }
  }
  function check() {
    try {
      if (new Uint32Array(read())[0] !== 0x12345678 + round)
        throw new Error("Retained callback returned incorrect data");
      buffer.unmap();
      buffer.destroy();
      buffer = read = null;
      if (++round < 20) requestAnimationFrame(create);
      else {
        console.log("CALLBACK_LIFETIME_PASS 20");
        process.exit(0);
      }
    } catch (error) { fail(error); }
  }
  requestAnimationFrame(create);
}
main().catch((error) => {
  console.log("FIXTURE_ERROR " + error);
  process.exit(1);
});
