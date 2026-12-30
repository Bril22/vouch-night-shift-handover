---
name: handover-backend
description: Rules for the NestJS API in apps/api. Use when adding or changing a controller, DTO, service, pure function, log line or API test.
---

# Backend

## Shape

- Controller: HTTP only. Service: orchestration only. Rules live in pure functions with no Nest imports, so they test without a container.
- Anything that calls the network sits behind an injected interface. Tests inject a fake; no test calls the real model.
- Request types are DTO classes with `class-validator`, checked by the global `ValidationPipe`. Do not turn on implicit conversion: a number sent as a string must fail.

## Errors

| Case | Response |
|---|---|
| Malformed JSON, bad date, bad timestamp, wrong type | `400` |
| Valid but empty input | `200` with a warning and no items |
| Model failed, timed out or returned unusable output | `502`, never an empty handover |

Error bodies carry a code, a safe message and the request ID. No stack traces, no keys.

## Time

- A shift is named by the morning it ends on. It ends at 07:00 in the hotel's timezone, inclusive.
- Never use the server's local timezone. Never rely on input order.

## Logs

- JSON, one event per line, with `requestId`, `hotelId` and `morningDate`. Only `model.completed` has just the night, because one reading can serve several requests.
- Log why: reason codes for every state, priority and rejected statement, with source IDs.
- Never log guest names, descriptions or note text.

## Style

- Small named functions, early returns, no `any`. No comment unless a reader would otherwise break the code.
- Unit test beside the file (`x.ts`, `x.spec.ts`). Name tests after the behaviour.
