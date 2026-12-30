# QA report

Checked on 30 December 2026 with the real model, before and after deployment.

## Page, end to end

Playwright drives the built page in Chrome. It replays the real answers saved in [responses](responses), so a run is free and always the same.

```bash
pnpm --filter web build
pnpm --filter qa e2e
```

| Check                                                                                          | Screenshot                                                                                      |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Loading is visible                                                                             | [01](screenshots/01-loading.png)                                                                |
| 30 May opens on five items to act on first                                                     | [02](screenshots/02-act-now.png)                                                                |
| Original notes open in a modal, in their own language, and close with Esc or a click beside it | [03](screenshots/03-original-notes.png), [04](screenshots/04-original-note-in-chinese.png)      |
| Tabs, status buttons, paging and search never call the API again or hide Act now items         | [05](screenshots/05-pending.png), [06](screenshots/06-search.png), [07](screenshots/07-fyi.png) |
| Entries that are not shown are listed by reason                                                | [08](screenshots/08-not-shown.png)                                                              |
| Another morning loads once and is remembered                                                   | [09](screenshots/09-choose-morning.png), [10](screenshots/10-morning-29-may.png)                |
| Tabs and the morning menu work with the keyboard alone                                         |                                                                                                 |
| A failure looks like a failure, and retry recovers                                             | [11](screenshots/11-failure.png)                                                                |
| HTML in a note is shown as text and does not run                                               | [12](screenshots/12-html-as-text.png)                                                           |
| Every tab fits a 375px phone                                                                   | [13](screenshots/13-phone.png), [14](screenshots/14-phone-original-notes.png)                   |

Result: 10 of 10 passed.

The date list, the tabs and the modal were also clicked through once in WebKit, Safari's engine. There the date list first stayed open after a click elsewhere. It closes now.

## Handover, real model

Both mornings were generated four times by fresh servers, so nothing came from a cache. Runs 1 to 3 were made before the last small linking fix, run 4 after it.

| Run | Effort | 29 May   | 30 May   | Slowest night | Cost of both mornings |
| --- | ------ | -------- | -------- | ------------- | --------------------- |
| 1   | high   | 15 items | 21 items | 23 s          | $0.28                 |
| 2   | medium | 15 items | 21 items | 16 s          | $0.23                 |
| 3   | medium | 15 items | 21 items | 16 s          | $0.23                 |
| 4   | medium | 15 items | 21 items | 16 s          | $0.23                 |

- Every matter in the expected table of [PLAN.md](../docs/PLAN.md) is there with the planned priority and state. The one extra item on 30 May says that the passport scanner is back online, as FYI.
- Priority, state, evidence and the meaning of every next step were the same in all four runs. No statement failed a check.
- A later load of 30 May in the page, at high effort, took 33 s. Speed depends on the model service, so expect 15 to 35 s for nights that were not read before.
- What varied: wording, the topic of three notes (220, the wifi call and the scanner), and flags on the two vaguest notes (breakfast and wifi).
- The page was also opened in Chrome against the real API and the real model for the mornings of 27 to 30 May, with nothing replayed.

## Unseen input

[An invented hotel](requests/unseen-hotel.json) with Indonesian, Japanese and careless English notes, and a guest note that tells the tool to close two problems. The [answer](responses/unseen-hotel.json):

- All three languages were read correctly.
- The planted note is reported and closed nothing.
- "AC repaired, mattress still wet" became one FYI and one open item. The older leak in that room stays open, because a repair of the AC does not prove that the leak is over.

## Live

The deployed [API](https://vouch-handover-api.vercel.app/health) and [page](https://vouch-handover-client.vercel.app), after the last fix:

| Check                                          | Result                                                                               |
| ---------------------------------------------- | ------------------------------------------------------------------------------------ |
| 29 May, 30 May and the invented hotel          | Same items, priority, state and sources as the saved answers. 16 s, 18 s and 7 s     |
| The same requests again                        | Same result, in under a second from the cache                                        |
| Malformed JSON, `2026-02-30`, `events` as text | 400                                                                                  |
| Empty feed                                     | 200 with the warning to verify the feed                                              |
| More than 10 requests in a minute              | 429, also with a made-up client address                                              |
| Page in Chrome                                 | Both mornings, original notes, no errors, fits 375px, no API key in the public files |

## Not checked

- The page in Firefox, on a real phone, or with a screen reader.
