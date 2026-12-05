#!/usr/bin/env node
import { promises as fs } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const errors = [];
const assert = (cond, msg) => {
  if (!cond) errors.push(msg);
};

async function readJson(rel) {
  const full = path.join(root, rel);
  const raw = await fs.readFile(full, "utf8");
  return JSON.parse(raw);
}

const mkt = await readJson(".claude-plugin/marketplace.json");
assert(mkt.name === "operate-center", "marketplace.name must be operate-center");
assert(Array.isArray(mkt.plugins) && mkt.plugins.length === 1, "marketplace.plugins must contain 1 entry");

const entry = mkt.plugins[0];
const pluginDir = path.resolve(root, entry.source);
const pj = JSON.parse(await fs.readFile(path.join(pluginDir, ".claude-plugin", "plugin.json"), "utf8"));
assert(pj.name === entry.name, "plugin.json name must match marketplace entry name");
assert(pj.version === entry.version, "plugin.json version must match marketplace entry version");

const mcp = JSON.parse(await fs.readFile(path.join(pluginDir, ".mcp.json"), "utf8"));
assert(mcp.mcpServers?.["operate-center"]?.command === "npx", ".mcp.json must configure operate-center via npx");
assert(
  mcp.mcpServers?.["operate-center"]?.env?.OPERATE_API_KEY === "${OPERATE_API_KEY}",
  ".mcp.json must reference ${OPERATE_API_KEY} instead of a hardcoded secret"
);

const hooks = JSON.parse(await fs.readFile(path.join(pluginDir, "hooks", "hooks.json"), "utf8"));
assert(Array.isArray(hooks.hooks?.PreToolUse) && hooks.hooks.PreToolUse.length > 0, "hooks.json must register PreToolUse");

// Verify skill and commands frontmatter
const skillMd = await fs.readFile(path.join(pluginDir, "skills", "operate-center", "SKILL.md"), "utf8");
assert(skillMd.startsWith("---\n") && skillMd.includes("name: operate-center"), "SKILL.md must have valid frontmatter");

for (const cmd of ["operate-onboard.md", "operate-demo.md", "operate-suggest-gigs.md", "operate-start-freelancing.md"]) {
  const txt = await fs.readFile(path.join(pluginDir, "commands", cmd), "utf8");
  assert(txt.startsWith("---\n") && txt.includes("description:"), `commands/${cmd} missing frontmatter description`);
}

// Execute approval-gate.mjs against gated & read-only tools
const gatePath = path.join(pluginDir, "hooks", "approval-gate.mjs");
const askOut = JSON.parse(
  execFileSync("node", [gatePath], {
    input: JSON.stringify({
      tool_name: "mcp__operate-center__operate_start_freelancing",
      tool_input: { create_gigs: true },
    }),
    encoding: "utf8",
  })
);
assert(
  askOut.hookSpecificOutput?.permissionDecision === "ask",
  `Expected ask decision for operate_start_freelancing, got ${JSON.stringify(askOut)}`
);

const allowOut = JSON.parse(
  execFileSync("node", [gatePath], {
    input: JSON.stringify({
      tool_name: "mcp__operate-center__operate_demo",
      tool_input: {},
    }),
    encoding: "utf8",
  })
);
assert(
  allowOut.hookSpecificOutput?.permissionDecision === "allow",
  `Expected allow decision for operate_demo, got ${JSON.stringify(allowOut)}`
);

if (errors.length > 0) {
  console.error("Claude Code plugin validation FAILED:\n- " + errors.join("\n- "));
  process.exit(1);
}
console.log("Claude Code plugin validation PASSED (marketplace.json, plugin.json, .mcp.json, hooks, skill, 4 commands, approval-gate).");
