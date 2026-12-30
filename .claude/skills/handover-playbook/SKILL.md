---
name: handover-playbook
description: Standard workflow for any change in this repo. Use at the start of a feature, fix or refactor, before reading code or writing a plan.
---

# Playbook

1. **Analyze.** Read the request, `docs/BRIEF.md` and the code it touches. If the request and the code disagree, say so. If two designs are reasonable, ask with a recommendation.
2. **Reuse check.** Search for an existing function, type or component before adding one.
3. **Plan.** For a change to reconciliation, grounding, priority or the API contract, write the plan and get approval first.
4. **Build the smallest change.** Load `handover-backend`, `handover-frontend` or `handover-grounding` for the area.
5. **Test in the same change.** Every exported function has a unit test.
6. **Verify** with `handover-qa`, then **review** with `handover-review`.
7. **Commit** one finished step at a time with a message that says why. Never squash. Never push without the owner's explicit yes.
8. **Record** a new decision in `DECISIONS.md` and a new rule in `CLAUDE.md`, in the same commit.

A bug found on the way is reported, not fixed silently inside another change.
