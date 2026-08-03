import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 9.7;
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
    const progress = count > 1 ? index / (count - 1) : 0;
    const frequencyAtSample = frequency + (endFrequency - frequency) * progress;
    phase += (2 * Math.PI * frequencyAtSample) / sampleRate;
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
  let seed = Math.round(start * 100_000) + 17;
  let filtered = 0;

  for (let index = 0; index < count; index++) {
    seed = (seed * 1_664_525 + 1_013_904_223) >>> 0;
    const white = (seed / 0xffffffff) * 2 - 1;
    filtered = filtered * 0.72 + white * 0.28;
    const time = index / sampleRate;
    const attack = Math.min(1, time / 0.004);
    const envelope = attack * Math.exp(-decay * time);
    const value = filtered * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addPlacement = (start, pan) => {
  addNoise({ start, length: 0.12, level: 0.08, decay: 28, pan });
  addTone({ start, length: 0.16, frequency: 170, level: 0.11, decay: 22, pan });
  addTone({ start: start + 0.012, length: 0.1, frequency: 760, level: 0.035, decay: 30, pan });
};

const addMechanicalSlide = (start, length, pan) => {
  addNoise({ start, length, level: 0.045, decay: 2.8, pan });
  addTone({ start, length, frequency: 150, endFrequency: 230, level: 0.035, decay: 2.4, pan });
};

const addLock = (start) => {
  addNoise({ start, length: 0.08, level: 0.11, decay: 36, pan: 0 });
  addTone({ start, length: 0.24, frequency: 145, level: 0.16, decay: 18, pan: -0.05 });
  addTone({ start: start + 0.018, length: 0.18, frequency: 610, level: 0.055, decay: 20, pan: 0.05 });
};

// Barely audible workshop room tone. It supports the space without becoming music.
for (let index = 0; index < frameCount; index++) {
  const time = index / sampleRate;
  const fadeIn = Math.min(1, time / 0.3);
  const fadeOut = Math.min(1, (duration - time) / 0.35);
  const envelope = Math.max(0, Math.min(fadeIn, fadeOut));
  const room =
    Math.sin(2 * Math.PI * 76 * time) * 0.0016 +
    Math.sin(2 * Math.PI * 114 * time) * 0.0008;
  left[index] += room * envelope;
  right[index] += room * envelope;
}

// Three controlled module placements during the hook.
addPlacement(0.08, -0.42);
addPlacement(0.25, -0.08);
addPlacement(0.52, 0.3);

// Scanner and the logically caused rejection.
addTone({ start: 1.26, length: 0.54, frequency: 520, endFrequency: 980, level: 0.045, decay: 1.5, pan: 0.08 });
addTone({ start: 1.82, length: 0.12, frequency: 980, endFrequency: 440, level: 0.05, decay: 18, pan: 0.08 });
addNoise({ start: 2.06, length: 0.11, level: 0.095, decay: 30, pan: 0.2 });
addTone({ start: 2.07, length: 0.25, frequency: 118, level: 0.12, decay: 17, pan: 0.16 });

// Unlock AM, return it to the rack, then slide AGREE into the main verb position.
addTone({ start: 3.18, length: 0.16, frequency: 410, endFrequency: 620, level: 0.055, decay: 16, pan: -0.2 });
addMechanicalSlide(3.34, 0.54, -0.22);
addMechanicalSlide(4.04, 0.62, 0.05);

// The strongest moment: physical lock, current through the rail, restrained confirmation.
addLock(6.2);
addTone({ start: 6.31, length: 0.52, frequency: 392, level: 0.045, decay: 5.8, pan: -0.08 });
addTone({ start: 6.36, length: 0.48, frequency: 587, level: 0.034, decay: 5.8, pan: 0.08 });
addTone({ start: 6.4, length: 0.44, frequency: 784, level: 0.022, decay: 6.2, pan: 0 });

// Soft brand settle, not a second climax.
addTone({ start: 8.12, length: 0.46, frequency: 246, endFrequency: 294, level: 0.024, decay: 6, pan: 0 });
addTone({ start: 8.18, length: 0.4, frequency: 493, level: 0.016, decay: 6.5, pan: 0 });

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

const outputPath = resolve("public/audio/i-am-agree-sound-design.wav");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, output);
console.log(`Created ${outputPath}`);
