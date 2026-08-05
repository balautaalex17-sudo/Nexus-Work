import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 14.4;
const channels = 2;
const frameCount = Math.round(sampleRate * duration);
const left = new Float64Array(frameCount);
const right = new Float64Array(frameCount);

const panGains = (pan) => [Math.sqrt((1 - pan) / 2), Math.sqrt((1 + pan) / 2)];

const addTone = ({ start, length, frequency, endFrequency = frequency, level, decay = 8, pan = 0 }) => {
  const first = Math.round(start * sampleRate);
  const count = Math.min(Math.round(length * sampleRate), frameCount - first);
  const [leftGain, rightGain] = panGains(pan);
  let phase = 0;

  for (let index = 0; index < count; index++) {
    const time = index / sampleRate;
    const ratio = count > 1 ? index / (count - 1) : 0;
    phase += (2 * Math.PI * (frequency + (endFrequency - frequency) * ratio)) / sampleRate;
    const attack = Math.min(1, time / 0.009);
    const envelope = attack * Math.exp(-decay * time);
    const value = Math.sin(phase) * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addPaper = ({ start, length, level, decay = 4, pan = 0, seedOffset = 0 }) => {
  const first = Math.round(start * sampleRate);
  const count = Math.min(Math.round(length * sampleRate), frameCount - first);
  const [leftGain, rightGain] = panGains(pan);
  let seed = Math.round(start * 100_000) + 97 + seedOffset;
  let filtered = 0;

  for (let index = 0; index < count; index++) {
    seed = (seed * 1_664_525 + 1_013_904_223) >>> 0;
    const white = (seed / 0xffffffff) * 2 - 1;
    filtered = filtered * 0.86 + white * 0.14;
    const time = index / sampleRate;
    const attack = Math.min(1, time / 0.012);
    const envelope = attack * Math.exp(-decay * time);
    const value = filtered * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addSlide = (start, length, pan, rising = true) => {
  addPaper({ start, length, level: 0.03, decay: 2.4, pan, seedOffset: 11 });
  addTone({
    start,
    length,
    frequency: rising ? 118 : 206,
    endFrequency: rising ? 205 : 132,
    level: 0.018,
    decay: 2.2,
    pan,
  });
};

const addClick = (start, frequency, level, pan = 0) => {
  addPaper({ start, length: 0.08, level, decay: 38, pan, seedOffset: 31 });
  addTone({ start, length: 0.16, frequency, level: level * 0.65, decay: 23, pan });
};

for (let index = 0; index < frameCount; index++) {
  const time = index / sampleRate;
  const fadeIn = Math.min(1, time / 0.3);
  const fadeOut = Math.min(1, (duration - time) / 0.32);
  const envelope = Math.max(0, Math.min(fadeIn, fadeOut));
  const room =
    Math.sin(2 * Math.PI * 64 * time) * 0.0011 +
    Math.sin(2 * Math.PI * 101 * time) * 0.00045;
  left[index] += room * envelope;
  right[index] += room * envelope;
}

// Hook registration and sentence-track arrivals.
addSlide(0.02, 0.68, -0.24, true);
addClick(0.82, 248, 0.035, -0.08);
addSlide(1.42, 0.68, -0.2, true);
addSlide(1.78, 0.72, 0.22, false);

// A short, restrained participation window.
addClick(2.08, 520, 0.022, -0.05);
addClick(2.66, 520, 0.02, 0.05);

// The wrong block reaches the condition slot, jams, then leaves.
addSlide(4.34, 0.72, -0.08, false);
addPaper({ start: 5.25, length: 0.11, level: 0.09, decay: 34, pan: -0.12, seedOffset: 61 });
addTone({ start: 5.25, length: 0.34, frequency: 106, endFrequency: 82, level: 0.085, decay: 16, pan: -0.1 });
addPaper({ start: 6.02, length: 0.56, level: 0.038, decay: 4.8, pan: -0.18, seedOffset: 71 });

// The correction travels horizontally and locks the cause to the result.
addSlide(6.28, 0.82, -0.16, true);
addClick(7.12, 214, 0.095, 0);
addTone({ start: 7.145, length: 0.42, frequency: 428, level: 0.044, decay: 8, pan: -0.08 });
addTone({ start: 7.17, length: 0.38, frequency: 642, level: 0.03, decay: 8.5, pan: 0.08 });
addClick(7.58, 590, 0.034, 0.04);

// Formula bands unfold, then the final paper frame settles.
addSlide(9.28, 0.62, -0.2, true);
addSlide(10.22, 0.68, 0.2, false);
addClick(10.68, 360, 0.025, 0);
addPaper({ start: 12.62, length: 0.64, level: 0.026, decay: 5, pan: 0, seedOffset: 101 });
addTone({ start: 12.66, length: 0.56, frequency: 246, endFrequency: 292, level: 0.02, decay: 6.2, pan: 0 });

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

const outputPath = resolve("public/audio/third-conditional-paper-timeline.wav");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, output);
console.log(`Created ${outputPath}`);
