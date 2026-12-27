// Click sounds, made on the spot from tones and noise. Nothing is downloaded and
// nothing is taken from the game; they only remind of it.
export const SOUNDS: [string, string][] = [
  ["click", "Klik"], ["wood", "Drewno"], ["stone", "Kamień"], ["glass", "Szkło"], ["rod", "Pękająca wędka"], ["xp", "Doświadczenie"],
  ["pop", "Podniesienie przedmiotu"], ["note", "Blok dźwiękowy"], ["chest", "Skrzynia"], ["pearl", "Perła endu"], ["anvil", "Kowadło"],
];

type Tone = { at?: number; len: number; wave?: OscillatorType; from: number; to?: number; gain: number };
type Burst = { at?: number; len: number; filter: BiquadFilterType; from: number; to?: number; q?: number; gain: number };

let hiss: AudioBuffer | null = null;

export function playSound(context: AudioContext, kind: string, volume: number) {
  const now = context.currentTime + 0.005;
  const master = context.createGain();
  master.gain.value = volume * 0.55;
  master.connect(context.destination);

  // Quick start, smooth end.
  const shape = (at: number, len: number, gain: number) => {
    const node = context.createGain();
    node.gain.setValueAtTime(0.0001, now + at);
    node.gain.exponentialRampToValueAtTime(gain, now + at + 0.003);
    node.gain.exponentialRampToValueAtTime(0.0001, now + at + len);
    node.connect(master);
    return node;
  };
  const tone = ({ at = 0, len, wave = "sine", from, to = from, gain }: Tone) => {
    const source = context.createOscillator();
    source.type = wave;
    source.frequency.setValueAtTime(from, now + at);
    source.frequency.exponentialRampToValueAtTime(to, now + at + len);
    source.connect(shape(at, len, gain));
    source.start(now + at);
    source.stop(now + at + len + 0.02);
  };
  const burst = ({ at = 0, len, filter, from, to = from, q = 1, gain }: Burst) => {
    if (!hiss || hiss.sampleRate !== context.sampleRate) {
      hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const source = context.createBufferSource();
    source.buffer = hiss;
    const pass = context.createBiquadFilter();
    pass.type = filter;
    pass.Q.value = q;
    pass.frequency.setValueAtTime(from, now + at);
    pass.frequency.exponentialRampToValueAtTime(to, now + at + len);
    source.connect(pass).connect(shape(at, len, gain));
    source.start(now + at, Math.random() * 0.5);
    source.stop(now + at + len + 0.02);
  };
  // No two clicks are exactly alike, as in the game.
  const p = 0.94 + Math.random() * 0.12;

  switch (kind) {
    case "wood":
      tone({ len: 0.09, wave: "triangle", from: 240 * p, to: 110, gain: 0.7 });
      burst({ len: 0.05, filter: "bandpass", from: 900 * p, q: 2, gain: 0.6 });
      break;
    case "stone":
      burst({ len: 0.09, filter: "lowpass", from: 1500 * p, to: 350, gain: 0.9 });
      burst({ at: 0.03, len: 0.06, filter: "bandpass", from: 700 * p, q: 1.5, gain: 0.5 });
      break;
    case "glass":
      burst({ len: 0.05, filter: "highpass", from: 4200, gain: 0.5 });
      [2350, 3140, 3920, 5200].forEach((f, i) => tone({ at: i * 0.022, len: 0.16 - i * 0.02, from: f * p, gain: 0.16 }));
      break;
    case "rod": {
      // One dry crack, then smaller and smaller ones for a quarter of a second,
      // with a dull knock of wood between them.
      const r = 0.82 + Math.random() * 0.36;
      burst({ len: 0.11, filter: "highpass", from: 900 * r, gain: 0.8 });
      burst({ len: 0.1, filter: "bandpass", from: 2700 * r, q: 0.7, gain: 0.9 });
      [[0.034, 430, 0.9], [0.056, 560, 0.8], [0.074, 470, 0.85], [0.094, 420, 0.6], [0.116, 520, 0.5], [0.17, 460, 0.28], [0.205, 540, 0.12], [0.245, 500, 0.05]]
        .forEach(([at, hz, gain]) => burst({ at: at / r, len: 0.06, filter: "bandpass", from: hz * r, q: 1.1, gain: gain * 2.2 }));
      [[0.03, 0.5], [0.063, 0.7], [0.104, 0.4], [0.158, 0.36]].forEach(([at, gain]) => burst({ at: at / r, len: 0.04, filter: "bandpass", from: 2900 * r, q: 0.9, gain }));
      [[0.03, 0.4], [0.128, 0.34], [0.18, 0.24]].forEach(([at, gain]) => tone({ at: at / r, len: 0.06, from: 210 * r, to: 130 * r, gain }));
      break;
    }
    case "xp":
      tone({ len: 0.22, from: 1180 * p, gain: 0.3 });
      tone({ len: 0.12, from: 2360 * p, gain: 0.1 });
      tone({ at: 0.055, len: 0.28, from: 1770 * p, gain: 0.22 });
      break;
    case "pop":
      tone({ len: 0.075, from: 420 * p, to: 1150 * p, gain: 0.55 });
      break;
    case "note": {
      const pitch = 370 * 2 ** ([0, 3, 5, 7, 10, 12][Math.floor(Math.random() * 6)] / 12);
      tone({ len: 0.45, from: pitch, gain: 0.45 });
      tone({ len: 0.16, wave: "triangle", from: pitch * 2, gain: 0.16 });
      break;
    }
    case "chest":
      tone({ len: 0.16, wave: "sawtooth", from: 150 * p, to: 235 * p, gain: 0.08 });
      burst({ len: 0.17, filter: "bandpass", from: 480 * p, to: 820, q: 7, gain: 0.7 });
      tone({ at: 0.15, len: 0.09, wave: "triangle", from: 170, to: 80, gain: 0.6 });
      break;
    case "pearl":
      tone({ len: 0.24, from: 260 * p, to: 940 * p, gain: 0.3 });
      tone({ at: 0.04, len: 0.24, from: 390 * p, to: 1410 * p, gain: 0.16 });
      burst({ len: 0.2, filter: "bandpass", from: 900, to: 3200, q: 3, gain: 0.25 });
      break;
    case "anvil":
      [520, 1385, 2210, 3170].forEach((f, i) => tone({ len: 0.5 - i * 0.09, wave: i ? "sine" : "triangle", from: f * p, gain: 0.26 - i * 0.045 }));
      burst({ len: 0.03, filter: "highpass", from: 3000, gain: 0.6 });
      break;
    case "lever":
      burst({ len: 0.03, filter: "bandpass", from: 1500, q: 2, gain: 0.8 });
      tone({ len: 0.05, wave: "square", from: 230, to: 140, gain: 0.16 });
      burst({ at: 0.06, len: 0.045, filter: "bandpass", from: 850, q: 2, gain: 0.9 });
      tone({ at: 0.06, len: 0.07, wave: "square", from: 150, to: 80, gain: 0.18 });
      break;
    default:
      burst({ len: 0.02, filter: "bandpass", from: 2400 * p, q: 1.5, gain: 0.8 });
      tone({ len: 0.045, wave: "square", from: 620 * p, to: 320, gain: 0.16 });
  }
}
