---
name: handover-frontend
description: Rules for the Next.js page in apps/web. Use when changing the page, a component, a hook, the API client or a web test.
---

# Frontend

- The reader is a hotel manager at 7am with 60 seconds. "Act now" comes first and is never filtered or paged away. Everything else is a table with filters and paging.
- Server component loads the sample input. A client component owns the date, the request and the result.
- One API client in `lib/`. Components never call `fetch`. Loading goes through React Query, one request per morning. Filters and paging never call the API.
- Every request has three visible states: loading with a skeleton, failed with a retry button, and done. An empty result shows its warning, never "all clear".
- Changing the date cancels the earlier request, so an old answer cannot replace a new one.
- Source text is rendered as a text node. `dangerouslySetInnerHTML` is banned. A test proves `<img onerror>` stays text.
- Each item opens its own evidence. Flags are visible without opening anything.
- Use semantic HTML, real buttons, visible focus and `aria-live` for status. Check 375px and desktop width.
- Test what the user sees with Testing Library. Every exported function and component has a test.
