# Night-shift handover

Turns a hotel's night logs into a short handover for the morning manager: what to act on, what is pending, what is just for information. Every item opens the original note behind it.

- [DECISIONS.md](DECISIONS.md): what was built, skipped and why
- [docs/PLAN.md](docs/PLAN.md): the rules for state, priority and flags
- [docs/SCENARIOS.md](docs/SCENARIOS.md): the test scenarios, written before the code
- [docs/PROCESS.md](docs/PROCESS.md): how it was built, step by step, and the tools used
- [qa/README.md](qa/README.md): what was checked, with screenshots
- [docs/BRIEF.md](docs/BRIEF.md): the task

## Run it

Needs Node 22, pnpm and a Claude API key.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env   # then add ANTHROPIC_API_KEY
pnpm dev                                 # page on :3000, API on :4000
```

`pnpm test`, `pnpm typecheck`, `pnpm lint` and `pnpm build` cover both apps. Tests never call the model. `pnpm --filter qa e2e` checks the built page in Chrome.

## Ask for a handover

This example needs `jq`.

```bash
jq -n --slurpfile feed data/events.json --rawfile prose data/night-logs.md \
  '{hotel: $feed[0].hotel, events: $feed[0].events, proseText: $prose, morningDate: "2026-05-30"}' |
  curl -s -X POST http://localhost:4000/handover -H 'content-type: application/json' -d @-
```

The full contract is at `/doc` on the running API, and as JSON at `/doc/openapi.json`. `GET /health` answers 503 when the API key is missing.

## Debug a bad handover

The API logs one JSON object per line with `requestId`, `hotelId` and `morningDate`. The response carries the same `requestId`. Only `model.completed` has just the night, because one reading can serve several requests.

| `event`              | Tells you                                                  |
| -------------------- | ---------------------------------------------------------- |
| `input.collected`    | which entries were used, and which were left out and why   |
| `night.read`         | how many facts each night gave, and how many were rejected |
| `model.completed`    | which model answered, how long it took, tokens used        |
| `statement.rejected` | which statement failed a check against its source, and why |
| `item.decided`       | state, priority and the rule behind them                   |
| `handover.generated` | the handover is complete, with the number of items         |
| `request.failed`     | status, code and reason                                    |
