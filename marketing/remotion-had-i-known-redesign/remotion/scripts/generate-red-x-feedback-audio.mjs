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
    const attack = Math.min(1, time / 0.006);
    const envelope = attack * Math.exp(-decay * time);
    const value = Math.sin(phase) * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addNoise = ({ start, length, level, decay = 10, pan = 0, seed = 71 }) => {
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

const addSoftClick = (start, pan = 0, low = false) => {
  addNoise({ start, length: 0.07, level: low ? 0.045 : 0.062, decay: 42, pan });
  addTone({
    start: start + 0.004,
    length: 0.16,
    frequency: low ? 112 : 310,
    endFrequency: low ? 88 : 368,
    level: low ? 0.038 : 0.031,
    decay: 22,
    pan,
  });
};

const addSoftTransition = (start, pan = 0) => {
  addNoise({ start, length: 0.48, level: 0.028, decay: 5.4, pan, seed: 109 });
  addTone({
    start,
    length: 0.52,
    frequency: 132,
    endFrequency: 196,
    level: 0.018,
    decay: 5.2,
    pan,
  });
};

const addConfirmation = (start) => {
  [294, 392, 523].forEach((frequency, index) => {
    addTone({
      start: start + index * 0.035,
      length: 0.46,
      frequency,
      level: 0.026 - index * 0.004,
      decay: 6.7,
      pan: (index - 1) * 0.08,
    });
  });
};

let ambienceSeed = 20260806;
let ambienceLeft = 0;
let ambienceRight = 0;
for (let index = 0; index < frameCount; index++) {
  const time = index / sampleRate;
  const fadeIn = Math.min(1, time / 0.24);
  const fadeOut = Math.min(1, (duration - time) / 0.32);
  const envelope = Math.max(0, Math.min(fadeIn, fadeOut));
  ambienceSeed = (ambienceSeed * 1_664_525 + 1_013_904_223) >>> 0;
  const white = (ambienceSeed / 0xffffffff) * 2 - 1;
  ambienceLeft = ambienceLeft * 0.997 + white * 0.003;
  ambienceRight = ambienceRight * 0.996 + white * 0.004;
  const roomTone =
    Math.sin(2 * Math.PI * 56 * time) * 0.0018 +
    Math.sin(2 * Math.PI * 84 * time) * 0.0009;
  left[index] += (roomTone + ambienceLeft * 0.014) * envelope;
  right[index] += (roomTone + ambienceRight * 0.014) * envelope;
}

addSoftClick(0.12, -0.08, true);
addSoftTransition(2.25, -0.06);
addConfirmation(4.08);
addSoftTransition(5.66, 0.08);
addSoftClick(7.18, 0.04, false);
addSoftClick(7.34, 0.04, true);
addTone({
  start: 8.77,
  length: 0.82,
  frequency: 214,
  endFrequency: 278,
  level: 0.022,
  decay: 4.5,
});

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

const outputPath = resolve("public/audio/red-x-feedback-sound-design.wav");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, output);
console.log(`Created ${outputPath}`);
