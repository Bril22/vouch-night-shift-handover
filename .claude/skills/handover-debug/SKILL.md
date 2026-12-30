---
name: handover-debug
description: Find why a handover was wrong, from the structured logs. Use when an item is missing, wrongly open or closed, has the wrong priority or shows a rejected statement.
---

# Debug a bad handover

1. Get the `requestId` from the response, or filter logs by `hotelId` and `morningDate`.
2. Follow the request through its log events in order: `input.collected`, `night.read`, `statement.rejected`, `item.decided`. They are explained in `README.md`.
3. Find the first step that is wrong:

| Symptom | Look at |
|---|---|
| Entry missing | `input.collected`: was it after 07:00, or in a night that could not be dated? |
| Wrong topic or meaning | `history` of the item in the response: how that entry was read |
| Original text shown instead of a summary | `statement.rejected`: the reason |
| Two items that should be one, or the reverse | `item.decided`: `itemId` and `refs` |
| Wrong state or priority | `item.decided`: `openedOn` and `priorityReason` |

4. Reproduce it with a failing test at that step. Then fix the cause, not the symptom.
5. If two fixes fail, stop and check the assumption behind them.
