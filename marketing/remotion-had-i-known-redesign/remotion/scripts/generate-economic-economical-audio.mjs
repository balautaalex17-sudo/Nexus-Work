import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 21.6;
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
    const attack = Math.min(1, time / 0.006);
    const envelope = attack * Math.exp(-decay * time);
    const value = Math.sin(phase) * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addNoise = ({ start, length, level, decay = 9, pan = 0, seed = 83 }) => {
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
    filtered = filtered * 0.86 + white * 0.14;
    const time = index / sampleRate;
    const attack = Math.min(1, time / 0.005);
    const envelope = attack * Math.exp(-decay * time);
    const value = filtered * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addCardSlide = (start, pan, rising = true) => {
  addNoise({ start, length: 0.42, level: 0.034, decay: 5.1, pan });
  addTone({
    start,
    length: 0.44,
    frequency: rising ? 142 : 206,
    endFrequency: rising ? 206 : 138,
    level: 0.021,
    decay: 5,
    pan,
  });
};

const addFailedFit = (start, pan) => {
  addNoise({ start, length: 0.075, level: 0.056, decay: 43, pan });
  addTone({
    start: start + 0.004,
    length: 0.2,
    frequency: 126,
    endFrequency: 91,
    level: 0.044,
    decay: 20,
    pan,
  });
};

const addPlacement = (start, pan) => {
  addNoise({ start, length: 0.065, level: 0.052, decay: 46, pan });
  [294, 392, 523].forEach((frequency, index) => {
    addTone({
      start: start + index * 0.031,
      length: 0.38,
      frequency,
      level: 0.025 - index * 0.004,
      decay: 7.2,
      pan: pan + (index - 1) * 0.04,
    });
  });
};

const addSemanticSweep = (start, direction = "up") => {
  addTone({
    start,
    length: 0.72,
    frequency: direction === "up" ? 176 : 286,
    endFrequency: direction === "up" ? 286 : 176,
    level: 0.02,
    decay: 4.6,
  });
  addNoise({ start, length: 0.55, level: 0.018, decay: 5.4, seed: 137 });
};

let ambienceSeed = 20260806;
let ambienceLeft = 0;
let ambienceRight = 0;
for (let index = 0; index < frameCount; index++) {
  const time = index / sampleRate;
  const fadeIn = Math.min(1, time / 0.22);
  const fadeOut = Math.min(1, (duration - time) / 0.3);
  const envelope = Math.max(0, Math.min(fadeIn, fadeOut));
  ambienceSeed = (ambienceSeed * 1_664_525 + 1_013_904_223) >>> 0;
  const white = (ambienceSeed / 0xffffffff) * 2 - 1;
  ambienceLeft = ambienceLeft * 0.997 + white * 0.003;
  ambienceRight = ambienceRight * 0.996 + white * 0.004;
  const roomTone =
    Math.sin(2 * Math.PI * 54 * time) * 0.002 +
    Math.sin(2 * Math.PI * 81 * time) * 0.0009;
  left[index] += (roomTone + ambienceLeft * 0.015) * envelope;
  right[index] += (roomTone + ambienceRight * 0.015) * envelope;
}

// Shared letters align, then the two cards separate.
addCardSlide(0.02, -0.08, true);
addCardSlide(0.08, 0.08, false);
addCardSlide(2.3, -0.22, false);
addCardSlide(2.34, 0.22, true);
addPlacement(3.26, 0.2);

// First sentence: economical fails, economic fits, then the graph resolves.
addCardSlide(4.1, 0.2, false);
addFailedFit(4.5, 0.18);
addCardSlide(5.13, -0.18, true);
addPlacement(5.87, -0.08);
addSemanticSweep(7.74, "up");

// Second sentence: economic fails, economical fits, then resource use falls.
addCardSlide(8.97, -0.2, false);
addFailedFit(9.34, -0.16);
addCardSlide(9.9, 0.18, true);
addPlacement(10.83, 0.08);
addSemanticSweep(13.24, "down");

// Comparison and suffix snap, followed by a quiet editorial settle.
addCardSlide(14.42, -0.2, true);
addCardSlide(14.46, 0.2, true);
addSemanticSweep(14.96, "up");
addSemanticSweep(17.02, "down");
addPlacement(18.48, 0.12);
addCardSlide(19.64, 0, false);

let peak = 0;
for (let index = 0; index < frameCount; index++) {
  peak = Math.max(peak, Math.abs(left[index]), Math.abs(right[index]));
}

const gain = peak > 0 ? 0.5 / peak : 1;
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

const outputPath = resolve("public/audio/economic-economical-sound-design.wav");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, output);
console.log(`Created ${outputPath}`);
