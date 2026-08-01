import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 15;
const channels = 2;
const frameCount = Math.round(sampleRate * duration);
const left = new Float64Array(frameCount);
const right = new Float64Array(frameCount);

const panGains = (pan) => [Math.sqrt((1 - pan) / 2), Math.sqrt((1 + pan) / 2)];

const addTone = ({
  start,
  length,
  frequency,
  level,
  decay = 18,
  pan = 0,
}) => {
  const first = Math.round(start * sampleRate);
  const count = Math.min(Math.round(length * sampleRate), frameCount - first);
  const [leftGain, rightGain] = panGains(pan);

  for (let index = 0; index < count; index++) {
    const time = index / sampleRate;
    const attack = Math.min(1, time / 0.006);
    const envelope = attack * Math.exp(-decay * time);
    const value = Math.sin(2 * Math.PI * frequency * time) * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addUiClick = (start, pan = 0, level = 0.038) => {
  addTone({ start, length: 0.09, frequency: 880, level, decay: 40, pan });
  addTone({
    start,
    length: 0.08,
    frequency: 440,
    level: level * 0.46,
    decay: 34,
    pan,
  });
};

const addSignal = (start, low, high, level = 0.026) => {
  addTone({ start, length: 0.42, frequency: low, level, decay: 8, pan: -0.08 });
  addTone({
    start: start + 0.06,
    length: 0.38,
    frequency: high,
    level: level * 0.78,
    decay: 8.5,
    pan: 0.08,
  });
};

// A quiet, restrained product bed. It adds momentum without sounding cinematic.
for (let second = 0; second < duration; second += 0.5) {
  addTone({
    start: second,
    length: 0.24,
    frequency: second % 2 === 0 ? 74 : 82,
    level: 0.0048,
    decay: 11,
  });
}

addSignal(0.04, 164, 246, 0.021);
addUiClick(2.02, -0.16, 0.025);
addUiClick(2.24, 0, 0.025);
addUiClick(2.46, 0.16, 0.025);
addUiClick(4.16, 0.08, 0.052);

addTone({ start: 4.94, length: 0.42, frequency: 132, level: 0.075, decay: 12 });
addTone({ start: 4.96, length: 0.25, frequency: 600, level: 0.026, decay: 17 });
addSignal(5.42, 220, 330, 0.025);

addUiClick(7.06, -0.15, 0.031);
addUiClick(7.96, -0.05, 0.031);
addUiClick(9.02, 0.05, 0.031);
addUiClick(10.15, 0.15, 0.031);
addSignal(10.56, 392, 523, 0.021);

addSignal(11.72, 196, 294, 0.025);
addUiClick(12.24, -0.16, 0.029);
addUiClick(12.64, 0, 0.029);
addUiClick(13.04, 0.16, 0.029);
addSignal(13.28, 392, 587, 0.025);
addSignal(14.22, 523, 784, 0.022);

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
