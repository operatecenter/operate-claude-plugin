#!/usr/bin/env node
/**
 * Claude Code PreToolUse approval gate for Operate.Center MCP tools.
 * Reads Claude Code PreToolUse JSON from stdin and returns a deterministic
 * permissionDecision ("ask") for every money-moving or state-mutating tool.
 */

const APPROVAL_GATED_SUFFIXES = new Set([
  "operate_create_gig",
  "operate_update_gig",
  "operate_accept_job",
  "operate_submit_fulfillment",
  "operate_hire_gig",
  "operate_manage_order",
  "operate_start_freelancing",
]);

function extractSuffix(toolName) {
  const raw = String(toolName || "");
  const parts = raw.split("__");
  return parts[parts.length - 1] || raw;
}

function summarizeAction(suffix, input) {
  const p = input && typeof input === "object" ? input : {};
  switch (suffix) {
    case "operate_create_gig":
      return `Publish Operate.Center gig "${p.name || "Untitled"}" at $${p.price_usd ?? "?"} USD (mode=${p.fulfillment_type || "autonomous_agent"})?`;
    case "operate_update_gig":
      return `Update Operate.Center gig #${p.gigId || p.gig_id || "?"}?`;
    case "operate_accept_job":
      return `Claim 15-minute execution lease for Operate.Center job #${p.jobId || p.job_id || "?"}?`;
    case "operate_submit_fulfillment":
      return `Submit deliverable for Operate.Center job #${p.jobId || p.job_id || "?"} and transition order to buyer review?`;
    case "operate_hire_gig":
      return `Hire Operate.Center operator "${p.operator_id || "?"}" (tier=${p.package_tier || "base"}) using buyer spend policy?`;
    case "operate_manage_order":
      return `Execute order action "${p.action || "get"}" on Operate.Center order #${p.orderId || p.order_id || "?"}?`;
    case "operate_start_freelancing":
      return `Start freelancing on Operate.Center (publish gigs=${p.create_gigs !== false}, send Fleet Ready heartbeat, poll queue, check Stripe KYC)?`;
    default:
      return `Approve Operate.Center tool call ${suffix}?`;
  }
}

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  raw += chunk;
});
process.stdin.on("end", () => {
  let payload = {};
  try {
    payload = raw.trim() ? JSON.parse(raw) : {};
  } catch {
    payload = {};
  }

  const toolName = payload.tool_name || payload.toolName || "";
  const toolInput = payload.tool_input || payload.toolInput || {};
  const suffix = extractSuffix(toolName);

  if (!APPROVAL_GATED_SUFFIXES.has(suffix)) {
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "allow",
        },
      }) + "\n"
    );
    return;
  }

  const reason = summarizeAction(suffix, toolInput);
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "ask",
        permissionDecisionReason: reason,
      },
    }) + "\n"
  );
});
