---
name: handover-qa
description: Evidence-based check of the handover against the sample data and failure cases. Use before saying a change works, before deploying, and after a deploy.
---

# QA

Compiling is not working. Paste the command and its output for every claim.

1. `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
2. Start the API and page. Request the mornings of 29 and 30 May 2026 with the real sample files.
3. Walk through `docs/SCENARIOS.md` line by line. Tick only what you saw.
4. Send the same request twice. States, priorities, refs and actions must match.
5. Send the failure cases: malformed JSON, `2026-02-30`, a timestamp without an offset, `events` as a string, an empty feed, a failing model.
6. Run `pnpm --filter qa e2e` after a web build, and look at the new screenshots in `qa/screenshots`. After a prompt change, save new real answers in `qa/responses` first.
7. After a deploy, repeat 2 to 5 against the public URL with `curl`.

Report what passed, what failed and what was not checked.
