import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 13.5;
const channels = 2;
const frameCount = Math.round(sampleRate * duration);
const left = new Float64Array(frameCount);
const right = new Float64Array(frameCount);

const panGains = (pan) => [Math.sqrt((1 - pan) / 2), Math.sqrt((1 + pan) / 2)];

const addTone = ({
  start,
  length,
  frequency,
  endFrequency = frequency,
  level,
  decay = 8,
  pan = 0,
}) => {
  const first = Math.round(start * sampleRate);
  const count = Math.min(Math.round(length * sampleRate), frameCount - first);
  const [leftGain, rightGain] = panGains(pan);
  let phase = 0;

  for (let index = 0; index < count; index++) {
    const time = index / sampleRate;
    const ratio = count > 1 ? index / (count - 1) : 0;
    phase +=
      (2 * Math.PI * (frequency + (endFrequency - frequency) * ratio)) /
      sampleRate;
    const attack = Math.min(1, time / 0.008);
    const envelope = attack * Math.exp(-decay * time);
    const value = Math.sin(phase) * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addNoise = ({ start, length, level, decay = 9, pan = 0 }) => {
  const first = Math.round(start * sampleRate);
  const count = Math.min(Math.round(length * sampleRate), frameCount - first);
  const [leftGain, rightGain] = panGains(pan);
  let seed = Math.round(start * 100_000) + 41;
  let filtered = 0;

  for (let index = 0; index < count; index++) {
    seed = (seed * 1_664_525 + 1_013_904_223) >>> 0;
    const white = (seed / 0xffffffff) * 2 - 1;
    filtered = filtered * 0.76 + white * 0.24;
    const time = index / sampleRate;
    const attack = Math.min(1, time / 0.006);
    const envelope = attack * Math.exp(-decay * time);
    const value = filtered * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addMechanicalTravel = (start, length, pan, rise = true) => {
  addNoise({ start, length, level: 0.034, decay: 2.2, pan });
  addTone({
    start,
    length,
    frequency: rise ? 132 : 212,
    endFrequency: rise ? 212 : 144,
    level: 0.027,
    decay: 2.1,
    pan,
  });
};

const addDecisionTick = (start, pan) => {
  addTone({ start, length: 0.1, frequency: 670, level: 0.028, decay: 30, pan });
  addTone({
    start: start + 0.008,
    length: 0.08,
    frequency: 335,
    level: 0.014,
    decay: 32,
    pan,
  });
};

const addLock = (start) => {
  addNoise({ start, length: 0.09, level: 0.1, decay: 36, pan: 0 });
  addTone({
    start,
    length: 0.24,
    frequency: 142,
    level: 0.15,
    decay: 18,
    pan: -0.04,
  });
  addTone({
    start: start + 0.018,
    length: 0.2,
    frequency: 604,
    level: 0.05,
    decay: 20,
    pan: 0.05,
  });
};

for (let index = 0; index < frameCount; index++) {
  const time = index / sampleRate;
  const fadeIn = Math.min(1, time / 0.3);
  const fadeOut = Math.min(1, (duration - time) / 0.35);
  const envelope = Math.max(0, Math.min(fadeIn, fadeOut));
  const room =
    Math.sin(2 * Math.PI * 72 * time) * 0.0015 +
    Math.sin(2 * Math.PI * 108 * time) * 0.0007;
  left[index] += room * envelope;
  right[index] += room * envelope;
}

// Phrase arrival and the short viewer-choice interval.
addMechanicalTravel(0.02, 0.62, -0.28, true);
addTone({
  start: 0.55,
  length: 0.16,
  frequency: 178,
  level: 0.07,
  decay: 22,
  pan: -0.1,
});
addDecisionTick(1.28, -0.08);
addDecisionTick(2.68, 0.08);
addDecisionTick(4.82, 0);

// The square DO connector reaches the round socket and is rejected once.
addMechanicalTravel(5.42, 0.55, -0.08, false);
addNoise({ start: 6.08, length: 0.08, level: 0.092, decay: 36, pan: -0.12 });
addTone({
  start: 6.09,
  length: 0.24,
  frequency: 116,
  endFrequency: 92,
  level: 0.1,
  decay: 18,
  pan: -0.1,
});
addMechanicalTravel(6.58, 0.45, 0, true);

// The same phrase follows the lower route and locks into MAKE.
addMechanicalTravel(7.12, 0.7, 0.12, false);
addLock(8.18);
addTone({
  start: 8.32,
  length: 0.54,
  frequency: 392,
  level: 0.043,
  decay: 5.8,
  pan: -0.08,
});
addTone({
  start: 8.37,
  length: 0.5,
  frequency: 587,
  level: 0.032,
  decay: 5.8,
  pan: 0.08,
});
addTone({
  start: 8.42,
  length: 0.46,
  frequency: 784,
  level: 0.02,
  decay: 6.2,
  pan: 0,
});

// Explanation marker and soft brand settle, both deliberately secondary.
addDecisionTick(9.14, 0);
addTone({
  start: 10.66,
  length: 0.46,
  frequency: 246,
  endFrequency: 294,
  level: 0.024,
  decay: 6,
  pan: 0,
});
addTone({
  start: 10.72,
  length: 0.4,
  frequency: 493,
  level: 0.016,
  decay: 6.5,
  pan: 0,
});

let peak = 0;
for (let index = 0; index < frameCount; index++) {
  peak = Math.max(peak, Math.abs(left[index]), Math.abs(right[index]));
}

const gain = peak > 0 ? 0.66 / peak : 1;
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

const outputPath = resolve("public/audio/collocation-factory-sound-design.wav");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, output);
console.log(`Created ${outputPath}`);
