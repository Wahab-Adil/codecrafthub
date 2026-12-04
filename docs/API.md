# CodeCraftHub API — quick reference

A one-page contract for the endpoints the dashboard depends on. For prose explanations,
curl walkthroughs and troubleshooting see the [README](../README.md).

**Base URL** `http://localhost:5000` (override with `PORT`)

**Envelope**

```jsonc
{ "success": true,  "count": 3, "data": [ /* ... */ ] }
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "…", "details": ["…"] } }
```

**Headers** Request: `Content-Type: application/json`. Response: `Access-Control-Allow-Origin: *`.

---

## `GET /api/courses`

Query parameters (all optional):

| Param | Values | Notes |
|-------|--------|-------|
| `status` | `Not Started` \| `In Progress` \| `Completed` | invalid value → `400 INVALID_STATUS` |
| `search` | any string | case-insensitive match on name, description, instructor |
| `sort` | `name` \| `target_date` \| `status` \| `createdAt` \| `updatedAt` | default `createdAt` |
| `order` | `asc` \| `desc` | default `desc` |

```
200 OK
{ "success": true, "count": 1, "data": [ { "id": "crs_…", "name": "…", … } ] }
```

## `GET /api/courses/:id`

```
200 OK  { "success": true, "data": { "id": "crs_…", … } }
404     { "success": false, "error": { "code": "COURSE_NOT_FOUND", "message": "No course found with id \"crs_x\"." } }
```

## `POST /api/courses`

```json
{
  "name": "Advanced React Patterns",
  "description": "Composition, hooks, performance.",
  "instructor": "Dan Abramov",
  "target_date": "2026-04-20",
  "status": "Not Started"
}
```

```
201 Created
Location: /api/courses/crs_9b4c7354ee
{ "success": true, "data": { "id": "crs_9b4c7354ee", …, "createdAt": "…", "updatedAt": "…" } }

400      VALIDATION_ERROR  (details: array of field-level messages)
400      INVALID_JSON      (body was not valid JSON)
413      PAYLOAD_TOO_LARGE (body over 100 kB)
```

## `PUT /api/courses/:id`

Replaces the mutable fields. Omitted optional fields are reset (`""` / `null`), `status` keeps its
current value when omitted. `id`, `createdAt` are preserved; `updatedAt` is bumped.

```
200 OK | 400 VALIDATION_ERROR | 404 COURSE_NOT_FOUND
```

## `PATCH /api/courses/:id`

Same as `PUT` but only the supplied fields change.

```
200 OK | 400 VALIDATION_ERROR | 404 COURSE_NOT_FOUND
```

## `DELETE /api/courses/:id`

```
200 OK  { "success": true, "data": { "id": "crs_…", "name": "…", "deleted": true } }
404     COURSE_NOT_FOUND
```

## `GET /api/stats`

```json
{
  "success": true,
  "data": {
    "totalCourses": 3,
    "byStatus": { "Not Started": 1, "In Progress": 1, "Completed": 1 },
    "byInstructor": { "Ada Lovelace": 1, "Grace Hopper": 1, "Alan Turing": 1 },
    "overdue": 0,
    "completionRate": 33
  }
}
```

## `GET /health`

```json
{ "success": true, "data": { "status": "ok", "uptime": 12.34 } }
```

## Other errors

| Status | Code | Meaning |
|--------|------|---------|
| `403` | `CORS_NOT_ALLOWED` | Origin not in `CORS_ORIGINS` allowlist |
| `404` | `NOT_FOUND` | Unknown route |
| `500` | `INTERNAL_ERROR` | Unexpected failure (details are logged server-side only) |
