import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 14.7;
const channels = 2;
const frameCount = Math.round(sampleRate * duration);
const left = new Float64Array(frameCount);
const right = new Float64Array(frameCount);

const panGains = (pan) => [Math.sqrt((1 - pan) / 2), Math.sqrt((1 + pan) / 2)];

const addTone = ({ start, length, frequency, level, decay = 18, pan = 0 }) => {
  const first = Math.round(start * sampleRate);
  const count = Math.min(Math.round(length * sampleRate), frameCount - first);
  const [leftGain, rightGain] = panGains(pan);
  for (let index = 0; index < count; index++) {
    const time = index / sampleRate;
    const attack = Math.min(1, time / 0.004);
    const envelope = attack * Math.exp(-decay * time);
    const value = Math.sin(2 * Math.PI * frequency * time) * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

let seed = 20260801;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

const addPaper = ({ start, length, level, pan = 0 }) => {
  const first = Math.round(start * sampleRate);
  const count = Math.min(Math.round(length * sampleRate), frameCount - first);
  const [leftGain, rightGain] = panGains(pan);
  let previous = 0;
  for (let index = 0; index < count; index++) {
    const phase = index / Math.max(1, count - 1);
    const raw = random() * 2 - 1;
    const highPassed = raw - previous * 0.84;
    previous = raw;
    const envelope = Math.sin(Math.PI * phase) ** 1.35;
    const value = highPassed * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addClick = (start, pan = 0, level = 0.042) => {
  addTone({ start, length: 0.08, frequency: 920, level, decay: 38, pan });
  addTone({
    start,
    length: 0.07,
    frequency: 460,
    level: level * 0.5,
    decay: 32,
    pan,
  });
};

addPaper({ start: 0.03, length: 0.28, level: 0.028, pan: -0.08 });
addTone({ start: 0.04, length: 0.2, frequency: 148, level: 0.04, decay: 24 });

addClick(1.38, -0.18);
addClick(1.58, 0);
addClick(1.78, 0.18);
addTone({ start: 2.78, length: 0.3, frequency: 122, level: 0.012, decay: 5 });
addTone({ start: 3.76, length: 0.3, frequency: 138, level: 0.014, decay: 5 });
addClick(4.43, 0.08, 0.05);

addTone({ start: 4.8, length: 0.34, frequency: 138, level: 0.09, decay: 12 });
addTone({ start: 4.81, length: 0.25, frequency: 620, level: 0.035, decay: 15 });
addPaper({ start: 4.82, length: 0.52, level: 0.018, pan: -0.12 });
addPaper({ start: 5.28, length: 0.48, level: 0.011, pan: 0.12 });

addPaper({ start: 6.62, length: 0.3, level: 0.009, pan: -0.16 });
addPaper({ start: 7.04, length: 0.26, level: 0.008, pan: 0.02 });
addPaper({ start: 7.46, length: 0.28, level: 0.008, pan: 0.16 });
addTone({
  start: 8.56,
  length: 0.54,
  frequency: 392,
  level: 0.022,
  decay: 5.5,
  pan: -0.08,
});
addTone({
  start: 8.6,
  length: 0.5,
  frequency: 587,
  level: 0.018,
  decay: 5.8,
  pan: 0.08,
});
addTone({ start: 9.18, length: 0.5, frequency: 523, level: 0.017, decay: 7 });
addPaper({ start: 10.12, length: 0.72, level: 0.01, pan: 0.04 });
addTone({ start: 10.18, length: 0.52, frequency: 164, level: 0.014, decay: 7 });

addPaper({ start: 10.76, length: 0.42, level: 0.012, pan: 0.05 });
addTone({ start: 10.78, length: 0.5, frequency: 176, level: 0.02, decay: 7 });
addClick(11.04, -0.18, 0.035);
addClick(11.44, -0.09, 0.035);
addClick(11.84, 0, 0.035);
addClick(12.24, 0.09, 0.035);
addClick(12.64, 0.18, 0.035);
addTone({
  start: 13.02,
  length: 0.7,
  frequency: 392,
  level: 0.022,
  decay: 5.2,
  pan: -0.08,
});
addTone({
  start: 13.08,
  length: 0.64,
  frequency: 523,
  level: 0.018,
  decay: 5.5,
  pan: 0.08,
});
addPaper({ start: 14.12, length: 0.34, level: 0.008, pan: 0.03 });

let peak = 0;
for (let index = 0; index < frameCount; index++) {
  peak = Math.max(peak, Math.abs(left[index]), Math.abs(right[index]));
}
const gain = peak > 0 ? 0.72 / peak : 1;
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
  const fadeStart = frameCount - Math.round(sampleRate * 0.34);
  const fade =
    index > fadeStart ? (frameCount - index) / (frameCount - fadeStart) : 1;
  const leftSample = Math.max(-1, Math.min(1, left[index] * gain * fade));
  const rightSample = Math.max(-1, Math.min(1, right[index] * gain * fade));
  output.writeInt16LE(Math.round(leftSample * 32767), offset);
  output.writeInt16LE(Math.round(rightSample * 32767), offset + 2);
  offset += 4;
}

const outputPath = resolve("public/audio/editorial-sfx.wav");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, output);
console.log(`Created ${outputPath}`);
