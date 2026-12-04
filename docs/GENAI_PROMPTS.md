# GenAI prompt log — CodeCraftHub final project

This file records the prompts used with generative AI to build CodeCraftHub. It exists so the
project documents *how* it was built with GenAI, matching the final-project emphasis on
"design, build and validate with GenAI while staying in control of system logic and quality".

Keep this file up to date as you iterate — graders and reviewers like to see the prompt → change
→ verification loop.

---

## Part 1 — Backend prompt (Node.js / Express)

```text
Create a Node.js + Express REST API called "CodeCraftHub" that manages course listings for a
personalized learning platform. Store data in a JSON file (no database).

Functional requirements
1. Full CRUD on /api/courses:
   - GET    /api/courses        list all
   - GET    /api/courses/:id    read one
   - POST   /api/courses        create  -> 201 with a Location header
   - PUT    /api/courses/:id    update  -> 200
   - DELETE /api/courses/:id    delete  -> 200
2. A course has: id (server generated, e.g. crs_a1b2c3d4e5), name (required, 1-120 chars),
   description (<= 2000 chars), instructor (<= 120 chars),
   target_date (YYYY-MM-DD or null), status, createdAt, updatedAt (ISO strings).
3. status is an enum limited to: "Not Started" | "In Progress" | "Completed".
   Default to "Not Started" when omitted.
4. Validate every input. On failure return 400 with a machine-readable error code and a list of
   human-readable detail messages. Reject unknown fields. Return 404 with COURSE_NOT_FOUND for
   unknown ids. Never return a stack trace to the client.
5. Use ONE consistent JSON envelope for every response:
     success -> { "success": true, "count": n, "data": ... }
     error   -> { "success": false, "error": { "code", "message", "details": [...] } }
6. Enable CORS so a browser dashboard served from any origin (including file://) can call the API.
   Allow GET, POST, PUT, PATCH, DELETE, OPTIONS and the Content-Type header.
7. Read the port, data-file path and CORS allowlist from environment variables with sensible
   defaults (5000, data/courses.json, *).
8. Structure the code so it is testable: an app factory separate from the server listener,
   a storage module that writes atomically (temp file + rename) and serialises concurrent
   writes, a validation module, and a response helper module.
9. Handle malformed JSON bodies with a 400 INVALID_JSON response.
10. Add a beginner-friendly README: overview, prerequisites, install/run steps, endpoint table,
    curl examples for every verb, and a troubleshooting table.

Optional extras: GET /api/stats, ?search= / ?status= / ?sort= query parameters, PATCH for partial
updates, and a curl-based smoke-test script.
```

## Part 2 — Dashboard prompt (Bolt.new / Bolt.diy)

The dashboard prompt is kept in the README under
[The GenAI prompt used for the dashboard](../README.md#9-the-genai-prompt-used-for-the-dashboard)
so the submission shows it next to the artifact it produced.

---

## Validation checklist used for both parts

| # | Check | How it was verified |
|---|-------|---------------------|
| 1 | Server starts on port 5000 | `npm start` → banner + `GET /health` 200 |
| 2 | Create returns 201 + id + timestamps | `npm test`, `scripts/test-api.sh` |
| 3 | List returns the envelope with `count` | `curl -s /api/courses` |
| 4 | Read one returns 200; unknown id returns 404 | automated tests |
| 5 | Update changes fields, preserves `id`/`createdAt` | automated tests |
| 6 | Delete removes the record, second delete returns 404 | automated tests |
| 7 | Validation rejects empty name, bad status, bad date, unknown fields | automated tests |
| 8 | Malformed JSON returns 400 `INVALID_JSON` | automated tests |
| 9 | CORS headers + preflight succeed | automated tests + curl |
| 10 | Data persists across restarts | inspect `data/courses.json` |
| 11 | Dashboard loads, creates, edits, searches, filters, deletes against the live API | DOM-level end-to-end check |
| 12 | Dashboard handles the backend being offline with a clear message | stop server, reload page |
