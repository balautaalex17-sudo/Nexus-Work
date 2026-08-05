import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 15;
const channels = 2;
const frameCount = Math.round(sampleRate * duration);
const left = new Float64Array(frameCount);
const right = new Float64Array(frameCount);

let randomState = 0x534f554e;
const random = () => {
  randomState ^= randomState << 13;
  randomState ^= randomState >>> 17;
  randomState ^= randomState << 5;
  return (randomState >>> 0) / 0xffffffff;
};

const panGains = (pan) => [
  Math.sqrt((1 - pan) / 2),
  Math.sqrt((1 + pan) / 2),
];

const addTone = ({
  start,
  length,
  frequency,
  endFrequency = frequency,
  level,
  decay = 0,
  pan = 0,
}) => {
  const first = Math.max(0, Math.round(start * sampleRate));
  const count = Math.min(Math.round(length * sampleRate), frameCount - first);
  const [leftGain, rightGain] = panGains(pan);
  let phase = 0;

  for (let index = 0; index < count; index++) {
    const time = index / sampleRate;
    const ratio = count <= 1 ? 1 : index / (count - 1);
    phase +=
      (2 *
        Math.PI *
        (frequency + (endFrequency - frequency) * ratio)) /
      sampleRate;
    const attack = Math.min(1, time / 0.008);
    const release = Math.min(1, (length - time) / 0.035);
    const envelope =
      attack *
      Math.max(0, release) *
      (decay > 0 ? Math.exp(-decay * time) : 1);
    const value = Math.sin(phase) * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addPaper = ({ start, length, level, pan = 0, brightness = 0.1 }) => {
  const first = Math.max(0, Math.round(start * sampleRate));
  const count = Math.min(Math.round(length * sampleRate), frameCount - first);
  const [leftGain, rightGain] = panGains(pan);
  let smoothed = 0;

  for (let index = 0; index < count; index++) {
    const ratio = count <= 1 ? 1 : index / (count - 1);
    const envelope = Math.sin(Math.PI * ratio) ** 1.8;
    const white = random() * 2 - 1;
    smoothed = smoothed * (1 - brightness) + white * brightness;
    const value = smoothed * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addClick = (start, level = 0.055, pan = 0) => {
  addTone({
    start,
    length: 0.1,
    frequency: 690,
    endFrequency: 460,
    level,
    decay: 38,
    pan,
  });
  addPaper({ start, length: 0.075, level: level * 0.58, pan });
};

const addConfirmation = (start, level = 0.052) => {
  addClick(start, level, -0.05);
  addTone({
    start: start + 0.045,
    length: 0.32,
    frequency: 315,
    endFrequency: 472,
    level: level * 0.35,
    decay: 8,
    pan: 0.08,
  });
};

const addCompression = (start) => {
  addPaper({ start, length: 0.48, level: 0.043, brightness: 0.07 });
  addTone({
    start,
    length: 0.44,
    frequency: 220,
    endFrequency: 132,
    level: 0.024,
    decay: 3.2,
  });
  addClick(start + 0.42, 0.06, 0.04);
};

// A nearly inaudible room tone prevents dead digital silence without masking speech.
for (const [frequency, level, pan] of [
  [76, 0.0016, -0.18],
  [113, 0.0011, 0.16],
  [171, 0.0007, 0],
]) {
  addTone({
    start: 0,
    length: duration,
    frequency,
    endFrequency: frequency * 1.004,
    level,
    pan,
  });
}

addConfirmation(0.08, 0.038);
addTone({
  start: 0.58,
  length: 0.25,
  frequency: 242,
  endFrequency: 268,
  level: 0.012,
  decay: 7,
});
addPaper({ start: 3.52, length: 0.38, level: 0.028, pan: -0.16 });
addPaper({ start: 3.7, length: 0.38, level: 0.026, pan: 0.16 });
addClick(6.52, 0.044, -0.05);
addCompression(7.22);
addClick(7.9, 0.052, 0.06);
addClick(8.82, 0.04, -0.12);
addConfirmation(9.02, 0.062);
addPaper({ start: 11.03, length: 0.34, level: 0.022, pan: 0.02 });
addClick(12.22, 0.028, 0);
addPaper({ start: 13.52, length: 0.42, level: 0.026, pan: 0 });
addConfirmation(13.73, 0.033);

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

let peak = 0;
for (let index = 0; index < frameCount; index++) {
  peak = Math.max(peak, Math.abs(left[index]), Math.abs(right[index]));
}
const gain = peak > 0 ? 0.54 / peak : 1;

let offset = 44;
for (let index = 0; index < frameCount; index++) {
  const fadeIn = Math.min(1, index / (sampleRate * 0.05));
  const fadeOut = Math.min(1, (frameCount - index) / (sampleRate * 0.2));
  const edgeFade = Math.max(0, Math.min(fadeIn, fadeOut));
  const leftSample = Math.max(-1, Math.min(1, left[index] * gain * edgeFade));
  const rightSample = Math.max(-1, Math.min(1, right[index] * gain * edgeFade));
  output.writeInt16LE(Math.round(leftSample * 32767), offset);
  output.writeInt16LE(Math.round(rightSample * 32767), offset + 2);
  offset += 4;
}

const outputPath = resolve("public/audio/connected-speech-sound-design.wav");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, output);
console.log(`Created ${outputPath}`);
