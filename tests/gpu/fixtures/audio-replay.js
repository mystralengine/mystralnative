// Plays one short buffer twice, one source node after the other.
// The second play starts from the first node's onended callback.
const ctx = AudioContext();
ctx.resume();

const length = Math.floor(ctx.sampleRate * 0.1);
const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
const samples = buffer.getChannelData(0);
for (let i = 0; i < length; i++) {
  samples[i] = Math.sin((2 * Math.PI * 440 * i) / ctx.sampleRate) * 0.2;
}

let ended = 0;
function play() {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.onended = () => {
    ended++;
    console.log("AUDIO_ENDED " + ended);
    if (ended < 2) play();
    else {
      console.log("AUDIO_REPLAY_OK");
      process.exit(0);
    }
  };
  source.start(0);
}
play();

// Two 100 ms tones need about 0.2 s. Fail instead of hanging.
setTimeout(() => {
  console.log("AUDIO_TIMEOUT ended=" + ended);
  process.exit(1);
}, 3000);
