---
name: handover-review
description: Review gate before a change is handed to the owner. Use when a change is finished, or when asked to review the diff.
---

# Review

1. Review the full diff, including untracked files (`git status --short`).
2. Get a second review from a fresh subagent. Give it the diff and the risks below, not your conclusions.
3. Fix real findings. For each one you leave, give the reason in one line.
4. Run `handover-qa` again if code changed.

## What to look for

- A statement that can reach the page without passing the grounding checks.
- An entry that can disappear without a warning.
- A thread closed by the wrong entry, or by an assumption.
- Input order, server timezone or the 07:00 boundary changing the result.
- A failure that looks like a quiet night.
- Sample rooms, names or phrases in the prompt or the code.
- Guest text in logs, secrets in code or output, HTML rendered from a source.
- An API field the page expects that the API does not send.
- Comments that repeat the code, functions without a test.
