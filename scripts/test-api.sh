#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# test-api.sh - curl walkthrough of every CodeCraftHub endpoint.
# Usage:  npm start          (in another terminal, or let this script start it)
#         bash scripts/test-api.sh
#         BASE_URL=http://localhost:8080 bash scripts/test-api.sh
# ---------------------------------------------------------------------------
set -u

BASE_URL="${BASE_URL:-http://localhost:5000}"
PASS=0
FAIL=0

hr() { printf '%s\n' "------------------------------------------------------------"; }

# check_status <description> <expected-status> <actual-status> <body>
check_status() {
  local desc="$1" expected="$2" actual="$3" body="$4"
  if [ "$expected" = "$actual" ]; then
    printf '  \033[32mPASS\033[0m %s (HTTP %s)\n' "$desc" "$actual"
    PASS=$((PASS + 1))
  else
    printf '  \033[31mFAIL\033[0m %s (expected %s, got %s)\n' "$desc" "$expected" "$actual"
    printf '       body: %s\n' "$body"
    FAIL=$((FAIL + 1))
  fi
}

# request <method> <path> [json-body] -> sets STATUS and BODY
request() {
  local method="$1" path="$2" data="${3:-}"
  local tmp
  tmp="$(mktemp)"
  if [ -n "$data" ]; then
    STATUS=$(curl -s -o "$tmp" -w '%{http_code}' -X "$method" \
      -H 'Content-Type: application/json' -d "$data" "$BASE_URL$path")
  else
    STATUS=$(curl -s -o "$tmp" -w '%{http_code}' -X "$method" "$BASE_URL$path")
  fi
  BODY="$(cat "$tmp")"
  rm -f "$tmp"
}

printf '\nCodeCraftHub API test suite -> %s\n' "$BASE_URL"
hr

printf '0. Health check\n'
request GET /health
check_status "GET /health" 200 "$STATUS" "$BODY"

printf '\n1. READ (list)\n'
request GET /api/courses
check_status "GET /api/courses" 200 "$STATUS" "$BODY"

printf '\n2. CREATE\n'
request POST /api/courses '{
  "name": "Curl Smoke Test Course",
  "description": "Created by scripts/test-api.sh",
  "instructor": "Test Runner",
  "target_date": "2026-09-30",
  "status": "Not Started"
}'
check_status "POST /api/courses" 201 "$STATUS" "$BODY"
ID="$(printf '%s' "$BODY" | sed -n 's/.*"id"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -1)"
if [ -z "$ID" ]; then
  printf '  \033[31mFAIL\033[0m could not parse the new course id\n'
  FAIL=$((FAIL + 1))
  hr
  printf 'Result: %s passed, %s failed\n\n' "$PASS" "$FAIL"
  exit 1
fi
printf '       created id: %s\n' "$ID"

printf '\n3. READ (one)\n'
request GET "/api/courses/$ID"
check_status "GET /api/courses/$ID" 200 "$STATUS" "$BODY"

printf '\n4. UPDATE (PUT)\n'
request PUT "/api/courses/$ID" '{
  "name": "Curl Smoke Test Course (updated)",
  "description": "Updated by scripts/test-api.sh",
  "instructor": "Test Runner",
  "target_date": "2026-10-15",
  "status": "In Progress"
}'
check_status "PUT /api/courses/$ID" 200 "$STATUS" "$BODY"

printf '\n5. VALIDATION\n'
request POST /api/courses '{"name": "", "status": "Bogus"}'
check_status "POST with invalid payload -> 400" 400 "$STATUS" "$BODY"

printf '\n6. NOT FOUND\n'
request GET /api/courses/crs_does_not_exist
check_status "GET unknown id -> 404" 404 "$STATUS" "$BODY"

printf '\n7. STATS\n'
request GET /api/stats
check_status "GET /api/stats" 200 "$STATUS" "$BODY"

printf '\n8. CORS preflight\n'
STATUS=$(curl -s -o /dev/null -w '%{http_code}' -X OPTIONS \
  -H 'Origin: http://localhost:3000' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type' \
  "$BASE_URL/api/courses")
check_status "OPTIONS /api/courses" 204 "$STATUS" ""

printf '\n9. DELETE\n'
request DELETE "/api/courses/$ID"
check_status "DELETE /api/courses/$ID" 200 "$STATUS" "$BODY"
request GET "/api/courses/$ID"
check_status "GET deleted id -> 404" 404 "$STATUS" "$BODY"

hr
printf 'Result: \033[32m%s passed\033[0m, ' "$PASS"
if [ "$FAIL" -gt 0 ]; then printf '\033[31m%s failed\033[0m\n\n' "$FAIL"; exit 1; fi
printf '0 failed\n\n'
