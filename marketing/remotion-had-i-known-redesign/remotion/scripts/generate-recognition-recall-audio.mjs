import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 10.2;
const channels = 2;
const frameCount = Math.round(sampleRate * duration);
const left = new Float64Array(frameCount);
const right = new Float64Array(frameCount);

const panGains = (pan) => [
  Math.sqrt((1 - pan) / 2),
  Math.sqrt((1 + pan) / 2),
];

const addTone = ({
  start,
  length,
  frequency,
  endFrequency = frequency,
  level,
  decay = 8,
  pan = 0,
}) => {
  const first = Math.max(0, Math.round(start * sampleRate));
  const count = Math.max(
    0,
    Math.min(Math.round(length * sampleRate), frameCount - first),
  );
  const [leftGain, rightGain] = panGains(pan);
  let phase = 0;

  for (let index = 0; index < count; index++) {
    const time = index / sampleRate;
    const ratio = count > 1 ? index / (count - 1) : 0;
    phase +=
      (2 * Math.PI * (frequency + (endFrequency - frequency) * ratio)) /
      sampleRate;
    const attack = Math.min(1, time / 0.007);
    const envelope = attack * Math.exp(-decay * time);
    const value = Math.sin(phase) * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addNoise = ({ start, length, level, decay = 9, pan = 0, seed = 37 }) => {
  const first = Math.max(0, Math.round(start * sampleRate));
  const count = Math.max(
    0,
    Math.min(Math.round(length * sampleRate), frameCount - first),
  );
  const [leftGain, rightGain] = panGains(pan);
  let randomState = seed + Math.round(start * 100_000);
  let filtered = 0;

  for (let index = 0; index < count; index++) {
    randomState = (randomState * 1_664_525 + 1_013_904_223) >>> 0;
    const white = (randomState / 0xffffffff) * 2 - 1;
    filtered = filtered * 0.82 + white * 0.18;
    const time = index / sampleRate;
    const attack = Math.min(1, time / 0.006);
    const envelope = attack * Math.exp(-decay * time);
    const value = filtered * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addPaperSlide = (start, length, pan, rise = true) => {
  addNoise({ start, length, level: 0.046, decay: 2.8, pan });
  addTone({
    start,
    length,
    frequency: rise ? 145 : 224,
    endFrequency: rise ? 218 : 132,
    level: 0.022,
    decay: 3.1,
    pan,
  });
};

const addSoftClick = (start, pan = 0, muted = false) => {
  addNoise({
    start,
    length: 0.08,
    level: muted ? 0.052 : 0.078,
    decay: 38,
    pan,
  });
  addTone({
    start: start + 0.006,
    length: 0.18,
    frequency: muted ? 118 : 382,
    endFrequency: muted ? 92 : 430,
    level: muted ? 0.052 : 0.041,
    decay: 22,
    pan,
  });
};

const addConfirmation = (start) => {
  addSoftClick(start, 0, false);
  [330, 495, 660].forEach((frequency, index) => {
    addTone({
      start: start + index * 0.035,
      length: 0.48,
      frequency,
      level: 0.032 - index * 0.006,
      decay: 6.8,
      pan: (index - 1) * 0.08,
    });
  });
};

let ambienceSeed = 20260805;
let ambienceLeft = 0;
let ambienceRight = 0;
for (let index = 0; index < frameCount; index++) {
  const time = index / sampleRate;
  const fadeIn = Math.min(1, time / 0.28);
  const fadeOut = Math.min(1, (duration - time) / 0.35);
  const envelope = Math.max(0, Math.min(fadeIn, fadeOut));
  ambienceSeed = (ambienceSeed * 1_664_525 + 1_013_904_223) >>> 0;
  const white = (ambienceSeed / 0xffffffff) * 2 - 1;
  ambienceLeft = ambienceLeft * 0.997 + white * 0.003;
  ambienceRight = ambienceRight * 0.996 + white * 0.004;
  const paperRoom =
    Math.sin(2 * Math.PI * 54 * time) * 0.0024 +
    Math.sin(2 * Math.PI * 81 * time) * 0.0011;
  left[index] += (paperRoom + ambienceLeft * 0.018) * envelope;
  right[index] += (paperRoom + ambienceRight * 0.018) * envelope;
}

// Hook card arrives, then disappears into storage.
addPaperSlide(0.02, 0.44, 0.22, true);
addPaperSlide(0.57, 0.52, -0.12, false);
addSoftClick(1.08, -0.06, false);

// Exposure, the ambiguous fork, and archive placement.
addPaperSlide(1.24, 0.34, 0, true);
addSoftClick(1.67, -0.15, true);
addSoftClick(1.72, 0.15, true);
addPaperSlide(2.17, 0.36, -0.04, false);
addSoftClick(2.43, 0, false);

// Recognition is easy while the drawer and card remain open.
addPaperSlide(2.58, 0.3, 0.05, true);
addSoftClick(3.18, 0, false);

// Recall begins, searches, then stalls without a comedic failure sting.
addSoftClick(3.88, -0.04, true);
addPaperSlide(4.08, 0.56, -0.1, true);
addSoftClick(4.79, 0, true);

// Comparison beat.
addSoftClick(5.2, -0.18, false);
addSoftClick(5.55, 0.18, true);

// Three retrieval cues build one continuous route.
addSoftClick(6.43, -0.22, false);
addSoftClick(6.84, 0.2, false);
addSoftClick(7.22, -0.14, false);
addPaperSlide(7.46, 0.5, 0.05, true);
addConfirmation(7.86);

// A second context creates a new branch, then the archive settles.
addPaperSlide(8.12, 0.48, 0.16, true);
addSoftClick(8.66, 0.12, false);
addTone({
  start: 9.08,
  length: 0.7,
  frequency: 220,
  endFrequency: 278,
  level: 0.024,
  decay: 4.4,
});
addPaperSlide(9.62, 0.4, 0, false);
addSoftClick(10.02, 0, false);

let peak = 0;
for (let index = 0; index < frameCount; index++) {
  peak = Math.max(peak, Math.abs(left[index]), Math.abs(right[index]));
}

const gain = peak > 0 ? 0.58 / peak : 1;
const bytesPerSample = 2;
const dataSize = frameCount * channels * bytesPerSample;
const output = Buffer.alloc(44 + dataSize);

output.write("RIFF", 0);
output.writeUInt32LE(36 + dataSize, 4);
output.write("WAVE", 8);
output.write("fmt ", 12);
output.writeUInt32LE(16, 16);
output.writeUInt16LE(1, 20);
output.writeUInt16LE(channels, 22);
output.writeUInt32LE(sampleRate, 24);
output.writeUInt32LE(sampleRate * channels * bytesPerSample, 28);
output.writeUInt16LE(channels * bytesPerSample, 32);
output.writeUInt16LE(bytesPerSample * 8, 34);
output.write("data", 36);
output.writeUInt32LE(dataSize, 40);

let offset = 44;
for (let index = 0; index < frameCount; index++) {
  const leftSample = Math.max(-1, Math.min(1, left[index] * gain));
  const rightSample = Math.max(-1, Math.min(1, right[index] * gain));
  output.writeInt16LE(Math.round(leftSample * 32767), offset);
  output.writeInt16LE(Math.round(rightSample * 32767), offset + 2);
  offset += 4;
}

const outputPath = resolve("public/audio/recognition-recall-sound-design.wav");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, output);
console.log(`Created ${outputPath}`);
