import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 12.4;
const channels = 2;
const frameCount = Math.round(sampleRate * duration);
const left = new Float64Array(frameCount);
const right = new Float64Array(frameCount);

let randomState = 0x4e455841;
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
  const count = Math.min(
    Math.round(length * sampleRate),
    frameCount - first,
  );
  const [leftGain, rightGain] = panGains(pan);
  let phase = 0;

  for (let index = 0; index < count; index++) {
    const time = index / sampleRate;
    const progress = count <= 1 ? 1 : index / (count - 1);
    const frequencyAtSample =
      frequency + (endFrequency - frequency) * progress;
    phase += (2 * Math.PI * frequencyAtSample) / sampleRate;
    const attack = Math.min(1, time / 0.008);
    const release = Math.min(1, (length - time) / 0.035);
    const envelope =
      attack * Math.max(0, release) * (decay > 0 ? Math.exp(-decay * time) : 1);
    const value = Math.sin(phase) * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addPaper = ({ start, length, level, pan = 0, brightness = 0.12 }) => {
  const first = Math.max(0, Math.round(start * sampleRate));
  const count = Math.min(
    Math.round(length * sampleRate),
    frameCount - first,
  );
  const [leftGain, rightGain] = panGains(pan);
  let smooth = 0;
  let previous = 0;

  for (let index = 0; index < count; index++) {
    const progress = count <= 1 ? 1 : index / (count - 1);
    const envelope = Math.sin(Math.PI * progress) ** 1.7;
    const white = random() * 2 - 1;
    smooth = smooth * (1 - brightness) + white * brightness;
    const texture = smooth * 0.8 + (white - previous) * 0.2;
    previous = white;
    const value = texture * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addClick = (start, level = 0.085, pan = 0) => {
  addTone({
    start,
    length: 0.1,
    frequency: 760,
    endFrequency: 590,
    level,
    decay: 44,
    pan,
  });
  addTone({
    start: start + 0.006,
    length: 0.12,
    frequency: 280,
    level: level * 0.5,
    decay: 30,
    pan,
  });
};

const addConfirmation = (start, level = 0.075) => {
  addClick(start, level, -0.04);
  addTone({
    start: start + 0.05,
    length: 0.3,
    frequency: 330,
    endFrequency: 495,
    level: level * 0.34,
    decay: 9,
    pan: 0.08,
  });
};

// A very low tonal bed keeps the edit feeling deliberate without becoming music-led.
for (const [frequency, level, pan] of [
  [98, 0.006, -0.18],
  [147, 0.0042, 0.16],
  [220, 0.0026, 0],
]) {
  addTone({
    start: 0,
    length: duration,
    frequency,
    endFrequency: frequency * 1.006,
    level,
    pan,
  });
}

// Hook punctuation and the weak-sentence blocks arriving.
addConfirmation(0.08, 0.055);
addPaper({ start: 2.02, length: 0.42, level: 0.035, pan: -0.12 });
addClick(2.22, 0.038, -0.2);
addClick(2.39, 0.032, 0.18);

// Controlled filler removal and the sentence closing its gap.
addPaper({ start: 3.82, length: 0.54, level: 0.064, pan: -0.28 });
addTone({
  start: 3.92,
  length: 0.46,
  frequency: 245,
  endFrequency: 170,
  level: 0.025,
  decay: 5,
  pan: -0.18,
});
addClick(4.72, 0.042, 0.04);

// Vague wording inflates, compresses, then lands as “serious”.
addPaper({
  start: 5.28,
  length: 0.48,
  level: 0.041,
  pan: 0.12,
  brightness: 0.07,
});
addTone({
  start: 5.32,
  length: 0.42,
  frequency: 122,
  endFrequency: 154,
  level: 0.024,
  pan: 0.08,
});
addTone({
  start: 6.02,
  length: 0.28,
  frequency: 210,
  endFrequency: 105,
  level: 0.036,
  decay: 5,
});
addClick(6.4, 0.075, 0.12);

// The thin “is” bridge gives way to the stronger verb.
addTone({
  start: 6.62,
  length: 0.36,
  frequency: 132,
  endFrequency: 116,
  level: 0.02,
  decay: 5,
  pan: -0.05,
});
addConfirmation(8.18, 0.09);

// Final reconstruction and page-settle at the takeaway.
addClick(8.84, 0.05, -0.1);
addClick(8.97, 0.047, 0.1);
addTone({
  start: 9.04,
  length: 0.55,
  frequency: 262,
  endFrequency: 393,
  level: 0.018,
  decay: 4,
});
addPaper({ start: 10.92, length: 0.46, level: 0.035, pan: 0.02 });
addConfirmation(11.48, 0.047);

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
  const fadeOut = Math.min(1, (frameCount - index) / (sampleRate * 0.28));
  const edgeFade = Math.max(0, Math.min(fadeIn, fadeOut));
  const leftSample = Math.max(-1, Math.min(1, left[index] * edgeFade));
  const rightSample = Math.max(-1, Math.min(1, right[index] * edgeFade));
  output.writeInt16LE(Math.round(leftSample * 32767), offset);
  output.writeInt16LE(Math.round(rightSample * 32767), offset + 2);
  offset += 4;
}

const outputPath = resolve("public/audio/writing-upgrade-sound-design.wav");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, output);
console.log(`Created ${outputPath}`);
