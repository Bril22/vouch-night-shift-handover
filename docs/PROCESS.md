# How it was built

30 December 2026, Jakarta time. Times come from the commit history and the AI session log.

| Part                                | From – to     | Elapsed    | Working    | Waiting    |
| ----------------------------------- | ------------- | ---------- | ---------- | ---------- |
| First complete version              | 10:39 – 14:21 | 3 h 42 min | 1 h 50 min | 1 h 52 min |
| Clearer page layout, document check | 14:21 – 14:46 | 25 min     | 17 min     | 8 min      |
| Total                               | 10:39 – 14:46 | 4 h 7 min  | 2 h 7 min  | 2 h        |

Waiting is time when no work was running: answers to questions, plan approval, feedback and a break. Deployment is not included yet.

## Step by step

| Time          | Step                                                                                                                                   | Result                                            |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 10:39 – 10:40 | Read the brief and the sample data. Checked hosting options and model prices                                                           | Four decisions to make                            |
| 10:40 – 11:02 | _Waiting for answers_                                                                                                                  |                                                   |
| 11:02 – 11:07 | Grouped the events by shift. Wrote the project skills, the plan and 21 test scenarios before any code                                  | `e7b7382`                                         |
| 11:07 – 11:31 | _Waiting for approval of the plan_                                                                                                     |                                                   |
| 11:31 – 11:37 | Workspace, request validation, placing events in shifts                                                                                | `90ac082` `d3a5c18`                               |
| 11:37 – 11:50 | Splitting the free text, checking statements against sources, reading with Claude, linking nights, state and priority, the endpoint    | `7d5034b` `a42dfc2` `e897e84` `c15361d` `02df080` |
| 11:50 – 12:04 | The page, clearer errors, no guest text in the logs                                                                                    | `bffbfe8` `31b84ad` `8647909`                     |
| 12:04 – 12:18 | First independent review, started at 12:00: 12 problems, fixed with tests                                                              | `2ed639e`                                         |
| 12:18 – 12:26 | API contract, health check, security headers, filters, paging, skeletons, cached requests                                              | `6eb1802` `11fe2a8` `6c80e6f`                     |
| 12:26 – 12:46 | Second independent review: 5 incomplete fixes and 8 new problems. Linking redesigned                                                   | `22879dc` `a867196` `98314e8` `182c1ab`           |
| 12:46 – 12:55 | Local Vercel build, started and tested on this machine                                                                                 | `edccf2a` `170f3b0` `bbcd367`                     |
| 12:55 – 13:53 | _Break_                                                                                                                                |                                                   |
| 13:53 – 14:02 | Chose the model provider and set up the API key                                                                                        |                                                   |
| 14:02 – 14:21 | First real runs, fixes, third independent review with 6 findings, repeat runs, unseen input, page checks with screenshots, this report | `6fd07c9` `5c3fd0a` `7c612b0` `a7d24ef` `c7c8ede` |
| 14:21 – 14:29 | _First look by the owner, waiting for feedback_                                                                                        |                                                   |
| 14:29 – 14:36 | New page layout: tabs, original notes in a modal, a date dropdown. Page checks rewritten                                               |                                                   |
| 14:36 – 14:39 | _Waiting_                                                                                                                              |                                                   |
| 14:39 – 14:46 | Every document checked against the brief. Fourth independent review with 10 findings, fixed. Page checks and screenshots repeated      | `30f0c93` `d5c828e`                               |

## Tools

| Tool                              | Used for                                                                         | What it caught or proved                                                            |
| --------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Claude Code (Opus 5.6)            | Plan, code, tests and documents, in small commits                                | See the timeline                                                                    |
| Project skills (`.claude/skills`) | The same rules for every change: grounding, backend, page, QA, review, debugging | No change without a test                                                            |
| Independent reviewer sessions     | A separate session that did not write the code tries to break it                 | 36 problems in four rounds, such as a fixed TV remote closing an overflowing toilet |
| Claude API (Opus 5.6)             | Reads and translates the notes in the product itself                             | Both mornings match the expected table                                              |
| Vitest, Testing Library           | 366 tests. They never call the model                                             | Every rule for state, priority and flags                                            |
| Playwright with Chrome            | 10 checks of the page, with screenshots in [qa](../qa/README.md)                 | Loading, evidence, retry, HTML as text, phone width                                 |
| Swagger                           | The contract at `/doc`, compared with a real response in a test                  | The contract cannot drift from the code                                             |
| Vercel CLI, local build only      | Building and starting the deployment bundle before deploying                     | Two imports that failed to compile, and a docs page without its files               |
| Official documentation            | Vercel with NestJS, Claude API models, limits and prices                         | Deployment shape and model settings                                                 |

NestJS, Next.js, React Query, Zod, class-validator, Helmet and pnpm are the main libraries.
