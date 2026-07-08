// Gera os sons do jogo (8-bit sintetizado) como .wav em public/audio/.
// Rodar: node scripts/gen-audio.mjs
// É um gerador de ASSETS — não faz parte do bundle. Rode de novo se quiser mexer nos sons.
import fs from "node:fs";
import path from "node:path";

const SR = 44100;
const outDir = path.join(process.cwd(), "public", "audio");
fs.mkdirSync(outDir, { recursive: true });

// Osciladores simples.
const sqr = (ph) => (ph % 1 < 0.5 ? 1 : -1);
const tri = (ph) => {
  const x = ((ph % 1) + 1) % 1;
  return x < 0.5 ? 4 * x - 1 : 3 - 4 * x;
};

// Toca uma nota (freq fixa) dentro do buffer, com envelope de decaimento.
function note(buf, startSec, durSec, freq, { type = "sqr", vol = 0.25 } = {}) {
  const start = Math.floor(startSec * SR);
  const len = Math.floor(durSec * SR);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const osc = type === "tri" ? tri(freq * t) : sqr(freq * t);
    const env = Math.max(0, 1 - i / len); // decai até 0
    const idx = start + i;
    if (idx >= 0 && idx < buf.length) buf[idx] += osc * vol * env;
  }
}

// Toca um "sweep" (glissando) de f0 a f1 — bom pra ataque/dano.
function sweep(buf, startSec, durSec, f0, f1, { type = "sqr", vol = 0.28 } = {}) {
  const start = Math.floor(startSec * SR);
  const len = Math.floor(durSec * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const k = i / len;
    const f = f0 + (f1 - f0) * k;
    ph += f / SR;
    const osc = type === "tri" ? tri(ph) : sqr(ph);
    const env = Math.max(0, 1 - k);
    const idx = start + i;
    if (idx >= 0 && idx < buf.length) buf[idx] += osc * vol * env;
  }
}

function noise(buf, startSec, durSec, vol = 0.15) {
  const start = Math.floor(startSec * SR);
  const len = Math.floor(durSec * SR);
  for (let i = 0; i < len; i++) {
    const env = Math.max(0, 1 - i / len);
    const idx = start + i;
    if (idx >= 0 && idx < buf.length) buf[idx] += (Math.random() * 2 - 1) * vol * env;
  }
}

// Escreve um WAV PCM 16-bit mono a partir de um Float32Array.
function writeWav(name, buf) {
  const n = buf.length;
  const out = Buffer.alloc(44 + n * 2);
  out.write("RIFF", 0);
  out.writeUInt32LE(36 + n * 2, 4);
  out.write("WAVE", 8);
  out.write("fmt ", 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20); // PCM
  out.writeUInt16LE(1, 22); // mono
  out.writeUInt32LE(SR, 24);
  out.writeUInt32LE(SR * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, buf[i]));
    out.writeInt16LE((s * 32767) | 0, 44 + i * 2);
  }
  fs.writeFileSync(path.join(outDir, name), out);
  console.log("ok", name, (n / SR).toFixed(2) + "s");
}

const secs = (s) => new Float32Array(Math.floor(s * SR));
const F = { A2: 110, F2: 87.31, C3: 130.81, G2: 98, A3: 220, C4: 261.63, E4: 329.63, F3: 174.61, G3: 196, B3: 246.94, D4: 293.66, G4: 392, C5: 523.25, E5: 659.25, G5: 783.99, A4: 440, A5: 880, C6: 1046.5, A6: 1760 };

// ---- ATAQUE: blip rápido descendo.
{
  const b = secs(0.11);
  sweep(b, 0, 0.1, 620, 190, { vol: 0.28 });
  writeWav("attack.wav", b);
}

// ---- ESPECIAL: arpejo subindo + faísca.
{
  const b = secs(0.5);
  note(b, 0.0, 0.12, F.A4, { type: "tri", vol: 0.22 });
  note(b, 0.1, 0.12, F.C5, { type: "tri", vol: 0.22 });
  note(b, 0.2, 0.12, F.E5, { type: "tri", vol: 0.22 });
  note(b, 0.3, 0.18, F.A5, { type: "tri", vol: 0.24 });
  note(b, 0.34, 0.14, F.A6, { type: "tri", vol: 0.12 });
  writeWav("special.wav", b);
}

// ---- DANO: sweep grave + ruído.
{
  const b = secs(0.18);
  sweep(b, 0, 0.16, 300, 80, { vol: 0.26 });
  noise(b, 0, 0.08, 0.12);
  writeWav("hurt.wav", b);
}

// ---- LEVEL UP: tríade ascendente.
{
  const b = secs(0.36);
  note(b, 0.0, 0.12, F.C5, { type: "tri", vol: 0.24 });
  note(b, 0.11, 0.12, F.E5, { type: "tri", vol: 0.24 });
  note(b, 0.22, 0.14, F.G5, { type: "tri", vol: 0.26 });
  writeWav("levelup.wav", b);
}

// ---- VITÓRIA: melodinha alegre.
{
  const b = secs(1.3);
  const seq = [F.G4, F.C5, F.E5, F.G5, F.C6];
  seq.forEach((f, i) => note(b, i * 0.16, 0.18, f, { type: "tri", vol: 0.24 }));
  note(b, 0.86, 0.4, F.C6, { type: "tri", vol: 0.26 });
  note(b, 0.86, 0.4, F.E5, { type: "tri", vol: 0.16 });
  writeWav("victory.wav", b);
}

// ---- GAME OVER: descendo, triste.
{
  const b = secs(0.9);
  note(b, 0.0, 0.22, F.E4, { type: "tri", vol: 0.24 });
  note(b, 0.22, 0.22, F.C4, { type: "tri", vol: 0.24 });
  note(b, 0.44, 0.4, F.A3, { type: "tri", vol: 0.24 });
  writeWav("gameover.wav", b);
}

// ---- FUNDO: loop calmo de ~6.4s (Am - F - C - G), arpejo suave + baixo.
{
  const bars = [
    { bass: F.A2, tones: [F.A3, F.C4, F.E4] },
    { bass: F.F2, tones: [F.F3, F.A3, F.C4] },
    { bass: F.C3, tones: [F.C4, F.E4, F.G4] },
    { bass: F.G2, tones: [F.G3, F.B3, F.D4] },
  ];
  const barDur = 1.6;
  const b = secs(bars.length * barDur);
  bars.forEach((bar, bi) => {
    const t0 = bi * barDur;
    note(b, t0, barDur * 0.98, bar.bass, { type: "tri", vol: 0.12 }); // baixo sustentado
    for (let i = 0; i < 8; i++) {
      const f = bar.tones[i % bar.tones.length];
      note(b, t0 + i * (barDur / 8), barDur / 8, f, { type: "tri", vol: 0.08 });
    }
  });
  writeWav("bgm.wav", b);
}

// ---- CHEFE: sting dramático e ameaçador (som só do chefe).
{
  const b = secs(1.8);
  note(b, 0, 1.7, 55, { type: "sqr", vol: 0.12 }); // drone grave (A1)
  note(b, 0.0, 0.2, F.A3, { type: "sqr", vol: 0.2 });
  note(b, 0.2, 0.2, 261.63, { type: "sqr", vol: 0.2 }); // C4
  note(b, 0.4, 0.2, 311.13, { type: "sqr", vol: 0.2 }); // Eb4 (menor)
  note(b, 0.6, 0.3, F.A3, { type: "sqr", vol: 0.22 });
  note(b, 1.05, 0.65, 110, { type: "sqr", vol: 0.26 }); // hit final (A2)
  note(b, 1.05, 0.65, 164.81, { type: "sqr", vol: 0.18 }); // E3
  writeWav("boss.wav", b);
}

// ---- INTRO: tema rápido e alegre (~4s, loopável).
{
  const step = 0.13;
  const b = secs(step * 32);
  const riff = [F.C5, F.E5, F.G5, F.C6, F.G5, F.E5, F.C5, F.E5]; // 1 compasso (8 colcheias)
  const bassSeq = [F.C3, F.G2, F.A2, F.F2]; // 4 compassos
  for (let bar = 0; bar < 4; bar++) {
    note(b, bar * 8 * step, step * 8 * 0.98, bassSeq[bar], { type: "sqr", vol: 0.1 });
    for (let i = 0; i < 8; i++) {
      note(b, (bar * 8 + i) * step, step * 0.9, riff[i], { type: "tri", vol: 0.15 });
    }
  }
  writeWav("intro.wav", b);
}

console.log("Sons gerados em public/audio/");
