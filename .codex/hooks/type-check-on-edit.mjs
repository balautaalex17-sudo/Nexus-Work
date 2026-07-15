import { execSync } from "node:child_process";

const PROJECT_ROOT = "c:/Users/cycla/Documents/Bussines/projects/nexus-work";

let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => (input += chunk));
process.stdin.on("end", () => {
  let payload = {};
  try {
    payload = JSON.parse(input || "{}");
  } catch {
    process.exit(0);
  }

  const filePath =
    payload?.tool_input?.file_path || payload?.tool_response?.filePath || "";

  if (!/\.tsx?$/i.test(filePath)) {
    process.exit(0);
  }

  try {
    execSync("npx tsc --noEmit", {
      cwd: PROJECT_ROOT,
      stdio: "inherit",
      timeout: 120000,
    });
    console.log("[type-check] passed");
  } catch {
    console.log(
      "[type-check] FAILED — run `npx tsc --noEmit` in nexus-work for full errors"
    );
  }
  process.exit(0);
});
