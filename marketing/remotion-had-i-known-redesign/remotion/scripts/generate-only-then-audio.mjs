import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 293 / 30;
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
    const frequencyAtSample = frequency + (endFrequency - frequency) * ratio;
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
  let seed = Math.round(start * 100_000) + 29;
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

const addPlacement = (start, pan, weight = 1) => {
  addNoise({ start, length: 0.12, level: 0.07 * weight, decay: 28, pan });
  addTone({ start, length: 0.16, frequency: 165, level: 0.1 * weight, decay: 22, pan });
  addTone({ start: start + 0.012, length: 0.1, frequency: 720, level: 0.03 * weight, decay: 30, pan });
};

const addMechanicalSlide = (start, length, pan, direction = 1) => {
  addNoise({ start, length, level: 0.043, decay: 2.8, pan });
  addTone({
    start,
    length,
    frequency: direction > 0 ? 145 : 230,
    endFrequency: direction > 0 ? 235 : 150,
    level: 0.034,
    decay: 2.4,
    pan,
  });
};

const addLock = (start) => {
  addNoise({ start, length: 0.08, level: 0.105, decay: 36 });
  addTone({ start, length: 0.24, frequency: 142, level: 0.15, decay: 18, pan: -0.05 });
  addTone({ start: start + 0.018, length: 0.18, frequency: 590, level: 0.05, decay: 20, pan: 0.05 });
};

// Quiet mechanical room tone keeps the workshop tactile without becoming music.
for (let index = 0; index < frameCount; index++) {
  const time = index / sampleRate;
  const fadeIn = Math.min(1, time / 0.3);
  const fadeOut = Math.min(1, (duration - time) / 0.35);
  const envelope = Math.max(0, Math.min(fadeIn, fadeOut));
  const room = Math.sin(2 * Math.PI * 72 * time) * 0.0015 + Math.sin(2 * Math.PI * 108 * time) * 0.0007;
  left[index] += room * envelope;
  right[index] += room * envelope;
}

// The incorrect sentence assembles immediately.
addPlacement(0.08, -0.4, 0.12);
addPlacement(0.23, -0.06, 0.09);
addPlacement(0.46, 0.34, 0.12);

// Scanner sweep, then a restrained word-order rejection.
addTone({ start: 1.27, length: 0.72, frequency: 480, endFrequency: 940, level: 0.04, decay: 1.35, pan: 0.08 });
addTone({ start: 2.02, length: 0.13, frequency: 940, endFrequency: 390, level: 0.052, decay: 17, pan: 0.08 });
addNoise({ start: 2.18, length: 0.11, level: 0.086, decay: 30, pan: 0.18 });
addTone({ start: 2.19, length: 0.25, frequency: 116, level: 0.11, decay: 17, pan: 0.14 });

// The auxiliary slot opens; DID rises while the sentence makes room.
addTone({ start: 2.72, length: 0.22, frequency: 350, endFrequency: 520, level: 0.045, decay: 12, pan: -0.1 });
addMechanicalSlide(2.88, 1.02, -0.08, 1);
addMechanicalSlide(3.02, 0.84, 0.22, 1);

// UNDERSTOOD mechanically contracts into the base form UNDERSTAND.
addNoise({ start: 3.32, length: 0.58, level: 0.032, decay: 3.2, pan: 0.28 });
addTone({ start: 3.34, length: 0.56, frequency: 610, endFrequency: 440, level: 0.028, decay: 3.5, pan: 0.28 });

// Final grammatical lock and a subtle current through the rule blueprint.
addLock(4.15);
addTone({ start: 4.28, length: 0.56, frequency: 392, level: 0.04, decay: 5.6, pan: -0.08 });
addTone({ start: 4.34, length: 0.5, frequency: 587, level: 0.03, decay: 5.8, pan: 0.08 });
addTone({ start: 5.22, length: 0.42, frequency: 286, endFrequency: 350, level: 0.021, decay: 6.2, pan: -0.12 });

// Base-verb emphasis and a soft brand settle, each subordinate to the narration.
addTone({ start: 8.02, length: 0.3, frequency: 430, endFrequency: 570, level: 0.034, decay: 7, pan: 0.22 });
addTone({ start: 8.74, length: 0.48, frequency: 246, endFrequency: 294, level: 0.023, decay: 6, pan: 0 });
addTone({ start: 8.8, length: 0.42, frequency: 493, level: 0.015, decay: 6.5, pan: 0 });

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

const outputPath = resolve("public/audio/only-then-sound-design.wav");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, output);
console.log(`Created ${outputPath}`);
