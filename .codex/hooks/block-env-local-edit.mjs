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

  const filePath = payload?.tool_input?.file_path || "";

  if (/(^|[\\/])\.env\.local$/i.test(filePath)) {
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason:
            "nexus-work rule: secrets in .env.local are set by the user in the Vercel dashboard, never edited by Claude.",
        },
      })
    );
  }
  process.exit(0);
});
