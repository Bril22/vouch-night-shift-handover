# How it was built

The first complete version, up to 14:21, took just under 2 hours of focused work on 30 December 2026. The steps after that improved the page layout and the documents. The last one is the deployment. Times are in Jakarta time and come from the commit history and the AI session log.

## Step by step

| Time          | Step                                                                                                                                                | Result                                            |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 10:39 – 10:40 | Read the brief and the sample data. Checked hosting options and model prices                                                                        |                                                   |
| 11:02 – 11:07 | Grouped the events by shift. Wrote the project skills, the plan and 21 test scenarios before any code                                               | `e7b7382`                                         |
| 11:31 – 11:37 | Workspace, request validation, placing events in shifts                                                                                             | `90ac082` `d3a5c18`                               |
| 11:37 – 11:50 | Splitting the free text, checking statements against sources, reading with Claude, linking nights, state and priority, the endpoint                 | `7d5034b` `a42dfc2` `e897e84` `c15361d` `02df080` |
| 11:50 – 12:04 | The page, clearer errors, no guest text in the logs                                                                                                 | `bffbfe8` `31b84ad` `8647909`                     |
| 12:04 – 12:18 | Fixes with tests for the 12 problems of the first independent review                                                                                | `2ed639e`                                         |
| 12:18 – 12:26 | API contract, health check, security headers, filters, paging, skeletons, cached requests                                                           | `6eb1802` `11fe2a8` `6c80e6f`                     |
| 12:26 – 12:46 | Second independent review: 5 incomplete fixes and 8 new problems. Linking redesigned                                                                | `22879dc` `a867196` `98314e8` `182c1ab`           |
| 12:46 – 12:55 | Local Vercel build, started and tested on this machine                                                                                              | `edccf2a` `170f3b0` `bbcd367`                     |
| 13:53 – 14:02 | Set up the Claude API key                                                                                                                           |                                                   |
| 14:02 – 14:21 | First real runs, fixes, third independent review with 6 findings, repeat runs, unseen input, page checks with screenshots, this report              | `6fd07c9` `5c3fd0a` `7c612b0` `a7d24ef` `c7c8ede` |
| 14:29 – 14:36 | New page layout: tabs, original notes in a modal, a date dropdown. Page checks rewritten                                                            |                                                   |
| 14:39 – 14:46 | Every document checked against the brief. Fourth independent review with 10 findings, fixed. Page checks and screenshots repeated                   | `30f0c93` `d5c828e` `b8ab5bf`                     |
| 14:52 – 14:54 | All documents compared with each other and with the code                                                                                            | `c7ac533`                                         |
| 15:01 – 15:31 | Deployment. The API failed twice on Vercel only: a package it could not load, then a start that never finished. Both fixed with a test. Live checks | `6cf96b4` `9ca9609`                               |

## Tools

| Tool                              | Used for                                                                         | What it caught or proved                                                                                                  |
| --------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Claude Code (Opus 5.6)            | Plan, code, tests and documents, in small commits                                | See the timeline                                                                                                          |
| Project skills (`.claude/skills`) | The same rules for every change: grounding, backend, page, QA, review, debugging | No change without a test                                                                                                  |
| Independent reviewer sessions     | A separate session that did not write the code tries to break it                 | 36 problems in four rounds, such as a fixed TV remote closing an overflowing toilet                                       |
| Claude API (Opus 5.6)             | Reads and translates the notes in the product itself                             | Both mornings match the expected table                                                                                    |
| Vitest, Testing Library           | 370 tests. They never call the model                                             | Every rule for state, priority and flags                                                                                  |
| Playwright with Chrome            | 10 checks of the page, with screenshots in [qa](../qa/README.md)                 | Loading, evidence, retry, HTML as text, phone width                                                                       |
| Swagger                           | The contract at `/doc`, compared with a real response in a test                  | The contract cannot drift from the code                                                                                   |
| Vercel CLI                        | Building the bundle, running it in Vercel's local mode, reading the live logs    | Two imports that failed to compile, a docs page without its files, and two start-up failures that plain Node did not show |
| Official documentation            | Vercel with NestJS, Claude API models, limits and prices                         | Deployment shape and model settings                                                                                       |

The libraries are listed under Stack in [PLAN.md](PLAN.md).
