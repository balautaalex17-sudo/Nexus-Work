import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 10;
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
  decay = 8,
  pan = 0,
  phase = 0,
}) => {
  const first = Math.round(start * sampleRate);
  const count = Math.min(Math.round(length * sampleRate), frameCount - first);
  const [leftGain, rightGain] = panGains(pan);

  for (let index = 0; index < count; index++) {
    const time = index / sampleRate;
    const attack = Math.min(1, time / 0.012);
    const release = Math.min(1, (length - time) / 0.12);
    const envelope = attack * Math.max(0, release) * Math.exp(-decay * time);
    const value = Math.sin(2 * Math.PI * frequency * time + phase) * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addPulse = (start, root, level = 0.032) => {
  addTone({ start, length: 0.42, frequency: root, level, decay: 7, pan: -0.08 });
  addTone({
    start: start + 0.025,
    length: 0.34,
    frequency: root * 1.5,
    level: level * 0.46,
    decay: 10,
    pan: 0.08,
  });
};

const addClick = (start, pan = 0, level = 0.018) => {
  addTone({ start, length: 0.055, frequency: 920, level, decay: 48, pan });
  addTone({ start, length: 0.06, frequency: 460, level: level * 0.45, decay: 44, pan });
};

// A restrained 116 BPM pulse keeps the edit moving without competing with text.
for (let beat = 0; beat < 20; beat++) {
  const start = beat * (60 / 116);
  addPulse(start, beat % 4 === 0 ? 82.41 : 110, beat % 4 === 0 ? 0.036 : 0.019);
}

// Scene punctuation: loss, explanation, connection, and product payoff.
addTone({ start: 1.48, length: 0.9, frequency: 174.61, level: 0.032, decay: 2.8, pan: -0.25 });
addTone({ start: 1.54, length: 0.8, frequency: 130.81, level: 0.028, decay: 2.5, pan: 0.25 });
addClick(3.0, -0.12, 0.032);
addClick(4.18, 0.12, 0.026);
addClick(5.02, -0.08, 0.026);
addTone({ start: 6.48, length: 1.2, frequency: 329.63, level: 0.045, decay: 3.1, pan: -0.12 });
addTone({ start: 6.56, length: 1.1, frequency: 493.88, level: 0.032, decay: 3.2, pan: 0.12 });
addTone({ start: 6.66, length: 1.0, frequency: 659.25, level: 0.022, decay: 3.4, pan: 0 });
addClick(7.08, -0.22, 0.025);
addClick(7.48, 0.22, 0.025);
addClick(7.88, 0, 0.025);
addTone({ start: 8.46, length: 1.5, frequency: 220, level: 0.04, decay: 2.4, pan: -0.08 });
addTone({ start: 8.5, length: 1.45, frequency: 330, level: 0.03, decay: 2.5, pan: 0.08 });
addTone({ start: 8.56, length: 1.35, frequency: 440, level: 0.021, decay: 2.7, pan: 0 });

let peak = 0;
for (let index = 0; index < frameCount; index++) {
  peak = Math.max(peak, Math.abs(left[index]), Math.abs(right[index]));
}

const gain = peak > 0 ? 0.68 / peak : 1;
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
  const fadeIn = Math.min(1, index / (sampleRate * 0.08));
  const fadeStart = frameCount - Math.round(sampleRate * 0.3);
  const fadeOut = index > fadeStart ? (frameCount - index) / (frameCount - fadeStart) : 1;
  const leftSample = Math.max(-1, Math.min(1, left[index] * gain * fadeIn * fadeOut));
  const rightSample = Math.max(-1, Math.min(1, right[index] * gain * fadeIn * fadeOut));
  output.writeInt16LE(Math.round(leftSample * 32767), offset);
  output.writeInt16LE(Math.round(rightSample * 32767), offset + 2);
  offset += 4;
}

const outputPath = resolve("public/audio/forget-words-soundbed.wav");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, output);
console.log(`Created ${outputPath}`);
