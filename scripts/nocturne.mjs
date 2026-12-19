// Original 32-bar miniature in D. Render with node scripts/nocturne.mjs | ffmpeg -f f32le -ar 44100 -i - -b:a 128k public/nocturne.mp3
const rate = 44100,
  beat = 0.47,
  out = new Float32Array(Math.round(rate * beat * 192));
const chords = [
  [38, 45, 54, 61],
  [33, 45, 52, 61],
  [35, 42, 50, 57],
  [31, 38, 47, 54],
  [40, 47, 55, 62],
  [30, 37, 49, 57],
  [31, 38, 47, 54],
  [33, 40, 50, 56],
];
const song = [
  [66, 69, 76],
  [73, 71, 69],
  [66, 62, 61],
  [59, 62, 69],
  [67, 66, 64],
  [61, 64, 69],
  [71, 69, 66],
  [64, 61, 57],
  [62, 66, 73],
  [76, 73, 69],
  [71, 78, 76],
  [74, 71, 69],
  [67, 71, 74],
  [73, 69, 66],
  [62, 66, 67],
  [64, 61, 57],
];
function strike(t, m, v) {
  let f = 440 * 2 ** ((m - 69) / 12),
    start = Math.round(t * rate);
  for (let h = 1; h < 10; h++) {
    let w = (2 * Math.PI * f * h * (1 + h * h * 0.000087)) / rate,
      d = (0.55 + f / 920) * h ** 0.81;
    let a = v * [0, 1, 0.41, 0.18, 0.1, 0.085, 0.055, 0.042, 0.028, 0.02][h];
    for (let j = 0; j < (rate * 6) / d; j++) {
      let s = j / rate;
      out[(start + j) % out.length] +=
        a *
        Math.min(1, s * 185) *
        Math.exp(-d * s) *
        (0.68 * Math.sin(w * j) + 0.32 * Math.sin(w * j * 1.0016));
    }
  }
}
for (let i = 0; i < 32; i++) {
  let c = chords[i % 8],
    t = 6 * i * beat;
  [0, 1, 2, 3, 2].forEach((k, n) =>
    strike(
      t + n * beat + 0.012 * Math.sin(i + n),
      c[k],
      n === 0 ? 0.113 : 0.057,
    ),
  );
  song[i % 16].forEach((m, j) => {
    if (i === 31 && j > 0) return;
    strike(
      t + [0.055, 2.97, 4.53][j] * beat,
      i === 31 ? 62 : m,
      0.115 - j * 0.018,
    );
    if (i >= 16 && i < 28 && !j) strike(t + 0.08, m - 12, 0.05);
  });
}
for (let i = 0; i < out.length; i++)
  out[i] = Math.tanh(
    1.25 *
      (out[i] +
        0.13 * out[(out.length + i - 8104) % out.length] +
        0.08 * out[(i + out.length - 12699) % out.length]),
  );
process.stdout.write(Buffer.from(out.buffer));
