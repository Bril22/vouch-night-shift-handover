# Plan

Status: approved by Bril before building. Work started 30 Dec 2026, 10:39 (Jakarta). The tables for state, priority and the expected result are as first approved. The text about reading, linking and the page was updated during the build.

## Idea

**The model reads. Code decides.** Claude turns each messy log entry into a small, checked fact. Everything a manager acts on (what is still open, what comes first, what is contradictory) is decided by plain, tested code.

```
request → validate → split into entries → drop entries after 07:00
        → Claude reads each night → check every fact against its source
        → link facts into threads → state, priority, flags → response + logs
```

## Steps

1. **Validate.** DTO classes. Bad input returns `400`. An empty feed returns a warning without calling Claude.
2. **Split.** Each event is one entry. The free text is split by its night headings and bullets into verbatim excerpts, each with an ID such as `log-2026-05-28-03`.
3. **Place in time.** A shift is named by the morning it ends on. Entries after 07:00 on the chosen morning are dropped. File order is ignored.
4. **Read.** Claude Opus 5.6 gets one night at a time, nights in parallel. For each entry it returns: an English summary, the subject it is about (such as aircon), an exact quote, the names it used, a topic from a fixed list, the rooms involved, any date phrase, gaps from a fixed list, and the next step the entry asks for. For free text it also says whether the entry opens, continues, resolves or only assumes a fix. For events, the `status` field decides that, unless the text says the opposite. When an open event holds both a clear fix and a problem, the open status belongs to the problem. Such a fix can close the same broken thing in that room, but never a leak, a deposit, a passport or a locked safe.
5. **Check.** The quote must exist in the source. Every number, room and name in the summary must exist there too. If a check fails, the page shows the original text and a warning.
6. **Link.** Facts with the same topic, room and subject form one matter with its own dates, state and item. A blocked toilet and a missing remote in one room are two matters. A closing entry closes the matter whose subject fits best, and nothing if two fit equally. Passports for 204 and for 207, 210, 211 join once an entry names all four. An entry with no room is never linked by guesswork.
7. **Decide** state, priority and flags with the rules below.

Reading each night separately means an old night gives the same facts whichever morning is chosen, and can be cached.

## State

| State              | Rule                                                           |
| ------------------ | -------------------------------------------------------------- |
| `new_tonight`      | Opened, or opened and closed, in the shift ending this morning |
| `still_open`       | Opened in an earlier shift, no clear resolution                |
| `newly_resolved`   | Opened earlier, resolved in this shift                         |
| `resolved_earlier` | Was open across nights, resolved before this shift             |

"I assume it is fixed" stays open. So does an entry marked resolved whose text says otherwise, and a finish that cannot be matched to one matter. Both are flagged. Text aimed at the tool becomes its own item and cannot change another. Routine entries closed on an earlier night (a smooth check-in) are not items, but are listed in an extra `omitted` field, so nothing vanishes silently.

## Priority

| Priority  | Rule                                                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `act`     | Open, and either on the critical list (immigration reporting, water leak, security, belongings the guest cannot reach) or due this morning |
| `pending` | Any other open item                                                                                                                        |
| `fyi`     | Resolved, or information only                                                                                                              |

## Flags

Written by code from templates, so they read the same every time: missing room or guest, no evidence or approval, assumed fix, date with two readings, date already passed with no outcome, reporting deadline passed, reopened after being marked settled, status field disagrees with the text, a note that says something is finished but not clearly this, check-in while an earlier guest matter in that room is still open and no checkout is logged, text aimed at the tool.

## Expected result on the sample

| Item                                                    | 29 May                               | 30 May                                   |
| ------------------------------------------------------- | ------------------------------------ | ---------------------------------------- |
| Passports not submitted (204; 207, 210, 211)            | act, still open                      | act, still open, 48 hours passed         |
| 208 safe locked, passport inside                        | act, still open, flight 28 or 29 May | act, still open, date passed, no outcome |
| 309 deposit                                             | pending, still open                  | act, still open, checkout 30 or 31 May   |
| 205 looks empty, system says in-house                   | pending, still open                  | act, still open, checkout due today      |
| 112 aircon                                              | pending, still open                  | act, still open, repair due today        |
| 220 deposit refund and invoice                          | act, new                             | pending, still open                      |
| 301 guest unwell                                        | act, new                             | pending, still open                      |
| 312 no-show charge disputed                             | pending, new, reopened               | pending, still open                      |
| 309 name mismatch                                       | pending, still open                  | pending, still open                      |
| 210 late check-in, room already in use                  | pending, still open                  | pending, still open                      |
| Breakfast complaint, no room or guest                   | pending, new                         | pending, still open                      |
| Wifi complaint, fix assumed                             | pending, still open                  | pending, still open                      |
| Coffee machine                                          | pending, still open                  | pending, still open                      |
| Leak near 215                                           | fyi, newly resolved                  | fyi, resolved earlier                    |
| 226 basin, SGD 500 proposed                             | not yet logged                       | pending, new, no photos, no approval     |
| 214 note with instructions                              | not yet logged                       | pending, new, not followed               |
| 230 deposit waived; 117 parcel; 108 check-in; 305 noise | not yet logged                       | fyi, new                                 |

## Judgment calls, approved with the plan

1. **312 on 29 May is `new_tonight`, flagged as reopened.** It was marked settled on 28 May, then disputed that night. The other reading is `still_open`.
2. **Due this morning means `act`.** This is what moves 205, 112 and the 309 deposit up on 30 May.
3. **An unwell guest is `act` on the first morning, then `pending`.** The log says "for awareness", but a quick check costs little.

## API and page

- `POST /handover` as in the brief. Extra fields: `flags`, `action`, `history` on items, plus `omitted` and `requestId`.
- `GET /health` answers 503 when the model credentials are missing. The contract is at `/doc`.
- The page picks a morning, sends the sample input to the same endpoint, and shows four tabs: Act now, Pending, FYI and Not shown. It opens on Act now, which is never filtered. Pending and FYI are tables with search, status buttons and paging. Each item opens its original source text in a modal. Loading, failure and retry are visible.

## Stack

pnpm workspace. API: NestJS 12, class-validator, Zod for the model's output, Swagger, Helmet, Vitest. Page: Next.js 16, React, React Query, Testing Library, Vitest. Two Vercel projects.

## Risks

- **Translation.** Code can check numbers and names, not the meaning of a translated sentence. The original text is always one click away.
- **Cost.** The endpoint is public and each uncached call costs money. Input size and request rate are limited in code; the real cap is a spend limit on the API key.
- **Privacy.** Guest names in the logs are sent to the Claude API. Opus 5.6 requires 30-day data retention.
- **Repeatability.** The model's wording may vary. State, priority and flags come from code, but still depend on the topic the model picks. Repeated requests are compared in QA.

## Skipped on purpose

Login, database, editing or closing items, multiple hotels in the page, a second model that reviews the first.

## Build order, one commit each

1. Workspace and test setup
2. Validation and time rules
3. Splitting the free text
4. Claude reader and grounding checks
5. Threads, state, priority, flags
6. Endpoint, errors, logs
7. Page
8. Real run on both mornings, fixes, `DECISIONS.md`
