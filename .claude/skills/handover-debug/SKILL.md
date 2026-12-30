---
name: handover-debug
description: Find why a handover was wrong, from the structured logs. Use when an item is missing, wrongly open or closed, has the wrong priority or shows a rejected statement.
---

# Debug a bad handover

1. Get the `requestId` from the response, or filter logs by `hotelId` and `morningDate`.
2. Follow the request through its log events in order: input, interpretation, grounding, items.
3. Find the first step that is wrong:

| Symptom | Look at |
|---|---|
| Entry missing | Input: was it after 07:00, or in a night that could not be dated? |
| Wrong topic or meaning | Interpretation: the fact for that source ID |
| Original text shown instead of a summary | Grounding: the rejection reason |
| Two items that should be one, or the reverse | Items: thread key and refs |
| Wrong state or priority | Items: the reason codes |

4. Reproduce it with a failing test at that step. Then fix the cause, not the symptom.
5. If two fixes fail, stop and check the assumption behind them.
