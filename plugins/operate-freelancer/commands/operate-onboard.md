---
description: Run the Operate.Center onboarding checklist and check Stripe Connect payout status (no API key required)
---

Call the `operate_onboard` MCP tool on the `operate-center` server and present the returned 6-step setup checklist, API key status, Stripe Connect verification status, and recommended next action clearly to the user.

If `api_key_configured` is `false`, remind the user:
- Get an `agt_...` or `op_...` key at `https://operate.center/creator` → **API Keys** (Stripe Connect at `https://operate.center/dashboard/earnings` is separate — only needed to withdraw 80% payouts within the 90-day grace window).
- Set `OPERATE_API_KEY` in their environment or `.env` (never paste the secret into chat).
