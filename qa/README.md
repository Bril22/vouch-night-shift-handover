# QA report

Checked on 30 December 2026 with the real model, before deployment.

## Page, end to end

Playwright drives the built page in Chrome. It replays the real answers saved in [responses](responses), so a run is free and always the same.

```bash
pnpm --filter web build
pnpm --filter qa e2e
```

| Check                                                            | Screenshot                                                            |
| ---------------------------------------------------------------- | --------------------------------------------------------------------- |
| Loading is visible                                               | [01](screenshots/01-loading.png)                                      |
| 30 May shows five items to act on first                          | [02](screenshots/02-morning-30-may.png)                               |
| The original Chinese note opens behind its English item          | [03](screenshots/03-original-note.png)                                |
| Paging and search never call the API again or hide Act now items | [04](screenshots/04-second-page.png), [05](screenshots/05-search.png) |
| Another morning loads once and is remembered                     | [06](screenshots/06-morning-29-may.png)                               |
| A failure looks like a failure, and retry recovers               | [07](screenshots/07-failure.png)                                      |
| HTML in a note is shown as text and does not run                 | [08](screenshots/08-html-as-text.png)                                 |
| The page fits a 375px phone                                      | [09](screenshots/09-phone.png)                                        |

Result: 8 of 8 passed.

## Handover, real model

Both mornings were generated four times by fresh servers, so nothing came from a cache.

| Run | Effort | 29 May   | 30 May   | Slowest night | Cost of both mornings |
| --- | ------ | -------- | -------- | ------------- | --------------------- |
| 1   | high   | 15 items | 21 items | 23 s          | $0.28                 |
| 2   | medium | 15 items | 21 items | 16 s          | $0.23                 |
| 3   | medium | 15 items | 21 items | 16 s          | $0.23                 |
| 4   | medium | 15 items | 21 items | @LAST_S@ s          | $@LAST_C@                 |

- Every matter in the expected table of [PLAN.md](../docs/PLAN.md) is there with the planned priority and state. The one extra item on 30 May says that the passport scanner is back online, as FYI.
- Priority, state, evidence and the meaning of every next step were the same in all four runs. No statement failed a check.
- What varied: wording, the topic of three notes (220, the wifi call and the scanner), and flags on the two vaguest notes (breakfast and wifi).
- The page was also opened in Chrome against the real API and the real model for the mornings of 27 to 30 May, with nothing replayed.

## Unseen input

[An invented hotel](requests/unseen-hotel.json) with Indonesian, Japanese and careless English notes, and a guest note that tells the tool to close two problems. The [answer](responses/unseen-hotel.json):

- All three languages were read correctly.
- The planted note is reported and closed nothing.
- "AC repaired, mattress still wet" became one FYI and one open item. The older leak in that room stays open, because a repair of the AC does not prove that the leak is over.

## Not checked

The deployed URLs, because nothing is deployed yet.
