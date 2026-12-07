const Context = window.AudioContext || window.webkitAudioContext;
const buffers = new Map();
let context;
let voice;
let voiceVersion = 0;
let enabled = true;
const effects = {
  correct: ['assets/ui-correct.mp3', .39],
  incorrect: ['assets/ui-incorrect.mp3', .32],
  charge: ['assets/charge-01.ogg', .25],
  hit: ['assets/bite-hit-02.ogg', .35],
  win: ['assets/stage-clear-01.ogg', .37],
};

function voicePath(problem, solved) {
  return 'assets/voice/' + problem.a + '-' + problem.b + (solved ? '-correct' : '-ask') + '.mp3';
}

async function clip(path) {
  if (!context) return;
  if (!buffers.has(path)) {
    const pending = fetch(path)
      .then(response => {
        if (!response.ok) throw Error('Audio unavailable');
        return response.arrayBuffer();
      })
      .then(data => context.decodeAudioData(data))
      .catch(() => { buffers.delete(path); });
    buffers.set(path, pending);
  }
  return buffers.get(path);
}

export function unlockAudio() {
  if (!Context || !enabled) return;
  context ??= new Context();
  if (context.state !== 'running') context.resume().catch(() => {});
}

export function preloadRound(round) {
  if (!context) return;
  for (const item of round) {
    void clip(voicePath(item, false));
    void clip(voicePath(item, true));
  }
  for (const [path] of Object.values(effects)) void clip(path);
}

export function cancelVoice() {
  voiceVersion++;
  if (voice) {
    voice.stop();
    voice = undefined;
  }
}

export function setAudio(enabledNow) {
  enabled = enabledNow;
  if (!enabled) cancelVoice();
  
}

function startSource(buffer, volume) {
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(context.destination);
  source.start();
  return source;
}

export async function readProblem(problem, solved = false) {
  cancelVoice();
  if (!enabled || !context) return;
  const version = voiceVersion;
  const buffer = await clip(voicePath(problem, solved));
  if (!buffer || !enabled || version !== voiceVersion || context.state !== 'running') return;
  const source = startSource(buffer, .82);
  voice = source;
  await new Promise(resolve => {
    source.onended = resolve;
    setTimeout(resolve, buffer.duration * 1000 + 200);
  });
  if (voice === source) voice = undefined;
}

export async function playEffect(name) {
  if (!context || !enabled) return;
  const [path, volume] = effects[name];
  const buffer = await clip(path);
  if (buffer && enabled && context.state === 'running') startSource(buffer, volume);
}
