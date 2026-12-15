// Decodes a 0.5 s, 440 Hz stereo Ogg Vorbis tone (44100 Hz) and checks the
// AudioBuffer it produces. Prints one OGG_* line per result.
// Run from the repo root so the relative path resolves.
const FIXTURE = "./tests/gpu/fixtures/tone.ogg";

async function main() {
  // Plain call: `new AudioContext()` needs the constructor fix in a separate PR.
  const context = AudioContext();
  const data = await (await fetch(FIXTURE)).arrayBuffer();
  const buffer = await context.decodeAudioData(data);
  if (!buffer) {
    console.log("OGG_DECODE_FAILED");
    process.exit(1);
  }

  const left = buffer.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < left.length; i++) peak = Math.max(peak, Math.abs(left[i]));

  console.log("OGG_CHANNELS " + buffer.numberOfChannels);
  console.log("OGG_SAMPLE_RATE " + buffer.sampleRate);
  console.log("OGG_LENGTH " + buffer.length);
  console.log("OGG_PEAK " + peak.toFixed(3));
  process.exit(0);
}
main().catch((error) => {
  console.log("OGG_ERROR " + error);
  process.exit(1);
});
