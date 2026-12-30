# Decisions

**Time.** 30 December 2026, from 10:39 (Jakarta). The first complete version was ready at 14:21, after 1 h 50 min of work and 1 h 52 min of waiting and breaks. Another 17 minutes, until 14:46, went into a clearer page layout and a check of these documents. That makes 2 h 7 min of work, without the deployment. Every step, with its commits and tools, is in [docs/PROCESS.md](docs/PROCESS.md).

**The idea.** The model reads, code decides. Claude turns each log entry into a small labelled fact with an exact quote. Plain, tested code checks that fact against its source, links nights, and decides state, priority and flags. The rules are in [docs/PLAN.md](docs/PLAN.md).

## Built

- `POST /handover` (NestJS): events and free text in, an action-first handover out, with the original text behind every item.
- A page (Next.js) with a tab for Act now, Pending, FYI and Not shown. It opens on Act now, which no filter can hide. Original notes open in a modal. Loading, failure and retry are visible.
- `GET /health` for monitoring, and the API contract at `/doc`. A test compares the contract with a real response.
- One JSON log line per step: which hotel, which night, which entries, which rule decided each item, and why a statement was rejected.
- Input checks, security headers, a 1 MB body limit, and 10 handovers a minute per client.

## Skipped on purpose

- **Database and login.** The caller sends the full history, so nothing needs storing yet. The endpoint is open so it can be tested with `curl`. A spend limit on the API key is the real cost cap.
- **Closing or editing items in the page.** The brief asks for a handover, not a task tool.
- **A second model that reviews the first.** It costs more and can be wrong in the same way. Code checks are repeatable.

## Reconciliation across nights

- A night is named after the morning it ends, 07:00 at the hotel included. File order is ignored and later entries are excluded.
- Entries are linked by topic, room and subject, such as the aircon in 112. Claude names the subject, and code only accepts it if the checked summary names it too.
- Every matter has its own dates and state. Submitting one passport cannot close the other three, and a new TV fault does not inherit the date of an old aircon fault.
- A closing entry closes the matter it fits best. If it fits none or several, the item stays open with a flag.
- "I assume it is fixed" does not close anything. Neither does a note about another guest, or a "resolved" status whose own text says otherwise.
- A settled matter that comes back is new tonight and flagged as reopened. The 312 no-show charge is the example.
- An entry without a room is never linked by guesswork.

## Grounding

- Every fact needs an exact quote from its entry. Every number, room and name in the summary and the next step must exist there too. If a check fails, the manager sees the original text and a warning.
- The model never picks state, priority or flag wording.
- Gaps are flagged, not filled: no evidence, no approval, unverified claim, missing room, a date with two readings, a passed deadline, a status that contradicts the text.
- Nothing disappears silently. Entries that are not shown are listed with a reason. A night read as empty gives a warning. A failed model call is a 502, never an empty handover.
- Log text is data. A note aimed at the tool (`evt_0026`) becomes its own item and cannot close, change or outrank another one.

**What code cannot check:** whether an English sentence means the same as the Chinese one. The original is one click away.

## Where AI helped

Claude Code wrote most of the code and tests from a plan approved before building. It helped most as a reviewer: separate sessions that had not written the code were asked to break it, four times. The first round found 12 problems. The second found that 5 of those fixes were incomplete and that they had added 8 new problems. The third checked a fix made after the first real run and found 6 more, three of which could hide an open problem. The fourth looked at the new page layout and found 10, such as a date list that stayed open in Safari. Each fix in behaviour got a test. The tools are listed in [docs/PROCESS.md](docs/PROCESS.md).

**One claim that was checked.** The first version assumed that one topic in one room is one problem.

- **Checked against:** two faults in room 501, a toilet overflowing at 01:00 and a TV remote missing at 02:00.
- **Command:** `pnpm --filter api exec vitest run src/handover/domain/items.spec.ts -t "two"`
- **Result:** it passes today. The same two faults on commit `8647909` gave one item that only said "The TV remote is missing". The toilet was hidden inside the notes.
- **Corrected in:** `2ed639e`, which named both in one item, and `98314e8`, which gave each problem its own history. The first fix matched problems on any shared word, so "Maintenance replaced the TV remote" could close "Toilet overflowing, maintenance not reached".

## Limits on unseen input

- Free text needs a night heading with a date. Text without one is shown with this morning and marked.
- Linking depends on the topic and subject Claude picks. Different words or topics for the same thing leave the item open, and the update shows as its own item. Two different faults of one toilet can be closed together by "toilet fixed".
- An invented name is caught when Claude lists it as a name, or when it stands inside a sentence. An unlisted single name at the start of a sentence is not.
- A note that Claude calls empty is listed as not shown, with its text. It becomes an item only if it has a number or a word such as ambulance, fire or leak.
- An event without a status, or one event ID used for two different entries, rejects the request with a clear 400.
- Instructions hidden in a note are isolated when the model marks them. If it misses one, the quote, number and room checks still apply.
- The cache and the rate limit live in memory, so each server instance has its own.
- Guest names are sent to the Claude API, which keeps Opus 5.6 requests for 30 days. If the model refuses a request, Anthropic may answer with another Claude model. The logs record which one.

## Hours 3 to 6

1. A test set of 20 to 30 messy nights from different hotels, scored on every prompt change.
2. Generate at 06:45 by schedule, and alert a person when it fails.
3. Store each night's reading, so history is read once and every hotel has an audit trail.
4. A "this is wrong" button for managers that feeds the test set.
5. Login and limits per hotel.

## One surprise

Rejecting correct sentences was a bigger problem than catching invented ones. The first check refused "The guest in Room 208 cannot open the safe", because the Chinese note has no word "Room". A list of allowed first words was not enough either. Now Claude lists the names it used and code checks those, along with every number. A check that is too strict pushes managers back to untranslated notes.

## Checked with the real model

Both mornings were generated four times by fresh servers. Every item in the table written before the code came out as planned, and priority, state, evidence and the meaning of the next steps were the same each time. The first real runs also showed four things that tests with hand-written readings had not:

- "Scanner back online" was shown as unfinished, because the entry it came from is unresolved. An open status now belongs to the unfinished part of an entry.
- A parcel kept for a guest was shown as a task.
- Sentences ran to 54 words. They are now about 30 at most.
- One run told the manager to photograph the cracked basin. Sensible, but nobody in the log asked for it. The next step may now only be what the log asks for.

Details, screenshots and a run on an invented hotel are in [qa/README.md](qa/README.md).

## Unfinished

- Not deployed yet. A local Vercel build found two imports that would have stopped the deployment and a docs page without its files. Both are fixed, and the built bundle was started and tested on this machine.
- A handover takes 15 to 35 seconds the first time a night is read. Hours 3 to 6 move that to a schedule.
