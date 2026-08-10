import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sampleRate = 48_000;
const duration = 41;
const channels = 2;
const sampleCount = Math.round(sampleRate * duration);
const left = new Float64Array(sampleCount);
const right = new Float64Array(sampleCount);

const panGains = (pan) => [Math.sqrt((1 - pan) / 2), Math.sqrt((1 + pan) / 2)];

const addTone = ({
  start,
  length,
  frequency,
  endFrequency = frequency,
  level,
  decay = 8,
  pan = 0,
}) => {
  const first = Math.max(0, Math.round(start * sampleRate));
  const count = Math.max(
    0,
    Math.min(Math.round(length * sampleRate), sampleCount - first),
  );
  const [leftGain, rightGain] = panGains(pan);
  let phase = 0;

  for (let index = 0; index < count; index++) {
    const time = index / sampleRate;
    const ratio = count > 1 ? index / (count - 1) : 0;
    phase +=
      (2 * Math.PI * (frequency + (endFrequency - frequency) * ratio)) /
      sampleRate;
    const attack = Math.min(1, time / 0.005);
    const envelope = attack * Math.exp(-decay * time);
    const value = Math.sin(phase) * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const addNoise = ({ start, length, level, decay = 9, pan = 0, seed = 1 }) => {
  const first = Math.max(0, Math.round(start * sampleRate));
  const count = Math.max(
    0,
    Math.min(Math.round(length * sampleRate), sampleCount - first),
  );
  const [leftGain, rightGain] = panGains(pan);
  let randomState = seed + Math.round(start * 100_000);
  let filtered = 0;

  for (let index = 0; index < count; index++) {
    randomState = (randomState * 1_664_525 + 1_013_904_223) >>> 0;
    const white = (randomState / 0xffffffff) * 2 - 1;
    filtered = filtered * 0.72 + white * 0.28;
    const time = index / sampleRate;
    const attack = Math.min(1, time / 0.004);
    const envelope = attack * Math.exp(-decay * time);
    const value = filtered * envelope * level;
    left[first + index] += value * leftGain;
    right[first + index] += value * rightGain;
  }
};

const paperMove = (start, pan = 0) => {
  addNoise({ start, length: 0.34, level: 0.028, decay: 7, pan, seed: 71 });
  addTone({
    start,
    length: 0.38,
    frequency: 138,
    endFrequency: 194,
    level: 0.013,
    decay: 6,
    pan,
  });
};

const cleanClick = (start, pan = 0) => {
  addNoise({ start, length: 0.045, level: 0.04, decay: 52, pan, seed: 113 });
  addTone({
    start,
    length: 0.18,
    frequency: 390,
    level: 0.022,
    decay: 18,
    pan,
  });
};

const softReset = (start) => {
  addNoise({ start, length: 0.42, level: 0.022, decay: 6, seed: 151 });
  addTone({
    start,
    length: 0.46,
    frequency: 268,
    endFrequency: 126,
    level: 0.026,
    decay: 5.8,
  });
};

const comparisonSnap = (start, pan) => {
  cleanClick(start, pan);
  addTone({
    start: start + 0.025,
    length: 0.36,
    frequency: 210,
    endFrequency: 310,
    level: 0.018,
    decay: 7,
    pan,
  });
};

let ambienceSeed = 20260810;
let ambienceLeft = 0;
let ambienceRight = 0;
for (let index = 0; index < sampleCount; index++) {
  const time = index / sampleRate;
  const fadeIn = Math.min(1, time / 0.22);
  const fadeOut = Math.min(1, (duration - time) / 0.28);
  const envelope = Math.max(0, Math.min(fadeIn, fadeOut));
  ambienceSeed = (ambienceSeed * 1_664_525 + 1_013_904_223) >>> 0;
  const white = (ambienceSeed / 0xffffffff) * 2 - 1;
  ambienceLeft = ambienceLeft * 0.997 + white * 0.003;
  ambienceRight = ambienceRight * 0.996 + white * 0.004;
  const roomTone =
    Math.sin(2 * Math.PI * 51 * time) * 0.0015 +
    Math.sin(2 * Math.PI * 77 * time) * 0.0007;
  left[index] += (roomTone + ambienceLeft * 0.012) * envelope;
  right[index] += (roomTone + ambienceRight * 0.012) * envelope;
}

paperMove(0.02, -0.08);
cleanClick(1.72, 0.1);
paperMove(3.6, -0.12);
cleanClick(4.38, 0.08);
paperMove(6.5, 0.14);
cleanClick(7.55, 0.2);
addTone({
  start: 10.42,
  length: 0.55,
  frequency: 238,
  endFrequency: 348,
  level: 0.022,
  decay: 6,
});
softReset(12.6);
paperMove(13.6, -0.12);
cleanClick(14.72, 0.12);
addTone({
  start: 18.18,
  length: 0.42,
  frequency: 174,
  endFrequency: 154,
  level: 0.015,
  decay: 6,
});
comparisonSnap(20.82, -0.2);
comparisonSnap(22.18, 0.2);
paperMove(26.4, 0);
cleanClick(30.94, -0.12);
comparisonSnap(33.2, 0);
addTone({
  start: 35.1,
  length: 0.72,
  frequency: 214,
  endFrequency: 284,
  level: 0.016,
  decay: 4.2,
});

let peak = 0;
for (let index = 0; index < sampleCount; index++) {
  peak = Math.max(peak, Math.abs(left[index]), Math.abs(right[index]));
}

const gain = peak > 0 ? 0.48 / peak : 1;
const bytesPerSample = 2;
const dataSize = sampleCount * channels * bytesPerSample;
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
for (let index = 0; index < sampleCount; index++) {
  output.writeInt16LE(
    Math.round(Math.max(-1, Math.min(1, left[index] * gain)) * 32767),
    offset,
  );
  output.writeInt16LE(
    Math.round(Math.max(-1, Math.min(1, right[index] * gain)) * 32767),
    offset + 2,
  );
  offset += 4;
}

const outputPath = resolve("public/audio/neednt-have-sound-design.wav");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, output);
console.log(`Created ${outputPath}`);
