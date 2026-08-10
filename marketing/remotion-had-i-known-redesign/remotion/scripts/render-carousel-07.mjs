import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const projectDirectory = resolve(scriptDirectory, "..");
const outputDirectory = resolve(
  projectDirectory,
  "renders",
  "advanced-english-carousel-07",
);

const slides = [
  ["NexasAdvancedEnglishCarousel07Cover", "slide-01-cover.png"],
  ["NexasAdvancedEnglishCarousel07Question1", "slide-02-question-1.png"],
  ["NexasAdvancedEnglishCarousel07Question2", "slide-03-question-2.png"],
  ["NexasAdvancedEnglishCarousel07Question3", "slide-04-question-3.png"],
  ["NexasAdvancedEnglishCarousel07Answers", "slide-05-answers.png"],
  ["NexasAdvancedEnglishCarousel07Score", "slide-06-score.png"],
];

mkdirSync(outputDirectory, { recursive: true });

const remotionCli = resolve(
  projectDirectory,
  "node_modules",
  "@remotion",
  "cli",
  "remotion-cli.js",
);

for (const [composition, filename] of slides) {
  const result = spawnSync(
    process.execPath,
    [
      remotionCli,
      "still",
      "src/index.ts",
      composition,
      resolve(outputDirectory, filename),
      "--image-format=png",
      "--concurrency=1",
      "--delay-render-timeout=120000",
    ],
    {
      cwd: projectDirectory,
      stdio: "inherit",
    },
  );

  if (result.error) {
    console.error(result.error);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log(`Rendered ${slides.length} carousel slides to ${outputDirectory}`);
