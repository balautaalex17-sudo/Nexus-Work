import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 10;
const channels = 2;
const frameCount = sampleRate * duration;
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

const addClick = (start, pan) => {
  addTone({ start, length: 0.09, frequency: 980, level: 0.055, decay: 38, pan });
  addTone({ start, length: 0.07, frequency: 490, level: 0.026, decay: 34, pan });
};

addPaper({ start: 0.1, length: 0.22, level: 0.026, pan: -0.08 });
addTone({ start: 0.11, length: 0.16, frequency: 170, level: 0.035, decay: 26 });

addClick(1.02, -0.18);
addClick(1.22, 0);
addClick(1.42, 0.18);

addClick(1.62, -0.04);
addClick(2.32, 0.04);
addTone({ start: 1.62, length: 0.5, frequency: 118, level: 0.012, decay: 4.8 });
addTone({ start: 2.32, length: 0.5, frequency: 132, level: 0.014, decay: 4.8 });

addTone({ start: 3.0, length: 0.36, frequency: 154, level: 0.075, decay: 12 });
addTone({ start: 3.01, length: 0.3, frequency: 616, level: 0.032, decay: 15 });
addPaper({ start: 3.05, length: 0.55, level: 0.012, pan: 0.08 });

addPaper({ start: 4.58, length: 0.42, level: 0.01, pan: -0.12 });
addTone({ start: 4.6, length: 0.28, frequency: 330, level: 0.022, decay: 10, pan: -0.1 });
addPaper({ start: 5.08, length: 0.34, level: 0.009, pan: 0.14 });
addTone({ start: 5.1, length: 0.3, frequency: 440, level: 0.021, decay: 9, pan: 0.12 });

addTone({ start: 6.24, length: 0.7, frequency: 392, level: 0.026, decay: 5.5, pan: -0.08 });
addTone({ start: 6.28, length: 0.66, frequency: 587, level: 0.021, decay: 5.8, pan: 0.08 });
addTone({ start: 7.24, length: 0.5, frequency: 523, level: 0.014, decay: 7 });
addTone({ start: 8.14, length: 0.42, frequency: 349, level: 0.009, decay: 7.5 });
addPaper({ start: 9.22, length: 0.38, level: 0.0065, pan: 0.05 });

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
  const fade = index > frameCount - sampleRate ? (frameCount - index) / sampleRate : 1;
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
