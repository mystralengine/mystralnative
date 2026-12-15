// AudioContext must work with `new`, as libraries such as @pixi/sound call it.
const results = [];
function check(name, create) {
  try {
    const ctx = create();
    results.push(name + "=" + (typeof ctx.createBufferSource === "function" ? "ok" : "no-methods"));
  } catch (error) {
    results.push(name + "=threw:" + error.message);
  }
}
check("new", () => new AudioContext());
check("construct", () => Reflect.construct(AudioContext, []));
check("webkit", () => new webkitAudioContext());
check("call", () => AudioContext());
check("instanceof", () => {
  const ctx = new AudioContext();
  if (!(ctx instanceof AudioContext)) throw new Error("not an instance");
  return ctx;
});
console.log("AUDIO_CTOR " + results.join(" "));
process.exit(0);
