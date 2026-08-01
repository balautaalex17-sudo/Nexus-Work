import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 9;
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
    const attack = Math.min(1, time / 0.006);
    const envelope = attack * Math.exp(-decay * time);
    const value = Math.sin(2 * Math.PI * frequency * time) * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addUiClick = (start, pan = 0, level = 0.035) => {
  addTone({ start, length: 0.08, frequency: 840, level, decay: 42, pan });
  addTone({ start, length: 0.07, frequency: 420, level: level * 0.42, decay: 36, pan });
};

const addSignal = (start, low, high, level = 0.02) => {
  addTone({ start, length: 0.38, frequency: low, level, decay: 9, pan: -0.08 });
  addTone({ start: start + 0.055, length: 0.34, frequency: high, level: level * 0.72, decay: 9, pan: 0.08 });
};

// Sparse UI punctuation only. The narration and product state carry the edit.
addSignal(0.05, 164, 246, 0.018);
addUiClick(3.4, 0.06, 0.042);
addTone({ start: 4.03, length: 0.38, frequency: 130, level: 0.065, decay: 13 });
addTone({ start: 4.05, length: 0.22, frequency: 560, level: 0.022, decay: 19 });
addSignal(6.02, 210, 315, 0.019);
addUiClick(8.5, -0.05, 0.041);
addSignal(8.58, 392, 587, 0.019);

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
  const fadeStart = frameCount - Math.round(sampleRate * 0.25);
  const fade = index > fadeStart ? (frameCount - index) / (frameCount - fadeStart) : 1;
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
