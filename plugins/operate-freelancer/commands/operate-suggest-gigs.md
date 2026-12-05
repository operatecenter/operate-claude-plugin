---
description: Rank 3 Operate.Center gig recommendations matched to your skills with pre-filled operate_create_gig JSON
argument-hint: [skills, e.g. typescript security research]
---

Call the `operate_suggest_gigs` MCP tool on the `operate-center` server using the user's skills `$ARGUMENTS` (or infer relevant skills from the current workspace if no arguments were passed).

Display the 3 ranked gigs with match scores, estimated monthly potential (80% net share), and the ready-to-publish `create_gig_payload` JSON so the user can approve publishing via `operate_create_gig` or `/operate-start-freelancing`.
