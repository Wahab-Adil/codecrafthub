# CodeCraftHub 🎓

**CodeCraftHub** is a personalized learning platform for developers. This repository contains
both halves of the final project:

| Part | What it is | Where it lives |
|------|------------|----------------|
| **Part 1** | A REST API with full **CRUD** over `/api/courses`, storing data in a JSON file (no database), with CORS, validation, a status enum, consistent JSON responses and error handling. | `server.js`, `src/`, `data/courses.json` |
| **Part 2** | A single-file **admin dashboard** (HTML + CSS + JavaScript) that talks to the API and performs every CRUD operation from the browser. | `public/index.html` |

Technology: **Node.js + Express 5** for the backend, zero-build vanilla JS for the frontend.
No database, no bundler, no framework on the client — just one HTML file.

---

## Table of contents

1. [Prerequisites](#1-prerequisites)
2. [Install & run](#2-install--run)
3. [The dashboard (Part 2)](#3-the-dashboard-part-2)
4. [API reference](#4-api-reference)
5. [curl walkthrough (Part 1)](#5-curl-walkthrough-part-1)
6. [Data model & validation rules](#6-data-model--validation-rules)
7. [Project structure](#7-project-structure)
8. [Testing](#8-testing)
9. [The GenAI prompt used for the dashboard](#9-the-genai-prompt-used-for-the-dashboard)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. Prerequisites

You need three things installed:

| Tool | Minimum version | Check with |
|------|-----------------|------------|
| Node.js | 18 (20+ recommended) | `node -v` |
| npm | 9 | `npm -v` |
| curl | any recent version | `curl --version` |

Optional: `git` if you want to version and publish the project.

If `node -v` prints nothing, install Node from <https://nodejs.org> (LTS build), then reopen
your terminal.

---

## 2. Install & run

```bash
# 1. get the code
git clone https://github.com/Wahab-Adil/codecrafthub.git
cd codecrafthub

# 2. install dependencies (express + cors)
npm install

# 3. start the server
npm start
```

You should see:

```
--------------------------------------------------
  CodeCraftHub API is running
  http://localhost:5000
  Dashboard: http://localhost:5000/
  Data file: /path/to/codecrafthub/data/courses.json
--------------------------------------------------
```

Open <http://localhost:5000> in a browser — the dashboard loads and lists the seeded courses.
The API itself lives under <http://localhost:5000/api/courses>.

**Useful commands**

| Command | What it does |
|---------|--------------|
| `npm start` | Run the API on port 5000 |
| `npm run dev` | Same, with auto-restart on file changes (`node --watch`) |
| `npm test` | Run the 16 automated API tests (Node's built-in test runner) |
| `npm run test:api` | Run the curl-based end-to-end suite against a running server |
| `PORT=8080 npm start` | Run on a different port |

**Environment variables** (all optional)

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `5000` | HTTP port |
| `HOST` | `0.0.0.0` | Bind address |
| `DATA_FILE` | `data/courses.json` | Path to the JSON "database" |
| `CORS_ORIGINS` | `*` | Comma-separated allowlist, e.g. `http://localhost:3000,https://my-app.example` |

---

## 3. The dashboard (Part 2)

`public/index.html` is the whole frontend: markup, styles and logic in a single file, exactly
as produced in the Bolt.new / Bolt.diy step of the lab.

**How to open it**

- **Served by Express (recommended):** run `npm start` and visit <http://localhost:5000/>.
  The dashboard automatically calls the API on the same origin.
- **Opened straight from disk:** double-click `public/index.html`. Because a `file://` page has
  no origin to reuse, the dashboard falls back to `http://localhost:5000` for the API.
- **Any other backend URL:** append `?api=http://localhost:8080` to the page URL.

**What it can do**

- 📊 Live stat cards (total / in progress / completed / not started + completion rate)
- 🔎 Instant search across name, description and instructor
- 🏷️ Status filter and sortable columns (course, instructor, status, target date)
- ➕ **Create** a course in a modal form with client-side validation
- ✏️ **Update** a course (pre-filled form, `PUT /api/courses/:id`)
- 🗑️ **Delete** a course with a confirmation prompt
- ✅ Toast notifications, an API connection indicator, loading skeletons, empty states,
  and a friendly "backend offline" message
- 📱 Responsive layout, keyboard accessible (Esc closes the modal, focus lands on the name field)

Every write goes through the real API — refresh the page and the data is still there, because
it lives in `data/courses.json`.

---

## 4. API reference

Base URL: `http://localhost:5000`

### Response envelope

Every response — success **and** error — uses the same shape, so the dashboard can parse results
predictably.

```jsonc
// success
{ "success": true, "count": 3, "data": [ /* ... */ ] }

// error
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid course payload.",
    "details": ["status must be one of: Not Started, In Progress, Completed."]
  }
}
```

### Endpoints

| Method | Path | Description | Success |
|--------|------|-------------|---------|
| `GET` | `/api/courses` | List all courses. Query: `status`, `search`, `sort`, `order` | `200` |
| `GET` | `/api/courses/:id` | Read one course | `200` / `404` |
| `POST` | `/api/courses` | Create a course | `201` + `Location` |
| `PUT` | `/api/courses/:id` | Replace a course (fields omitted are reset) | `200` / `400` / `404` |
| `PATCH` | `/api/courses/:id` | Partially update a course | `200` / `400` / `404` |
| `DELETE` | `/api/courses/:id` | Delete a course | `200` / `404` |
| `GET` | `/api/stats` | Aggregate stats (optional extension) | `200` |
| `GET` | `/health` | Liveness probe | `200` |
| `GET` | `/api` | Endpoint catalogue | `200` |

### Status / error codes

| Status | `error.code` | When |
|--------|--------------|------|
| `400` | `VALIDATION_ERROR` | Missing name, bad status, bad date, unknown field |
| `400` | `INVALID_JSON` | Body is not valid JSON |
| `404` | `COURSE_NOT_FOUND` | No course with that id |
| `404` | `NOT_FOUND` | Unknown route |
| `413` | `PAYLOAD_TOO_LARGE` | Body over 100 kB |
| `500` | `INTERNAL_ERROR` | Unexpected server failure |

### Example course object

```json
{
  "id": "crs_5e6f7g8h",
  "name": "Node.js and Express Fundamentals",
  "description": "Build REST APIs with Express, middleware, routing and JSON file storage.",
  "instructor": "Grace Hopper",
  "target_date": "2026-02-10",
  "status": "In Progress",
  "createdAt": "2025-11-18T11:40:00.000Z",
  "updatedAt": "2025-12-01T08:25:00.000Z"
}
```

---

## 5. curl walkthrough (Part 1)

Start the server first (`npm start`), then run these in a second terminal.

**Health check**

```bash
curl -i http://localhost:5000/health
```

**Create a course → 201 Created**

```bash
curl -i -X POST http://localhost:5000/api/courses \
  -H "Content-Type: application/json" \
  -d '{
        "name": "Advanced React Patterns",
        "description": "Composition, render props, hooks and performance.",
        "instructor": "Dan Abramov",
        "target_date": "2026-04-20",
        "status": "Not Started"
      }'
```

Copy the `id` from the response (e.g. `crs_9b4c7354ee`).

**Read the whole list**

```bash
curl -s http://localhost:5000/api/courses | python3 -m json.tool
```

**Read one course**

```bash
curl -i http://localhost:5000/api/courses/crs_9b4c7354ee
```

**Update it → 200 OK**

```bash
curl -i -X PUT http://localhost:5000/api/courses/crs_9b4c7354ee \
  -H "Content-Type: application/json" \
  -d '{
        "name": "Advanced React Patterns",
        "description": "Updated description.",
        "instructor": "Dan Abramov",
        "target_date": "2026-05-01",
        "status": "In Progress"
      }'
```

Partial update:

```bash
curl -i -X PATCH http://localhost:5000/api/courses/crs_9b4c7354ee \
  -H "Content-Type: application/json" \
  -d '{"status": "Completed"}'
```

**Validation failure → 400 Bad Request**

```bash
curl -i -X POST http://localhost:5000/api/courses \
  -H "Content-Type: application/json" \
  -d '{"name": "", "status": "Archived"}'
```

**Delete it → 200 OK**

```bash
curl -i -X DELETE http://localhost:5000/api/courses/crs_9b4c7354ee
```

**Filter, search, sort**

```bash
curl -s "http://localhost:5000/api/courses?status=In%20Progress"
curl -s "http://localhost:5000/api/courses?search=express"
curl -s "http://localhost:5000/api/courses?sort=name&order=asc"
curl -s "http://localhost:5000/api/stats"
```

**CORS preflight (what the browser dashboard sends)**

```bash
curl -i -X OPTIONS http://localhost:5000/api/courses \
  -H "Origin: http://localhost:3000" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type"
# expect: HTTP/1.1 204 No Content
#         Access-Control-Allow-Origin: *
#         Access-Control-Allow-Methods: GET,POST,PUT,PATCH,DELETE,OPTIONS
```

Or run all of the above automatically:

```bash
npm run test:api
```

---

## 6. Data model & validation rules

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `id` | string | server-generated | `crs_` + 10 hex chars, immutable |
| `name` | string | ✅ on create | trimmed, 1–120 chars |
| `description` | string | – | ≤ 2000 chars, defaults to `""` |
| `instructor` | string | – | ≤ 120 chars, defaults to `""` |
| `target_date` | string \| null | – | `YYYY-MM-DD`, must be a real date |
| `status` | string | – | **enum**: `Not Started` \| `In Progress` \| `Completed` (default `Not Started`) |
| `createdAt` / `updatedAt` | ISO-8601 string | server-generated | `createdAt` never changes |

Unknown fields are rejected with a `400` so typos like `targte_date` are caught early instead of
being silently ignored.

---

## 7. Project structure

```
codecrafthub/
├── server.js                 # entry point: boots Express, handles shutdown
├── package.json
├── data/
│   └── courses.json          # the "database" — an array of courses
├── public/
│   └── index.html            # Part 2: the single-file CRUD dashboard
├── src/
│   ├── app.js                # Express app factory: CORS, JSON parsing, routes, 404/500
│   ├── config.js             # port, data path, CORS origins, statuses, limits
│   ├── store.js              # JSON file store (atomic writes, serialised mutations)
│   ├── courses.routes.js     # /api/courses CRUD router
│   ├── stats.js              # /api/stats aggregation
│   ├── validate.js           # payload validation
│   └── responses.js          # success() / error() envelope helpers
├── scripts/
│   └── test-api.sh           # curl-based end-to-end test suite
└── tests/
    └── api.test.js           # 16 automated tests (node:test)
```

Design notes:

- `app.js` is separated from `server.js` so tests can import the app without binding a port.
- `store.js` serialises writes through a promise queue and writes to a temp file before
  `rename()`, so two simultaneous requests can't corrupt `courses.json`.
- Configuration is read from environment variables only in `src/config.js`, so nothing else
  needs to know where the data lives.

---

## 8. Testing

```bash
npm test          # 16 automated tests, no server needed
npm start &       # then:
npm run test:api  # 11 curl checks against the live server
```

The automated suite covers: health, list (empty), create (`201` + `Location`), read one, read 404,
`PUT` (preserves `createdAt`), `PATCH`, delete then 404, validation failures, malformed JSON,
query filters, stats, CORS headers, CORS preflight, unknown routes and on-disk persistence.

---

## 9. The GenAI prompt used for the dashboard

This is the optimized prompt to paste into **Bolt.new** or **Bolt.diy** to regenerate the Part 2
dashboard. Change `API_BASE` to match your backend URL before generating.

```text
Build a single-page admin dashboard for "CodeCraftHub", a personalized learning platform.
Output ONE self-contained index.html file containing all HTML, CSS and JavaScript (no build
step, no frameworks, no external CDN dependencies).

BACKEND (already running locally):
  Base URL:      http://localhost:5000
  List:          GET    /api/courses
  Read one:      GET    /api/courses/:id
  Create:        POST   /api/courses
  Update:        PUT    /api/courses/:id
  Delete:        DELETE /api/courses/:id
  Body fields:   name (required string), description (string), instructor (string),
                 target_date ("YYYY-MM-DD"), status (one of "Not Started",
                 "In Progress", "Completed")
  Success shape: { "success": true, "count": n, "data": ... }
  Error shape:   { "success": false, "error": { "code": "...", "message": "...",
                   "details": ["..."] } }
  CORS is enabled for all origins. Send "Content-Type: application/json".

REQUIREMENTS:
1. Dark, modern, professional UI (deep navy background, indigo/violet accents, card panels,
   rounded corners, subtle shadows). Fully responsive and keyboard accessible.
2. Header with the CodeCraftHub wordmark and a live API status dot (green = connected,
   red = offline) showing the base URL.
3. Four stat cards above the table: Total courses, In Progress, Completed (with completion
   percentage), Not Started.
4. Toolbar: instant search box (name/description/instructor), status filter dropdown,
   Refresh button, and a primary "+ New course" button.
5. Courses table with sortable columns (Course, Instructor, Status, Target date, Actions).
   Show the status as a colour-coded pill, the id in monospace under the name, an
   "overdue" tag when target_date is in the past and the course is not Completed, and
   Edit / Delete buttons on each row.
6. Create and Edit use one modal dialog form with the five fields above, a required-name
   validation message, Cancel, and a submit button that shows a loading state while saving.
7. Delete asks for confirmation before calling DELETE.
8. Toast notifications for every success and every error; surface the API's
   error.message (and details) instead of a generic message.
9. Loading skeleton while fetching, a friendly empty state, and a clear
   "backend offline" panel with a Retry button when fetch fails.
10. Resolve the API base URL in this order: a ?api=<url> query parameter, then
    window.location.origin if the page is served over http/https, then
    http://localhost:5000 for file:// usage.
11. Re-render the list from the API after every create/update/delete.
12. Use clear, commented, vanilla JavaScript (async/await + fetch). No jQuery, no bundler.
```

---

## 10. Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| `EADDRINUSE: address already in use :::5000` | Another process holds port 5000 | `PORT=5001 npm start`, or `lsof -ti:5000 \| xargs kill` |
| Dashboard says **"Cannot reach the API"** | Backend not running, or wrong URL | Start it with `npm start`; open the page via `http://localhost:5000/` or append `?api=http://localhost:5000` |
| Browser console: *blocked by CORS policy* | Backend started with a restrictive `CORS_ORIGINS` | Leave `CORS_ORIGINS` unset (defaults to `*`) or add your page's origin |
| `405` or `404` on POST from the dashboard | Wrong URL / prefix | Endpoints are `/api/courses` (not `/courses`) |
| `400 VALIDATION_ERROR` with `status` detail | Status not in the enum | Use exactly `Not Started`, `In Progress` or `Completed` (case-sensitive) |
| `400 VALIDATION_ERROR` with `target_date` detail | Not `YYYY-MM-DD` | Use e.g. `2026-04-20`, not `20/04/2026` |
| Courses disappear after restart | Data file overridden | Check `DATA_FILE`; default is `data/courses.json` |
| `data/courses.json` is empty/corrupt | Manual edit or interrupted write | Delete it and restart — the server recreates it as `[]` |
| `curl: command not found` | curl not installed | `sudo apt install curl` / `brew install curl` |

Need a clean slate? Stop the server, then `echo '[]' > data/courses.json` and restart.

---

## Optional extensions (implemented)

- ✅ `GET /api/stats` — totals by status, by instructor, overdue count, completion rate
- ✅ `GET /api/courses?search=` — case-insensitive search, plus `status`, `sort`, `order`
- ✅ `PATCH /api/courses/:id` — partial updates
- ✅ Automated tests, curl suite, and this README

## License

MIT
