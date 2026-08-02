import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 10;
const channels = 2;
const frameCount = Math.round(sampleRate * duration);
const left = new Float64Array(frameCount);
const right = new Float64Array(frameCount);

const panGains = (pan) => [Math.sqrt((1 - pan) / 2), Math.sqrt((1 + pan) / 2)];

const addTone = ({ start, length, frequency, level, decay = 5, pan = 0, attack = 0.012 }) => {
  const first = Math.round(start * sampleRate);
  const count = Math.min(Math.round(length * sampleRate), frameCount - first);
  const [leftGain, rightGain] = panGains(pan);

  for (let index = 0; index < count; index++) {
    const time = index / sampleRate;
    const fadeIn = Math.min(1, time / attack);
    const fadeOut = Math.min(1, (length - time) / 0.18);
    const envelope = fadeIn * Math.max(0, fadeOut) * Math.exp(-decay * time);
    const fundamental = Math.sin(2 * Math.PI * frequency * time);
    const overtone = Math.sin(2 * Math.PI * frequency * 2 * time + 0.3) * 0.16;
    const value = (fundamental + overtone) * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addPad = ({ start, length, frequencies, level }) => {
  for (const [index, frequency] of frequencies.entries()) {
    const first = Math.round(start * sampleRate);
    const count = Math.min(Math.round(length * sampleRate), frameCount - first);
    const [leftGain, rightGain] = panGains(index % 2 === 0 ? -0.18 : 0.18);

    for (let sample = 0; sample < count; sample++) {
      const time = sample / sampleRate;
      const attack = Math.min(1, time / 0.7);
      const release = Math.min(1, (length - time) / 0.9);
      const envelope = Math.max(0, attack * release);
      const drift = Math.sin(2 * Math.PI * 0.08 * time + index) * 0.006;
      const value = Math.sin(2 * Math.PI * frequency * (1 + drift) * time + index * 0.4) * envelope * level;
      left[first + sample] += value * leftGain;
      right[first + sample] += value * rightGain;
    }
  }
};

const addPaperTap = (start, pan = 0, level = 0.026) => {
  addTone({ start, length: 0.11, frequency: 690, level, decay: 34, pan });
  addTone({ start: start + 0.012, length: 0.16, frequency: 345, level: level * 0.52, decay: 25, pan });
};

// A warm, low editorial bed supports the motion without creating a metronomic pulse.
addPad({ start: 0, length: 5.8, frequencies: [82.41, 123.47, 164.81], level: 0.009 });
addPad({ start: 5.72, length: 4.28, frequencies: [98, 146.83, 196], level: 0.011 });

// Each sound marks a semantic change in the visual story.
addPaperTap(0.08, -0.12, 0.023);
addTone({ start: 1.4, length: 0.62, frequency: 164.81, level: 0.032, decay: 4.8, pan: -0.12 });
addTone({ start: 1.43, length: 0.7, frequency: 123.47, level: 0.026, decay: 4.4, pan: 0.12 });
addPaperTap(2.8, 0, 0.032);
addTone({ start: 4.02, length: 0.58, frequency: 293.66, level: 0.026, decay: 5.2, pan: -0.16 });
addTone({ start: 4.24, length: 0.58, frequency: 369.99, level: 0.024, decay: 5.2, pan: 0.16 });
addTone({ start: 4.48, length: 0.62, frequency: 440, level: 0.021, decay: 5.2, pan: 0 });
addTone({ start: 5.8, length: 1.0, frequency: 196, level: 0.035, decay: 3.4, pan: -0.12 });
addTone({ start: 5.84, length: 0.94, frequency: 293.66, level: 0.026, decay: 3.7, pan: 0.12 });
addPaperTap(6.25, -0.2, 0.024);
addPaperTap(6.72, 0.2, 0.024);
addPaperTap(7.18, 0, 0.024);
addTone({ start: 8.2, length: 1.7, frequency: 196, level: 0.038, decay: 2.2, pan: -0.12, attack: 0.04 });
addTone({ start: 8.24, length: 1.64, frequency: 293.66, level: 0.03, decay: 2.4, pan: 0.12, attack: 0.04 });
addTone({ start: 8.3, length: 1.58, frequency: 392, level: 0.021, decay: 2.6, pan: 0, attack: 0.04 });

let peak = 0;
for (let index = 0; index < frameCount; index++) {
  peak = Math.max(peak, Math.abs(left[index]), Math.abs(right[index]));
}

const gain = peak > 0 ? 0.64 / peak : 1;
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
  const fadeStart = frameCount - Math.round(sampleRate * 0.35);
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
