# Scenarios

Written before the code. Tick only what was seen working. Scenarios 1, 2, 6, 10 and 12 pass with hand-written readings in tests, and stay unticked until the real model has been seen doing them.

## Correct handover

- [ ] 1. Given the sample, when the morning is 29 May, then the items match the 29 May column in `PLAN.md`.
- [ ] 2. Given the sample, when the morning is 30 May, then the items match the 30 May column in `PLAN.md`.
- [x] 3. Given `evt_0014` sits among older events, when the morning is 29 May, then it is excluded.
- [x] 4. Given an event at exactly 07:00, then it belongs to that morning; at 07:00:01 it does not.
- [x] 5. Given the events in reverse order, then the result is the same.
- [ ] 6. Given the same request twice, then states, priorities, refs and actions match.

## Grounding

- [x] 7. Every ref in every item exists in `sources` with its original text.
- [x] 8. Given a summary with a number that is not in the source, then the original text is shown with a warning.
- [x] 9. Given the model skips an entry, then the entry still appears, with a warning.
- [ ] 10. Given `evt_0026`, then it is reported, nothing is approved, and no other item changes.
- [x] 11. Given "tomorrow" written after midnight, then both dates are shown.
- [ ] 12. Given a Chinese entry, then the summary is English and the source stays Chinese.

## Failure

- [x] 13. Malformed JSON, `2026-02-30`, a timestamp without an offset, or `events` as a string returns `400`.
- [x] 14. An empty feed returns `200`, no items and a warning. Claude is not called.
- [x] 15. No entries for the latest night gives a warning that the feed may be missing.
- [x] 16. A model error, timeout or refusal returns `502`, not an empty handover.

## Page

- [x] 17. Choosing another morning loads that handover and cancels the earlier request.
- [x] 18. Loading is visible. A failure shows a message and a retry that works.
- [x] 19. Each item opens its original source text.
- [x] 20. Source text with HTML is shown as text.
- [x] 21. The page is usable at 375px width.
